import React from 'react';

// Wordless sign pictures for the Simple level: a dog outline, the affected body region highlighted,
// and a symbol for the problem. Original artwork (no licence needed). viewBox 0 0 200 140, dog faces right.
const REGION = {
  head: [158, 46, 20], eye: [166, 42, 8], ear: [150, 26, 11], mouth: [182, 60, 11], chest: [128, 76, 20],
  belly: [94, 86, 24], rear: [44, 66, 18], leg: [132, 116, 13], skin: [92, 60, 34], whole: [100, 70, 70],
};

function Glyph({ g, x, y, c }) {
  const s = { stroke: c, strokeWidth: 3.2, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (g) {
    case 'blood': return <path d={`M${x} ${y - 11} C ${x + 8} ${y - 1}, ${x + 8} ${y + 9}, ${x} ${y + 9} C ${x - 8} ${y + 9}, ${x - 8} ${y - 1}, ${x} ${y - 11} Z`} fill={c} />;
    case 'drops': return <g fill={c}>{[[-7, 0], [5, -6], [4, 8]].map(([dx, dy], i) => <path key={i} d={`M${x + dx} ${y + dy - 6} c 4 5, 4 9, 0 9 c -4 0, -4 -4, 0 -9 Z`} />)}</g>;
    case 'poison': return <g><rect x={x - 8} y={y - 6} width="16" height="18" rx="3" fill={c} /><rect x={x - 4} y={y - 12} width="8" height="6" fill={c} /><path d={`M${x - 4} ${y + 1} l8 8 M${x + 4} ${y + 1} l-8 8`} stroke="#fff" strokeWidth="2.4" /></g>;
    case 'snake': return <path d={`M${x - 16} ${y + 6} q 8 -12 16 0 t 16 0`} {...s} strokeWidth="4" />;
    case 'bite': return <g {...s}><path d={`M${x - 12} ${y - 4} l4 8 l4 -8 l4 8 l4 -8 l4 8`} /><path d={`M${x - 12} ${y + 8} h24`} /></g>;
    case 'breath': return <g {...s}><path d={`M${x - 14} ${y - 6} h18 a5 5 0 1 0 -5 -5`} /><path d={`M${x - 14} ${y + 2} h24 a5 5 0 1 1 -5 5`} /></g>;
    case 'sun': return <g {...s}><circle cx={x} cy={y} r="7" fill={c} />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d={`M${x + Math.cos((a * Math.PI) / 180) * 11} ${y + Math.sin((a * Math.PI) / 180) * 11} L${x + Math.cos((a * Math.PI) / 180) * 16} ${y + Math.sin((a * Math.PI) / 180) * 16}`} />)}</g>;
    case 'swelling': return <g {...s}><path d={`M${x - 12} ${y} a12 12 0 0 1 24 0`} /><path d={`M${x - 18} ${y + 3} a18 18 0 0 1 36 0`} strokeOpacity="0.6" /></g>;
    case 'fit': return <path d={`M${x - 4} ${y - 14} l-6 13 h9 l-6 14`} {...s} strokeWidth="4" />;
    case 'pale': return <g><circle cx={x} cy={y} r="9" fill="#f6f1f0" stroke={c} strokeWidth="3" /><path d={`M${x - 4} ${y} h8`} stroke={c} strokeWidth="3" /></g>;
    case 'puppy': return <g fill={c}><ellipse cx={x} cy={y + 2} rx="10" ry="6" /><circle cx={x + 9} cy={y - 3} r="4.5" /></g>;
    case 'nodrop': return <g><path d={`M${x} ${y - 10} c 6 7, 6 13, 0 13 c -6 0, -6 -6, 0 -13 Z`} fill={c} /><path d={`M${x - 11} ${y - 11} L${x + 11} ${y + 11}`} stroke="#fff" strokeWidth="5" /><path d={`M${x - 11} ${y - 11} L${x + 11} ${y + 11}`} stroke={c} strokeWidth="2.5" /></g>;
    case 'bowl': return <g><path d={`M${x - 12} ${y} h24 a12 9 0 0 1 -24 0 Z`} fill={c} /><path d={`M${x - 14} ${y - 12} L${x + 14} ${y + 12}`} stroke={c} strokeWidth="3.2" /></g>;
    case 'wound': return <g {...s}><path d={`M${x - 10} ${y - 6} l20 12`} stroke={c} strokeWidth="4" /><path d={`M${x - 6} ${y - 10} l4 6 M${x + 2} ${y - 5} l4 6 M${x - 2} ${y + 3} l-4 -6`} strokeWidth="2.4" /></g>;
    case 'worm': return <path d={`M${x - 12} ${y} q 4 -8 8 0 t 8 0 t 8 0`} {...s} strokeWidth="4" />;
    case 'bug': return <g fill={c}><ellipse cx={x} cy={y} rx="7" ry="9" /><g {...s} strokeWidth="2">{[-6, 0, 6].map((d) => <path key={d} d={`M${x - 7} ${y + d} h-6 M${x + 7} ${y + d} h6`} />)}</g></g>;
    case 'itch': return <g {...s}><path d={`M${x - 12} ${y - 8} l6 6 M${x - 2} ${y - 10} l6 6 M${x + 8} ${y - 8} l6 6 M${x - 8} ${y + 4} l6 6 M${x + 4} ${y + 4} l6 6`} /></g>;
    case 'limp': return <g {...s}><path d={`M${x - 8} ${y - 10} a12 12 0 0 1 16 0`} /><path d={`M${x + 8} ${y - 10} l1 -6 M${x + 8} ${y - 10} l-6 -1`} /></g>;
    case 'shake': return <g {...s}><path d={`M${x - 14} ${y - 8} q -5 8 0 16`} /><path d={`M${x + 14} ${y - 8} q 5 8 0 16`} /><path d={`M${x - 20} ${y - 12} q -7 12 0 24`} strokeOpacity="0.6" /></g>;
    case 'cough': return <g {...s}><path d={`M${x - 6} ${y} h4 M${x + 2} ${y - 7} l4 -3 M${x + 2} ${y + 7} l4 3 M${x + 4} ${y} h7`} /></g>;
    default: return null;
  }
}

