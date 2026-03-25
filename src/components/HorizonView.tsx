import { useRef, useEffect } from 'preact/hooks';
import type { DateEntryWithMeta } from '../lib/types';
import { formatCountdown } from '../lib/dates';

interface HorizonViewProps {
  entries: DateEntryWithMeta[];
  onEdit: (entry: DateEntryWithMeta) => void;
}

// Perspective constants
const FOCAL = 0.3;
const VANISHING_DAYS = 60;
const MAX_DISPLAY_DAYS = 31;

// Today at 80% from top — use most of the screen for the future
const TODAY_Y = 0.82;
// Vanishing point (horizon line)
const HORIZON_Y = 0.06;

/**
 * Perspective factor: 1.0 at today, approaches 0 at vanishing point.
 */
function perspectiveFactor(daysUntil: number): number {
  const t = Math.max(0, daysUntil) / VANISHING_DAYS;
  return FOCAL / (FOCAL + t);
}

/**
 * Map perspective factor to screen Y position (% from top).
 * factor=1 → TODAY_Y, factor→0 → HORIZON_Y
 */
function yPercent(factor: number): number {
  return (HORIZON_Y + factor * (TODAY_Y - HORIZON_Y)) * 100;
}

function importanceOpacity(importance: string): number {
  switch (importance) {
    case 'low': return 0.5;
    case 'high': return 1;
    default: return 0.75;
  }
}

function getGridLines(today: Date): Array<{ label: string; daysUntil: number }> {
  const lines: Array<{ label: string; daysUntil: number }> = [];
  const todayTime = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const msPerDay = 1000 * 60 * 60 * 24;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = 0; i <= 2; i++) {
    let m = today.getMonth() + i;
    let y = today.getFullYear();
    if (m > 11) { m -= 12; y++; }
    const boundary = new Date(y, m, 1);
    const days = Math.round((boundary.getTime() - todayTime) / msPerDay);
    if (days > 0 && days <= MAX_DISPLAY_DAYS) {
      lines.push({ label: monthNames[m], daysUntil: days });
    }
  }

  for (let d = 7; d <= MAX_DISPLAY_DAYS; d += 7) {
    const isNearMonth = lines.some((l) => Math.abs(l.daysUntil - d) < 2);
    if (!isNearMonth) {
      lines.push({ label: '', daysUntil: d });
    }
  }

  return lines;
}

interface LayoutEntry {
  entry: DateEntryWithMeta;
  factor: number;
  yPct: number;
  scale: number;
  column: number;
  totalCols: number;
}

function layoutEntries(entries: DateEntryWithMeta[]): LayoutEntry[] {
  const items: LayoutEntry[] = entries.map((entry) => {
    const f = perspectiveFactor(entry.daysUntil);
    return {
      entry, factor: f, yPct: yPercent(f), scale: f, column: 0, totalCols: 1,
    };
  });

  items.sort((a, b) => b.yPct - a.yPct);

  const BASE_HEIGHT_PCT = 6;

  function overlaps(a: LayoutEntry, b: LayoutEntry): boolean {
    const aH = BASE_HEIGHT_PCT * a.scale;
    const bH = BASE_HEIGHT_PCT * b.scale;
    return Math.abs(a.yPct - b.yPct) < (aH + bH) / 2;
  }

  const groups: number[][] = [];
  const groupOf = new Array(items.length).fill(-1);

  for (let i = 0; i < items.length; i++) {
    for (let j = 0; j < i; j++) {
      if (overlaps(items[i], items[j])) {
        const gi = groupOf[i];
        const gj = groupOf[j];
        if (gi === -1 && gj === -1) {
          const g = groups.length;
          groups.push([j, i]);
          groupOf[j] = g;
          groupOf[i] = g;
        } else if (gi === -1) {
          groups[gj].push(i);
          groupOf[i] = gj;
        } else if (gj === -1) {
          groups[gi].push(j);
          groupOf[j] = gi;
        } else if (gi !== gj) {
          for (const idx of groups[gj]) groupOf[idx] = gi;
          groups[gi].push(...groups[gj]);
          groups[gj] = [];
        }
      }
    }
  }

  for (const group of groups) {
    if (group.length === 0) continue;
    group.sort((a, b) => items[b].yPct - items[a].yPct);
    for (let c = 0; c < group.length; c++) {
      items[group[c]].column = c;
      items[group[c]].totalCols = group.length;
    }
  }

  return items;
}

/**
 * Draw perspective depth lines on canvas.
 * Lines are defined at the far gridline (spanning full width, no gaps)
 * and extrapolated toward today, extending past the viewport edges
 * where the browser clips them naturally.
 */
