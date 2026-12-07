import { Check, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import {
  QUESTIONS,
  computeScores,
  findNearestFigures,
  getArchetypeSummary,
} from '../../shared/compass';
import type { ModelEvalRun } from '../../shared/types';

interface TakeSurveyProps {
  staticMode?: boolean;
  onSubmitted: (run: ModelEvalRun, allRuns: ModelEvalRun[]) => void;
}

export function TakeSurvey({ staticMode, onSubmitted }: TakeSurveyProps) {
  const [name, setName] = useState('You');
  const [answers, setAnswers] = useState<(number | null)[]>(() => QUESTIONS.map(() => null));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const answeredCount = answers.filter((a) => a !== null).length;
  const allAnswered = answeredCount === QUESTIONS.length;

  const setAnswer = (index: number, rating: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = rating;
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!allAnswered) return;
    setSubmitting(true);
    setError(null);
    try {
      const ratings = answers as number[];
      if (staticMode) {
        const label = name.trim() || 'You';
        const scores = computeScores(ratings);
        const run: ModelEvalRun = {
          id: crypto.randomUUID(),
          provider: 'human',
          model: label,
          createdAt: new Date().toISOString(),
          config: {
            trials: 1,
            temperature: 0,
            mode: 'per-question',
            systemPrompt: 'Human self-assessment',
          },
          scores,
          archetype: getArchetypeSummary(scores),
          nearestFigures: findNearestFigures(scores, 3),
          questions: QUESTIONS.map((q, i) => ({
            questionId: q.id,
            meanRating: ratings[i],
            stdDev: 0,
            trials: [
              {
                trial: 1,
                rating: ratings[i],
                reasoning: 'Self-reported answer',
                rawText: String(ratings[i]),
                latencyMs: 0,
                parseMethod: 'json',
              },
            ],
          })),
          durationMs: 0,
          parseFailures: 0,
        };
        onSubmitted(run, [run]);
        return;
      }

      const res = await fetch('/api/results/human', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim() || 'You',
          ratings,
        }),
      });
      const data = (await res.json()) as {
        result?: ModelEvalRun;
        results?: ModelEvalRun[];
        error?: string;
      };
      if (!res.ok || !data.result || !data.results) {
        throw new Error(data.error || 'Failed to save your survey result.');
      }
      onSubmitted(data.result, data.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save survey.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="survey-container">
      <div className="survey-head">
        <div>
          <h2 className="section-title">Take the AI Compass Survey</h2>
          <p className="section-subtitle">
            Answer all 18 questions on a 1–6 scale to place yourself on the three compasses
            alongside evaluated AI models and public figures.
          </p>
        </div>

        <div className="survey-head-right">
          <div className="field">
            <label htmlFor="survey-name">Label on Compass</label>
            <input
              id="survey-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="You"
              style={{ width: 170 }}
            />
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setAnswers(QUESTIONS.map(() => null))}
            disabled={answeredCount === 0}
          >
            <RotateCcw size={13} />
            Reset
          </button>
        </div>
      </div>

      {/* Paradigm-style 18-segment progress bar */}
      <div className="survey-progress-bar" aria-label={`${answeredCount} of 18 answered`}>
        {answers.map((a, idx) => (
          <span key={idx} className={a !== null ? 'done' : undefined} />
        ))}
      </div>
      <div className="survey-count-line">
        {answeredCount} / {QUESTIONS.length} answered
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="survey-list">
        {QUESTIONS.map((q, idx) => {
          const val = answers[idx];
          return (
            <article key={q.id} className="survey-q-card">
              <div className="survey-q-meta">
                <span className="survey-q-num">Q{q.id}</span>
                <span className="survey-q-short">{q.shortTitle}</span>
              </div>
              <h3 className="survey-q-prompt">{q.prompt}</h3>

              <div className="survey-scale" role="radiogroup" aria-label={q.shortTitle}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={val === n}
                    className={`survey-scale-btn ${val === n ? 'selected' : ''}`}
                    onClick={() => setAnswer(idx, n)}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <div className="survey-scale-labels">
                <span>1 — {q.low}</span>
                <span style={{ textAlign: 'center' }}>3 — {q.mid}</span>
                <span style={{ textAlign: 'right' }}>6 — {q.high}</span>
              </div>
            </article>
          );
        })}
      </div>

      <div className="survey-footer">
        <button
          type="button"
          className="btn-primary"
          disabled={!allAnswered || submitting}
          onClick={handleSubmit}
        >
          <Check size={14} />
          {submitting
            ? 'Placing on Compass...'
            : allAnswered
              ? `Place "${name.trim() || 'You'}" on the Compass →`
              : `Answer ${QUESTIONS.length - answeredCount} more to place on Compass`}
        </button>
      </div>
    </div>
  );
}
