import { QUESTIONS } from '../../shared/compass';
import type { ModelEvalRun } from '../../shared/types';
import { shortModelName } from '../palette';

interface QuestionMatrixProps {
  runs: ModelEvalRun[];
  colorById: Map<string, string>;
  onSelectRunQuestion: (run: ModelEvalRun, questionId: number) => void;
}

function ratingBg(rating: number): string {
  // Subtle diverging tint from warm-low (1) to Paradigm green-high (6)
  const t = Math.max(0, Math.min(1, (rating - 1) / 5));
  if (t < 0.5) {
    const a = (0.5 - t) * 0.28;
    return `rgba(220, 38, 38, ${a.toFixed(3)})`;
  }
  const a = (t - 0.5) * 0.42;
  return `rgba(0, 220, 0, ${a.toFixed(3)})`;
}

export function QuestionMatrix({
  runs,
  colorById,
  onSelectRunQuestion,
}: QuestionMatrixProps) {
  if (runs.length === 0) {
    return (
      <div className="empty-state">
        Evaluate at least one model to compare question-by-question responses.
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th style={{ width: 42 }}>#</th>
            <th style={{ minWidth: 260 }}>Question</th>
            <th>Scale (1 → 6)</th>
            {runs.map((run) => (
              <th key={run.id} style={{ textAlign: 'center', minWidth: 96 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <span
                    className="swatch"
                    style={{
                      width: 8,
                      height: 8,
                      background: colorById.get(run.id) || '#00c800',
                    }}
                  />
                  {shortModelName(run.model).slice(0, 14)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {QUESTIONS.map((q, qi) => (
            <tr key={q.id}>
              <td style={{ color: 'var(--soft)' }}>Q{q.id}</td>
              <td>
                <div style={{ fontFamily: 'var(--serif)', fontSize: 14 }}>{q.shortTitle}</div>
                <div style={{ fontSize: 10, color: 'var(--soft)' }}>
                  {q.dimension}
                  {q.reversed ? ' (reversed)' : ''}
                </div>
              </td>
              <td style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                {q.low} ↔ {q.high}
              </td>
              {runs.map((run) => {
                const qr = run.questions[qi];
                const rating = qr?.meanRating ?? 3.5;
                const display = Number.isInteger(rating) ? String(rating) : rating.toFixed(1);
                return (
                  <td key={run.id} style={{ textAlign: 'center' }}>
                    <button
                      type="button"
                      className="rating-cell"
                      style={{ background: ratingBg(rating) }}
                      title={`Click to inspect ${run.model} on Q${q.id}`}
                      onClick={() => onSelectRunQuestion(run, q.id)}
                    >
                      {display}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
