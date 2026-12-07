import type { ProviderId, ProviderModel } from '../../shared/types.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatCompletionOptions {
  model: string;
  messages: ChatMessage[];
  temperature: number;
  jsonMode?: boolean;
  maxTokens?: number;
  signal?: AbortSignal;
}

export interface ChatCompletionResult {
  text: string;
  latencyMs: number;
}

export interface ModelProvider {
  id: ProviderId;
  name: string;
  listModels(): Promise<ProviderModel[]>;
  chat(options: ChatCompletionOptions): Promise<ChatCompletionResult>;
}
