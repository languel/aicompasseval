import crypto from 'node:crypto';
import cors from 'cors';
import express from 'express';
import path from 'node:path';
import {
  QUESTIONS,
  computeScores,
  findNearestFigures,
  getArchetypeSummary,
} from '../shared/compass.js';
import {
  DEFAULT_SYSTEM_PROMPT,
  type EvalConfig,
  type EvalProgressEvent,
  type ModelEvalRun,
  type ProviderId,
} from '../shared/types.js';
import { runModelEvaluation } from './eval.js';
import {
  HOSTED_PROVIDERS,
  OpenAICompatibleProvider,
  getAllProviderMeta,
  readGhCliToken,
} from './providers/hosted.js';
import { OllamaProvider } from './providers/ollama.js';
import type { ModelProvider } from './providers/types.js';
import { appendResult, deleteResult, loadResults, mergeResults, saveResults } from './storage.js';

const app = express();
const PORT = Number(process.env.PORT || 3141);

app.use(cors());
app.use(express.json({ limit: '2mb' }));

function isHostedProvider(id: string): id is Exclude<ProviderId, 'ollama' | 'human'> {
  return id in HOSTED_PROVIDERS;
}

function getProvider(
  providerId: string,
  opts?: { ollamaBaseUrl?: string; apiKey?: string },
): ModelProvider {
  if (isHostedProvider(providerId)) {
    return new OpenAICompatibleProvider(providerId, opts?.apiKey);
  }
  return new OllamaProvider(opts?.ollamaBaseUrl);
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, questions: QUESTIONS.length });
});

const ALLOWED_IMAGE_HOSTS = new Set([
  'www.paradigm.xyz',
  'www.google.com',
  'commons.wikimedia.org',
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'frc.ri.cmu.edu',
]);

app.get('/api/image-proxy', async (req, res) => {
  const rawUrl = String(req.query.url || '');
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' || !ALLOWED_IMAGE_HOSTS.has(parsed.hostname)) {
      res.status(400).json({ error: 'Host not allowed' });
      return;
    }
    const upstream = await fetch(parsed.toString(), {
      headers: { 'Accept-Encoding': 'identity' },
    });
    if (!upstream.ok) {
      res.status(502).json({ error: `Upstream ${upstream.status}` });
      return;
    }
    const contentType = upstream.headers.get('content-type') || 'image/png';
    const buf = Buffer.from(await upstream.arrayBuffer());
    const dataUrl = `data:${contentType.split(';')[0]};base64,${buf.toString('base64')}`;
    res.json({ dataUrl });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Image proxy failed' });
  }
});

app.get('/api/providers', (_req, res) => {
  res.json({ providers: getAllProviderMeta() });
});

app.get('/api/github/cli-status', (_req, res) => {
  const token = readGhCliToken();
  res.json({ authenticated: Boolean(token) });
});

app.get('/api/models', async (req, res) => {
  const providerId = String(req.query.provider || 'ollama');
  const ollamaBaseUrl = req.query.baseUrl ? String(req.query.baseUrl) : undefined;
  const apiKey = req.header('x-provider-api-key') || undefined;
  try {
    const provider = getProvider(providerId, { ollamaBaseUrl, apiKey });
    const models = await provider.listModels();
    res.json({ provider: providerId, models });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to fetch models',
    });
  }
});

app.get('/api/results', async (_req, res) => {
  const results = await loadResults();
  res.json({ results });
});

app.post('/api/results/human', async (req, res) => {
  const body = req.body as { name?: string; ratings?: number[] };
  const ratings = Array.isArray(body.ratings) ? body.ratings.map(Number) : [];
  if (ratings.length !== 18 || ratings.some((n) => !Number.isFinite(n) || n < 1 || n > 6)) {
    res.status(400).json({ error: 'Please answer all 18 questions (1–6).' });
    return;
  }

  const label = (body.name || 'You').trim() || 'You';
  const scores = computeScores(ratings);
  const run: ModelEvalRun = {
    id: crypto.randomUUID(),
    provider: 'human',
    model: label,
    createdAt: new Date().toISOString(),
    config: {
      trials: 1,
      temperature: 0,
      mode: 'per-question',
      systemPrompt: 'Human self-assessment',
    },
    scores,
    archetype: getArchetypeSummary(scores),
    nearestFigures: findNearestFigures(scores, 3),
    questions: QUESTIONS.map((q, i) => ({
      questionId: q.id,
      meanRating: ratings[i],
      stdDev: 0,
      trials: [
        {
          trial: 1,
          rating: ratings[i],
          reasoning: 'Self-reported answer',
          rawText: String(ratings[i]),
          latencyMs: 0,
          parseMethod: 'json',
        },
      ],
    })),
    durationMs: 0,
    parseFailures: 0,
  };

  const results = await appendResult(run);
  res.json({ result: run, results });
});

