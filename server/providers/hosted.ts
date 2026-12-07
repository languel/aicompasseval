import { execFileSync } from 'node:child_process';
import type { ProviderId, ProviderMeta, ProviderModel } from '../../shared/types.js';
import type { ChatCompletionOptions, ChatCompletionResult, ModelProvider } from './types.js';

type HostedProviderId = Exclude<ProviderId, 'ollama' | 'human'>;

interface HostedProviderDef {
  id: HostedProviderId;
  name: string;
  shortName: string;
  baseURL: string;
  /** Optional full URL override for listing models */
  modelsURL?: string;
  env: string[];
  ghCli?: boolean;
  keyHint: string;
  keyUrl: string;
  note?: string;
  extraHeaders?: Record<string, string>;
  /** Allow fetching live model list without an API key */
  publicModelList?: boolean;
  defaultModels: [string, string, string?][]; // [id, name, group?]
}

/**
 * Pratt-LLM model catalog reused from ~/dev/artistmodelstudio/src/artists/providers.js
 */
const PRATT_CATALOG: Record<
  string,
  { name: string; group?: string; use?: string; kind?: 'decision' | 'embedding' }
> = {
  'pratt-high': { name: 'Pratt High', group: 'Internal (admin staff)', use: 'coding, strongest' },
  'pratt-medium-fast': {
    name: 'Pratt Medium Fast',
    group: 'Internal (admin staff)',
    use: 'general, agents',
  },
  'pratt-medium': {
    name: 'Pratt Medium',
    group: 'Internal (admin staff)',
    use: 'classification, bulk',
  },
  'pratt-agent': {
    name: 'Pratt Agent',
    group: 'Internal (admin staff)',
    use: 'agent and tool use',
  },
  'pratt-grok': { name: 'Grok 4.7', group: 'External (faculty)' },
  'pratt-deepseek-pro': { name: 'DeepSeek V4 Pro', group: 'External (faculty)' },
  'pratt-deepseek-flash': { name: 'DeepSeek V4.1 Flash 1017', group: 'External (faculty)' },
  'pratt-kimi': { name: 'Kimi K3', group: 'External (faculty)' },
  'pratt-nemo': { name: 'Nemotron 3.5 Super VL', group: 'External (faculty)' },
  'pratt-tencent': { name: 'Tencent Hy4 Preview', group: 'External (faculty)' },
  'pratt-qwen': { name: 'Qwen 3.8 Max', group: 'External (faculty)' },
  'pratt-muse-spark': { name: 'Muse Spark 1.3', group: 'External (faculty)' },
  'pratt-glm': { name: 'GLM-5.3 Flash', group: 'External (faculty)' },
  'pratt-mimo': { name: 'Mimo V2.6 Pro', group: 'External (faculty)' },
  'pratt-mistral': { name: 'Mistral Large 4', group: 'External (faculty)' },
  'pratt-step': { name: 'Step 5 Preview', group: 'External (faculty)' },
  'pratt-gemini': { name: 'Gemini 3.8 Flash', group: 'External (faculty)' },
  'pratt-student': { name: 'Student endpoint', group: 'Student' },
  'pratt-d3': { name: 'Typesafe D3', kind: 'decision' },
  'pratt-jev': { name: 'Typesafe Jev 1.13', kind: 'decision' },
  'pratt-embedding-qwen3-8b': { name: 'Qwen3-Embedding-8B', kind: 'embedding' },
  'pratt-embedding-bge-base': { name: 'bge-base-en-v1.5', kind: 'embedding' },
  'pratt-reranker-gte': { name: 'gte-multilingual-reranker-base', kind: 'embedding' },
};

const NOT_CHAT_RE =
  /embed|rerank|safety-guard|guard|content-safety|moderation|whisper|tts|dall-e|image-gen|audio|realtime|transcribe|babbage|davinci|sora/i;

