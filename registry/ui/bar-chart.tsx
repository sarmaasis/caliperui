"use client";
import { useEffect, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent } from "react";
import { cn } from "./lib/cn";
import "./bar-chart.css";

export type BarSeries = { id: string; label: string; color?: string };
export type BarDatum = { label: string; values: Readonly<Record<string, number>> };

export type BarChartProps = Omit<ComponentProps<"div">, "children"> & {
  label: string;
  /** One series: a value per bar. Use `series` and `data` instead for several. */
  values?: readonly number[];
  /** One short label per bar, for the one-series form. */
  labels?: readonly string[];
  /** Several series, drawn in this order and named in the readout. */
  series?: readonly BarSeries[];
  /** One entry per category, with a value for each series id. Reordering it moves the bars to their new places. */
  data?: readonly BarDatum[];
  /** Series side by side, or piled into one bar per category. */
  layout?: "grouped" | "stacked";
  orientation?: "vertical" | "horizontal";
  /** How a value reads on the axis and in the readout; defaults to the number as is. */
  format?: (value: number) => string;
};

/** A round step (1, 2, 2.5 or 5 × 10ⁿ) that splits the peak into about four bands. */
function niceStep(peak: number) {
  const rough = peak / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  return ([1, 2, 2.5, 5, 10].find((step) => step * power >= rough) ?? 10) * power;
}

const pct = (fraction: number) => `${fraction * 100}%`;
/** Ink for the lead series, then lighter steps of it; see-through so they sit on any surface. */
const tones = [100, 55, 32, 18].map((share) => (share === 100 ? "var(--foreground)" : `color-mix(in oklab, var(--foreground) ${share}%, transparent)`));
const colorOf = (item: BarSeries, index: number) => item.color ?? tones[index % tones.length]!;

/**
 * Bars against a ruler, one series or several, grouped or stacked, standing or lying down, in ink and lighter steps of
 * it. Every bar is placed by its box, so changing the layout, the orientation, the order or the data moves each bar to
 * its new place instead of redrawing. The readout above names each series and shows the latest category; pointing at a
 * category (or arrowing through them) reads that one instead, tints its lead bar with the accent and draws a hairline
 * from it to the scale, where the axis shows its value. The values are also a hidden table, so a screen reader gets
 * every number.
 */
