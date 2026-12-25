import { formatWeight, fromKg, weightScale, type Weight, type WeightUnit } from '@homebase/core';
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';

const W = 600, H = 220, LEFT = 44, RIGHT = 16, TOP = 34, BOTTOM = 26;

export function WeightChart({ weights, goal, unit }: { weights: Weight[]; goal: number | null; unit: WeightUnit }) {
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const tip = useRef<HTMLDivElement>(null);
  const { lo, hi, ticks } = weightScale(weights, goal, unit);
  const first = weights[0], last = weights[weights.length - 1];
  const start = Date.parse(first.date), end = Date.parse(last.date);
  const x = (w: Weight) => LEFT + (Date.parse(w.date) - start) / (end - start) * (W - LEFT - RIGHT);
  const y = (value: number) => TOP + (hi - value) / (hi - lo) * (H - TOP - BOTTOM);
  const hover = weights.find(w => w.date === hoverDate);
  const marked = hover ?? last;
  const goalY = goal && y(fromKg(goal, unit));

  // Keep the tooltip inside the chart.
  useLayoutEffect(() => {
    const el = tip.current;
    if (!el || !hover) return;
    const width = el.parentElement!.clientWidth, half = el.offsetWidth / 2 + 2;
    el.style.left = `${Math.min(width - half, Math.max(half, x(hover) / W * width))}px`;
  });

  function show(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - box.left) / box.width * W;
    setHoverDate(weights.reduce((a, b) => (Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a)).date);
  }

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Weight over time; the entries are listed below"
        onPointerMove={show} onPointerDown={show} onPointerLeave={() => setHoverDate(null)}>
        {ticks.map(v => (
          <g key={v}>
            <line x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} stroke="var(--line)" />
            <text x={LEFT - 6} y={y(v) + 4} textAnchor="end">{v.toFixed(1)}</text>
          </g>
        ))}
        {goalY && (
          <>
            <line x1={LEFT} x2={W - RIGHT} y1={goalY} y2={goalY} stroke="var(--muted)" strokeWidth={2} strokeDasharray="6 5" />
            <text x={W - RIGHT} y={goalY - 6} textAnchor="end">Goal</text>
          </>
        )}
        <polyline points={weights.map(w => `${x(w)},${y(fromKg(w.kg, unit))}`).join(' ')}
          fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" />
        <text x={LEFT} y={H - 8}>{first.date}</text>
        <text x={W - RIGHT} y={H - 8} textAnchor="end">{last.date}</text>
        {hover && <line x1={x(hover)} x2={x(hover)} y1={TOP} y2={H - BOTTOM} stroke="var(--muted)" />}
        <circle cx={x(marked)} cy={y(fromKg(marked.kg, unit))} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
      </svg>
      {hover && <div ref={tip} className="tip">{formatWeight(hover.kg, unit)} · {hover.date}</div>}
    </div>
  );
}
