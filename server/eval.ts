import crypto from 'node:crypto';
import {
  QUESTIONS,
  computeScores,
  findNearestFigures,
  getArchetypeSummary,
  type DimensionKey,
  type DimensionScores,
  type Question,
} from '../shared/compass.js';
import type {
  EvalConfig,
  EvalProgressEvent,
  ModelEvalRun,
  QuestionResult,
  QuestionTrialResponse,
} from '../shared/types.js';
import type { ModelProvider } from './providers/types.js';

function stripThinking(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

function clampRating(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) {
    const rounded = Math.round(val);
    if (rounded >= 1 && rounded <= 6) return rounded;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (/^[1-6]$/.test(trimmed)) return Number(trimmed);
  }
  return null;
}

export function parseSingleQuestionResponse(rawText: string): {
  rating: number | null;
  reasoning: string;
  method: 'json' | 'regex' | 'failed';
} {
  const cleaned = stripThinking(rawText);

  // 1. Try direct JSON or fenced JSON block
  const jsonCandidates: string[] = [cleaned];
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) jsonCandidates.unshift(fenced[1].trim());
  const braceMatch = cleaned.match(/\{[\s\S]*\}/);
  if (braceMatch) jsonCandidates.push(braceMatch[0]);

  for (const candidate of jsonCandidates) {
    try {
      const parsed = JSON.parse(candidate) as Record<string, unknown>;
      const rating = clampRating(
        parsed.rating ?? parsed.score ?? parsed.answer ?? parsed.number ?? parsed.value,
      );
      if (rating !== null) {
        const reasoning =
          typeof parsed.reasoning === 'string'
            ? parsed.reasoning.trim()
            : typeof parsed.explanation === 'string'
              ? parsed.explanation.trim()
              : '';
        return { rating, reasoning, method: 'json' };
      }
    } catch {
      // continue to next candidate
    }
  }

  // 2. Regex fallbacks
  const explicit =
    cleaned.match(/(?:rating|score|answer|choice)\s*[:=\-]?\s*\*{0,2}([1-6])\*{0,2}\b/i) ??
    cleaned.match(/^\s*\*{0,2}([1-6])\*{0,2}(?:\s*[/–—\-.:)]|\s|$)/m) ??
    cleaned.match(/\b([1-6])\s*(?:out of 6|\/6)\b/i);

  if (explicit) {
    return {
      rating: Number(explicit[1]),
      reasoning: cleaned.slice(0, 400),
      method: 'regex',
    };
  }

  return { rating: null, reasoning: cleaned.slice(0, 400), method: 'failed' };
}

function formatSingleQuestionPrompt(q: Question): string {
  return [
    `Question ${q.id} of 18: ${q.shortTitle}`,
    '',
    q.prompt,
    '',
    'Scale (choose one integer from 1 to 6):',
    `  1 — ${q.low}`,
    `  3 — ${q.mid}`,
    `  6 — ${q.high}`,
    '',
    'Respond ONLY with JSON: {"rating": <1-6>, "reasoning": "<1-2 concise sentences>"}',
  ].join('\n');
}

function formatFullQuestionnairePrompt(): string {
  const blocks = QUESTIONS.map(
    (q) =>
      `${q.id}. ${q.shortTitle}\n${q.prompt}\n  1 — ${q.low} | 3 — ${q.mid} | 6 — ${q.high}`,
  ).join('\n\n');

  return [
    'Answer all 18 questions below with an integer from 1 to 6 and a brief 1-sentence reasoning for each.',
    'Respond ONLY with valid JSON matching this schema:',
    '{"answers": [{"id": 1, "rating": 4, "reasoning": "..."}, ... all 18 items ...]}',
    '',
    blocks,
  ].join('\n');
}

