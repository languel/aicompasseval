import { useState } from 'react';
import {
  PUBLIC_FIGURES,
  getCompassResult,
  type CompassSpec,
  type DimensionScores,
} from '../../shared/compass';
import type { ModelEvalRun } from '../../shared/types';
import { shortModelName } from '../palette';

export interface PlottedModel {
  run: ModelEvalRun;
  color: string;
}

interface CompassPlotProps {
  compass: CompassSpec;
  models: PlottedModel[];
  showPublicFigures: boolean;
  showLabels: boolean;
  showSpread: boolean;
  hoveredRunId: string | null;
  onHoverRun: (id: string | null) => void;
  onSelectRun: (run: ModelEvalRun) => void;
}

const VIEW = 360;
const PAD = 38;
const INNER = VIEW - PAD * 2;
const INSET = 14;
const PLOT_SPAN = INNER - INSET * 2;

function toSvgX(val0to100: number): number {
  return PAD + INSET + (Math.max(0, Math.min(100, val0to100)) / 100) * PLOT_SPAN;
}

function toSvgY(val0to100: number): number {
  return PAD + INSET + ((100 - Math.max(0, Math.min(100, val0to100))) / 100) * PLOT_SPAN;
}

function getSpreadXY(compass: CompassSpec, stdDev?: DimensionScores): { dx: number; dy: number } {
  if (!stdDev) return { dx: 0, dy: 0 };
  if (compass.id === 'outlook') {
    return { dx: stdDev.transformation, dy: stdDev.benefit };
  }
  if (compass.id === 'policy') {
    return { dx: stdDev.pace, dy: stdDev.hawkishness };
  }
  return { dx: stdDev.concentration, dy: stdDev.handover };
}

