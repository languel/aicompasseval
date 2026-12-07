import fs from 'node:fs/promises';
import path from 'node:path';
import type { ModelEvalRun } from '../shared/types.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const RESULTS_FILE = path.join(DATA_DIR, 'results.json');

export async function loadResults(): Promise<ModelEvalRun[]> {
  try {
    const raw = await fs.readFile(RESULTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ModelEvalRun[]) : [];
  } catch {
    return [];
  }
}

export async function saveResults(results: ModelEvalRun[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(RESULTS_FILE, JSON.stringify(results, null, 2), 'utf8');
}

export async function appendResult(run: ModelEvalRun): Promise<ModelEvalRun[]> {
  const existing = await loadResults();
  const next = [run, ...existing];
  await saveResults(next);
  return next;
}

export async function mergeResults(incoming: ModelEvalRun[]): Promise<{ results: ModelEvalRun[]; added: number }> {
  const existing = await loadResults();
  const existingIds = new Set(existing.map((r) => r.id));
  const toAdd = incoming.filter((r) => !existingIds.has(r.id));
  const next = [...toAdd, ...existing];
  await saveResults(next);
  return { results: next, added: toAdd.length };
}

export async function deleteResult(id: string): Promise<ModelEvalRun[]> {
  const existing = await loadResults();
  const next = existing.filter((r) => r.id !== id);
  await saveResults(next);
  return next;
}
