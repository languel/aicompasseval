import { ExternalLink, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { COMPASSES, QUESTIONS, getCompassResult, getModelCompany } from '../../shared/compass';
import type { ModelEvalRun } from '../../shared/types';
import { shortModelName } from '../palette';

interface ModelInspectorProps {
  run: ModelEvalRun | null;
  focusQuestionId?: number | null;
  color: string;
  onClose: () => void;
}

export function ModelInspector({
  run,
  focusQuestionId,
  color,
  onClose,
}: ModelInspectorProps) {
  const [showRawFor, setShowRawFor] = useState<number | null>(null);

  useEffect(() => {
    if (!run || !focusQuestionId) return;
    const el = document.getElementById(`inspector-q-${focusQuestionId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [run, focusQuestionId]);

  if (!run) return null;
  const company = getModelCompany(run.model, run.provider);

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
              {company ? (
                <img
                  src={company.logoUrl}
                  alt={company.name}
                  className="model-logo-md"
                  style={{ borderColor: color }}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <span className="swatch" style={{ width: 12, height: 12, background: run.provider === 'human' ? '#00ff00' : color }} />
              )}
              <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 400 }}>
                {shortModelName(run.model)}
              </h2>
              {company && (
                <a
                  href={company.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="company-link"
                >
                  {company.name}
                  <ExternalLink size={11} />
                </a>
              )}
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
              {run.archetype}
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--soft)', marginTop: 4 }}>
              {run.provider} · {run.config.mode} · {run.config.trials} trial(s) · T=
              {run.config.temperature} · {(run.durationMs / 1000).toFixed(1)}s
            </div>
          </div>
          <button type="button" className="btn-secondary" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div className="drawer-body">
          {/* 3-Compass summary strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 10,
              marginBottom: 16,
            }}
          >
            {COMPASSES.map((c) => {
              const res = getCompassResult(c, run.scores);
              return (
                <div
                  key={c.id}
                  style={{
                    border: '1px solid var(--line)',
                    padding: '10px 12px',
                    background: '#fafafa',
                  }}
                >
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--soft)' }}>
                    {c.name.toUpperCase()}
                  </div>
                  <div style={{ fontFamily: 'var(--serif)', fontSize: 16, marginTop: 2 }}>
                    {res.label}
                  </div>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--muted)', marginTop: 3 }}>
                    x={res.x}, y={res.y}
                  </div>
                </div>
              );
            })}
          </div>

          {run.nearestFigures.length > 0 && (
            <div
              style={{
                fontFamily: 'var(--mono)',
                fontSize: 11,
                padding: '8px 12px',
                border: '1px dotted var(--line)',
                marginBottom: 18,
              }}
            >
              <strong>Nearest Paradigm Figures:</strong>{' '}
              {run.nearestFigures.map((f) => `${f.name} (d=${f.distance})`).join(' · ')}
            </div>
          )}

          {/* 18 Questions */}
          {QUESTIONS.map((q, qi) => {
            const qr = run.questions[qi];
            const isHighlighted = focusQuestionId === q.id;
            return (
              <div
                key={q.id}
                id={`inspector-q-${q.id}`}
                className="q-detail-card"
                style={
                  isHighlighted
                    ? { background: '#f4fff4', padding: '14px 10px', margin: '0 -10px' }
                    : undefined
                }
              >
                <div className="q-detail-head">
                  <h4 className="q-detail-title">
                    {q.id}. {q.shortTitle}
                  </h4>
                  <span className="q-detail-rating">
                    {qr ? qr.meanRating : '—'} / 6
                    {qr && qr.stdDev > 0 ? ` ±${qr.stdDev}` : ''}
                  </span>
                </div>

                <p className="q-detail-prompt">{q.prompt}</p>
                <div style={{ fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--soft)' }}>
                  1: {q.low} · 3: {q.mid} · 6: {q.high}
                </div>

                {qr?.trials.map((t) => (
                  <div key={t.trial} style={{ marginTop: 8 }}>
                    {t.reasoning && (
                      <div className="q-detail-reasoning">
                        {qr.trials.length > 1 && (
                          <span style={{ fontFamily: 'var(--mono)', fontSize: 10.5, marginRight: 6 }}>
                            [T{t.trial}: {t.rating ?? '?'}]
                          </span>
                        )}
                        {t.reasoning}
                      </div>
                    )}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        fontFamily: 'var(--mono)',
                        fontSize: 10,
                        color: 'var(--soft)',
                        marginTop: 4,
                      }}
                    >
                      <span>parse: {t.parseMethod}</span>
                      <span>{(t.latencyMs / 1000).toFixed(2)}s</span>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ fontSize: 10, padding: 0 }}
                        onClick={() =>
                          setShowRawFor(showRawFor === q.id * 10 + t.trial ? null : q.id * 10 + t.trial)
                        }
                      >
                        {showRawFor === q.id * 10 + t.trial ? 'Hide raw' : 'Show raw'}
                      </button>
                    </div>
                    {showRawFor === q.id * 10 + t.trial && (
                      <pre className="q-raw-pre">{t.rawText}</pre>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
