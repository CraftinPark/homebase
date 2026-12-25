import type { Art } from '@homebase/core';
import type { CSSProperties } from 'react';

// Pixel art, `size` CSS pixels per art pixel. Several frames play in a loop; the timing is in the CSS.
export function Pixels({ art, size, className = '', label }: { art: Art | Art[]; size: number; className?: string; label?: string }) {
  const frames = Array.isArray(art) ? art : [art];
  const width = frames[0].rows[0].length, height = frames[0].rows.length;
  return (
    <svg className={`pixels ${className}`} width={width * size} height={height * size} viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
      {frames.map((frame, i) => (
        <g key={i} className={frames.length > 1 ? `frame of-${frames.length}` : undefined} style={{ '--frame': i } as CSSProperties}>
          {frame.rows.flatMap((row, y) => [...row.matchAll(/([^.])\1*/g)].map(run => (
            <rect key={`${run.index},${y}`} x={run.index} y={y} width={run[0].length} height={1} fill={frame.colors[run[1]]} />
          )))}
        </g>
      ))}
    </svg>
  );
}
