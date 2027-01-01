import React from 'react';
import { useApp, go } from '../App.jsx';

export default function LayerPanel({ systems, layers, setLayers, onBrowse }) {
  const { t, pack } = useApp();
  const models = pack.manifest.model?.layers || [];
  const sorted = [...systems].sort((a, b) => a.order - b.order);
  const available = sorted.filter(s => models.some(l => l.system === s.id));
  const reference = sorted.filter(s => !available.includes(s));
  const count = id => pack.structures.filter(s => s.system === id).length;

  function change(id, patch) {
    setLayers(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  }
  function solo(id) {
    setLayers(Object.fromEntries(systems.map(s => [s.id, { visible: s.id === id, opacity: 1 }])));
  }

  return (
    <div className="panel">
      <ul className="layer-list">
        {available.map(sys => {
          const l = layers[sys.id];
          const exact = models.find(m => m.system === sys.id).segmented;
          const hasTargets = pack.structures.some(s => s.system === sys.id && s.geometry?.length);
          const alone = l.visible && l.opacity === 1 && !available.some(s => s !== sys && layers[s.id].visible);
          return (
            <li key={sys.id} className={l.visible ? 'enabled' : ''}>
              <div className="row between">
                <button className="layer-name" aria-pressed={alone} onClick={() => solo(sys.id)}>
                  <span className="swatch" style={{ background: sys.color }} aria-hidden />{sys.name}
                </button>
                <label className="layer-check">
                  <input type="checkbox" checked={l.visible} aria-label={t('layers.toggle', {name:sys.name})}
                    onChange={e => change(sys.id, { visible: e.target.checked })} />
                </label>
              </div>
              {l.visible && <label className="opacity-row">
                <input type="range" min="0.05" max="1" step="0.05" value={l.opacity} aria-label={sys.name + ' ' + t('layers.opacity')}
                  onChange={e => change(sys.id, { opacity: +e.target.value })} />
                <span>{Math.round(l.opacity * 100)}%</span>
              </label>}
              <div className="row between">
                <small className="muted">{t(exact ? 'layers.mapped' : hasTargets ? 'layers.estimate' : 'layers.viewOnly')}</small>
                <button className="link-btn" onClick={() => onBrowse(sys.id)}>{t('layers.cards', {n:count(sys.id)})} →</button>
              </div>
            </li>
          );
        })}
      </ul>
      {available.length > 1 && <p className="small muted">{t('layers.help')}</p>}
      {reference.length > 0 && <div className="reference">
        <h4>{t('layers.reference')}</h4>
        {reference.map(sys => <button key={sys.id} onClick={() => onBrowse(sys.id)}>
          <span>{sys.name}</span><span>{count(sys.id)} →</span>
        </button>)}
      </div>}
      {pack.manifest.regions?.map(r => <button className="link-btn region-link" key={r.id}
        onClick={() => go(pack.manifest.id, 'joints', { sub:r.id })}>{r.name} · {t('nav.joints')} →</button>)}
    </div>
  );
}
