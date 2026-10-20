import React from 'react';
import { useApp } from '../App.jsx';

const PRESETS = {
  outside: { integumentary: [true, 1], muscular: [false, 0.85], skeletal: [false, 1], organs: [false, 1], circulatory: [false, 1] },
  muscles: { integumentary: [false, 0.25], muscular: [true, 1], skeletal: [true, 1], organs: [false, 1], circulatory: [false, 1] },
  skeleton: { integumentary: [true, 0.12], muscular: [false, 0.85], skeletal: [true, 1], organs: [false, 1], circulatory: [false, 1] },
  inside: { integumentary: [true, 0.12], muscular: [false, 0.85], skeletal: [true, 0.35], organs: [true, 1], circulatory: [true, 1] },
};

export default function LayerPanel({ systems, layers, setLayers, structures }) {
  const { t, pack } = useApp();
  const modelled = new Set((pack.manifest.model?.layers || []).map((l) => l.system));
  const counts = structures.reduce((m, s) => ((m[s.system] = (m[s.system] || 0) + 1), m), {});
  const apply = (p) =>
    setLayers((prev) => {
      const next = { ...prev };
      Object.entries(PRESETS[p]).forEach(([k, [v, o]]) => next[k] && (next[k] = { visible: v, opacity: o }));
      return next;
    });
  return (
    <div className="panel">
      <p className="muted small">Peel from the outside in:</p>
      <div className="preset-row">
        {Object.keys(PRESETS).map((p) => (
          <button key={p} className="chip" onClick={() => apply(p)}>{p[0].toUpperCase() + p.slice(1)}</button>
        ))}
      </div>
      <ul className="layer-list">
        {[...systems].sort((a, b) => a.order - b.order).map((sys) => {
          const l = layers[sys.id];
          if (!modelled.has(sys.id))
            return (
              <li key={sys.id} className="off">
                <div className="layer-toggle">
                  <span className="swatch" style={{ background: sys.color }} aria-hidden />
                  <span>{sys.name}</span>
                  <span className="muted small">3D model not available yet</span>
                </div>
              </li>
            );
          return (
            <li key={sys.id} className={l.visible ? '' : 'off'}>
              <label className="layer-toggle">
                <input type="checkbox" checked={l.visible} onChange={(e) => setLayers((p) => ({ ...p, [sys.id]: { ...p[sys.id], visible: e.target.checked } }))} />
                <span className="swatch" style={{ background: sys.color }} aria-hidden />
                <span>{sys.name}</span>
                <span className="muted small">{counts[sys.id] || 0}</span>
              </label>
              <input
                type="range" min="0.05" max="1" step="0.05" value={l.opacity} disabled={!l.visible}
                aria-label={`${sys.name} ${t('layers.opacity')}`}
                onChange={(e) => setLayers((p) => ({ ...p, [sys.id]: { ...p[sys.id], opacity: parseFloat(e.target.value) } }))}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