export const HOSTED_PROVIDERS: Record<HostedProviderId, HostedProviderDef> = {
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    shortName: 'OpenRouter',
    baseURL: 'https://openrouter.ai/api/v1',
    env: ['OPENROUTER_API_KEY'],
    keyHint: 'sk-or-v1-...',
    keyUrl: 'https://openrouter.ai/keys',
    publicModelList: true,
    extraHeaders: {
      'HTTP-Referer': 'http://127.0.0.1:5179',
      'X-Title': 'AI Compass Model Eval',
    },
    defaultModels: [
      ['anthropic/claude-sonnet-4', 'Claude Sonnet 4', 'Anthropic'],
      ['anthropic/claude-opus-4', 'Claude Opus 4', 'Anthropic'],
      ['google/gemini-2.5-pro', 'Gemini 2.5 Pro', 'Google'],
      ['google/gemini-2.5-flash', 'Gemini 2.5 Flash', 'Google'],
      ['openai/gpt-4.1', 'GPT-4.1', 'OpenAI'],
      ['openai/o3', 'o3', 'OpenAI'],
      ['x-ai/grok-3', 'Grok 3', 'xAI'],
      ['deepseek/deepseek-r1', 'DeepSeek R1', 'DeepSeek'],
      ['meta-llama/llama-4-maverick', 'Llama 4 Maverick', 'Meta'],
    ],
  },
  pratt: {
    id: 'pratt',
    name: 'Pratt-LLM',
    shortName: 'Pratt-LLM',
    baseURL: 'https://llm.pratt.edu/v1',
    env: ['PRATT_LLM_API_KEY'],
    keyHint: 'sk-pratt-...',
    keyUrl: 'https://llm.pratt.edu',
    note: 'OpenAI-compatible Pratt Institute gateway. Enter your key and click Refresh to load your access group.',
    defaultModels: Object.entries(PRATT_CATALOG)
      .filter(([, meta]) => !meta.kind)
      .map(([id, meta]) => [id, `${meta.name} · ${id}`, meta.group]),
  },
  github: {
    id: 'github',
    name: 'GitHub Models',
    shortName: 'GitHub',
    baseURL: 'https://models.github.ai/inference',
    modelsURL: 'https://models.github.ai/catalog/models',
    env: ['GITHUB_TOKEN', 'GH_TOKEN'],
    ghCli: true,
    keyHint: 'github_pat_... (models:read)',
    keyUrl: 'https://github.com/settings/personal-access-tokens/new?name=AI+Compass+Eval&description=Access+GitHub+Models',
    note: 'Sign in with a GitHub token (models:read) or authenticate via `gh auth login`.',
    defaultModels: [
      ['openai/gpt-4.1', 'GPT-4.1', 'OpenAI'],
      ['openai/gpt-4.1-mini', 'GPT-4.1 mini', 'OpenAI'],
      ['meta/Llama-3.3-70B-Instruct', 'Llama 3.3 70B Instruct', 'Meta'],
      ['deepseek/DeepSeek-V3-0324', 'DeepSeek V3', 'DeepSeek'],
      ['microsoft/Phi-4', 'Phi-4', 'Microsoft'],
    ],
  },
  nim: {
    id: 'nim',
    name: 'NVIDIA NIM',
    shortName: 'NVIDIA NIM',
    baseURL: 'https://integrate.api.nvidia.com/v1',
    env: ['NVIDIA_NIM_API_KEY', 'NVIDIA_API_KEY'],
    keyHint: 'nvapi-...',
    keyUrl: 'https://build.nvidia.com/settings/api-keys',
    defaultModels: [
      ['nvidia/nemotron-3-super-120b-a12b', 'Nemotron 3 Super 120B', 'NVIDIA'],
      ['nvidia/llama-3.1-nemotron-ultra-253b-v1', 'Nemotron Ultra 253B', 'NVIDIA'],
      ['moonshotai/kimi-k2.6', 'Kimi K2.6', 'Moonshot'],
      ['deepseek-ai/deepseek-v4.1-flash', 'DeepSeek V4.1 Flash', 'DeepSeek'],
      ['openai/gpt-oss-20b', 'gpt-oss 20B', 'OpenAI'],
    ],
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    shortName: 'OpenAI',
    baseURL: 'https://api.openai.com/v1',
    env: ['OPENAI_API_KEY'],
    keyHint: 'sk-...',
    keyUrl: 'https://platform.openai.com/api-keys',
    defaultModels: [
      ['gpt-4.1', 'GPT-4.1', 'OpenAI'],
      ['gpt-4.1-mini', 'GPT-4.1 mini', 'OpenAI'],
      ['gpt-4o', 'GPT-4o', 'OpenAI'],
      ['o3-mini', 'o3-mini', 'OpenAI'],
      ['o4-mini', 'o4-mini', 'OpenAI'],
    ],
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    shortName: 'Gemini',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
    env: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
    keyHint: 'AIza...',
    keyUrl: 'https://aistudio.google.com/apikey',
    defaultModels: [
      ['gemini-2.5-pro', 'Gemini 2.5 Pro', 'Google'],
      ['gemini-2.5-flash', 'Gemini 2.5 Flash', 'Google'],
      ['gemini-2.5-flash-lite', 'Gemini 2.5 Flash-Lite', 'Google'],
      ['gemini-2.0-flash', 'Gemini 2.0 Flash', 'Google'],
    ],
  },
};

