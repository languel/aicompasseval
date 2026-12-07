import {
  QUESTIONS,
  computeScores,
  findNearestFigures,
  getArchetypeSummary,
  type DimensionScores,
} from '../shared/compass';
import type { ModelEvalRun, ProviderId } from '../shared/types';

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

export function parseImportedFile(filename: string, text: string): ModelEvalRun[] {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('File is empty.');

  // JSON format (array of ModelEvalRun or { results: [...] })
  if (filename.toLowerCase().endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as unknown;
    const arr = Array.isArray(parsed)
      ? parsed
      : Array.isArray((parsed as { results?: unknown[] })?.results)
        ? (parsed as { results: unknown[] }).results
        : [parsed];
    const valid = arr.filter(
      (item): item is ModelEvalRun =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as ModelEvalRun).model === 'string' &&
        Boolean((item as ModelEvalRun).scores),
    );
    if (valid.length === 0) {
      throw new Error('JSON file did not contain valid AI Compass runs.');
    }
    return valid;
  }

  // CSV format
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) throw new Error('CSV file must have a header row and at least one data row.');

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string) => headers.indexOf(name.toLowerCase());

  const modelIdx = idx('model');
  if (modelIdx === -1) throw new Error('CSV is missing a "model" column.');

  const runs: ModelEvalRun[] = [];
  for (let r = 1; r < lines.length; r++) {
    const cols = parseCsvLine(lines[r]);
    const model = cols[modelIdx];
    if (!model) continue;

    const providerRaw = idx('provider') >= 0 ? cols[idx('provider')] : 'ollama';
    const createdAt = idx('createdat') >= 0 && cols[idx('createdat')] ? cols[idx('createdat')] : new Date().toISOString();

    // Check if Q1..Q18 columns exist
    const qIndices = QUESTIONS.map((q) => idx(`q${q.id}`));
    const hasAllQ = qIndices.every((qi) => qi >= 0 && Number.isFinite(Number(cols[qi])));

    let scores: DimensionScores;
    let questions: ModelEvalRun['questions'] = [];

    if (hasAllQ) {
      const ratings = qIndices.map((qi) => Math.max(1, Math.min(6, Number(cols[qi]))));
      scores = computeScores(ratings);
      questions = QUESTIONS.map((q, i) => ({
        questionId: q.id,
        meanRating: ratings[i],
        stdDev: 0,
        trials: [
          {
            trial: 1,
            rating: ratings[i],
            reasoning: 'Imported from CSV',
            rawText: String(ratings[i]),
            latencyMs: 0,
            parseMethod: 'json',
          },
        ],
      }));
    } else {
      const getNum = (name: string, fallback = 50) => {
        const i = idx(name);
        if (i < 0) return fallback;
        const n = Number(cols[i]);
        return Number.isFinite(n) ? n : fallback;
      };
      const openness = idx('openness') >= 0 ? getNum('openness', 50) : null;
      const concentration =
        idx('concentration') >= 0
          ? getNum('concentration', 50)
          : openness !== null
            ? 100 - openness
            : 50;

      scores = {
        transformation: getNum('transformation'),
        benefit: getNum('benefit'),
        pace: getNum('pace'),
        hawkishness: getNum('hawkishness'),
        concentration,
        handover: getNum('handover'),
      };
    }

    runs.push({
      id: crypto.randomUUID(),
      provider: (providerRaw || 'ollama') as ProviderId,
      model,
      createdAt,
      config: {
        trials: 1,
        temperature: 0.2,
        mode: 'per-question',
        systemPrompt: 'Imported from CSV',
      },
      scores,
      archetype: getArchetypeSummary(scores),
      nearestFigures: findNearestFigures(scores, 3),
      questions,
      durationMs: 0,
      parseFailures: 0,
    });
  }

  if (runs.length === 0) throw new Error('No valid model rows found in CSV.');
  return runs;
}
