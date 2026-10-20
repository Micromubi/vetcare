import React from 'react';

// Small dependency-free SVG chart: a line of points plus an optional shaded reference band (e.g. breed growth range).
// points: [{ x: number, y: number, label? }], band: [{ x, min, max }]
export default function LineChart({ points = [], band = [], xLabel = '', yLabel = '', height = 220, yFormat = (v) => v, xFormat = (v) => v, color = 'var(--accent)' }) {
  const W = 640, H = height, P = { l: 52, r: 16, t: 14, b: 38 };
  const xs = [...points.map((p) => p.x), ...band.map((b) => b.x)];
  const ys = [...points.map((p) => p.y), ...band.flatMap((b) => [b.min, b.max])];
  if (!xs.length) return <div className="chart-empty muted small">No data yet</div>;
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (x0 === x1) { x0 -= 1; x1 += 1; }
  const pad = (y1 - y0 || Math.abs(y1) || 1) * 0.12;
  y0 = Math.max(0, y0 - pad); y1 += pad;
  const sx = (x) => P.l + ((x - x0) / (x1 - x0)) * (W - P.l - P.r);
  const sy = (y) => H - P.b - ((y - y0) / (y1 - y0)) * (H - P.t - P.b);
  const ticks = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  const sorted = [...points].sort((a, b) => a.x - b.x);
  const bandSorted = [...band].sort((a, b) => a.x - b.x);
  const bandPath = bandSorted.length > 1
    ? `M${bandSorted.map((b) => `${sx(b.x)},${sy(b.max)}`).join('L')}L${[...bandSorted].reverse().map((b) => `${sx(b.x)},${sy(b.min)}`).join('L')}Z`
    : null;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${yLabel} chart`}>
      {ticks(y0, y1, 4).map((v, i) => (
        <g key={i}>
          <line x1={P.l} x2={W - P.r} y1={sy(v)} y2={sy(v)} className="chart-grid" />
          <text x={P.l - 8} y={sy(v) + 4} textAnchor="end" className="chart-tick">{yFormat(+v.toFixed(2))}</text>
        </g>
      ))}
      {ticks(x0, x1, 4).map((v, i) => (
        <text key={i} x={sx(v)} y={H - P.b + 18} textAnchor="middle" className="chart-tick">{xFormat(v)}</text>
      ))}
      {bandPath && <path d={bandPath} className="chart-band" />}
      {sorted.length > 1 && <polyline points={sorted.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
      {sorted.map((p, i) => (
        <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r="4" fill="var(--surface)" stroke={color} strokeWidth="2.5"><title>{p.label || `${xFormat(p.x)}: ${p.y}`}</title></circle>
      ))}
      <text x={W - P.r} y={H - 6} textAnchor="end" className="chart-axis">{xLabel}</text>
      <text x={P.l} y={P.t - 2} className="chart-axis">{yLabel}</text>
    </svg>
  );
}
