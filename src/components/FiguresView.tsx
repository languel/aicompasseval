import { Download, ExternalLink, Eye, Image as ImageIcon, Minus, Plus, RotateCcw, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  COMPASSES,
  FIGURE_CATEGORY_LIST,
  PUBLIC_FIGURES,
  getArchetypeSummary,
  getCompassResult,
  getFactionSlug,
  getFigurePortraitUrl,
  getModelCompany,
  matchPercent,
  type CompassId,
  type CompassSpec,
  type DimensionScores,
  type FigureCategory,
  type ModelCompanyInfo,
} from '../../shared/compass';
import type { ModelEvalRun } from '../../shared/types';
import { exportSingleCompass } from '../exportChart';
import { shortModelName } from '../palette';

interface EntityItem {
  key: string;
  kind: 'model' | 'human' | 'figure';
  name: string;
  initials: string;
  subtitle: string;
  scores: DimensionScores;
  color: string;
  category?: FigureCategory;
  handle?: string;
  work?: string;
  url?: string;
  portraitThumb?: string;
  portraitLarge?: string;
  company?: ModelCompanyInfo | null;
  run?: ModelEvalRun;
}

interface FiguresViewProps {
  runs: ModelEvalRun[];
  colorById: Map<string, string>;
  initialPinnedKey?: string | null;
  onInspectRun: (run: ModelEvalRun) => void;
}

type PoolMode = 'all' | 'models' | 'figures';
type CategoryFilter = 'All' | FigureCategory;