export function BarChart({
  label,
  values,
  labels,
  series: seriesProp,
  data: dataProp,
  layout = "grouped",
  orientation = "vertical",
  format = (value) => value.toLocaleString(),
  className,
  ...props
}: BarChartProps) {
  const series: readonly BarSeries[] = seriesProp ?? [{ id: "value", label }];
  const data: readonly BarDatum[] =
    dataProp ?? (values ?? []).map((value, index) => ({ label: labels?.[index] ?? "", values: { value } }));
  const named = Boolean(dataProp || labels);
  const stacked = layout === "stacked" && series.length > 1;
  const horizontal = orientation === "horizontal";

  // Bars grow from zero once the chart is on screen; the same transitions that move them later do the growing.
  const root = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const element = root.current;
    if (!element || typeof IntersectionObserver === "undefined") return setShown(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const [active, setActive] = useState<number | null>(null);

  const totals = data.map((datum) => series.reduce((sum, item) => sum + Math.max(0, datum.values[item.id] ?? 0), 0));
  const peak = Math.max(1, ...(stacked ? totals : data.flatMap((datum) => series.map((item) => datum.values[item.id] ?? 0))));
  const step = niceStep(peak);
  const top = step * Math.ceil(peak / step);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);

  // Stable keys survive a reorder, so each category keeps its bars and slides to its new slot.
  const seen = new Map<string, number>();
  const keys = data.map((datum) => {
    const count = seen.get(datum.label) ?? 0;
    seen.set(datum.label, count + 1);
    return `${datum.label}:${count}`;
  });

  const n = Math.max(1, data.length);
  const m = series.length;
  const slot = 1 / n;
  // The share of a slot the bars take: a single bar or a pile is slim, a group a wider cluster.
  const body = stacked || m === 1 ? 0.46 : Math.min(0.8, 0.36 + m * 0.12);
  /** A box in the plot as fractions: `along` runs across the categories, `from`/`length` along the value axis. */
  const box = (along: number, size: number, from: number, length: number): CSSProperties =>
    horizontal
      ? { top: pct(along), height: pct(size), left: pct(from), width: pct(length) }
      : { left: pct(along), width: pct(size), top: pct(1 - from - length), height: pct(length) };

  const move = (event: KeyboardEvent) => {
    if (event.key === "Escape") return setActive(null);
    if (!data.length) return;
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      return setActive(event.key === "Home" ? 0 : data.length - 1);
    }
    const next = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[event.key];
    if (!next) return;
    event.preventDefault();
    setActive(active === null ? 0 : (active + next + data.length) % data.length);
  };

  const reading = active !== null && active < data.length ? active : null;
  // The readout rests on the latest category; the hairline only shows while one is being read.
  const shownIndex = reading ?? data.length - 1;
  const shownDatum = data[shownIndex];
  const measure = (() => {
    if (!shownDatum) return null;
    const value = stacked ? totals[shownIndex]! : Math.max(0, ...series.map((item) => shownDatum.values[item.id] ?? 0));
    const end = shown ? value / top : 0;
    const near = shownIndex * slot + (slot - slot * body) / 2;
    const style: CSSProperties = horizontal
      ? { left: pct(end), top: pct(near + slot * body), bottom: 0 }
      : { bottom: pct(end), left: 0, width: pct(near) };
    return { value, style };
  })();
  const valueOf = (datum: BarDatum, id: string) => format(datum.values[id] ?? 0);

  return (
    <div
      ref={root}
      data-slot="bar-chart"
      data-orientation={orientation}
      data-layout={stacked ? "stacked" : m > 1 ? "grouped" : "single"}
      role="figure"
      aria-label={label}
      className={cn("flex min-w-0 flex-col gap-3", horizontal ? "pl-28" : "pl-12", className)}
      {...props}
    >
      {shownDatum && (
        <div aria-hidden="true" data-slot="bar-readout" data-reading={reading !== null || undefined}>
          <span data-slot="bar-readout-label">{shownDatum.label || `Bar ${shownIndex + 1}`}</span>
          {m === 1 ? (
            <strong data-slot="bar-readout-value">{valueOf(shownDatum, series[0]!.id)}</strong>
          ) : (
            <>
              {series.map((item, s) => (
                <span key={item.id} data-slot="bar-readout-item">
                  <i style={{ background: reading !== null && s === 0 && !item.color ? "var(--chart-1)" : colorOf(item, s) }} />
                  {item.label}
                  <strong>{valueOf(shownDatum, item.id)}</strong>
                </span>
              ))}
              {stacked && (
                <span data-slot="bar-readout-item" data-total="">
                  Total
                  <strong>{format(totals[shownIndex]!)}</strong>
                </span>
              )}
            </>
          )}
        </div>
      )}
      <div
        data-slot="bar-plot"
        data-reading={reading !== null || undefined}
        tabIndex={0}
        role="group"
        aria-label={`${label}. Use the arrow keys to read each ${named ? "category" : "bar"}.`}
        className={cn("relative min-h-40 flex-1", horizontal ? "mb-6" : named && "mb-10")}
        style={horizontal ? { minHeight: n * 36 } : undefined}
        onKeyDown={move}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
      >
        <div aria-hidden="true">
          <span data-slot="bar-axis" />
          {ticks.map((tick) => (
            <span key={tick} data-slot="bar-tick" data-base={tick === 0 || undefined} data-last={tick === top || undefined} style={horizontal ? { left: pct(tick / top) } : { bottom: pct(tick / top) }}>
              <span>{format(tick)}</span>
            </span>
          ))}
          {data.map((datum, index) => (
            <span
              key={`band-${keys[index]}`}
              data-slot="bar-band"
              data-active={reading === index || undefined}
              style={horizontal ? { top: pct(index * slot), height: pct(slot) } : { left: pct(index * slot), width: pct(slot) }}
              onPointerEnter={() => setActive(index)}
              onPointerDown={() => setActive(index)}
            >
              {named && <span data-slot="bar-category">{datum.label}</span>}
            </span>
          ))}
          {data.map((datum, index) => {
            let below = 0;
            const width = slot * body;
            const start = index * slot + (slot - width) / 2;
            return series.map((item, s) => {
              const value = shown ? Math.max(0, datum.values[item.id] ?? 0) / top : 0;
              const from = stacked ? below : 0;
              below += value;
              const single = stacked || m === 1;
              // One series reads as a grey run up to the latest bar in ink; the bar being read takes the accent.
              const color = m === 1 && !item.color && index < data.length - 1 ? tones[2]! : colorOf(item, s);
              const lit = reading === index && s === 0 && !item.color;
              return (
                <span
                  key={`${keys[index]}-${item.id}`}
                  data-slot="bar"
                  data-active={reading === index || undefined}
                  style={{
                    ...box(single ? start : start + (width / m) * s, single ? width : width / m, from, value),
                    background: lit ? "var(--chart-1)" : color,
                    "--i": index,
                  } as CSSProperties}
                />
              );
            });
          })}
        </div>
        {measure && (
          <span aria-hidden="true" data-slot="bar-measure" data-shown={reading !== null || undefined} style={measure.style}>
            <span>{format(measure.value)}</span>
          </span>
        )}
        <span className="sr-only" aria-live="polite">
          {reading !== null &&
            shownDatum &&
            `${shownDatum.label || `Bar ${reading + 1}`}: ${series
              .map((item) => `${m > 1 ? `${item.label} ` : ""}${valueOf(shownDatum, item.id)}`)
              .join(", ")}${stacked ? `, total ${format(totals[reading]!)}` : ""}`}
        </span>
      </div>
      <div className="sr-only">
        <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{named ? "Category" : "Bar"}</th>
            {series.map((item) => (
              <th key={item.id} scope="col">
                {item.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((datum, index) => (
            <tr key={keys[index]}>
              <th scope="row">{datum.label || index + 1}</th>
              {series.map((item) => (
                <td key={item.id}>{valueOf(datum, item.id)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