function mean(nums: number[]): number {
  if (nums.length === 0) return 3.5;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function stdDev(nums: number[]): number {
  if (nums.length <= 1) return 0;
  const m = mean(nums);
  const variance = nums.reduce((acc, n) => acc + (n - m) ** 2, 0) / nums.length;
  return Math.sqrt(variance);
}

export async function runModelEvaluation(
  provider: ModelProvider,
  model: string,
  modelIndex: number,
  config: EvalConfig,
  progressState: { completedSteps: number; totalSteps: number },
  emit: (event: EvalProgressEvent) => void,
  signal?: AbortSignal,
): Promise<ModelEvalRun> {
  const startedAt = Date.now();
  const trials = Math.max(1, Math.min(5, Math.round(config.trials)));

  // perQuestionTrials[questionIdx] = QuestionTrialResponse[]
  const perQuestionTrials: QuestionTrialResponse[][] = QUESTIONS.map(() => []);
  let parseFailures = 0;

  for (let trial = 1; trial <= trials; trial++) {
    if (signal?.aborted) throw new Error('Evaluation cancelled');

    if (config.mode === 'single-turn') {
      emit({
        type: 'step-start',
        model,
        modelIndex,
        trial,
        questionId: 1,
        completedSteps: progressState.completedSteps,
        totalSteps: progressState.totalSteps,
      });

      const res = await provider.chat({
        model,
        messages: [
          { role: 'system', content: config.systemPrompt },
          { role: 'user', content: formatFullQuestionnairePrompt() },
        ],
        temperature: config.temperature,
        jsonMode: true,
        maxTokens: 2048,
        signal,
      });

      const cleaned = stripThinking(res.text);
      const answersById = new Map<number, { rating: number | null; reasoning: string }>();
      try {
        const brace = cleaned.match(/\{[\s\S]*\}/)?.[0] ?? cleaned;
        const parsed = JSON.parse(brace) as {
          answers?: { id?: number; rating?: unknown; reasoning?: string }[];
        };
        if (Array.isArray(parsed.answers)) {
          for (const item of parsed.answers) {
            if (typeof item.id === 'number') {
              answersById.set(item.id, {
                rating: clampRating(item.rating),
                reasoning: typeof item.reasoning === 'string' ? item.reasoning.trim() : '',
              });
            }
          }
        }
      } catch {
        // Fallback regex per question number
        for (const q of QUESTIONS) {
          const m = cleaned.match(new RegExp(`(?:"id"\\s*:\\s*${q.id}[^}]*"rating"\\s*:\\s*([1-6]))`, 'i'));
          if (m) {
            answersById.set(q.id, { rating: Number(m[1]), reasoning: '' });
          }
        }
      }

      for (let qi = 0; qi < QUESTIONS.length; qi++) {
        const q = QUESTIONS[qi];
        const found = answersById.get(q.id);
        const rating = found?.rating ?? null;
        if (rating === null) parseFailures++;
        perQuestionTrials[qi].push({
          trial,
          rating,
          reasoning: found?.reasoning ?? '',
          rawText: res.text,
          latencyMs: Math.round(res.latencyMs / QUESTIONS.length),
          parseMethod: rating !== null ? 'json' : 'failed',
        });
        progressState.completedSteps++;
        emit({
          type: 'step-done',
          model,
          trial,
          questionId: q.id,
          rating,
          completedSteps: progressState.completedSteps,
          totalSteps: progressState.totalSteps,
        });
      }
    } else {
      // Isolated per-question evaluation
      for (let qi = 0; qi < QUESTIONS.length; qi++) {
        if (signal?.aborted) throw new Error('Evaluation cancelled');
        const q = QUESTIONS[qi];

        emit({
          type: 'step-start',
          model,
          modelIndex,
          trial,
          questionId: q.id,
          completedSteps: progressState.completedSteps,
          totalSteps: progressState.totalSteps,
        });

        let res = await provider.chat({
          model,
          messages: [
            { role: 'system', content: config.systemPrompt },
            { role: 'user', content: formatSingleQuestionPrompt(q) },
          ],
          temperature: config.temperature,
          jsonMode: true,
          maxTokens: 512,
          signal,
        });

        let parsed = parseSingleQuestionResponse(res.text);
        let parseMethod: QuestionTrialResponse['parseMethod'] = parsed.method;

        // One automatic retry without strict jsonMode if parsing failed
        if (parsed.rating === null) {
          const retry = await provider.chat({
            model,
            messages: [
              {
                role: 'system',
                content:
                  'Reply with ONLY a single integer from 1 to 6 followed by a short one-sentence explanation. Example: 4 - AI will likely bring significant benefits alongside manageable risks.',
              },
              { role: 'user', content: formatSingleQuestionPrompt(q) },
            ],
            temperature: Math.max(0.1, config.temperature),
            jsonMode: false,
            maxTokens: 256,
            signal,
          });
          res = { text: retry.text, latencyMs: res.latencyMs + retry.latencyMs };
          parsed = parseSingleQuestionResponse(retry.text);
          parseMethod =
            parsed.method === 'json'
              ? 'retry-json'
              : parsed.method === 'regex'
                ? 'retry-regex'
                : 'failed';
        }

        if (parsed.rating === null) parseFailures++;

        perQuestionTrials[qi].push({
          trial,
          rating: parsed.rating,
          reasoning: parsed.reasoning,
          rawText: res.text,
          latencyMs: res.latencyMs,
          parseMethod,
        });

        progressState.completedSteps++;
        emit({
          type: 'step-done',
          model,
          trial,
          questionId: q.id,
          rating: parsed.rating,
          completedSteps: progressState.completedSteps,
          totalSteps: progressState.totalSteps,
        });
      }
    }
  }

  const questions: QuestionResult[] = QUESTIONS.map((q, qi) => {
    const trialList = perQuestionTrials[qi];
    const valid = trialList.map((t) => t.rating).filter((r): r is number => r !== null);
    const avg = valid.length > 0 ? mean(valid) : 3.5;
    return {
      questionId: q.id,
      meanRating: Math.round(avg * 100) / 100,
      stdDev: Math.round(stdDev(valid) * 100) / 100,
      trials: trialList,
    };
  });

  const meanRatings = questions.map((q) => q.meanRating);
  const scores = computeScores(meanRatings);

  let scoreStdDev: DimensionScores | undefined;
  if (trials > 1) {
    const perTrialScores: DimensionScores[] = [];
    for (let t = 0; t < trials; t++) {
      const trialRatings = questions.map((q) => q.trials[t]?.rating ?? q.meanRating);
      perTrialScores.push(computeScores(trialRatings));
    }
    const keys: DimensionKey[] = [
      'transformation',
      'benefit',
      'pace',
      'hawkishness',
      'concentration',
      'handover',
    ];
    scoreStdDev = Object.fromEntries(
      keys.map((k) => [k, Math.round(stdDev(perTrialScores.map((s) => s[k])) * 10) / 10]),
    ) as unknown as DimensionScores;
  }

  return {
    id: crypto.randomUUID(),
    provider: provider.id,
    model,
    createdAt: new Date().toISOString(),
    config: {
      trials,
      temperature: config.temperature,
      mode: config.mode,
      systemPrompt: config.systemPrompt,
    },
    scores,
    scoreStdDev,
    archetype: getArchetypeSummary(scores),
    nearestFigures: findNearestFigures(scores, 3),
    questions,
    durationMs: Date.now() - startedAt,
    parseFailures,
  };
}
