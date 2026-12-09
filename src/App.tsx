import { Download, ExternalLink, Image as ImageIcon, Moon, Sun, Trash2, Upload } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { COMPASSES, PUBLIC_FIGURES, QUESTIONS } from '../shared/compass';
import type { EvalConfig, EvalProgressEvent, ModelEvalRun } from '../shared/types';
import { CompassPlot } from './components/CompassPlot';
import { EvalRunner, type RunProgressState } from './components/EvalRunner';
import { FiguresView } from './components/FiguresView';
import { ModelInspector } from './components/ModelInspector';
import { QuestionMatrix } from './components/QuestionMatrix';
import { ResultsTable } from './components/ResultsTable';
import { TakeSurvey } from './components/TakeSurvey';
import { exportThreeCompasses } from './exportChart';
import { parseImportedFile } from './importExport';
import { getModelColor, shortModelName } from './palette';

const INITIAL_PROGRESS: RunProgressState = {
  running: false,
  completedSteps: 0,
  totalSteps: 0,
  currentModel: '',
  currentTrial: 1,
  currentQuestionId: 1,
  lastRating: null,
  errors: [],
};

const STATIC_RUNS_KEY = 'aicompass_static_runs_v1';

function loadStaticLocalRuns(): ModelEvalRun[] {
  try {
    const raw = localStorage.getItem(STATIC_RUNS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as ModelEvalRun[]) : [];
  } catch {
    return [];
  }
}

