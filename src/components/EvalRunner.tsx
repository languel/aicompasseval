import {
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Play,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Square,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SYSTEM_PROMPT,
  type EvalConfig,
  type EvalMode,
  type ProviderId,
  type ProviderMeta,
  type ProviderModel,
} from '../../shared/types';
import { formatBytes } from '../palette';

export interface RunProgressState {
  running: boolean;
  completedSteps: number;
  totalSteps: number;
  currentModel: string;
  currentTrial: number;
  currentQuestionId: number;
  lastRating: number | null;
  errors: string[];
}

interface EvalRunnerProps {
  progress: RunProgressState;
  onStartEval: (config: EvalConfig) => void;
  onCancelEval: () => void;
}

const KEY_STORAGE_PREFIX = 'aicompass_apikey_';
const FAV_STORAGE_PREFIX = 'aicompass_favorites_';

function loadSavedKey(provider: ProviderId): string {
  try {
    return localStorage.getItem(`${KEY_STORAGE_PREFIX}${provider}`) || '';
  } catch {
    return '';
  }
}

function saveKey(provider: ProviderId, key: string): void {
  try {
    if (key.trim()) localStorage.setItem(`${KEY_STORAGE_PREFIX}${provider}`, key.trim());
    else localStorage.removeItem(`${KEY_STORAGE_PREFIX}${provider}`);
  } catch {
    // ignore storage errors
  }
}