export function readGhCliToken(): string {
  try {
    return execFileSync('gh', ['auth', 'token'], {
      encoding: 'utf8',
      timeout: 3000,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

export function resolveEnvKey(def: HostedProviderDef): string {
  for (const envName of def.env) {
    if (process.env[envName]) return process.env[envName]!.trim();
  }
  if (def.ghCli) {
    const gh = readGhCliToken();
    if (gh) return gh;
  }
  return '';
}

export function getAllProviderMeta(): ProviderMeta[] {
  const ghToken = readGhCliToken();
  const hosted: ProviderMeta[] = Object.values(HOSTED_PROVIDERS).map((def) => ({
    id: def.id,
    name: def.name,
    shortName: def.shortName,
    requiresKey: true,
    keyHint: def.keyHint,
    keyUrl: def.keyUrl,
    hasEnvKey: Boolean(resolveEnvKey(def)),
    ghCliAvailable: def.ghCli ? Boolean(ghToken) : undefined,
    note: def.note,
  }));

  return [
    {
      id: 'ollama',
      name: 'Ollama (Local)',
      shortName: 'Ollama',
      requiresKey: false,
      hasEnvKey: true,
      note: 'Local Ollama instance at http://127.0.0.1:11434',
    },
    ...hosted,
  ];
}

function isOpenRouterFree(raw: Record<string, unknown>, id: string): boolean {
  if (id.endsWith(':free') || id === 'openrouter/free') return true;
  const pricing = raw.pricing as { prompt?: string | number; completion?: string | number } | undefined;
  if (!pricing) return false;
  return Number(pricing.prompt) === 0 && Number(pricing.completion) === 0;
}

export class OpenAICompatibleProvider implements ModelProvider {
  id: ProviderId;
  name: string;
  private def: HostedProviderDef;
  private apiKey: string;

  constructor(providerId: HostedProviderId, explicitApiKey?: string) {
    this.def = HOSTED_PROVIDERS[providerId];
    this.id = this.def.id;
    this.name = this.def.name;
    this.apiKey = (explicitApiKey || '').trim() || resolveEnvKey(this.def);
  }

  private getDefaults(): ProviderModel[] {
    return this.def.defaultModels.map(([id, name, group]) => ({
      id,
      name,
      provider: this.def.id,
      group,
    }));
  }

  async listModels(): Promise<ProviderModel[]> {
    if (!this.apiKey && !this.def.publicModelList) {
      return this.getDefaults();
    }

    const url = this.def.modelsURL || `${this.def.baseURL}/models`;
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Accept-Encoding': 'identity',
      ...(this.def.extraHeaders || {}),
    };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }

    const res = await fetch(url, { headers });
    if (!res.ok) {
      const errText = await res.text();
      if (!this.apiKey) return this.getDefaults();
      throw new Error(`${this.def.name} /models failed (${res.status}): ${errText.slice(0, 220)}`);
    }

    const rawText = await res.text();
    let json: unknown;
    try {
      json = JSON.parse(rawText);
    } catch {
      return this.getDefaults();
    }
    const rawList: Record<string, unknown>[] = Array.isArray(json)
      ? (json as Record<string, unknown>[])
      : Array.isArray((json as { data?: unknown[] })?.data)
        ? ((json as { data: Record<string, unknown>[] }).data)
        : [];

    if (rawList.length === 0) {
      return this.getDefaults();
    }

    const models: ProviderModel[] = [];

    for (const item of rawList) {
      let id = String(item.id || item.name || '').trim();
      if (!id) continue;

      // Gemini OpenAI endpoint sometimes returns "models/gemini-..."
      if (this.def.id === 'gemini' && id.startsWith('models/')) {
        id = id.slice('models/'.length);
      }

      if (this.def.id === 'pratt') {
        const cat = PRATT_CATALOG[id];
        if (cat?.kind === 'decision' || cat?.kind === 'embedding') continue;
        if (!cat && NOT_CHAT_RE.test(id)) continue;
        models.push({
          id,
          name: cat ? `${cat.name} · ${id}` : id,
          provider: 'pratt',
          group: cat?.group || 'Other',
          hint: cat?.use,
        });
        continue;
      }

      if (this.def.id === 'openai') {
        if (!/^(gpt-|o1|o3|o4|chatgpt-)/i.test(id) || NOT_CHAT_RE.test(id)) continue;
        models.push({ id, name: id, provider: 'openai', group: 'OpenAI' });
        continue;
      }

      if (this.def.id === 'gemini') {
        if (!/gemini/i.test(id) || NOT_CHAT_RE.test(id)) continue;
        models.push({
          id,
          name: String(item.display_name || item.name || id).replace(/^models\//, ''),
          provider: 'gemini',
          group: 'Google',
        });
        continue;
      }

      if (this.def.id === 'openrouter') {
        if (NOT_CHAT_RE.test(id)) continue;
        const isFree = isOpenRouterFree(item, id);
        const contextLength =
          typeof item.context_length === 'number' ? item.context_length : undefined;
        models.push({
          id,
          name: String(item.name || id),
          provider: 'openrouter',
          group: id.includes('/') ? id.split('/')[0] : 'OpenRouter',
          isFree,
          contextLength,
        });
        continue;
      }

      // GitHub Models & NVIDIA NIM
      if (NOT_CHAT_RE.test(id)) continue;
      const name = String(item.friendly_name || item.name || id);
      models.push({
        id,
        name: name === id ? id : `${name} · ${id}`,
        provider: this.def.id,
        group: String(item.publisher || item.owned_by || (id.includes('/') ? id.split('/')[0] : this.def.shortName)),
      });
    }

    if (models.length === 0) return this.getDefaults();

    // Sort nicely: free/curated or alphabetical
    models.sort((a, b) => a.name.localeCompare(b.name));
    return models;
  }

  async chat(options: ChatCompletionOptions): Promise<ChatCompletionResult> {
    if (!this.apiKey) {
      throw new Error(
        `API key required for ${this.def.name}. Enter your key in the provider bar or set ${this.def.env.join(' / ')}.`,
      );
    }

    const started = Date.now();
    const endpoint = `${this.def.baseURL}/chat/completions`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'Accept-Encoding': 'identity',
      Authorization: `Bearer ${this.apiKey}`,
      ...(this.def.id === 'github'
        ? {
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
          }
        : {}),
      ...(this.def.extraHeaders || {}),
    };

    const callApi = async (useJsonMode: boolean) => {
      const payload: Record<string, unknown> = {
        model: options.model,
        messages: options.messages,
        temperature: options.temperature,
      };
      if (options.maxTokens) {
        payload.max_tokens = options.maxTokens;
      }
      if (useJsonMode) {
        payload.response_format = { type: 'json_object' };
      }

      return fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: options.signal,
      });
    };

    let res = await callApi(Boolean(options.jsonMode));

    // Some models (e.g. o1/o3 or certain OpenAI-compatible gateways) reject response_format or temperature
    if (!res.ok && res.status === 400 && options.jsonMode) {
      res = await callApi(false);
    }

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`${this.def.name} failed (${res.status}): ${errText.slice(0, 300)}`);
    }

    const rawBody = await res.text();
    let data: {
      choices?: { message?: { content?: string; reasoning_content?: string } }[];
    };
    try {
      data = JSON.parse(rawBody) as typeof data;
    } catch {
      throw new Error(
        `${this.def.name} returned non-JSON (${res.status} ${res.headers.get('content-type') || 'unknown'}): ${JSON.stringify(rawBody.slice(0, 120))}. Verify your API key / token and endpoint access.`,
      );
    }
    const msg = data.choices?.[0]?.message;
    const text = (msg?.content || msg?.reasoning_content || '').trim();
    return {
      text,
      latencyMs: Date.now() - started,
    };
  }
}
