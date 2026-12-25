import {
  addDays, formatWeight, fromKg, weeklyAverages, weightScale, type Week, type Weight, type WeightUnit,
} from '@homebase/core';
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';

const LEFT = 44, RIGHT = 18, TOP = 34, BOTTOM = 28;

export const shortDate = (date: string) =>
  new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

// Weekly averages as the line, with the single days as faint dots behind it.
export function WeightGraph({ weights, goal, unit }: { weights: Weight[]; goal: number | null; unit: WeightUnit }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [hoverStart, setHoverStart] = useState<string | null>(null);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const height = Math.round(Math.min(400, Math.max(230, width * 0.45)));
  const weeks = weeklyAverages(weights);
  const { lo, hi, ticks } = weightScale([...weights.map(w => w.kg), ...(goal ? [goal] : [])], unit);
  const start = Date.parse(weeks[0].start), end = Date.parse(addDays(weeks[weeks.length - 1].start, 6));
  const x = (date: string) => LEFT + (Date.parse(date) - start) / (end - start) * (width - LEFT - RIGHT);
  const y = (kg: number) => TOP + (hi - fromKg(kg, unit)) / (hi - lo) * (height - TOP - BOTTOM);
  const weekX = (w: Week) => x(addDays(w.start, 3)); // the middle of the week
  const every = Math.ceil(weeks.length / Math.max(1, Math.floor((width - LEFT - RIGHT) / 80)));
  const hover = weeks.find(w => w.start === hoverStart);

  function show(e: PointerEvent<SVGSVGElement>) {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setHoverStart(weeks.reduce((a, b) => (Math.abs(weekX(b) - px) < Math.abs(weekX(a) - px) ? b : a)).start);
  }

  return (
    <figure>
      <figcaption className="legend">
        <span><i className="line" />Weekly average</span>
        <span><i className="dot" />Single days</span>
        {goal && <span><i className="dash" />Goal</span>}
      </figcaption>
      <div className="chart" ref={box}>
        <svg width={width} height={height} role="img" aria-label="Weight by week; the weeks are listed below"
          onPointerMove={show} onPointerDown={show} onPointerLeave={() => setHoverStart(null)}>
          {ticks.map(v => {
            const ty = TOP + (hi - v) / (hi - lo) * (height - TOP - BOTTOM);
            return (
              <g key={v}>
                <line x1={LEFT} x2={width - RIGHT} y1={ty} y2={ty} stroke="var(--line)" />
                <text x={LEFT - 8} y={ty + 4} textAnchor="end">{Number(v.toFixed(1))}</text>
              </g>
            );
          })}
          {weeks.map((w, i) => (weeks.length - 1 - i) % every === 0 && (
            <text key={w.start} x={weekX(w)} y={height - 8} textAnchor="middle">{shortDate(w.start)}</text>
          ))}
          {goal && (
            <line x1={LEFT} x2={width - RIGHT} y1={y(goal)} y2={y(goal)}
              stroke="var(--muted)" strokeWidth={2} strokeDasharray="6 5" />
          )}
          {hover && <line x1={weekX(hover)} x2={weekX(hover)} y1={TOP} y2={height - BOTTOM} stroke="var(--muted)" />}
          {weights.map(w => <circle key={w.date} cx={x(w.date)} cy={y(w.kg)} r={2.5} fill="var(--muted)" opacity={0.55} />)}
          <polyline points={weeks.map(w => `${weekX(w)},${y(w.kg)}`).join(' ')}
            fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" />
          {(weeks.length <= 30 ? weeks : hover ? [hover] : []).map(w => (
            <circle key={w.start} cx={weekX(w)} cy={y(w.kg)} r={w === hover ? 6 : 4}
              fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
          ))}
        </svg>
        {hover && (
          <div className="tip" style={{ left: Math.min(width - 110, Math.max(110, weekX(hover))) }}>
            {formatWeight(hover.kg, unit)} · week of {shortDate(hover.start)}
          </div>
        )}
      </div>
    </figure>
  );
}