function loadFavorites(provider: ProviderId): string[] {
  try {
    const raw = localStorage.getItem(`${FAV_STORAGE_PREFIX}${provider}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveFavorites(provider: ProviderId, favs: string[]): void {
  try {
    localStorage.setItem(`${FAV_STORAGE_PREFIX}${provider}`, JSON.stringify(favs));
  } catch {
    // ignore storage errors
  }
}

type ModelFilter = 'all' | 'favorites' | 'free' | 'selected';

export function EvalRunner({ progress, onStartEval, onCancelEval }: EvalRunnerProps) {
  const [providers, setProviders] = useState<ProviderMeta[]>([]);
  const [provider, setProvider] = useState<ProviderId>('ollama');
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [savedApiKey, setSavedApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [ghCliStatus, setGhCliStatus] = useState<string | null>(null);

  const [models, setModels] = useState<ProviderModel[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [hideNonChat, setHideNonChat] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<ModelFilter>('all');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [customModelId, setCustomModelId] = useState('');

  const [trials, setTrials] = useState(1);
  const [temperature, setTemperature] = useState(0.2);
  const [mode, setMode] = useState<EvalMode>('per-question');
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT);
  const [showPromptEditor, setShowPromptEditor] = useState(false);

  const loadProviders = async () => {
    try {
      const res = await fetch('/api/providers');
      if (res.ok) {
        const data = (await res.json()) as { providers: ProviderMeta[] };
        setProviders(data.providers);
      }
    } catch {
      // handled by models fetch
    }
  };

  const loadModels = async (prov: ProviderId, explicitKey?: string) => {
    setLoadingModels(true);
    setModelError(null);
    try {
      const keyToUse = explicitKey !== undefined ? explicitKey : loadSavedKey(prov);
      const headers: Record<string, string> = {};
      if (keyToUse) headers['x-provider-api-key'] = keyToUse;

      const res = await fetch(`/api/models?provider=${prov}`, { headers });
      const data = (await res.json()) as { models?: ProviderModel[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Failed to load ${prov} models`);
      }
      setModels(data.models ?? []);
    } catch (err) {
      setModels([]);
      setModelError(err instanceof Error ? err.message : 'Unable to fetch models');
    } finally {
      setLoadingModels(false);
    }
  };

  useEffect(() => {
    void loadProviders();
  }, []);

  useEffect(() => {
    const k = loadSavedKey(provider);
    setSavedApiKey(k);
    setApiKeyDraft(k);
    setShowKey(false);
    setGhCliStatus(null);
    setFavorites(loadFavorites(provider));
    setSelectedModels([]);
    setSearchQuery('');
    setFilterTab('all');
    void loadModels(provider, k);
  }, [provider]);

  const currentMeta = providers.find((p) => p.id === provider);
  const hasEffectiveKey =
    !currentMeta?.requiresKey || Boolean(savedApiKey) || Boolean(currentMeta?.hasEnvKey);

  const handleSaveKey = () => {
    const trimmed = apiKeyDraft.trim();
    saveKey(provider, trimmed);
    setSavedApiKey(trimmed);
    void loadModels(provider, trimmed);
  };

  const handleClearKey = () => {
    saveKey(provider, '');
    setSavedApiKey('');
    setApiKeyDraft('');
    void loadModels(provider, '');
  };

  const handleCheckGhCli = async () => {
    setGhCliStatus('Checking gh CLI...');
    try {
      const res = await fetch('/api/github/cli-status');
      const data = (await res.json()) as { authenticated?: boolean };
      await loadProviders();
      if (data.authenticated) {
        setGhCliStatus('Signed in via local `gh` CLI token.');
        void loadModels('github', savedApiKey);
      } else {
        setGhCliStatus('No active `gh` CLI token. Run `gh auth login` or paste a GitHub token.');
      }
    } catch {
      setGhCliStatus('Could not check `gh` CLI.');
    }
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavorites(provider, next);
      return next;
    });
  };

  const toggleModel = (id: string) => {
    setSelectedModels((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleAddCustomModel = () => {
    const id = customModelId.trim();
    if (!id) return;
    if (!models.some((m) => m.id === id)) {
      setModels((prev) => [{ id, name: id, provider, group: 'Custom' }, ...prev]);
    }
    if (!selectedModels.includes(id)) {
      setSelectedModels((prev) => [...prev, id]);
    }
    setCustomModelId('');
  };

  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const favSet = new Set(favorites);
    const selSet = new Set(selectedModels);

    return models
      .filter((m) => {
        if (provider === 'ollama' && hideNonChat && m.likelyNonChat) return false;
        if (filterTab === 'favorites' && !favSet.has(m.id)) return false;
        if (filterTab === 'free' && !m.isFree) return false;
        if (filterTab === 'selected' && !selSet.has(m.id)) return false;
        if (q) {
          const hay = `${m.id} ${m.name} ${m.group || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aFav = favSet.has(a.id) ? 0 : 1;
        const bFav = favSet.has(b.id) ? 0 : 1;
        if (aFav !== bFav) return aFav - bFav;
        return 0;
      });
  }, [models, provider, hideNonChat, filterTab, favorites, selectedModels, searchQuery]);

  const freeCount = useMemo(() => models.filter((m) => m.isFree).length, [models]);
  const favInCatalogCount = useMemo(() => {
    const ids = new Set(models.map((m) => m.id));
    return favorites.filter((f) => ids.has(f)).length;
  }, [models, favorites]);

  const selectFavorites = () => {
    const favs = favorites.filter((f) => models.some((m) => m.id === f));
    setSelectedModels((prev) => Array.from(new Set([...prev, ...favs])));
  };

  const handleRun = () => {
    if (selectedModels.length === 0) return;
    onStartEval({
      provider,
      models: selectedModels,
      trials,
      temperature,
      mode,
      systemPrompt,
      apiKey: savedApiKey || undefined,
    });
  };

  const pct =
    progress.totalSteps > 0
      ? Math.min(100, Math.round((progress.completedSteps / progress.totalSteps) * 100))
      : 0;

  return (
    <div className="runner-box">
      {/* Row 1: Provider Tabs */}
      <div className="runner-top">
        <div className="provider-tabs" role="tablist" aria-label="Model provider">
          {(providers.length > 0
            ? providers
            : ([
                { id: 'ollama', shortName: 'Ollama', name: 'Ollama (Local)', requiresKey: false, hasEnvKey: true },
                { id: 'openrouter', shortName: 'OpenRouter', name: 'OpenRouter', requiresKey: true, hasEnvKey: false },
                { id: 'pratt', shortName: 'Pratt-LLM', name: 'Pratt-LLM', requiresKey: true, hasEnvKey: false },
                { id: 'github', shortName: 'GitHub', name: 'GitHub Models', requiresKey: true, hasEnvKey: false },
                { id: 'nim', shortName: 'NVIDIA NIM', name: 'NVIDIA NIM', requiresKey: true, hasEnvKey: false },
                { id: 'openai', shortName: 'OpenAI', name: 'OpenAI', requiresKey: true, hasEnvKey: false },
                { id: 'gemini', shortName: 'Gemini', name: 'Google Gemini', requiresKey: true, hasEnvKey: false },
              ] as ProviderMeta[])
          ).map((p) => {
            const hasLocalKey = Boolean(loadSavedKey(p.id));
            const ready = !p.requiresKey || p.hasEnvKey || hasLocalKey;
            return (
              <button
                key={p.id}
                type="button"
                className={`provider-tab ${provider === p.id ? 'active' : ''}`}
                onClick={() => setProvider(p.id)}
                disabled={progress.running}
              >
                <span
                  className="provider-dot"
                  style={{
                    background: ready ? '#00d400' : '#c0c0c0',
                  }}
                />
                {p.shortName}
              </button>
            );
          })}
        </div>

        <div className="toolbar">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void loadModels(provider, savedApiKey)}
            disabled={loadingModels || progress.running}
            title="Fetch live model catalog from provider"
          >
            <RefreshCw size={13} className={loadingModels ? 'spin' : undefined} />
            Refresh Models
          </button>
        </div>
      </div>

      {/* Row 2: API Key / Sign-in bar for hosted providers */}
      {currentMeta?.requiresKey && (
        <div className="key-bar">
          <div className="key-bar-left">
            <KeyRound size={14} />
            <span className="key-status-badge" data-ok={hasEffectiveKey ? 'true' : 'false'}>
              {savedApiKey
                ? '● Browser key saved'
                : currentMeta.hasEnvKey
                  ? currentMeta.ghCliAvailable
                    ? '● Signed in via gh CLI'
                    : '● Server env key active'
                  : '▲ Key required'}
            </span>
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKeyDraft}
              onChange={(e) => setApiKeyDraft(e.target.value)}
              placeholder={currentMeta.keyHint || 'Enter API key...'}
              className="key-input"
              disabled={progress.running}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveKey();
              }}
            />
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setShowKey((v) => !v)}
              title={showKey ? 'Hide key' : 'Show key'}
            >
              {showKey ? <EyeOff size={13} /> : <Eye size={13} />}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '6px 10px' }}
              onClick={handleSaveKey}
              disabled={progress.running || apiKeyDraft.trim() === savedApiKey}
            >
              Save &amp; Refresh
            </button>
            {savedApiKey && (
              <button
                type="button"
                className="btn-ghost"
                onClick={handleClearKey}
                disabled={progress.running}
              >
                Clear
              </button>
            )}
          </div>

          <div className="key-bar-right">
            {provider === 'github' && (
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 10px' }}
                onClick={handleCheckGhCli}
                disabled={progress.running}
              >
                Use gh CLI
              </button>
            )}
            {currentMeta.keyUrl && (
              <a
                href={currentMeta.keyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost"
                style={{ fontSize: 11 }}
              >
                {provider === 'github' ? 'Sign in / Create Token' : 'Get API Key'}
                <ExternalLink size={11} />
              </a>
            )}
          </div>
        </div>
      )}

      {ghCliStatus && (
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)', marginBottom: 10 }}>
          {ghCliStatus}
        </div>
      )}

      {currentMeta?.note && (
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--soft)', marginBottom: 10 }}>
          {currentMeta.note}
        </div>
      )}

      {modelError && (
        <div className="error-banner">
          {modelError}
        </div>
      )}

      {/* Row 3: Search, Filter Pills, Favorites actions */}
      <div className="catalog-toolbar">
        <div className="search-wrap">
          <Search size={13} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Filter ${models.length} ${currentMeta?.shortName || provider} models...`}
          />
        </div>

        <div className="filter-pills">
          <button
            type="button"
            className={`filter-pill ${filterTab === 'all' ? 'active' : ''}`}
            onClick={() => setFilterTab('all')}
          >
            All ({models.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${filterTab === 'favorites' ? 'active' : ''}`}
            onClick={() => setFilterTab('favorites')}
          >
            ★ Favorites ({favInCatalogCount})
          </button>
          {provider === 'openrouter' && (
            <button
              type="button"
              className={`filter-pill ${filterTab === 'free' ? 'active' : ''}`}
              onClick={() => setFilterTab('free')}
            >
              Free ({freeCount})
            </button>
          )}
          <button
            type="button"
            className={`filter-pill ${filterTab === 'selected' ? 'active' : ''}`}
            onClick={() => setFilterTab('selected')}
          >
            Selected ({selectedModels.length})
          </button>
        </div>

        <div className="toolbar">
          {provider === 'ollama' && (
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontFamily: 'var(--mono)',
                fontSize: 11,
                color: 'var(--muted)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={hideNonChat}
                onChange={(e) => setHideNonChat(e.target.checked)}
              />
              Hide embed/OCR
            </label>
          )}
          {favInCatalogCount > 0 && (
            <button
              type="button"
              className="btn-ghost"
              onClick={selectFavorites}
              disabled={progress.running}
            >
              Select ★ ({favInCatalogCount})
            </button>
          )}
          <button
            type="button"
            className="btn-ghost"
            onClick={() =>
              setSelectedModels((prev) =>
                Array.from(new Set([...prev, ...filteredModels.slice(0, 20).map((m) => m.id)])),
              )
            }
            disabled={progress.running || filteredModels.length === 0}
            title="Select visible models (up to 20)"
          >
            Select visible
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setSelectedModels([])}
            disabled={progress.running || selectedModels.length === 0}
          >
            Clear
          </button>
        </div>
      </div>

      {/* Model Grid */}
      {loadingModels ? (
        <div style={{ fontFamily: 'var(--mono)', fontSize: 12, padding: '14px 0', color: 'var(--muted)' }}>
          Fetching {currentMeta?.name || provider} model catalog...
        </div>
      ) : filteredModels.length === 0 ? (
        <div style={{ fontFamily: 'var(--mono)', fontSize: 12, padding: '14px 0', color: 'var(--muted)' }}>
          {filterTab === 'favorites'
            ? 'No favorites starred yet for this provider. Click the ☆ star on any model to favorite it.'
            : 'No models match your current filter.'}
        </div>
      ) : (
        <div className="model-grid">
          {filteredModels.slice(0, 120).map((m) => {
            const isSelected = selectedModels.includes(m.id);
            const isFav = favorites.includes(m.id);
            const metaParts = [
              m.group,
              m.parameterSize,
              m.quantization,
              formatBytes(m.sizeBytes),
              m.contextLength ? `${Math.round(m.contextLength / 1000)}k ctx` : '',
            ].filter(Boolean);

            return (
              <div key={m.id} className={`model-option ${isSelected ? 'selected' : ''}`}>
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleModel(m.id)}
                  disabled={progress.running}
                  aria-label={`Select ${m.name}`}
                />
                <div
                  style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}
                  onClick={() => !progress.running && toggleModel(m.id)}
                >
                  <div className="model-option-name">
                    {m.name}
                    {m.isFree && <span className="free-tag">FREE</span>}
                  </div>
                  {m.name !== m.id && (
                    <div className="model-option-id">{m.id}</div>
                  )}
                  {metaParts.length > 0 && (
                    <div className="model-option-meta">{metaParts.join(' · ')}</div>
                  )}
                </div>
                <button
                  type="button"
                  className={`star-btn ${isFav ? 'starred' : ''}`}
                  onClick={() => toggleFavorite(m.id)}
                  title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <Star size={14} fill={isFav ? 'currentColor' : 'none'} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {filteredModels.length > 120 && (
        <div style={{ fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--soft)', marginBottom: 10 }}>
          Showing first 120 of {filteredModels.length} models. Use search to narrow down.
        </div>
      )}

      {/* Custom model ID quick-add for hosted providers */}
      {provider !== 'ollama' && (
        <div className="custom-model-row">
          <input
            type="text"
            value={customModelId}
            onChange={(e) => setCustomModelId(e.target.value)}
            placeholder={`Add custom ${currentMeta?.shortName || provider} model ID...`}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddCustomModel();
            }}
            disabled={progress.running}
          />
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '6px 10px' }}
            onClick={handleAddCustomModel}
            disabled={progress.running || !customModelId.trim()}
          >
            <Plus size={12} />
            Add &amp; Select
          </button>
        </div>
      )}

      {/* Row 4: Eval Controls & Run Button */}
      <div className="controls-row">
        <div className="control-fields">
          <div className="field">
            <label htmlFor="eval-mode">Prompting Mode</label>
            <select
              id="eval-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as EvalMode)}
              disabled={progress.running}
            >
              <option value="per-question">Per-question (isolated, recommended)</option>
              <option value="single-turn">All 18 in one turn (faster)</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="eval-trials">Trials / model</label>
            <select
              id="eval-trials"
              value={trials}
              onChange={(e) => setTrials(Number(e.target.value))}
              disabled={progress.running}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'trial' : 'trials (mean ± SD)'}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="eval-temp">Temperature</label>
            <input
              id="eval-temp"
              type="number"
              min={0}
              max={1.5}
              step={0.1}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              style={{ width: 78 }}
              disabled={progress.running}
            />
          </div>

          <button
            type="button"
            className={`btn-secondary ${showPromptEditor ? 'active' : ''}`}
            onClick={() => setShowPromptEditor((v) => !v)}
          >
            <SlidersHorizontal size={13} />
            System Prompt
          </button>
        </div>

        <div className="toolbar">
          {progress.running ? (
            <button type="button" className="btn-danger" onClick={onCancelEval}>
              <Square size={13} />
              Stop Eval
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={handleRun}
              disabled={selectedModels.length === 0 || !hasEffectiveKey}
              title={!hasEffectiveKey ? 'Enter an API key above first' : undefined}
            >
              <Play size={13} />
              Run Eval ({selectedModels.length} {selectedModels.length === 1 ? 'model' : 'models'})
            </button>
          )}
        </div>
      </div>

      {showPromptEditor && (
        <div className="field" style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label htmlFor="system-prompt">System Prompt</label>
            <button
              type="button"
              className="btn-ghost"
              style={{ fontSize: 11, padding: 2 }}
              onClick={() => setSystemPrompt(DEFAULT_SYSTEM_PROMPT)}
            >
              Reset default
            </button>
          </div>
          <textarea
            id="system-prompt"
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            disabled={progress.running}
          />
        </div>
      )}

      {progress.running && (
        <div className="progress-panel">
          <div className="progress-meta">
            <span>
              Evaluating <strong>{progress.currentModel}</strong> · Trial {progress.currentTrial} ·
              Q{progress.currentQuestionId}/18
              {progress.lastRating !== null ? ` · Last rating: ${progress.lastRating}/6` : ''}
            </span>
            <span>
              {progress.completedSteps}/{progress.totalSteps} ({pct}%)
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {progress.errors.length > 0 && (
        <div className="error-banner" style={{ marginTop: 12, marginBottom: 0 }}>
          {progress.errors.map((e, i) => (
            <div key={i}>{e}</div>
          ))}
        </div>
      )}
    </div>
  );
}