function drawPerspectiveLines(canvas: HTMLCanvasElement, farYPct: number) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);

  const w = rect.width;
  const h = rect.height;

  const vpX = w / 2;
  const vpYpx = h * HORIZON_Y;
  const todayYpx = h * TODAY_Y;
  const farYpx = h * (farYPct / 100);

  // Define lines at the far gridline — span full viewport width
  const LINE_COUNT = 11;
  const farSpread = w; // full width at the far end, no gaps

  const style = getComputedStyle(document.documentElement);
  const accent = style.getPropertyValue('--color-accent').trim() || '#C4832A';

  ctx.strokeStyle = accent;
  ctx.lineWidth = 0.75;

  for (let i = 0; i < LINE_COUNT; i++) {
    const t = i / (LINE_COUNT - 1);
    const xAtFar = (w - farSpread) / 2 + farSpread * t;

    // Extrapolate from VP through the far point to today's Y level
    const dx = xAtFar - vpX;
    const dyFar = farYpx - vpYpx;
    const dyToday = todayYpx - vpYpx;
    const xAtToday = vpX + dx * (dyToday / dyFar);

    const distFromCentre = Math.abs(t - 0.5) * 2;
    const alpha = 0.04 + distFromCentre * 0.06;

    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(xAtToday, todayYpx);
    ctx.lineTo(xAtFar, farYpx);
    ctx.stroke();
  }
}

export function HorizonView({ entries, onEdit }: HorizonViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const upcoming = entries.filter((e) => !e.isPast && e.daysUntil <= MAX_DISPLAY_DAYS);
  const today = new Date();
  const gridLines = getGridLines(today);
  const laid = layoutEntries(upcoming);

  // Clip z-lines to the furthest gridline (not entries) to avoid overshoot
  const gridDays = gridLines.map((g) => g.daysUntil);
  const furthestDays = gridDays.length > 0 ? Math.max(...gridDays) : MAX_DISPLAY_DAYS;
  const clipYPct = yPercent(perspectiveFactor(furthestDays));

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (canvas) drawPerspectiveLines(canvas, clipYPct);
    });

    const onResize = () => {
      const canvas = canvasRef.current;
      if (canvas) drawPerspectiveLines(canvas, clipYPct);
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [clipYPct]);

  return (
    <div class="horizon">
      <canvas ref={canvasRef} class="horizon-canvas" />

      {gridLines.map(({ label, daysUntil }) => {
        const top = yPercent(perspectiveFactor(daysUntil));
        return (
          <div key={'g' + daysUntil} class="horizon-gridline" style={{ top: `${top}%` }}>
            {label && <span class="horizon-gridline-label">{label}</span>}
          </div>
        );
      })}

      <div class="horizon-today" style={{ top: `${TODAY_Y * 100}%` }}>
        <span class="horizon-today-label">Today</span>
      </div>

      {laid.length === 0 ? (
        <div class="empty-state">
          <p>No upcoming dates.</p>
          <p class="empty-state-hint">Tap <strong>+ New</strong> to add your first date.</p>
        </div>
      ) : (
        laid.map(({ entry, yPct, scale, column, totalCols }) => {
          // More dramatic sizing: ~2rem near today, ~0.6rem at 1 month
          const fontSize = Math.max(0.6, scale * 2.0);
          const opacity = importanceOpacity(entry.importance);
          const ageLabel = entry.turnsAge !== null ? ` · turns ${entry.turnsAge}` : '';

          let left: string;
          let width: string;

          if (totalCols === 1) {
            left = '50%';
            width = '80%';
          } else {
            const colWidth = 80 / totalCols;
            const leftPct = 10 + column * colWidth;
            left = `${leftPct + colWidth / 2}%`;
            width = `${colWidth}%`;
          }

          return (
            <button
              key={entry.fileName}
              class={`horizon-entry ${entry.isWithinNotifyWindow ? 'horizon-entry--notify' : ''}`}
              style={{
                top: `${yPct}%`,
                left,
                width,
                fontSize: `${fontSize}rem`,
                opacity,
                transform: `translate(-50%, -50%)`,
                textAlign: 'center',
              }}
              onClick={() => onEdit(entry)}
            >
              <span class="horizon-entry-title">{entry.title}</span>
              <span class="horizon-entry-countdown">
                {formatCountdown(entry.daysUntil, entry.nextDate)}
                {ageLabel}
              </span>
            </button>
          );
        })
      )}
    </div>
  );
}
