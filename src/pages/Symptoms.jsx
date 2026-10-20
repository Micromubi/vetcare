import React, { useState } from 'react';
import { useApp, go } from '../App.jsx';
import { VetGate } from '../components/Disclaimer.jsx';

const ORDER = { emergency: 0, soon: 1, monitor: 2 };

export default function Symptoms() {
  const { t, pack } = useApp();
  const [sel, setSel] = useState(null);
  const byId = Object.fromEntries(pack.structures.map((s) => [s.id, s]));
  const sysName = Object.fromEntries(pack.manifest.systems.map((s) => [s.id, s.name]));
  const list = [...pack.symptoms].sort((a, b) => ORDER[a.urgency] - ORDER[b.urgency]);
  const cur = list.find((s) => s.id === sel);
  return (
    <div className="page">
      <h1>{t('nav.symptoms')}</h1>
      <p className="lead">{t('sym.intro')}</p>
      <div className="sym-layout">
        <ul className="sym-list">
          {list.map((s) => (
            <li key={s.id}>
              <button className={`sym-btn u-${s.urgency} ${sel === s.id ? 'active' : ''}`} onClick={() => setSel(s.id)}>
                <span className="u-dot" aria-hidden />{s.label}
                <span className="sr-only"> — {t(`sym.${s.urgency}`)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="sym-detail">
          {cur ? (
            <>
              <span className={`urgency u-${cur.urgency}`}>{t(`sym.${cur.urgency}`)}</span>
              <h2>{cur.label}</h2>
              <p><b>{cur.advice}</b></p>
              <p className="small muted">Body systems: {cur.systems.map((x) => sysName[x]).join(', ')}</p>
              <h4>{t('sym.causes')}</h4>
              <ul>{cur.possibleCauses.map((c, i) => <li key={i}>{c}</li>)}</ul>
              <div className="preset-row">
                {cur.focus.map((id) => byId[id] && <span key={id} className="chip static">{byId[id].name}</span>)}
              </div>
              <button className="btn" onClick={() => go(pack.manifest.id, 'explore', { focus: cur.focus })}>👁 {t('sym.show')}</button>
              <VetGate />
            </>
          ) : (
            <p className="muted">← Select a sign</p>
          )}
        </div>
      </div>
    </div>
  );
}