function saveStaticLocalRuns(runs: ModelEvalRun[]) {
  try {
    localStorage.setItem(STATIC_RUNS_KEY, JSON.stringify(runs));
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [runs, setRuns] = useState<ModelEvalRun[]>([]);
  const [staticMode, setStaticMode] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const [hoveredRunId, setHoveredRunId] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState<{ run: ModelEvalRun; questionId: number | null } | null>(
    null,
  );

  const [showPublicFigures, setShowPublicFigures] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [showSpread, setShowSpread] = useState(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('aicompass_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    try {
      localStorage.setItem('aicompass_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);
  const [activeTab, setActiveTab] = useState<'summary' | 'matrix'>('summary');
  const [pageView, setPageView] = useState<'eval' | 'figures' | 'survey'>(() => {
    if (window.location.hash.startsWith('#figures')) return 'figures';
    if (window.location.hash.startsWith('#survey')) return 'survey';
    return 'eval';
  });
  const [pinnedFigureKey, setPinnedFigureKey] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const compassGridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash.startsWith('#figures')) setPageView('figures');
      else if (window.location.hash.startsWith('#survey')) setPageView('survey');
      else setPageView('eval');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const switchPageView = (view: 'eval' | 'figures' | 'survey') => {
    setPageView(view);
    const hash = view === 'figures' ? '#figures' : view === 'survey' ? '#survey' : '#';
    window.history.replaceState(null, '', hash);
  };

  const [progress, setProgress] = useState<RunProgressState>(INITIAL_PROGRESS);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/results');
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const data = (await res.json()) as { results?: ModelEvalRun[] };
          if (!cancelled && Array.isArray(data.results)) {
            setRuns(data.results);
            setStaticMode(false);
            return;
          }
        }
      } catch {
        // fall back to static GitHub Pages mode
      }

      // Static mode (e.g. GitHub Pages): load bundled ./results.json + any localStorage runs
      if (!cancelled) setStaticMode(true);
      const localRuns = loadStaticLocalRuns();
      try {
        const res = await fetch('./results.json');
        if (res.ok) {
          const bundled = (await res.json()) as ModelEvalRun[];
          const seen = new Set(localRuns.map((r) => r.id));
          const merged = [...localRuns, ...(Array.isArray(bundled) ? bundled.filter((r) => !seen.has(r.id)) : [])];
          if (!cancelled) setRuns(merged);
          return;
        }
      } catch {
        // ignore
      }
      if (!cancelled) setRuns(localRuns);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const colorById = useMemo(() => {
    const map = new Map<string, string>();
    // Assign stable colors from oldest to newest so adding a new model doesn't reshuffle existing colors
    const reversed = [...runs].reverse();
    let modelIdx = 0;
    reversed.forEach((r) => {
      if (r.provider === 'human') {
        map.set(r.id, '#00ff00');
      } else {
        map.set(r.id, getModelColor(modelIdx++));
      }
    });
    return map;
  }, [runs]);

  const plottedModels = useMemo(
    () =>
      runs
        .filter((r) => !hiddenIds.has(r.id))
        .map((run) => ({ run, color: colorById.get(run.id) || '#00c800' })),
    [runs, hiddenIds, colorById],
  );

  const toggleVisible = (id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleStartEval = async (config: EvalConfig) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setProgress({
      ...INITIAL_PROGRESS,
      running: true,
      currentModel: config.models[0] || '',
      totalSteps: config.models.length * config.trials * QUESTIONS.length,
    });

    try {
      const res = await fetch('/api/eval/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const text = await res.text();
        throw new Error(text || `Eval failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() || '';

        for (const chunk of chunks) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          const evt = JSON.parse(jsonStr) as EvalProgressEvent;
          if (evt.type === 'run-start') {
            setProgress((p) => ({ ...p, totalSteps: evt.totalSteps }));
          } else if (evt.type === 'step-start') {
            setProgress((p) => ({
              ...p,
              currentModel: evt.model,
              currentTrial: evt.trial,
              currentQuestionId: evt.questionId,
              completedSteps: evt.completedSteps,
              totalSteps: evt.totalSteps,
            }));
          } else if (evt.type === 'step-done') {
            setProgress((p) => ({
              ...p,
              completedSteps: evt.completedSteps,
              totalSteps: evt.totalSteps,
              lastRating: evt.rating,
            }));
          } else if (evt.type === 'model-done') {
            setRuns((prev) => [evt.result, ...prev]);
          } else if (evt.type === 'model-error') {
            setProgress((p) => ({
              ...p,
              errors: [...p.errors, `${evt.model}: ${evt.error}`],
            }));
          } else if (evt.type === 'error') {
            setProgress((p) => ({
              ...p,
              errors: [...p.errors, evt.error],
            }));
          }
        }
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setProgress((p) => ({
          ...p,
          errors: [...p.errors, err instanceof Error ? err.message : String(err)],
        }));
      }
    } finally {
      setProgress((p) => ({ ...p, running: false }));
      abortRef.current = null;
    }
  };

  const handleCancelEval = () => {
    abortRef.current?.abort();
  };

  const handleDeleteRun = async (id: string) => {
    if (staticMode) {
      setRuns((prev) => {
        const next = prev.filter((r) => r.id !== id);
        saveStaticLocalRuns(next);
        return next;
      });
      if (inspecting?.run.id === id) setInspecting(null);
      return;
    }
    const res = await fetch(`/api/results/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const data = (await res.json()) as { results: ModelEvalRun[] };
      setRuns(data.results);
      if (inspecting?.run.id === id) setInspecting(null);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Delete all saved evaluation runs?')) return;
    if (staticMode) {
      setRuns([]);
      saveStaticLocalRuns([]);
      setInspecting(null);
      return;
    }
    const res = await fetch('/api/results', { method: 'DELETE' });
    if (res.ok) {
      setRuns([]);
      setInspecting(null);
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportNotice(null);
    try {
      const text = await file.text();
      const parsedRuns = parseImportedFile(file.name, text);
      if (staticMode) {
        setRuns((prev) => {
          const existingIds = new Set(prev.map((r) => r.id));
          const toAdd = parsedRuns.filter((r) => !existingIds.has(r.id));
          const next = [...toAdd, ...prev];
          saveStaticLocalRuns(next);
          setImportNotice(`Imported ${toAdd.length} run(s) from ${file.name}.`);
          return next;
        });
        setTimeout(() => setImportNotice(null), 5000);
        return;
      }
      const res = await fetch('/api/results/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ runs: parsedRuns }),
      });
      const data = (await res.json()) as {
        added?: number;
        results?: ModelEvalRun[];
        error?: string;
      };
      if (!res.ok || !data.results) {
        throw new Error(data.error || 'Import failed.');
      }
      setRuns(data.results);
      setImportNotice(`Imported ${data.added ?? parsedRuns.length} run(s) from ${file.name}.`);
      setTimeout(() => setImportNotice(null), 5000);
    } catch (err) {
      setImportNotice(
        `Import error: ${err instanceof Error ? err.message : 'Unable to parse file.'}`,
      );
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(runs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-compass-eval-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const headers = [
      'model',
      'provider',
      'createdAt',
      'archetype',
      'transformation',
      'benefit',
      'pace',
      'hawkishness',
      'openness',
      'handover',
      ...QUESTIONS.map((q) => `Q${q.id}`),
    ];
    const rows = runs.map((r) => [
      `"${r.model.replace(/"/g, '""')}"`,
      r.provider,
      r.createdAt,
      `"${r.archetype}"`,
      r.scores.transformation,
      r.scores.benefit,
      r.scores.pace,
      r.scores.hawkishness,
      100 - r.scores.concentration,
      r.scores.handover,
      ...r.questions.map((q) => q.meanRating),
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-compass-eval-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-shell">
      <header className="site-header">
        <div className="brand-group">
          <h1 className="brand-title">AI Compass · Model Eval</h1>
          <a
            href="https://www.paradigm.xyz/research/compass/"
            target="_blank"
            rel="noopener noreferrer"
            className="brand-tag"
            title="Open original Paradigm AI Compass"
          >
            Paradigm 18-Q Reproduction
            <ExternalLink size={10} />
          </a>
          <nav className="page-nav" aria-label="Primary view">
            <button
              type="button"
              className={`page-nav-btn ${pageView === 'eval' ? 'active' : ''}`}
              onClick={() => switchPageView('eval')}
            >
              Compasses &amp; Eval
            </button>
            <button
              type="button"
              className={`page-nav-btn ${pageView === 'figures' ? 'active' : ''}`}
              onClick={() => switchPageView('figures')}
            >
              Figures &amp; Models
            </button>
            <button
              type="button"
              className={`page-nav-btn ${pageView === 'survey' ? 'active' : ''}`}
              onClick={() => switchPageView('survey')}
            >
              Take Survey
            </button>
          </nav>
        </div>

        <div className="header-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv,application/json,text/csv"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={13} />
            Import JSON / CSV
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleExportCsv}
            disabled={runs.length === 0}
          >
            <Download size={13} />
            Export CSV
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleExportJson}
            disabled={runs.length === 0}
          >
            <Download size={13} />
            Export JSON
          </button>
          {runs.length > 0 && (
            <button type="button" className="btn-ghost" onClick={handleClearAll}>
              <Trash2 size={13} />
              Clear all
            </button>
          )}
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={() => setDarkMode((v) => !v)}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      {importNotice && (
        <div
          className={importNotice.startsWith('Import error:') ? 'error-banner' : 'import-banner'}
          style={{ marginTop: 14, marginBottom: 0 }}
        >
          {importNotice}
        </div>
      )}

      <main>
        {pageView === 'survey' ? (
          <section className="section">
            <TakeSurvey
              staticMode={staticMode}
              onSubmitted={(run, allRuns) => {
                if (staticMode) {
                  setRuns((prev) => {
                    const next = [run, ...prev];
                    saveStaticLocalRuns(next);
                    return next;
                  });
                } else {
                  setRuns(allRuns);
                }
                setPinnedFigureKey(`model:${run.id}`);
                switchPageView('figures');
              }}
            />
          </section>
        ) : pageView === 'figures' ? (
          <section className="section">
            <FiguresView
              runs={runs}
              colorById={colorById}
              initialPinnedKey={pinnedFigureKey}
              onInspectRun={(run) => setInspecting({ run, questionId: null })}
            />
          </section>
        ) : (
          <>
        {/* Section 1: Three 2x2 Compass Plots */}
        <section className="section">
          <div className="section-header">
            <div>
              <h2 className="section-title">Three Compasses</h2>
              <p className="section-subtitle">
                18 questions scored 1–6 → 6 dimensions (0–100) mapped onto Paradigm&apos;s Prediction,
                Policy, and Power planes. Click any marker to inspect reasoning.
              </p>
            </div>

            <div className="toolbar">
              <button
                type="button"
                className={`toggle-chip ${showPublicFigures ? 'active' : ''}`}
                onClick={() => setShowPublicFigures((v) => !v)}
              >
                <span className="dot" />
                Public Figures ({PUBLIC_FIGURES.length})
              </button>
              <button
                type="button"
                className={`toggle-chip ${showLabels ? 'active' : ''}`}
                onClick={() => setShowLabels((v) => !v)}
              >
                <span className="dot" />
                Labels
              </button>
              <button
                type="button"
                className={`toggle-chip ${showSpread ? 'active' : ''}`}
                onClick={() => setShowSpread((v) => !v)}
              >
                <span className="dot" />
                Trial Spread
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 10px', fontSize: 11 }}
                onClick={() => {
                  if (!compassGridRef.current) return;
                  void exportThreeCompasses(
                    compassGridRef.current,
                    plottedModels.map((m) => ({ model: m.run.model, color: m.color })),
                    'png',
                  );
                }}
                title="Download all three compasses as high-res PNG"
              >
                <ImageIcon size={12} />
                PNG
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 10px', fontSize: 11 }}
                onClick={() => {
                  if (!compassGridRef.current) return;
                  void exportThreeCompasses(
                    compassGridRef.current,
                    plottedModels.map((m) => ({ model: m.run.model, color: m.color })),
                    'svg',
                  );
                }}
                title="Download all three compasses as vector SVG"
              >
                <Download size={12} />
                SVG
              </button>
            </div>
          </div>

          <div className="compass-grid" ref={compassGridRef}>
            {COMPASSES.map((compass) => (
              <CompassPlot
                key={compass.id}
                compass={compass}
                models={plottedModels}
                showPublicFigures={showPublicFigures}
                showLabels={showLabels}
                showSpread={showSpread}
                hoveredRunId={hoveredRunId}
                onHoverRun={setHoveredRunId}
                onSelectRun={(run) => setInspecting({ run, questionId: null })}
              />
            ))}
          </div>

          {runs.length > 0 && (
            <div className="legend-bar">
              {runs.map((run) => {
                const isHidden = hiddenIds.has(run.id);
                const isHovered = hoveredRunId === run.id;
                return (
                  <button
                    key={run.id}
                    type="button"
                    className={`legend-item ${isHidden ? 'hidden-model' : ''} ${
                      isHovered ? 'hovered' : ''
                    }`}
                    onMouseEnter={() => setHoveredRunId(run.id)}
                    onMouseLeave={() => setHoveredRunId(null)}
                    onClick={() => toggleVisible(run.id)}
                    title="Click to toggle visibility on charts"
                  >
                    <span
                      className="swatch"
                      style={{ background: colorById.get(run.id) || '#00c800' }}
                    />
                    <span>{shortModelName(run.model)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 2: Model Runner (only when local eval backend is running) */}
        {staticMode ? (
          <section className="section">
            <div className="runner-box">
              <h2 className="section-title" style={{ marginBottom: 6 }}>
                Run Live Evaluations Locally
              </h2>
              <p className="section-subtitle" style={{ margin: 0, lineHeight: 1.6 }}>
                This GitHub Pages site displays the published evaluation dataset and supports{' '}
                <strong>Figures &amp; Models</strong>, <strong>Take Survey</strong>,{' '}
                <strong>Import / Export JSON &amp; CSV</strong>, and <strong>PNG / SVG export</strong>{' '}
                directly in your browser. To run new live evaluations against local Ollama or
                OpenRouter / Pratt-LLM / NVIDIA NIM / OpenAI / Gemini / GitHub Models, clone{' '}
                <a
                  href="https://github.com/languel/aicompasseval"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: 'underline' }}
                >
                  github.com/languel/aicompasseval
                </a>{' '}
                and run <code>npm install &amp;&amp; npm run dev</code>.
              </p>
            </div>
          </section>
        ) : (
          <section className="section">
            <div className="section-header">
              <div>
                <h2 className="section-title">Run Evaluation</h2>
                <p className="section-subtitle">
                  Select local Ollama models (or configure OpenRouter / Pratt-LLM / NIM / OpenAI /
                  Gemini / GitHub Models) to answer all 18 questions. Results auto-save to{' '}
                  <code>data/results.json</code>.
                </p>
              </div>
            </div>

            <EvalRunner
              progress={progress}
              onStartEval={handleStartEval}
              onCancelEval={handleCancelEval}
            />
          </section>
        )}

        {/* Section 3: Results Table & Question Matrix */}
        <section className="section">
          <div className="section-header">
            <div>
              <h2 className="section-title">Evaluated Models ({runs.length})</h2>
              <p className="section-subtitle">
                Compare 6-dimension scores, nearest public figures, and per-question ratings.
              </p>
            </div>

            <div className="view-tabs">
              <button
                type="button"
                className={`view-tab ${activeTab === 'summary' ? 'active' : ''}`}
                onClick={() => setActiveTab('summary')}
              >
                Compass Summary
              </button>
              <button
                type="button"
                className={`view-tab ${activeTab === 'matrix' ? 'active' : ''}`}
                onClick={() => setActiveTab('matrix')}
              >
                18-Question Matrix
              </button>
            </div>
          </div>

          {activeTab === 'summary' ? (
            <ResultsTable
              runs={runs}
              colorById={colorById}
              hiddenIds={hiddenIds}
              hoveredRunId={hoveredRunId}
              onToggleVisible={toggleVisible}
              onHoverRun={setHoveredRunId}
              onSelectRun={(run) => setInspecting({ run, questionId: null })}
              onDeleteRun={handleDeleteRun}
            />
          ) : (
            <QuestionMatrix
              runs={runs.filter((r) => !hiddenIds.has(r.id))}
              colorById={colorById}
              onSelectRunQuestion={(run, questionId) => setInspecting({ run, questionId })}
            />
          )}
        </section>
          </>
        )}
      </main>

      <footer className="site-footer">
        <p>
          <strong>Acknowledgements:</strong> This evaluation lab reproduces the 18-question
          questionnaire, three-compass scoring framework (Prediction, Policy, Power), and public
          figures reference dataset &amp; portraits from{' '}
          <a
            href="https://www.paradigm.xyz/research/compass/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Paradigm&apos;s AI Compass
          </a>
          . Public figure positions are inferred from public statements by Paradigm; AI model
          positions are measured live via local Ollama and OpenAI-compatible model gateways.
        </p>
      </footer>

      <ModelInspector
        run={inspecting?.run ?? null}
        focusQuestionId={inspecting?.questionId ?? null}
        color={inspecting ? colorById.get(inspecting.run.id) || '#00c800' : '#00c800'}
        onClose={() => setInspecting(null)}
      />
    </div>
  );
}