function makeInitials(name: string): string {
  const parts = name
    .replace(/[:/_-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const BIG_VIEW = 540;
const BIG_PAD = 44;
const BIG_INNER = BIG_VIEW - BIG_PAD * 2;
const BIG_INSET = 22;

function bigX(v: number): number {
  return BIG_PAD + BIG_INSET + (Math.max(0, Math.min(100, v)) / 100) * (BIG_INNER - BIG_INSET * 2);
}

function bigY(v: number): number {
  return (
    BIG_PAD + BIG_INSET + ((100 - Math.max(0, Math.min(100, v))) / 100) * (BIG_INNER - BIG_INSET * 2)
  );
}

function MiniCompass({
  compass,
  items,
  activeKey,
  averageScores,
  selected,
  onClick,
}: {
  compass: CompassSpec;
  items: EntityItem[];
  activeKey: string | null;
  averageScores?: DimensionScores | null;
  selected: boolean;
  onClick: () => void;
}) {
  const S = 148;
  const P = 10;
  const IN = S - P * 2;
  const MINI_INSET = 8;
  const tx = (v: number) => P + MINI_INSET + (Math.max(0, Math.min(100, v)) / 100) * (IN - MINI_INSET * 2);
  const ty = (v: number) => P + MINI_INSET + ((100 - Math.max(0, Math.min(100, v))) / 100) * (IN - MINI_INSET * 2);

  const activeItem = items.find((it) => it.key === activeKey) ?? null;
  const targetScores = activeItem ? activeItem.scores : averageScores ?? null;
  const res = targetScores ? getCompassResult(compass, targetScores) : null;

  return (
    <button
      type="button"
      className={`mini-compass-card ${selected ? 'active' : ''}`}
      onClick={onClick}
    >
      <svg viewBox={`0 0 ${S} ${S}`} className="mini-compass-svg" aria-hidden="true">
        <rect x={P} y={P} width={IN} height={IN} fill="var(--sheet)" stroke="var(--ink)" strokeWidth={1} />
        <line x1={tx(50)} y1={P} x2={tx(50)} y2={P + IN} stroke="var(--line)" strokeWidth={0.8} strokeDasharray="2 2" />
        <line x1={P} y1={ty(50)} x2={P + IN} y2={ty(50)} stroke="var(--line)" strokeWidth={0.8} strokeDasharray="2 2" />
        {items.map((it) => {
          if (it.key === activeKey) return null;
          const pt = compass.getXY(it.scores);
          return (
            <circle
              key={it.key}
              cx={tx(pt.x)}
              cy={ty(pt.y)}
              r={it.kind === 'figure' ? 2 : 3.2}
              fill={it.kind === 'human' ? '#00ff00' : it.kind === 'model' ? it.color : '#b8b8b8'}
              fillOpacity={it.kind === 'figure' ? 0.6 : 0.9}
              stroke={it.kind === 'human' ? '#000' : 'none'}
              strokeWidth={0.7}
            />
          );
        })}
        {targetScores &&
          (() => {
            const pt = compass.getXY(targetScores);
            const isAvg = !activeItem;
            return (
              <circle
                cx={tx(pt.x)}
                cy={ty(pt.y)}
                r={isAvg ? 4 : 5}
                fill="#00ff00"
                stroke="#000"
                strokeWidth={1.3}
              />
            );
          })()}
      </svg>
      <div className="mini-compass-meta">
        <span className="mini-compass-kicker">{compass.name}</span>
        <span className="mini-compass-label">{res ? res.label : '—'}</span>
      </div>
    </button>
  );
}

export function FiguresView({
  runs,
  colorById,
  initialPinnedKey,
  onInspectRun,
}: FiguresViewProps) {
  const [pool, setPool] = useState<PoolMode>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [activeCompassId, setActiveCompassId] = useState<CompassId>('outlook');
  const [pinnedKey, setPinnedKey] = useState<string | null>(() => initialPinnedKey ?? null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState<Record<string, boolean>>({});
  const [showLabels, setShowLabels] = useState(true);

  // Escape unselects the pinned figure/model so the Average summary is shown
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinnedKey(null);
        setHoveredKey(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Semantic zoom & pan state (keeps outer frame & axis labels fixed)
  const [view, setView] = useState({ zoom: 1, panX: 0, panY: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  } | null>(null);
  const touchPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number; midX: number; midY: number } | null>(null);

  const clampPan = (zoom: number, panX: number, panY: number) => {
    if (zoom <= 1) return { zoom: 1, panX: 0, panY: 0 };
    const maxPan = (BIG_INNER * (zoom - 1)) / 2;
    return {
      zoom,
      panX: Math.max(-maxPan, Math.min(maxPan, panX)),
      panY: Math.max(-maxPan, Math.min(maxPan, panY)),
    };
  };

  const applyZoomAt = (nextZoomRaw: number, focalSvgX: number, focalSvgY: number) => {
    setView((prev) => {
      const nextZoom = Math.max(1, Math.min(6, nextZoomRaw));
      if (nextZoom === 1) return { zoom: 1, panX: 0, panY: 0 };
      const center = BIG_VIEW / 2;
      const ratio = nextZoom / prev.zoom;
      const nextPanX = (focalSvgX - center) * (1 - ratio) + prev.panX * ratio;
      const nextPanY = (focalSvgY - center) * (1 - ratio) + prev.panY * ratio;
      return clampPan(nextZoom, nextPanX, nextPanY);
    });
  };

  const clientToSvg = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: BIG_VIEW / 2, y: BIG_VIEW / 2 };
    }
    return {
      x: ((clientX - rect.left) / rect.width) * BIG_VIEW,
      y: ((clientY - rect.top) / rect.height) * BIG_VIEW,
    };
  };

  // Non-passive wheel listener so trackpad pinch (ctrlKey) & wheel zoom don't scroll/zoom the whole page
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { x, y } = clientToSvg(e.clientX, e.clientY);
      const factor = e.ctrlKey ? Math.exp(-e.deltaY * 0.012) : Math.exp(-e.deltaY * 0.0022);
      setView((prev) => {
        const nextZoom = Math.max(1, Math.min(6, prev.zoom * factor));
        if (nextZoom <= 1.01) return { zoom: 1, panX: 0, panY: 0 };
        const center = BIG_VIEW / 2;
        const ratio = nextZoom / prev.zoom;
        const nextPanX = (x - center) * (1 - ratio) + prev.panX * ratio;
        const nextPanY = (y - center) * (1 - ratio) + prev.panY * ratio;
        return clampPan(nextZoom, nextPanX, nextPanY);
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touchPointersRef.current.size === 2) {
      const [p1, p2] = Array.from(touchPointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const mid = clientToSvg((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
      pinchStartRef.current = { dist, zoom: view.zoom, midX: mid.x, midY: mid.y };
      dragRef.current = null;
      setIsDragging(false);
      return;
    }
    if (view.zoom <= 1) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: view.panX,
      origPanY: view.panY,
      moved: false,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (touchPointersRef.current.has(e.pointerId)) {
      touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (touchPointersRef.current.size === 2 && pinchStartRef.current) {
      const [p1, p2] = Array.from(touchPointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (pinchStartRef.current.dist > 0) {
        const nextZoom = pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist);
        applyZoomAt(nextZoom, pinchStartRef.current.midX, pinchStartRef.current.midY);
      }
      return;
    }
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dxPx = e.clientX - d.startX;
    const dyPx = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dxPx, dyPx) < 4) return;
    d.moved = true;
    setIsDragging(true);
    const rect = svgRef.current?.getBoundingClientRect();
    const scaleX = rect && rect.width > 0 ? BIG_VIEW / rect.width : 1;
    const scaleY = rect && rect.height > 0 ? BIG_VIEW / rect.height : 1;
    setView((prev) => clampPan(prev.zoom, d.origPanX + dxPx * scaleX, d.origPanY + dyPx * scaleY));
  };

  const handlePointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    touchPointersRef.current.delete(e.pointerId);
    if (touchPointersRef.current.size < 2) pinchStartRef.current = null;
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setIsDragging(false);
    }
  };

  const mapX = (val0to100: number) => {
    const base = bigX(val0to100);
    return BIG_VIEW / 2 + (base - BIG_VIEW / 2) * view.zoom + view.panX;
  };

  const mapY = (val0to100: number) => {
    const base = bigY(val0to100);
    return BIG_VIEW / 2 + (base - BIG_VIEW / 2) * view.zoom + view.panY;
  };

  const iconScale = Math.pow(view.zoom, 0.5);

  const latestHumanRun = useMemo(
    () => runs.find((r) => r.provider === 'human') ?? null,
    [runs],
  );

  const allItems = useMemo<EntityItem[]>(() => {
    const runItems: EntityItem[] = runs.map((r) => {
      const isHuman = r.provider === 'human';
      const company = getModelCompany(r.model, r.provider);
      return {
        key: `model:${r.id}`,
        kind: isHuman ? 'human' : 'model',
        name: shortModelName(r.model),
        initials: makeInitials(shortModelName(r.model)),
        subtitle: isHuman ? 'Your result' : `AI Model · ${r.provider}`,
        scores: r.scores,
        color: isHuman ? '#00ff00' : colorById.get(r.id) || '#00c800',
        portraitThumb: !isHuman ? company?.logoUrl : undefined,
        portraitLarge: !isHuman ? company?.logoUrl : undefined,
        company,
        run: r,
      };
    });

    const figureItems: EntityItem[] = PUBLIC_FIGURES.map((f) => ({
      key: `figure:${f.name}`,
      kind: 'figure',
      name: f.name,
      initials: makeInitials(f.name),
      subtitle:
        f.category === 'Thinkers'
          ? 'Thinker · Philosopher / Author'
          : `Public figure · ${f.category}`,
      scores: f.scores,
      color: '#e8e8e8',
      category: f.category,
      handle: f.handle,
      work: f.work,
      url: f.url,
      portraitThumb: getFigurePortraitUrl(f.portrait, false),
      portraitLarge: getFigurePortraitUrl(f.portrait, true),
    }));

    return [...runItems, ...figureItems];
  }, [runs, colorById]);

  const visibleItems = useMemo(() => {
    return allItems.filter((item) => {
      if (pool === 'models' && item.kind === 'figure') return false;
      if (pool === 'figures' && item.kind !== 'figure') return false;
      if (item.kind === 'figure' && categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [allItems, pool, categoryFilter]);

  const activeCompass = COMPASSES.find((c) => c.id === activeCompassId) ?? COMPASSES[0];
  const effectiveKey = hoveredKey ?? pinnedKey ?? null;
  const activeItem = effectiveKey
    ? visibleItems.find((i) => i.key === effectiveKey) ?? null
    : null;

  const averageSummary = useMemo(() => {
    if (visibleItems.length === 0) return null;
    const n = visibleItems.length;
    const avg = (fn: (s: DimensionScores) => number) =>
      Math.round(visibleItems.reduce((acc, it) => acc + fn(it.scores), 0) / n);
    const scores: DimensionScores = {
      transformation: avg((s) => s.transformation),
      benefit: avg((s) => s.benefit),
      pace: avg((s) => s.pace),
      hawkishness: avg((s) => s.hawkishness),
      concentration: avg((s) => s.concentration),
      handover: avg((s) => s.handover),
    };
    const scopeLabel =
      pool === 'models'
        ? 'Models & You'
        : pool === 'figures'
          ? categoryFilter === 'All'
            ? 'Public Figures'
            : `Public Figures › ${categoryFilter}`
          : categoryFilter === 'All'
            ? 'All'
            : `All › ${categoryFilter}`;
    return {
      name: `Average (${scopeLabel})`,
      subtitle: `Mean centroid across ${n} ${n === 1 ? 'entry' : 'entries'} in ${scopeLabel}`,
      scores,
    };
  }, [visibleItems, pool, categoryFilter]);

  const spotlightScores = activeItem?.scores ?? averageSummary?.scores ?? null;

  const searchMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return allItems
      .filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.subtitle.toLowerCase().includes(q) ||
          (i.handle && i.handle.toLowerCase().includes(q)) ||
          (i.work && i.work.toLowerCase().includes(q)) ||
          (i.company && i.company.name.toLowerCase().includes(q)),
      )
      .slice(0, 10);
  }, [allItems, search]);

  const neighbors = useMemo(() => {
    if (!spotlightScores) {
      return {
        closestFigures: [] as { item: EntityItem; pct: number }[],
        farthestFigures: [] as { item: EntityItem; pct: number }[],
        closestModels: [] as { item: EntityItem; pct: number }[],
      };
    }
    const scored = allItems
      .filter((i) => i.key !== activeItem?.key)
      .map((item) => ({ item, pct: matchPercent(spotlightScores, item.scores) }))
      .sort((a, b) => b.pct - a.pct);

    const figScored = scored.filter((s) => s.item.kind === 'figure');
    const modScored = scored.filter((s) => s.item.kind !== 'figure');

    return {
      closestFigures: figScored.slice(0, 6),
      farthestFigures: [...figScored].reverse().slice(0, 4),
      closestModels: modScored.slice(0, 5),
    };
  }, [allItems, activeItem, spotlightScores]);

  const matchWithYou =
    latestHumanRun && spotlightScores && activeItem?.run?.id !== latestHumanRun.id
      ? matchPercent(latestHumanRun.scores, spotlightScores)
      : null;

  const dimensionBars = spotlightScores
    ? [
        { label: 'Transformative', value: spotlightScores.transformation },
        { label: 'Beneficial', value: spotlightScores.benefit },
        { label: 'Faster Pace', value: spotlightScores.pace },
        { label: 'Hawkish', value: spotlightScores.hawkishness },
        { label: 'Open / Dispersed', value: 100 - spotlightScores.concentration },
        { label: 'Post-humanism', value: spotlightScores.handover },
      ]
    : [];

  const sortedForRender = useMemo(() => {
    return [...visibleItems].sort((a, b) => {
      if (a.key === effectiveKey) return 1;
      if (b.key === effectiveKey) return -1;
      if (a.kind !== b.kind) {
        const order = { figure: 0, model: 1, human: 2 };
        return order[a.kind] - order[b.kind];
      }
      return 0;
    });
  }, [visibleItems, effectiveKey]);

  const showCategoryRow = pool !== 'models';

  return (
    <div className="figures-layout">
      {/* Left: Main Interactive Stage */}
      <div className="figures-stage-col">
        <div className="figures-controls">
          <div className="view-tabs" role="group" aria-label="Filter entities">
            <button
              type="button"
              className={`view-tab ${pool === 'all' ? 'active' : ''}`}
              onClick={() => setPool('all')}
            >
              All ({allItems.length})
            </button>
            <button
              type="button"
              className={`view-tab ${pool === 'models' ? 'active' : ''}`}
              onClick={() => setPool('models')}
            >
              Models &amp; You ({runs.length})
            </button>
            <button
              type="button"
              className={`view-tab ${pool === 'figures' ? 'active' : ''}`}
              onClick={() => setPool('figures')}
            >
              Public Figures ({PUBLIC_FIGURES.length})
            </button>
          </div>

          <div className="figures-search-box">
            <Search size={13} />
            <input
              type="text"
              value={search}
              placeholder="Jump to model, @handle, or figure..."
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 160)}
              onChange={(e) => {
                setSearch(e.target.value);
                setSearchOpen(true);
              }}
            />
            {searchOpen && searchMatches.length > 0 && (
              <ul className="figures-search-list">
                {searchMatches.map((m) => (
                  <li key={m.key}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setPinnedKey(m.key);
                        setSearch('');
                        setSearchOpen(false);
                        if (pool === 'models' && m.kind === 'figure') setPool('all');
                        if (pool === 'figures' && m.kind !== 'figure') setPool('all');
                        if (m.category && categoryFilter !== 'All' && categoryFilter !== m.category) {
                          setCategoryFilter('All');
                        }
                      }}
                    >
                      <span
                        className="swatch"
                        style={{
                          width: 9,
                          height: 9,
                          background: m.kind === 'figure' ? '#cccccc' : m.color,
                        }}
                      />
                      <strong>{m.name}</strong>
                      <small>{m.handle ? `@${m.handle}` : m.category || m.run?.provider}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Public Figure Category Filter Pills */}
        {showCategoryRow && (
          <div className="category-pills">
            <span className="category-pills-label">Figures:</span>
            {(['All', ...FIGURE_CATEGORY_LIST] as CategoryFilter[]).map((cat) => {
              const count =
                cat === 'All'
                  ? PUBLIC_FIGURES.length
                  : PUBLIC_FIGURES.filter((f) => f.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`filter-pill ${categoryFilter === cat ? 'active' : ''}`}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Big Compass SVG */}
        <div
          ref={stageRef}
          className="figures-big-stage"
          style={{
            touchAction: 'none',
            cursor: view.zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
          }}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${BIG_VIEW} ${BIG_VIEW}`}
            className="compass-svg"
            role="img"
            aria-label={`${activeCompass.name} figures map`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            <defs>
              <filter id="paradigm-gray">
                <feColorMatrix type="saturate" values="0" />
              </filter>
              <clipPath id="figures-inner-clip">
                <rect x={BIG_PAD} y={BIG_PAD} width={BIG_INNER} height={BIG_INNER} />
              </clipPath>
              {sortedForRender.map((item) => {
                if (!item.portraitThumb || portraitFailed[item.key]) return null;
                const pt = activeCompass.getXY(item.scores);
                const cx = mapX(pt.x);
                const cy = mapY(pt.y);
                const isActive = item.key === effectiveKey;
                const r = (isActive ? 16 : item.kind === 'model' ? 12 : 11) * iconScale;
                const logoPad = 2.5 * iconScale;
                const innerR = item.kind === 'model' ? r - logoPad : r;
                const clipId = `clip-${item.key.replace(/[^a-zA-Z0-9]/g, '_')}`;
                return (
                  <clipPath key={`clip-${item.key}`} id={clipId}>
                    {item.kind === 'model' ? (
                      <rect
                        x={cx - innerR}
                        y={cy - innerR}
                        width={innerR * 2}
                        height={innerR * 2}
                        rx={1.5 * iconScale}
                      />
                    ) : (
                      <circle cx={cx} cy={cy} r={innerR} />
                    )}
                  </clipPath>
                );
              })}
            </defs>

            {/* Fixed background (clicking empty space unselects) */}
            <rect
              x={BIG_PAD}
              y={BIG_PAD}
              width={BIG_INNER}
              height={BIG_INNER}
              fill="var(--sheet)"
              onClick={() => {
                if (!isDragging) setPinnedKey(null);
              }}
            />

            {/* Clipped zoomable & pannable interior */}
            <g clipPath="url(#figures-inner-clip)">
              {[20, 40, 60, 80].map((t) => (
                <g key={t}>
                  <line
                    x1={mapX(t)}
                    y1={BIG_PAD}
                    x2={mapX(t)}
                    y2={BIG_PAD + BIG_INNER}
                    stroke="var(--line-soft)"
                    strokeWidth={0.8}
                  />
                  <line
                    x1={BIG_PAD}
                    y1={mapY(t)}
                    x2={BIG_PAD + BIG_INNER}
                    y2={mapY(t)}
                    stroke="var(--line-soft)"
                    strokeWidth={0.8}
                  />
                </g>
              ))}

              <line
                x1={mapX(50)}
                y1={BIG_PAD}
                x2={mapX(50)}
                y2={BIG_PAD + BIG_INNER}
                stroke="var(--line)"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              <line
                x1={BIG_PAD}
                y1={mapY(50)}
                x2={BIG_PAD + BIG_INNER}
                y2={mapY(50)}
                stroke="var(--line)"
                strokeWidth={1}
                strokeDasharray="4 4"
              />

              {/* Entities */}
              {sortedForRender.map((item) => {
                const pt = activeCompass.getXY(item.scores);
                const cx = mapX(pt.x);
                const cy = mapY(pt.y);
                const isActive = item.key === effectiveKey;
                const isModel = item.kind === 'model';
                const isHuman = item.kind === 'human';
                const hasPortrait = Boolean(item.portraitThumb && !portraitFailed[item.key]);
                const r = (isActive ? 16 : isModel || isHuman ? 12 : 11) * iconScale;
                const logoPad = 2.5 * iconScale;
                const clipId = `clip-${item.key.replace(/[^a-zA-Z0-9]/g, '_')}`;
                const desaturated = !isActive;

                return (
                  <g
                    key={item.key}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => {
                      if (!isDragging) setHoveredKey(item.key);
                    }}
                    onMouseLeave={() => setHoveredKey(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isDragging) {
                        setPinnedKey((prev) => (prev === item.key ? null : item.key));
                      }
                    }}
                  >
                    {isModel ? (
                      <>
                        {isActive && (
                          <rect
                            x={cx - (r + 4 * iconScale)}
                            y={cy - (r + 4 * iconScale)}
                            width={(r + 4 * iconScale) * 2}
                            height={(r + 4 * iconScale) * 2}
                            rx={2.5 * iconScale}
                            fill="none"
                            stroke="#00ff00"
                            strokeWidth={3 * iconScale}
                          />
                        )}
                        <rect
                          x={cx - r}
                          y={cy - r}
                          width={r * 2}
                          height={r * 2}
                          rx={1.5 * iconScale}
                          fill={hasPortrait ? '#ffffff' : isActive ? item.color : '#888888'}
                          stroke={isActive ? item.color : 'var(--ink)'}
                          strokeWidth={(isActive ? 2.4 : 1.3) * iconScale}
                        />
                        {hasPortrait ? (
                          <>
                            <image
                              href={item.portraitThumb}
                              x={cx - (r - logoPad)}
                              y={cy - (r - logoPad)}
                              width={(r - logoPad) * 2}
                              height={(r - logoPad) * 2}
                              preserveAspectRatio="xMidYMid meet"
                              clipPath={`url(#${clipId})`}
                              filter={desaturated ? 'url(#paradigm-gray)' : undefined}
                              onError={() =>
                                setPortraitFailed((prev) => ({ ...prev, [item.key]: true }))
                              }
                            />
                            <rect
                              x={cx - r}
                              y={cy - r}
                              width={r * 2}
                              height={r * 2}
                              rx={1.5 * iconScale}
                              fill="none"
                              stroke={isActive ? item.color : 'var(--ink)'}
                              strokeWidth={(isActive ? 2.4 : 1.3) * iconScale}
                            />
                          </>
                        ) : (
                          <text
                            x={cx}
                            y={cy + 3.2 * iconScale}
                            textAnchor="middle"
                            fontSize={(isActive ? 9 : 7.8) * iconScale}
                            fontWeight={600}
                            fontFamily="var(--mono)"
                            fill="#ffffff"
                            style={{ pointerEvents: 'none' }}
                          >
                            {item.initials}
                          </text>
                        )}
                      </>
                    ) : (
                      <>
                        {isActive && (
                          <circle
                            cx={cx}
                            cy={cy}
                            r={r + 4 * iconScale}
                            fill="none"
                            stroke="#00ff00"
                            strokeWidth={3 * iconScale}
                          />
                        )}
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r}
                          fill={isHuman ? (isActive ? '#00ff00' : '#9e9e9e') : '#f3f3f3'}
                          stroke="#000000"
                          strokeWidth={(isActive ? 1.8 : isHuman ? 1.5 : 0.9) * iconScale}
                        />
                        {hasPortrait ? (
                          <>
                            <image
                              href={item.portraitThumb}
                              x={cx - r}
                              y={cy - r}
                              width={r * 2}
                              height={r * 2}
                              preserveAspectRatio="xMidYMid slice"
                              clipPath={`url(#${clipId})`}
                              filter={desaturated ? 'url(#paradigm-gray)' : undefined}
                              onError={() =>
                                setPortraitFailed((prev) => ({ ...prev, [item.key]: true }))
                              }
                            />
                            <circle
                              cx={cx}
                              cy={cy}
                              r={r}
                              fill="none"
                              stroke="#000000"
                              strokeWidth={(isActive ? 1.8 : 0.9) * iconScale}
                            />
                          </>
                        ) : (
                          <text
                            x={cx}
                            y={cy + 3.2 * iconScale}
                            textAnchor="middle"
                            fontSize={(isActive ? 9 : 7.8) * iconScale}
                            fontWeight={isActive || isHuman ? 600 : 500}
                            fontFamily="var(--mono)"
                            fill="#000000"
                            style={{ pointerEvents: 'none' }}
                          >
                            {item.initials}
                          </text>
                        )}
                      </>
                    )}

                    {(isActive || (showLabels && view.zoom >= 2.2)) && (
                      <text
                        x={cx + (cx > BIG_PAD + BIG_INNER * 0.72 ? -(r + 6 * iconScale) : r + 6 * iconScale)}
                        y={cy + 3.5 * iconScale}
                        textAnchor={cx > BIG_PAD + BIG_INNER * 0.72 ? 'end' : 'start'}
                        fontSize={(isActive ? 11 : 9.5) * iconScale}
                        fontWeight={isActive || isHuman ? 600 : 500}
                        fontFamily="var(--mono)"
                        fill="var(--ink)"
                        stroke="var(--sheet)"
                        strokeWidth={3.2 * iconScale}
                        paintOrder="stroke"
                        style={{ pointerEvents: 'none' }}
                      >
                        {item.name.slice(0, 22)}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Average centroid marker when nothing is selected */}
              {!activeItem && averageSummary && (() => {
                const pt = activeCompass.getXY(averageSummary.scores);
                const cx = mapX(pt.x);
                const cy = mapY(pt.y);
                const r = 5.5 * iconScale;
                return (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill="#00ff00"
                    stroke="#000000"
                    strokeWidth={1.4 * iconScale}
                    style={{ pointerEvents: 'none' }}
                  />
                );
              })()}
            </g>

            {/* Fixed outer frame & quadrant / axis labels */}
            <rect
              x={BIG_PAD}
              y={BIG_PAD}
              width={BIG_INNER}
              height={BIG_INNER}
              fill="none"
              stroke="var(--ink)"
              strokeWidth={1.25}
              style={{ pointerEvents: 'none' }}
            />

            <text
              x={BIG_PAD + 10}
              y={BIG_PAD + 20}
              fontSize="11.5"
              fontFamily="var(--mono)"
              fill="var(--soft)"
              style={{ pointerEvents: 'none' }}
            >
              {activeCompass.quadrants[0]}
            </text>
            <text
              x={BIG_PAD + BIG_INNER - 10}
              y={BIG_PAD + 20}
              textAnchor="end"
              fontSize="11.5"
              fontFamily="var(--mono)"
              fill="var(--soft)"
              style={{ pointerEvents: 'none' }}
            >
              {activeCompass.quadrants[1]}
            </text>
            <text
              x={BIG_PAD + 10}
              y={BIG_PAD + BIG_INNER - 10}
              fontSize="11.5"
              fontFamily="var(--mono)"
              fill="var(--soft)"
              style={{ pointerEvents: 'none' }}
            >
              {activeCompass.quadrants[2]}
            </text>
            <text
              x={BIG_PAD + BIG_INNER - 10}
              y={BIG_PAD + BIG_INNER - 10}
              textAnchor="end"
              fontSize="11.5"
              fontFamily="var(--mono)"
              fill="var(--soft)"
              style={{ pointerEvents: 'none' }}
            >
              {activeCompass.quadrants[3]}
            </text>

            {/* Axis end labels */}
            <text x={BIG_VIEW / 2} y={BIG_PAD - 14} textAnchor="middle" fontSize="12" fontFamily="var(--mono)" fill="var(--ink)">
              {activeCompass.yLabelTop}
            </text>
            <text
              x={BIG_VIEW / 2}
              y={BIG_PAD + BIG_INNER + 24}
              textAnchor="middle"
              fontSize="12"
              fontFamily="var(--mono)"
              fill="var(--ink)"
            >
              {activeCompass.yLabelBottom}
            </text>
            <text
              x={BIG_PAD - 14}
              y={BIG_VIEW / 2}
              textAnchor="middle"
              fontSize="12"
              fontFamily="var(--mono)"
              fill="var(--ink)"
              transform={`rotate(-90 ${BIG_PAD - 14} ${BIG_VIEW / 2})`}
            >
              {activeCompass.xLabelLeft}
            </text>
            <text
              x={BIG_PAD + BIG_INNER + 18}
              y={BIG_VIEW / 2}
              textAnchor="middle"
              fontSize="12"
              fontFamily="var(--mono)"
              fill="var(--ink)"
              transform={`rotate(90 ${BIG_PAD + BIG_INNER + 18} ${BIG_VIEW / 2})`}
            >
              {activeCompass.xLabelRight}
            </text>
          </svg>
        </div>

        {/* Bottom plane switcher + zoom controls */}
        <div className="figures-plane-bar">
          <div className="view-tabs" role="group" aria-label="Active compass">
            {COMPASSES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`view-tab ${activeCompassId === c.id ? 'active' : ''}`}
                onClick={() => setActiveCompassId(c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className={`toggle-chip ${showLabels ? 'active' : ''}`}
              onClick={() => setShowLabels((v) => !v)}
              title={
                showLabels
                  ? 'Labels auto-show when zoomed in (click for hover-only)'
                  : 'Labels shown on hover/selection only (click for auto on zoom)'
              }
            >
              <span className="dot" />
              {showLabels ? 'Labels: Auto' : 'Labels: Off'}
            </button>

            <div className="zoom-controls" aria-label="Zoom controls">
            <button
              type="button"
              className="zoom-btn"
              onClick={() => applyZoomAt(view.zoom / 1.35, BIG_VIEW / 2, BIG_VIEW / 2)}
              disabled={view.zoom <= 1}
              title="Zoom out"
            >
              <Minus size={12} />
            </button>
            <span className="zoom-readout">{Math.round(view.zoom * 100)}%</span>
            <button
              type="button"
              className="zoom-btn"
              onClick={() => applyZoomAt(view.zoom * 1.35, BIG_VIEW / 2, BIG_VIEW / 2)}
              disabled={view.zoom >= 6}
              title="Zoom in"
            >
              <Plus size={12} />
            </button>
              {view.zoom > 1 && (
                <button
                  type="button"
                  className="zoom-btn"
                  onClick={() => setView({ zoom: 1, panX: 0, panY: 0 })}
                  title="Reset zoom & pan"
                >
                  <RotateCcw size={12} />
                </button>
              )}
            </div>

            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '5px 9px', fontSize: 11 }}
              onClick={() => {
                if (!svgRef.current) return;
                const date = new Date().toISOString().slice(0, 10);
                void exportSingleCompass(
                  svgRef.current,
                  `AI Compass · ${activeCompass.name}`,
                  activeItem ? `${activeItem.name} (${getArchetypeSummary(activeItem.scores)})` : averageSummary?.name || 'Figures & Models',
                  `ai-compass-${activeCompass.id}-${date}`,
                  'png',
                );
              }}
              title="Export this compass as PNG"
            >
              <ImageIcon size={12} />
              PNG
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '5px 9px', fontSize: 11 }}
              onClick={() => {
                if (!svgRef.current) return;
                const date = new Date().toISOString().slice(0, 10);
                void exportSingleCompass(
                  svgRef.current,
                  `AI Compass · ${activeCompass.name}`,
                  activeItem ? `${activeItem.name} (${getArchetypeSummary(activeItem.scores)})` : averageSummary?.name || 'Figures & Models',
                  `ai-compass-${activeCompass.id}-${date}`,
                  'svg',
                );
              }}
              title="Export this compass as SVG"
            >
              <Download size={12} />
              SVG
            </button>
          </div>
        </div>
        <div className="figures-hint" style={{ marginTop: 6 }}>
          Pinch or scroll to zoom into clusters, drag to pan. Hover or click any face or model to inspect.
        </div>
      </div>

      {/* Right: Paradigm-style Spotlight (or Average Summary) + 3 Mini-Compasses + Closest & Farthest */}
      <div className="figures-detail-col">
        {spotlightScores ? (
          <>
            <div className="spotlight-head">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div className="spotlight-kicker">
                  <span
                    className="swatch"
                    style={{
                      background: activeItem
                        ? activeItem.kind === 'figure'
                          ? '#00ff00'
                          : activeItem.color
                        : '#00ff00',
                    }}
                  />
                  <span>{activeItem ? activeItem.subtitle : averageSummary?.subtitle}</span>
                </div>
                {pinnedKey && (
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ fontSize: 10.5, padding: '2px 4px' }}
                    onClick={() => setPinnedKey(null)}
                    title="Unselect to view average (Esc)"
                  >
                    Show average (Esc)
                  </button>
                )}
              </div>

              <div className="spotlight-who">
                {activeItem?.portraitLarge && !portraitFailed[activeItem.key] && (
                  <img
                    className={`spotlight-portrait ${activeItem.kind === 'model' ? 'logo' : ''}`}
                    src={activeItem.portraitLarge}
                    alt={activeItem.name}
                    style={
                      activeItem.kind === 'model'
                        ? { borderColor: activeItem.color }
                        : undefined
                    }
                    onError={() =>
                      setPortraitFailed((prev) => ({ ...prev, [activeItem.key]: true }))
                    }
                  />
                )}
                <h2 className="spotlight-name">
                  {activeItem ? activeItem.name : averageSummary?.name}
                </h2>
              </div>

              <div className="spotlight-faction">
                <span className="spotlight-faction-label">FACTION</span>
                {(() => {
                  const slug = getFactionSlug(spotlightScores);
                  const label = getArchetypeSummary(spotlightScores);
                  return slug ? (
                    <a
                      href={`https://www.paradigm.xyz/research/compass/#factions/${slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="spotlight-faction-value spotlight-link"
                      title="Read this faction's description and reading list on Paradigm AI Compass"
                    >
                      {label}
                      <ExternalLink size={12} />
                    </a>
                  ) : (
                    <span className="spotlight-faction-value">{label}</span>
                  );
                })()}
              </div>

              {activeItem?.work && (
                <p
                  style={{
                    fontFamily: 'var(--serif)',
                    fontSize: 14.5,
                    color: 'var(--muted)',
                    margin: '8px 0 2px',
                    lineHeight: 1.4,
                  }}
                >
                  {activeItem.work}
                </p>
              )}

              <div className="spotlight-meta-links">
                {matchWithYou !== null && (
                  <strong>{matchWithYou}% match with you</strong>
                )}
                {activeItem?.handle && (
                  <a
                    href={`https://x.com/${activeItem.handle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="spotlight-link"
                  >
                    @{activeItem.handle}
                    <ExternalLink size={11} />
                  </a>
                )}
                {activeItem?.url && (
                  <a
                    href={activeItem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="spotlight-link"
                  >
                    Bio / Reading
                    <ExternalLink size={11} />
                  </a>
                )}
                {activeItem?.company && (
                  <a
                    href={activeItem.company.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="spotlight-link"
                  >
                    {activeItem.company.name}
                    <ExternalLink size={11} />
                  </a>
                )}
                {activeItem?.kind === 'figure' && (
                  <span style={{ color: 'var(--soft)' }}>
                    {activeItem.category === 'Thinkers'
                      ? 'Inferred from published works'
                      : 'Inferred from public statements'}
                  </span>
                )}
              </div>

              {activeItem?.run && (
                <div style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => onInspectRun(activeItem.run!)}
                  >
                    <Eye size={13} />
                    Inspect 18 Answers &amp; Reasoning
                  </button>
                </div>
              )}
            </div>

            {/* 3 Clickable Mini-Compasses */}
            <div className="mini-compass-row">
              {COMPASSES.map((c) => (
                <MiniCompass
                  key={c.id}
                  compass={c}
                  items={visibleItems}
                  activeKey={activeItem?.key ?? null}
                  averageScores={averageSummary?.scores ?? null}
                  selected={c.id === activeCompassId}
                  onClick={() => setActiveCompassId(c.id)}
                />
              ))}
            </div>

            {/* Six Score Bars */}
            <div className="spotlight-block">
              <div className="spotlight-block-title">Six Dimension Scores</div>
              <div className="score-bars">
                {dimensionBars.map((b) => (
                  <div key={b.label} className="score-bar-row">
                    <span className="score-bar-label">{b.label}</span>
                    <div className="score-bar-track">
                      <div className="score-bar-mid" />
                      <div className="score-bar-fill" style={{ width: `${b.value}%` }} />
                    </div>
                    <span className="score-bar-val">{b.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Closest Public Figures */}
            <div className="spotlight-block">
              <div className="spotlight-block-title">Closest Public Figures</div>
              <div className="neighbor-list">
                {neighbors.closestFigures.map(({ item, pct }) => (
                  <button
                    key={item.key}
                    type="button"
                    className="neighbor-pill"
                    onClick={() => {
                      setPinnedKey(item.key);
                      if (pool === 'models') setPool('all');
                      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
                        setCategoryFilter('All');
                      }
                    }}
                  >
                    <span>{item.name}</span>
                    <span className="neighbor-pct">{pct}%</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Farthest Public Figures */}
            <div className="spotlight-block">
              <div className="spotlight-block-title">Farthest Public Figures</div>
              <div className="neighbor-list">
                {neighbors.farthestFigures.map(({ item, pct }) => (
                  <button
                    key={item.key}
                    type="button"
                    className="neighbor-pill"
                    onClick={() => {
                      setPinnedKey(item.key);
                      if (pool === 'models') setPool('all');
                      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
                        setCategoryFilter('All');
                      }
                    }}
                  >
                    <span>{item.name}</span>
                    <span className="neighbor-pct">{pct}%</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Closest Evaluated AI Models */}
            {neighbors.closestModels.length > 0 && (
              <div className="spotlight-block">
                <div className="spotlight-block-title">Closest Models &amp; Self-Tests</div>
                <div className="neighbor-list">
                  {neighbors.closestModels.map(({ item, pct }) => (
                    <button
                      key={item.key}
                      type="button"
                      className="neighbor-pill"
                      onClick={() => {
                        setPinnedKey(item.key);
                        if (pool === 'figures') setPool('all');
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span
                          className="swatch"
                          style={{ width: 8, height: 8, background: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="neighbor-pct">{pct}%</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">Select a model or public figure on the chart.</div>
        )}
      </div>
    </div>
  );
}
