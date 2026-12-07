import type { ProviderModel } from '../../shared/types.js';
import type { ChatCompletionOptions, ChatCompletionResult, ModelProvider } from './types.js';

interface OllamaTagModel {
  name: string;
  model: string;
  size: number;
  details?: {
    parameter_size?: string;
    quantization_level?: string;
    family?: string;
  };
}

const NON_CHAT_PATTERNS = [
  /embed/i,
  /nomic/i,
  /bge/i,
  /mxbai/i,
  /ocr/i,
  /phonon/i,
  /whisper/i,
  /rerank/i,
];

export class OllamaProvider implements ModelProvider {
  id = 'ollama' as const;
  name = 'Ollama (Local)';
  private baseUrl: string;

  constructor(baseUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async listModels(): Promise<ProviderModel[]> {
    const res = await fetch(`${this.baseUrl}/api/tags`);
    if (!res.ok) {
      throw new Error(`Ollama /api/tags failed (${res.status}): ${await res.text()}`);
    }
    const data = (await res.json()) as { models?: OllamaTagModel[] };
    const models = data.models ?? [];

    return models.map((m) => ({
      id: m.name,
      name: m.name,
      provider: 'ollama',
      sizeBytes: m.size,
      parameterSize: m.details?.parameter_size,
      quantization: m.details?.quantization_level,
      family: m.details?.family,
      likelyNonChat: NON_CHAT_PATTERNS.some((re) => re.test(m.name)),
    }));
  }

  async chat(options: ChatCompletionOptions): Promise<ChatCompletionResult> {
    const started = Date.now();

    const makeRequest = async (includeThinkFalse: boolean) => {
      const body: Record<string, unknown> = {
        model: options.model,
        messages: options.messages,
        stream: false,
        options: {
          temperature: options.temperature,
          ...(options.maxTokens ? { num_predict: options.maxTokens } : {}),
        },
      };
      if (includeThinkFalse) {
        body.think = false;
      }
      if (options.jsonMode) {
        body.format = 'json';
      }

      return fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: options.signal,
      });
    };

    let res = await makeRequest(true);
    if (!res.ok && res.status === 400) {
      const errText = await res.text();
      if (/think/i.test(errText)) {
        res = await makeRequest(false);
      } else {
        throw new Error(`Ollama /api/chat failed (${res.status}): ${errText}`);
      }
    }

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Ollama /api/chat failed (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as {
      message?: { content?: string; thinking?: string };
      response?: string;
    };
    const text = (data.message?.content || data.response || data.message?.thinking || '').trim();
    return {
      text,
      latencyMs: Date.now() - started,
    };
  }
}
