"use client";

// Small dependency-free SVG charts that follow the app theme (light/dark).

import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";

const COLORS = {
  brand: { fill: "fill-brand", stroke: "stroke-brand", bg: "bg-brand" },
  amber: {
    fill: "fill-amber-500",
    stroke: "stroke-amber-500",
    bg: "bg-amber-500",
  },
  lime: {
    fill: "fill-lime-500",
    stroke: "stroke-lime-500",
    bg: "bg-lime-500",
  },
  sky: { fill: "fill-sky-500", stroke: "stroke-sky-500", bg: "bg-sky-500" },
  blue: { fill: "fill-blue-500", stroke: "stroke-blue-500", bg: "bg-blue-500" },
  green: {
    fill: "fill-green-500",
    stroke: "stroke-green-500",
    bg: "bg-green-500",
  },
  red: { fill: "fill-red-500", stroke: "stroke-red-500", bg: "bg-red-500" },
  rose: { fill: "fill-rose-500", stroke: "stroke-rose-500", bg: "bg-rose-500" },
} as const;

export type ChartColor = keyof typeof COLORS;

type Series = { label: string; values: number[]; color: ChartColor };

const compact = (n: number) => (n >= 1000 ? `${n / 1000}k` : String(n));

// Rounds the top of the axis up so the grid lines land on round numbers
function niceMax(value: number, steps: number) {
  if (value <= 0) return steps;
  const rough = value / steps;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  return Math.ceil(rough / magnitude) * magnitude * steps;
}

type TipRow = { label: string; value: string; color?: ChartColor };
type TipContent = { title?: string; rows: TipRow[]; index?: number };
type Tip = TipContent & { x: number; y: number; width: number; height: number };

// Tooltip shown on hover (mouse) or on click/tap, positioned next to the pointer
// inside a `relative` container; a tap outside the chart dismisses it
function useTip() {
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const isOpen = tip !== null;

  useEffect(() => {
    if (!isOpen) return;
    const onOutside = (e: globalThis.PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setTip(null);
    };
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [isOpen]);

  const show = (
    e: { clientX: number; clientY: number },
    content: TipContent,
  ) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setTip({
      ...content,
      x: e.clientX - box.left,
      y: e.clientY - box.top,
      width: box.width,
      height: box.height,
    });
  };
  const hide = () => setTip(null);

  // Touch has no hover, so it only reacts to taps
  const bind = (content: TipContent) => ({
    onPointerMove: (e: PointerEvent) => {
      if (e.pointerType !== "touch") show(e, content);
    },
    onPointerLeave: (e: PointerEvent) => {
      if (e.pointerType !== "touch") hide();
    },
    onClick: (e: { clientX: number; clientY: number }) => show(e, content),
  });

  return { ref, tip, bind };
}