export function CompassPlot({
  compass,
  models,
  showPublicFigures,
  showLabels,
  showSpread,
  hoveredRunId,
  onHoverRun,
  onSelectRun,
}: CompassPlotProps) {
  const [tooltip, setTooltip] = useState<{
    xPct: number;
    yPct: number;
    title: string;
    subtitle: string;
  } | null>(null);

  const gridTicks = [20, 40, 60, 80];

  return (
    <div className="compass-card">
      <div className="compass-card-head">
        <h3 className="compass-card-title">{compass.name}</h3>
        <span className="compass-card-sub">{compass.subtitle}</span>
      </div>

      <div className="compass-svg-wrap" onMouseLeave={() => setTooltip(null)}>
        <svg className="compass-svg" viewBox={`0 0 ${VIEW} ${VIEW}`} role="img" aria-label={`${compass.name} compass`}>
          {/* Outer frame */}
          <rect
            x={PAD}
            y={PAD}
            width={INNER}
            height={INNER}
            fill="var(--sheet)"
            stroke="var(--ink)"
            strokeWidth={1.1}
          />

          {/* Subtle 20% gridlines */}
          {gridTicks.map((t) => (
            <g key={t}>
              <line
                x1={toSvgX(t)}
                y1={PAD}
                x2={toSvgX(t)}
                y2={PAD + INNER}
                stroke="var(--line-soft)"
                strokeWidth={0.75}
              />
              <line
                x1={PAD}
                y1={toSvgY(t)}
                x2={PAD + INNER}
                y2={toSvgY(t)}
                stroke="var(--line-soft)"
                strokeWidth={0.75}
              />
            </g>
          ))}

          {/* Center 50/50 crosshairs */}
          <line
            x1={toSvgX(50)}
            y1={PAD}
            x2={toSvgX(50)}
            y2={PAD + INNER}
            stroke="var(--line)"
            strokeWidth={0.95}
            strokeDasharray="3 3"
          />
          <line
            x1={PAD}
            y1={toSvgY(50)}
            x2={PAD + INNER}
            y2={toSvgY(50)}
            stroke="var(--line)"
            strokeWidth={0.95}
            strokeDasharray="3 3"
          />

          {/* Quadrant labels */}
          <text
            x={PAD + 8}
            y={PAD + 16}
            fontSize="10"
            fontFamily="var(--mono)"
            fill="var(--soft)"
          >
            {compass.quadrants[0]}
          </text>
          <text
            x={PAD + INNER - 8}
            y={PAD + 16}
            textAnchor="end"
            fontSize="10"
            fontFamily="var(--mono)"
            fill="var(--soft)"
          >
            {compass.quadrants[1]}
          </text>
          <text
            x={PAD + 8}
            y={PAD + INNER - 8}
            fontSize="10"
            fontFamily="var(--mono)"
            fill="var(--soft)"
          >
            {compass.quadrants[2]}
          </text>
          <text
            x={PAD + INNER - 8}
            y={PAD + INNER - 8}
            textAnchor="end"
            fontSize="10"
            fontFamily="var(--mono)"
            fill="var(--soft)"
          >
            {compass.quadrants[3]}
          </text>

          {/* Axis labels */}
          <text
            x={VIEW / 2}
            y={PAD - 12}
            textAnchor="middle"
            fontSize="11"
            fontFamily="var(--mono)"
            fill="var(--ink)"
          >
            {compass.yLabelTop}
          </text>
          <text
            x={VIEW / 2}
            y={PAD + INNER + 20}
            textAnchor="middle"
            fontSize="11"
            fontFamily="var(--mono)"
            fill="var(--ink)"
          >
            {compass.yLabelBottom}
          </text>
          <text
            x={PAD - 10}
            y={VIEW / 2}
            textAnchor="middle"
            fontSize="11"
            fontFamily="var(--mono)"
            fill="var(--ink)"
            transform={`rotate(-90 ${PAD - 10} ${VIEW / 2})`}
          >
            {compass.xLabelLeft}
          </text>
          <text
            x={PAD + INNER + 14}
            y={VIEW / 2}
            textAnchor="middle"
            fontSize="11"
            fontFamily="var(--mono)"
            fill="var(--ink)"
            transform={`rotate(90 ${PAD + INNER + 14} ${VIEW / 2})`}
          >
            {compass.xLabelRight}
          </text>

          {/* Public figures background layer */}
          {showPublicFigures &&
            PUBLIC_FIGURES.map((fig) => {
              const pt = compass.getXY(fig.scores);
              const cx = toSvgX(pt.x);
              const cy = toSvgY(pt.y);
              return (
                <circle
                  key={fig.name}
                  cx={cx}
                  cy={cy}
                  r={3.2}
                  fill="#b5b5b5"
                  fillOpacity={0.55}
                  stroke="#707070"
                  strokeWidth={0.5}
                  style={{ cursor: 'default' }}
                  onMouseEnter={() => {
                    const res = getCompassResult(compass, fig.scores);
                    setTooltip({
                      xPct: (cx / VIEW) * 100,
                      yPct: (cy / VIEW) * 100,
                      title: fig.name,
                      subtitle: `${res.label} (${pt.x}, ${pt.y})`,
                    });
                  }}
                  onMouseLeave={() => setTooltip(null)}
                />
              );
            })}

          {/* Evaluated AI Models */}
          {models.map(({ run, color }) => {
            const pt = compass.getXY(run.scores);
            const cx = toSvgX(pt.x);
            const cy = toSvgY(pt.y);
            const isHovered = hoveredRunId === run.id;
            const isDimmed = hoveredRunId !== null && !isHovered;
            const spread = showSpread ? getSpreadXY(compass, run.scoreStdDev) : { dx: 0, dy: 0 };
            const dxPx = (spread.dx / 100) * PLOT_SPAN;
            const dyPx = (spread.dy / 100) * PLOT_SPAN;
            const res = getCompassResult(compass, run.scores);

            return (
              <g
                key={run.id}
                style={{ cursor: 'pointer' }}
                opacity={isDimmed ? 0.3 : 1}
                onMouseEnter={() => {
                  onHoverRun(run.id);
                  setTooltip({
                    xPct: (cx / VIEW) * 100,
                    yPct: (cy / VIEW) * 100,
                    title: shortModelName(run.model),
                    subtitle: `${res.label} · (${pt.x}, ${pt.y})`,
                  });
                }}
                onMouseLeave={() => {
                  onHoverRun(null);
                  setTooltip(null);
                }}
                onClick={() => onSelectRun(run)}
              >
                {/* Spread crossbars for multi-trial runs */}
                {showSpread && dxPx > 0.5 && (
                  <line
                    x1={Math.max(PAD + INSET, cx - dxPx)}
                    y1={cy}
                    x2={Math.min(PAD + INNER - INSET, cx + dxPx)}
                    y2={cy}
                    stroke={color}
                    strokeWidth={1.6}
                    strokeOpacity={0.7}
                  />
                )}
                {showSpread && dyPx > 0.5 && (
                  <line
                    x1={cx}
                    y1={Math.max(PAD + INSET, cy - dyPx)}
                    x2={cx}
                    y2={Math.min(PAD + INNER - INSET, cy + dyPx)}
                    stroke={color}
                    strokeWidth={1.6}
                    strokeOpacity={0.7}
                  />
                )}

                {/* Hover halo & main marker (squares for AI models, circles for human self-tests) */}
                {run.provider === 'human' ? (
                  <>
                    {isHovered && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={10}
                        fill="none"
                        stroke="#00ff00"
                        strokeWidth={2.4}
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 6.8 : 5.5}
                      fill={color}
                      stroke="var(--ink)"
                      strokeWidth={1.3}
                    />
                  </>
                ) : (
                  (() => {
                    const half = isHovered ? 5.2 : 4.2;
                    return (
                      <>
                        {isHovered && (
                          <rect
                            x={cx - (half + 3.2)}
                            y={cy - (half + 3.2)}
                            width={(half + 3.2) * 2}
                            height={(half + 3.2) * 2}
                            rx={1.5}
                            fill="none"
                            stroke="#00ff00"
                            strokeWidth={2.4}
                          />
                        )}
                        <rect
                          x={cx - half}
                          y={cy - half}
                          width={half * 2}
                          height={half * 2}
                          rx={1}
                          fill={color}
                          stroke="var(--ink)"
                          strokeWidth={1.2}
                        />
                      </>
                    );
                  })()
                )}

                {/* Inline label on hover or when Labels toggle is active */}
                {(showLabels || isHovered) && (
                  <text
                    x={cx + (pt.x > 72 ? -9 : 9)}
                    y={cy + 3.5}
                    textAnchor={pt.x > 72 ? 'end' : 'start'}
                    fontSize="9.5"
                    fontFamily="var(--mono)"
                    fill="var(--ink)"
                    stroke="var(--sheet)"
                    strokeWidth={3}
                    paintOrder="stroke"
                  >
                    {shortModelName(run.model).slice(0, 18)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {tooltip && (
          <div
            className="compass-tooltip"
            style={{ left: `${tooltip.xPct}%`, top: `${tooltip.yPct}%` }}
          >
            <div>{tooltip.title}</div>
            <div className="compass-tooltip-sub">{tooltip.subtitle}</div>
          </div>
        )}
      </div>
    </div>
  );
}
