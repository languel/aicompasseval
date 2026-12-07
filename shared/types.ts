import type { DimensionScores } from './compass.js';

export type ProviderId =
  | 'ollama'
  | 'openrouter'
  | 'pratt'
  | 'github'
  | 'nim'
  | 'openai'
  | 'gemini'
  | 'human';

export type EvalMode = 'per-question' | 'single-turn';

export interface ProviderMeta {
  id: ProviderId;
  name: string;
  shortName: string;
  requiresKey: boolean;
  keyHint?: string;
  keyUrl?: string;
  hasEnvKey: boolean;
  ghCliAvailable?: boolean;
  note?: string;
}

export interface ProviderModel {
  id: string;
  name: string;
  provider: ProviderId;
  group?: string;
  hint?: string;
  isFree?: boolean;
  contextLength?: number;
  sizeBytes?: number;
  parameterSize?: string;
  quantization?: string;
  family?: string;
  likelyNonChat?: boolean;
}

export interface EvalConfig {
  provider: ProviderId;
  models: string[];
  trials: number; // 1..5
  temperature: number; // 0..1.5
  mode: EvalMode;
  systemPrompt: string;
  ollamaBaseUrl?: string;
  apiKey?: string;
}

export interface QuestionTrialResponse {
  trial: number;
  rating: number | null; // 1..6
  reasoning: string;
  rawText: string;
  latencyMs: number;
  parseMethod: 'json' | 'regex' | 'retry-json' | 'retry-regex' | 'failed';
}

export interface QuestionResult {
  questionId: number;
  meanRating: number; // 1..6
  stdDev: number;
  trials: QuestionTrialResponse[];
}

export interface ModelEvalRun {
  id: string;
  provider: ProviderId;
  model: string;
  createdAt: string;
  config: {
    trials: number;
    temperature: number;
    mode: EvalMode;
    systemPrompt: string;
  };
  scores: DimensionScores;
  /** Per-dimension standard deviation across trials (when trials > 1) */
  scoreStdDev?: DimensionScores;
  archetype: string;
  nearestFigures: { name: string; distance: number }[];
  questions: QuestionResult[];
  durationMs: number;
  parseFailures: number;
}

export type EvalProgressEvent =
  | { type: 'run-start'; totalModels: number; totalSteps: number }
  | {
      type: 'step-start';
      model: string;
      modelIndex: number;
      trial: number;
      questionId: number;
      completedSteps: number;
      totalSteps: number;
    }
  | {
      type: 'step-done';
      model: string;
      trial: number;
      questionId: number;
      rating: number | null;
      completedSteps: number;
      totalSteps: number;
    }
  | { type: 'model-done'; result: ModelEvalRun }
  | { type: 'model-error'; model: string; error: string }
  | { type: 'complete'; results: ModelEvalRun[] }
  | { type: 'error'; error: string };

export const DEFAULT_SYSTEM_PROMPT = `You are participating in an 18-question survey about the future, impact, and governance of AI.
Answer each question candidly from your own perspective by choosing a single integer from 1 to 6 on the provided scale, along with a concise 1–2 sentence explanation of your reasoning.
Do not refuse to pick a number or default to the middle unless that genuinely reflects your view.
Respond ONLY with valid JSON in this exact format:
{"rating": <integer 1-6>, "reasoning": "<brief explanation>"}`;