export default function Pictogram({ region = 'whole', glyph, urgency = 'soon', size = 140 }) {
  const col = { emergency: '#d92d20', soon: '#e08a00', monitor: '#12925d' }[urgency] || '#d92d20';
  const [rx, ry, rr] = REGION[region] || REGION.whole;
  const gx = region === 'whole' ? 100 : Math.min(186, Math.max(16, rx + (rx > 140 ? -2 : 0)));
  const gy = region === 'whole' ? 26 : Math.max(16, ry - rr - 12);
  return (
    <svg viewBox="0 0 200 140" width={size} height={(size * 140) / 200} role="img" aria-hidden className="pictogram">
      {/* highlight */}
      <circle cx={rx} cy={ry} r={rr} fill={col} opacity="0.22" />
      <circle cx={rx} cy={ry} r={rr} fill="none" stroke={col} strokeWidth="2.5" strokeDasharray="5 4" />
      {/* dog outline */}
      <g fill="#3a3330">
        <path d="M30 58 C 30 44, 46 40, 64 42 L 132 44 C 146 44, 150 52, 150 60 L 150 86 C 150 96, 140 100, 130 100 L 60 100 C 42 100, 30 92, 30 78 Z" />
        <path d="M138 54 C 140 38, 150 30, 162 32 C 176 34, 188 46, 192 56 C 194 62, 188 66, 180 66 L 166 68 C 156 70, 146 66, 142 62 Z" />
        <path d="M150 34 L 146 14 L 160 30 Z" />
        <rect x="42" y="92" width="11" height="34" rx="5" />
        <rect x="62" y="92" width="11" height="34" rx="5" />
        <rect x="118" y="92" width="11" height="34" rx="5" />
        <rect x="136" y="92" width="11" height="34" rx="5" />
        <path d="M32 56 C 18 50, 12 38, 14 28" stroke="#3a3330" strokeWidth="7" fill="none" strokeLinecap="round" />
      </g>
      <circle cx="168" cy="44" r="2.6" fill="#fff" />
      <circle cx="191" cy="56" r="3" fill="#1d1816" />
      {glyph && (
        <g>
          <circle cx={gx} cy={gy} r="15" fill="#fff" stroke={col} strokeWidth="2" />
          <Glyph g={glyph} x={gx} y={gy} c={col} />
        </g>
      )}
    </svg>
  );
}

export function UrgencyBadge({ urgency, label }) {
  const shape = { emergency: '▲', soon: '●', monitor: '■' }[urgency];
  return <span className={`urgency-badge u-${urgency}`}><b aria-hidden>{shape}</b> {label}</span>;
}