function Tooltip({ tip }: { tip: Tip }) {
  const flip = tip.x > tip.width / 2;
  const top = Math.min(Math.max(tip.y, 40), Math.max(tip.height - 40, 40));

  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 w-64 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-card"
      style={{
        left: tip.x,
        top,
        transform: `translate(${flip ? "calc(-100% - 12px)" : "12px"}, -50%)`,
      }}
    >
      {tip.title && (
        <p className="mb-1.5 font-semibold text-foreground">{tip.title}</p>
      )}
      <ul className="space-y-1">
        {tip.rows.map((row) => (
          <li
            key={row.label}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 whitespace-nowrap text-muted">
              {row.color && (
                <span
                  className={`h-2 w-2 rounded-full ${COLORS[row.color].bg}`}
                />
              )}
              {row.label}
            </span>
            <span className="font-semibold text-foreground">{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
export function Legend({
  items,
}: {
  items: { label: string; color: ChartColor }[];
}) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${COLORS[item.color].bg}`}
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

const W = 640;
const H = 280;
const LEFT = 44;
const RIGHT = 8;
const TOP = 12;
const BOTTOM = 28;
const INNER_W = W - LEFT - RIGHT;
const INNER_H = H - TOP - BOTTOM;

type AxisChartProps = {
  labels: string[];
  series: Series[];
  format: (n: number) => string;
  formatTick?: (n: number) => string;
  ariaLabel: string;
  // Draws a dashed average line per series (months without a value are skipped)
  avgLine?: boolean;
};

function Grid({
  max,
  y,
  formatTick,
}: {
  max: number;
  y: (v: number) => number;
  formatTick: (n: number) => string;
}) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => {
        const tick = (max / 4) * i;
        return (
          <g key={i}>
            <line
              x1={LEFT}
              x2={W - RIGHT}
              y1={y(tick)}
              y2={y(tick)}
              strokeWidth={1}
              className="stroke-line"
            />
            <text
              x={LEFT - 6}
              y={y(tick) + 3}
              textAnchor="end"
              className="fill-muted text-[10px]"
            >
              {formatTick(tick)}
            </text>
          </g>
        );
      })}
    </>
  );
}

export function GroupedBarChart({
  labels,
  series,
  format,
  formatTick,
  ariaLabel,
  avgLine,
}: AxisChartProps) {
  const { ref, tip, bind } = useTip();
  const max = niceMax(Math.max(...series.flatMap((s) => s.values)), 4);
  const averages = series.map((s) => {
    const present = s.values.filter((v) => v > 0);
    return present.length
      ? present.reduce((a, b) => a + b, 0) / present.length
      : null;
  });
  const groupW = INNER_W / labels.length;
  const barW = Math.min(18, (groupW * 0.7) / series.length);
  const y = (v: number) => TOP + INNER_H - (v / max) * INNER_H;

  // Value tags on the vertical axis, nudged apart when the averages are close
  const TAG_H = 14;
  const avgTags = avgLine
    ? series
        .flatMap((s, j) =>
          averages[j] === null
            ? []
            : [
                {
                  color: s.color,
                  text: format(averages[j]),
                  y: y(averages[j]),
                },
              ],
        )
        .sort((a, b) => a.y - b.y)
        .reduce<{ color: ChartColor; text: string; y: number }[]>(
          (acc, tag) => {
            const prev = acc[acc.length - 1];
            acc.push({
              ...tag,
              y: prev ? Math.max(tag.y, prev.y + TAG_H + 1) : tag.y,
            });
            return acc;
          },
          [],
        )
    : [];

  return (
    <div className="overflow-x-auto">
      <div ref={ref} className="relative min-w-120">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={ariaLabel}
          className="h-auto w-full"
        >
          <Grid max={max} y={y} formatTick={formatTick ?? compact} />
          {labels.map((label, i) => {
            const center = LEFT + i * groupW + groupW / 2;
            return (
              <g key={label}>
                {tip?.index === i && (
                  <rect
                    x={LEFT + i * groupW}
                    y={TOP}
                    width={groupW}
                    height={INNER_H}
                    rx={4}
                    className="fill-foreground/5"
                  />
                )}
                {series.map((s, j) => (
                  <rect
                    key={s.label}
                    x={center - (series.length * barW) / 2 + j * barW}
                    y={y(s.values[i])}
                    width={barW - 2}
                    height={TOP + INNER_H - y(s.values[i])}
                    rx={2}
                    className={COLORS[s.color].fill}
                  />
                ))}
                <text
                  x={center}
                  y={H - 8}
                  textAnchor="middle"
                  className="fill-muted text-[10px]"
                >
                  {label}
                </text>
              </g>
            );
          })}
          {avgLine &&
            series.map((s, j) => {
              const avg = averages[j];
              if (avg === null) return null;
              return (
                <line
                  key={s.label}
                  x1={LEFT}
                  x2={W - RIGHT}
                  y1={y(avg)}
                  y2={y(avg)}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  className={`${COLORS[s.color].stroke} pointer-events-none`}
                />
              );
            })}
          {avgTags.map((tag) => {
            const width = tag.text.length * 6 + 8;
            return (
              <g key={tag.color} className="pointer-events-none">
                <rect
                  x={Math.max(0, LEFT - width)}
                  y={tag.y - TAG_H / 2}
                  width={Math.min(width, LEFT)}
                  height={TAG_H}
                  rx={3}
                  className={COLORS[tag.color].fill}
                />
                <text
                  x={LEFT - 4}
                  y={tag.y + 3.5}
                  textAnchor="end"
                  className="fill-white text-[10px] font-semibold"
                >
                  {tag.text}
                </text>
              </g>
            );
          })}
          {labels.map((label, i) => (
            <rect
              key={label}
              x={LEFT + i * groupW}
              y={TOP}
              width={groupW}
              height={INNER_H + BOTTOM}
              className="fill-transparent"
              {...bind({
                index: i,
                title: label,
                rows: series.map((s) => ({
                  label: s.label,
                  value: format(s.values[i]),
                  color: s.color,
                })),
              })}
            />
          ))}
        </svg>
        {tip && <Tooltip tip={tip} />}
      </div>
    </div>
  );
}

// Percent axis (0-100)
export function LineChart({
  labels,
  series,
  format,
  ariaLabel,
}: AxisChartProps) {
  const { ref, tip, bind } = useTip();
  const max = 100;
  const step = INNER_W / labels.length;
  const x = (i: number) => LEFT + i * step + step / 2;
  const y = (v: number) => TOP + INNER_H - (v / max) * INNER_H;

  return (
    <div className="overflow-x-auto">
      <div ref={ref} className="relative min-w-120">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={ariaLabel}
          className="h-auto w-full"
        >
          <Grid max={max} y={y} formatTick={(n) => `${n}%`} />
          {tip?.index !== undefined && (
            <rect
              x={LEFT + tip.index * step}
              y={TOP}
              width={step}
              height={INNER_H}
              rx={4}
              className="fill-foreground/5"
            />
          )}
          {labels.map((label, i) => (
            <text
              key={label}
              x={x(i)}
              y={H - 8}
              textAnchor="middle"
              className="fill-muted text-[10px]"
            >
              {label}
            </text>
          ))}
          {series.map((s) => (
            <g key={s.label}>
              <polyline
                fill="none"
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
                points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
                className={COLORS[s.color].stroke}
              />
              {s.values.map((v, i) => (
                <circle
                  key={labels[i]}
                  cx={x(i)}
                  cy={y(v)}
                  r={tip?.index === i ? 5 : 3.5}
                  className={COLORS[s.color].fill}
                />
              ))}
            </g>
          ))}
          {labels.map((label, i) => (
            <rect
              key={label}
              x={LEFT + i * step}
              y={TOP}
              width={step}
              height={INNER_H + BOTTOM}
              className="fill-transparent"
              {...bind({
                index: i,
                title: label,
                rows: series.map((s) => ({
                  label: s.label,
                  value: format(s.values[i]),
                  color: s.color,
                })),
              })}
            />
          ))}
        </svg>
        {tip && <Tooltip tip={tip} />}
      </div>
    </div>
  );
}
type Segment = { label: string; value: number; color: ChartColor };

export function DonutChart({
  segments,
  centerLabel,
  format,
  ariaLabel,
}: {
  segments: Segment[];
  centerLabel: string;
  format: (n: number) => string;
  ariaLabel: string;
}) {
  const R = 42;
  const C = 2 * Math.PI * R;
  const total = segments.reduce((s, x) => s + x.value, 0);
  const { ref, tip, bind } = useTip();

  const arcs = segments.reduce<(Segment & { len: number; start: number })[]>(
    (acc, s) => {
      const prev = acc[acc.length - 1];
      acc.push({
        ...s,
        len: total ? (s.value / total) * C : 0,
        start: prev ? prev.start + prev.len : 0,
      });
      return acc;
    },
    [],
  );

  return (
    <div
      ref={ref}
      className="relative flex flex-col items-center gap-5 sm:flex-row xl:flex-col 2xl:flex-row"
    >
      <div className="relative h-40 w-40 shrink-0">
        <svg
          viewBox="0 0 120 120"
          role="img"
          aria-label={ariaLabel}
          className="h-full w-full -rotate-90"
        >
          <circle
            cx="60"
            cy="60"
            r={R}
            fill="none"
            strokeWidth="16"
            className="stroke-surface-muted"
          />
          {arcs.map((a) => (
            <circle
              key={a.label}
              cx="60"
              cy="60"
              r={R}
              fill="none"
              strokeWidth="16"
              strokeDasharray={`${a.len} ${C - a.len}`}
              strokeDashoffset={-a.start}
              className={COLORS[a.color].stroke}
              {...bind({
                title: a.label,
                rows: [
                  {
                    label: `${total ? Math.round((a.value / total) * 100) : 0}%`,
                    value: format(a.value),
                    color: a.color,
                  },
                ],
              })}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-muted">{centerLabel}</span>
          <span className="text-base font-bold text-foreground">
            {format(total)}
          </span>
        </div>
      </div>

      <ul className="w-full space-y-2 text-sm">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 text-foreground">
              <span
                className={`h-2.5 w-2.5 rounded-full ${COLORS[s.color].bg}`}
              />
              {s.label}
            </span>
            <span className="shrink-0 whitespace-nowrap text-muted">
              {format(s.value)} ·{" "}
              {total ? Math.round((s.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
      {tip && <Tooltip tip={tip} />}
    </div>
  );
}

export function BarList({
  items,
  format,
}: {
  items: { label: string; value: number }[];
  format: (n: number) => string;
}) {
  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1 flex justify-between gap-3 text-sm">
            <span className="text-foreground">{item.label}</span>
            <span className="text-muted">{format(item.value)}</span>
          </div>
          <div className="h-2 rounded-full bg-surface-muted">
            <div
              className="h-2 rounded-full bg-brand"
              style={{ width: `${(item.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