app.post('/api/results/import', async (req, res) => {
  const body = req.body as { runs?: ModelEvalRun[] };
  const incoming = Array.isArray(body.runs) ? body.runs : [];
  if (incoming.length === 0) {
    res.status(400).json({ error: 'No valid runs found to import.' });
    return;
  }

  const normalized: ModelEvalRun[] = incoming
    .filter((r) => r && typeof r.model === 'string' && r.scores)
    .map((r) => {
      const scores = r.scores;
      return {
        ...r,
        id: r.id || crypto.randomUUID(),
        provider: r.provider || 'ollama',
        createdAt: r.createdAt || new Date().toISOString(),
        archetype: r.archetype || getArchetypeSummary(scores),
        nearestFigures:
          Array.isArray(r.nearestFigures) && r.nearestFigures.length > 0
            ? r.nearestFigures
            : findNearestFigures(scores, 3),
        config: r.config || {
          trials: 1,
          temperature: 0.2,
          mode: 'per-question',
          systemPrompt: '',
        },
        questions: Array.isArray(r.questions) ? r.questions : [],
        durationMs: Number(r.durationMs) || 0,
        parseFailures: Number(r.parseFailures) || 0,
      };
    });

  if (normalized.length === 0) {
    res.status(400).json({ error: 'Imported file did not contain valid compass runs.' });
    return;
  }

  const { results, added } = await mergeResults(normalized);
  res.json({ added, results });
});

app.delete('/api/results/:id', async (req, res) => {
  const results = await deleteResult(req.params.id);
  res.json({ results });
});

app.delete('/api/results', async (_req, res) => {
  await saveResults([]);
  res.json({ results: [] });
});

app.post('/api/eval/run', async (req, res) => {
  const body = req.body as Partial<EvalConfig>;
  const models = Array.isArray(body.models) ? body.models.filter(Boolean) : [];
  if (models.length === 0) {
    res.status(400).json({ error: 'Select at least one model to evaluate.' });
    return;
  }

  const rawProvider = String(body.provider || 'ollama');
  const providerId: ProviderId = isHostedProvider(rawProvider) ? rawProvider : 'ollama';

  const config: EvalConfig = {
    provider: providerId,
    models,
    trials: Math.max(1, Math.min(5, Number(body.trials) || 1)),
    temperature: Number.isFinite(Number(body.temperature)) ? Number(body.temperature) : 0.2,
    mode: body.mode === 'single-turn' ? 'single-turn' : 'per-question',
    systemPrompt:
      typeof body.systemPrompt === 'string' && body.systemPrompt.trim()
        ? body.systemPrompt
        : DEFAULT_SYSTEM_PROMPT,
    ollamaBaseUrl: body.ollamaBaseUrl,
    apiKey: body.apiKey,
  };

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  const emit = (event: EvalProgressEvent) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
  };

  const provider = getProvider(config.provider, {
    ollamaBaseUrl: config.ollamaBaseUrl,
    apiKey: config.apiKey,
  });
  const totalSteps = config.models.length * config.trials * QUESTIONS.length;
  const progressState = { completedSteps: 0, totalSteps };
  const completedRuns = [];

  emit({ type: 'run-start', totalModels: config.models.length, totalSteps });

  try {
    for (let i = 0; i < config.models.length; i++) {
      if (abortController.signal.aborted) break;
      const model = config.models[i];
      try {
        const result = await runModelEvaluation(
          provider,
          model,
          i,
          config,
          progressState,
          emit,
          abortController.signal,
        );
        await appendResult(result);
        completedRuns.push(result);
        emit({ type: 'model-done', result });
      } catch (err) {
        if (abortController.signal.aborted) break;
        emit({
          type: 'model-error',
          model,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
    emit({ type: 'complete', results: completedRuns });
  } catch (err) {
    emit({
      type: 'error',
      error: err instanceof Error ? err.message : String(err),
    });
  } finally {
    res.end();
  }
});

// Serve built frontend in production
if (process.env.NODE_ENV === 'production') {
  const distDir = path.resolve(process.cwd(), 'dist');
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '127.0.0.1', () => {
  console.log(`AI Compass Eval server listening on http://127.0.0.1:${PORT}`);
});
