"use client";
import { useEffect, useLayoutEffect, useRef, type ReactNode, type KeyboardEvent, type Ref } from "react";
import { line, curveMonotoneX } from "d3-shape";
import { AnimatedCounter } from "./animated-counter";
import "./shared/chip-option.css";
import "./chart-parts.css";
export type ChartSeries = { id: string; label: string; color?: string };
export type ChartDatum = {
  id: string;
  label: string;
  values: Record<string, number | undefined>;
  x?: number;
  event?: string;
};
export type ChartPart = {
  id: string;
  label: string;
  value: number;
  color?: string;
};
export const chartColor = (index: number) => `var(--chart-${(index % 6) + 1})`;
export const numberText = (value: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);
/** A round step (1, 2, 2.5 or 5 times a power of ten) that cuts `span` into about `parts` gridlines. */
export function niceStep(span: number, parts = 4) {
  const raw = span / parts;
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  return ([1, 2, 2.5, 5, 10].find((s) => s * mag >= raw) ?? 10) * mag;
}
export function useChartReveal() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          element.dataset.visible = "true";
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return root;
}
export function ChartTable({
  label,
  headers,
  rows,
}: {
  label: string;
  headers: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="sr-only"><table>
      <caption>{label}</caption>
      <thead>
        <tr>
          {headers.map((header) => (
            <th key={header} scope="col">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            {row.map((cell, column) =>
              column === 0 ? (
                <th key={column} scope="row">
                  {cell}
                </th>
              ) : (
                <td key={column}>{cell}</td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table></div>
  );
}
export function ChartMessage({
  loading,
  error,
  empty,
}: {
  loading?: boolean;
  error?: string;
  empty?: boolean;
}) {
  return error || empty ? (
    <p
      role="status"
      className="grid min-h-48 place-items-center text-sm text-muted-foreground"
    >
      {error ?? (loading ? "Loading chart…" : "No data for this range.")}
    </p>
  ) : loading ? (
    <p role="status" className="text-xs text-muted-foreground">
      Updating chart…
    </p>
  ) : null;
}
export function ChartLegend({
  series,
  hidden,
  onToggle,
  active,
  onActive,
}: {
  series: readonly ChartSeries[];
  hidden: readonly string[];
  onToggle: (id: string) => void;
  active?: string | null;
  onActive?: (id: string | null) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Chart series"
      className="flex flex-wrap gap-2"
      onKeyDown={(event) => legendKeys(event)}
    >
      {series.map((item, index) => (
        <button
          key={item.id}
          type="button"
          data-slot="chart-legend-item"
          aria-pressed={!hidden.includes(item.id)}
          onClick={() => onToggle(item.id)}
          onPointerEnter={() => onActive?.(item.id)}
          onPointerLeave={() => onActive?.(null)}
          onFocus={() => onActive?.(item.id)}
          onBlur={() => onActive?.(null)}
          data-active={active === item.id}
        >
          <span
            aria-hidden="true"
            style={{ background: item.color ?? chartColor(index) }}
            className="size-2 rounded-full"
          />
          {item.label}
        </button>
      ))}
    </div>
  );
}
export function legendKeys(event: KeyboardEvent<HTMLElement>) {
  const nodes = [
    ...event.currentTarget.querySelectorAll<HTMLButtonElement>("button"),
  ];
  const index = nodes.indexOf(document.activeElement as HTMLButtonElement);
  const target =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? nodes.length - 1
        : ["ArrowRight", "ArrowDown"].includes(event.key)
          ? (index + 1) % nodes.length
          : ["ArrowLeft", "ArrowUp"].includes(event.key)
            ? (index - 1 + nodes.length) % nodes.length
            : -1;
  if (target >= 0) {
    event.preventDefault();
    nodes[target]?.focus();
  }
}
export function pointKey(
  event: KeyboardEvent<HTMLElement>,
  active: number | null,
  length: number,
) {
  const index = active ?? length - 1;
  const step = Math.max(1, Math.floor(length / 6));
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? length - 1
        : event.key === "PageUp"
          ? index + step
          : event.key === "PageDown"
            ? index - step
            : ["ArrowRight", "ArrowUp"].includes(event.key)
              ? index + 1
              : ["ArrowLeft", "ArrowDown"].includes(event.key)
                ? index - 1
                : event.key === "Escape"
                  ? null
                  : undefined;
  if (next !== undefined) event.preventDefault();
  return next == null ? next : Math.max(0, Math.min(length - 1, next));
}
export function pathFor(
  data: readonly ChartDatum[],
  id: string,
  minimum: number,
  maximum: number,
  hidden = false,
) {
  if (!data.length) return "";
  const first = data[0].x ?? 0,
    last = data[data.length - 1].x ?? data.length - 1;
  const points = data.map((item, index) => ({
    x: (600 * ((item.x ?? index) - first)) / (last - first || 1),
    y: item.values[id],
  }));
  // Monotone cubic tangents (Fritsch-Carlson): the line is smooth through every point and never overshoots it.
  const ok = (value: number | undefined): value is number => value !== undefined && Number.isFinite(value);
  const slope = (k: number) => {
    const p = points[k], q = points[k + 1];
    return p && q && ok(p.y) && ok(q.y) ? (q.y - p.y) / (q.x - p.x || 1) : Number.NaN;
  };
  const tangents = points.map((_, k) => {
    const before = slope(k - 1), after = slope(k);
    if (!Number.isFinite(before)) return Number.isFinite(after) ? after : 0;
    if (!Number.isFinite(after)) return before;
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  const samples = Array.from({ length: 97 }, (_, index) => {
    const x = (index / 96) * 600;
    let right = points.findIndex((point) => point.x >= x);
    if (right < 0) right = points.length - 1;
    const left = Math.max(0, right - 1);
    const a = points[left],
      b = points[right];
    const valid = ok(a.y) && ok(b.y);
    const h = b.x - a.x || 1;
    const t = Math.min(1, Math.max(0, (x - a.x) / h));
    const value = valid
      ? (2 * t ** 3 - 3 * t ** 2 + 1) * a.y! + (t ** 3 - 2 * t ** 2 + t) * h * tangents[left]! + (-2 * t ** 3 + 3 * t ** 2) * b.y! + (t ** 3 - t ** 2) * h * tangents[right]!
      : Number.NaN;
    return [
      x,
      hidden ? 210 : 210 - ((value - minimum) / (maximum - minimum || 1)) * 200,
    ] as [number, number];
  });
  return (
    line<[number, number]>()
      .defined((point) => Number.isFinite(point[1]))
      .x((point) => point[0])
      .y((point) => point[1])
      .curve(curveMonotoneX)(samples) ?? ""
  );
}

export type ChartTipRow = { id?: string; label: ReactNode; value: ReactNode; color?: string; total?: boolean };

/**
 * The hover card that reads a point where it is, on the chart, so nothing under the plot changes height. Place it inside
 * a `relative` box the size of the plot; `x` and `y` are where the reading is, as fractions of that box. It sits to
 * the right of the point and flips left past 60% of the width; with `y` it sits above the point, or below it near the top.
 * It is hidden from assistive tech: keep a polite status line that says the same reading.
 */
export function ChartTip({ x, y, title, rows = [], note, ref }: { x: number; y?: number; title: ReactNode; rows?: readonly ChartTipRow[]; note?: ReactNode; ref?: Ref<HTMLDivElement> }) {
  const flip = x > 0.6;
  const below = y !== undefined && y < 0.4;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-slot="chart-tip"
      data-flip={flip || undefined}
      data-placed={y === undefined ? undefined : below ? "below" : "above"}
      style={{ left: `${Math.max(0, Math.min(1, x)) * 100}%`, ...(y === undefined ? {} : { top: `${Math.max(0, Math.min(1, y)) * 100}%` }) }}
    >
      <span data-slot="chart-tip-label">{title}</span>
      {rows.map((row, index) => (
        <span key={row.id ?? index} data-slot="chart-tip-row" data-total={row.total || undefined}>
          {row.color && <i style={{ background: row.color }} />}
          <span>{row.label}</span>
          <strong>{row.value}</strong>
        </span>
      ))}
      {note && <span data-slot="chart-tip-event">{note}</span>}
    </div>
  );
}

/**
 * One vertical wash per colour, strongest at the top and fading out, for areas and bars drawn as a line over a tint.
 * `opaque` mixes the colour into the background instead of fading it, for shapes that must hide what is behind them.
 */
export function ChartWashes({ id, colors, from = 0.3, to = 0.03, opaque = false }: { id: string; colors: readonly string[]; from?: number; to?: number; opaque?: boolean }) {
  const stop = (color: string, amount: number) =>
    opaque ? { stopColor: `color-mix(in srgb, ${color} ${Math.round(amount * 100)}%, var(--background))` } : { stopColor: color, stopOpacity: amount };
  return (
    <defs>
      {colors.map((color, index) => (
        <linearGradient key={index} id={`${id}-wash-${index}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" {...stop(color, from)} />
          <stop offset="1" {...stop(color, to)} />
        </linearGradient>
      ))}
    </defs>
  );
}
export const washFill = (id: string, index: number) => `url(#${id}-wash-${index})`;

/**
 * The hover card for charts drawn as HTML cells (grids, calendars, tiles): it finds the cell matching `selector` inside
 * its positioned parent and sits at that cell, measured after layout, so the chart passes no coordinates.
 */
export function ChartTipFor({ selector, ...props }: { selector: string; title: ReactNode; rows?: readonly ChartTipRow[]; note?: ReactNode }) {
  const tip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = tip.current;
    const box = node?.offsetParent as HTMLElement | null;
    const cell = box?.querySelector(selector);
    if (!node || !box || !cell) return;
    const outer = box.getBoundingClientRect(),
      inner = cell.getBoundingClientRect();
    // A large tile is read at its middle; a small cell from its edge, so the card never hides it.
    const large = inner.height > outer.height * 0.25;
    const x = (inner.left + inner.width / 2 - outer.left) / outer.width,
      y = (large ? inner.top + inner.height / 2 - outer.top : inner.top - outer.top) / outer.height;
    node.style.left = `${x * 100}%`;
    node.style.top = `${(y < 0.4 && !large ? (inner.bottom - outer.top) / outer.height : y) * 100}%`;
    node.dataset.flip = x > 0.6 ? "true" : "";
    if (x <= 0.6) delete node.dataset.flip;
    node.dataset.placed = y < 0.4 ? "below" : "above";
  });
  return <ChartTip ref={tip} x={0} y={0.5} {...props} />;
}

/** The analytics headline: a rolling figure, a change pill against the earlier value, and a short comparison. */
export function AnFigure({
  value,
  previous,
  prefix = "",
  suffix = "",
  decimals = 0,
  goodWhen = "up",
  vs,
  sub,
}: {
  value: number;
  previous?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  goodWhen?: "up" | "down";
  /** Shown after the pill, e.g. "+$20,400 vs September". */
  vs?: ReactNode;
  /** One muted line under the figure, e.g. "Ending MRR". */
  sub?: ReactNode;
}) {
  const change = previous ? ((value - previous) / Math.abs(previous)) * 100 : null;
  const up = value >= (previous ?? value);
  return (
    <>
      <div data-slot="an-figure">
        <AnimatedCounter value={value} prefix={prefix} suffix={suffix} decimals={decimals} animateOnView />
        {change !== null && (
          <span data-slot="an-delta" data-tone={up === (goodWhen === "up") ? "good" : "bad"}>
            <svg viewBox="0 0 10 10" aria-hidden="true">
              <path d={up ? "M3 7 7 3M4 3h3v3" : "M3 3l4 4M4 7h3V4"} />
            </svg>
            <span className="sr-only">{up ? "up" : "down"} </span>
            {Math.abs(change).toFixed(1)}%
          </span>
        )}
        {vs && <span data-slot="an-vs">{vs}</span>}
      </div>
      {sub && <p data-slot="an-sub">{sub}</p>}
    </>
  );
}
