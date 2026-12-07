import { ExternalLink, Eye, Trash2 } from 'lucide-react';
import { getModelCompany } from '../../shared/compass';
import type { ModelEvalRun } from '../../shared/types';
import { shortModelName } from '../palette';

interface ResultsTableProps {
  runs: ModelEvalRun[];
  colorById: Map<string, string>;
  hiddenIds: Set<string>;
  hoveredRunId: string | null;
  onToggleVisible: (id: string) => void;
  onHoverRun: (id: string | null) => void;
  onSelectRun: (run: ModelEvalRun) => void;
  onDeleteRun: (id: string) => void;
}

export function ResultsTable({
  runs,
  colorById,
  hiddenIds,
  hoveredRunId,
  onToggleVisible,
  onHoverRun,
  onSelectRun,
  onDeleteRun,
}: ResultsTableProps) {
  if (runs.length === 0) {
    return (
      <div className="empty-state">
        No models evaluated yet. Select one or more local Ollama models above and click{' '}
        <strong>Run Eval</strong> to plot them on the three Paradigm AI Compasses.
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th style={{ width: 34 }}>Plot</th>
            <th>Model</th>
            <th>Compass Archetype</th>
            <th className="num-cell" title="Transformation (0-100)">Transf.</th>
            <th className="num-cell" title="Benefit (0-100)">Benefit</th>
            <th className="num-cell" title="Pace (0-100)">Pace</th>
            <th className="num-cell" title="Hawkishness (0-100)">Hawk.</th>
            <th className="num-cell" title="Openness = 100 - Concentration (0-100)">Open</th>
            <th className="num-cell" title="Handover / Post-humanism (0-100)">Handover</th>
            <th>Nearest Public Figure</th>
            <th style={{ width: 92 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => {
            const visible = !hiddenIds.has(run.id);
            const color = run.provider === 'human' ? '#00ff00' : colorById.get(run.id) || '#00c800';
            const nearest = run.nearestFigures[0];
            const isHovered = hoveredRunId === run.id;
            const company = getModelCompany(run.model, run.provider);

            return (
              <tr
                key={run.id}
                style={{
                  opacity: visible ? 1 : 0.45,
                  background: isHovered ? '#f4fff4' : undefined,
                }}
                onMouseEnter={() => onHoverRun(run.id)}
                onMouseLeave={() => onHoverRun(null)}
              >
                <td>
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={() => onToggleVisible(run.id)}
                    aria-label={`Toggle ${run.model} on plots`}
                  />
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {company ? (
                      <img
                        src={company.logoUrl}
                        alt={company.name}
                        className="model-logo-sm"
                        style={{ borderColor: color }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <span className="swatch" style={{ background: color }} />
                    )}
                    <div>
                      <div style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span>{shortModelName(run.model)}</span>
                        {company && (
                          <a
                            href={company.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="company-link"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {company.name}
                            <ExternalLink size={10} />
                          </a>
                        )}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--soft)' }}>
                        {run.provider === 'human' ? 'Human self-test' : `${run.provider} · ${run.config.trials}× · T=${run.config.temperature}`}
                        {run.parseFailures > 0 && (
                          <>
                            {' '}
                            <span className="badge-warn">{run.parseFailures} unparsed</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="archetype-pill">{run.archetype}</td>
                <td className="num-cell">{run.scores.transformation}</td>
                <td className="num-cell">{run.scores.benefit}</td>
                <td className="num-cell">{run.scores.pace}</td>
                <td className="num-cell">{run.scores.hawkishness}</td>
                <td className="num-cell">{100 - run.scores.concentration}</td>
                <td className="num-cell">{run.scores.handover}</td>
                <td>
                  {nearest ? (
                    <span>
                      {nearest.name}{' '}
                      <span style={{ color: 'var(--soft)', fontSize: 10.5 }}>
                        (d={nearest.distance})
                      </span>
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      type="button"
                      className="btn-ghost"
                      title="Inspect all 18 answers & reasoning"
                      onClick={() => onSelectRun(run)}
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      title="Delete run"
                      onClick={() => onDeleteRun(run.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
