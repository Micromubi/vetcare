import React, { useState } from 'react';
import { useApp, go } from '../App.jsx';
import { load, save } from '../core/storage.js';
import ReviewBadge from '../components/ReviewBadge.jsx';
import { VetGate } from '../components/Disclaimer.jsx';

const EV_CLASS = { strong: 'ev-strong', moderate: 'ev-moderate', limited: 'ev-limited', none: 'ev-none' };

export default function Remedies() {
  const { t, pack } = useApp();
  const [ack, setAck] = useState(() => load('vetcare3d.remedyGate', false));
  const [open, setOpen] = useState(pack.remedies[0]?.id);
  const pid = pack.manifest.id;
  const sources = Object.fromEntries((pack.clinical?.sources || []).map((s) => [s.id, s.citation]));
  const srcName = (x) => sources[x] || x;

  if (!ack) {
    return (
      <div className="page narrow">
        <h1>{t('nav.remedies')}</h1>
        <p className="lead">{t('rem.intro')}</p>
        <VetGate>
          <label className="row gap gate-check">
            <input type="checkbox" onChange={(e) => e.target.checked && (save('vetcare3d.remedyGate', true), setAck(true))} />
            {t('rem.gate')}
          </label>
        </VetGate>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>{t('nav.remedies')}</h1>
      <p className="lead">{t('rem.intro')}</p>
      <div className="rem-list">
        {pack.remedies.map((r) => {
          const isOpen = open === r.id;
          return (
            <article key={r.id} className={`rem ${isOpen ? 'open' : ''}`}>
              <button className="rem-head" onClick={() => setOpen(isOpen ? null : r.id)} aria-expanded={isOpen}>
                <span>{r.condition}</span><span aria-hidden>{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen && (
                <div className="rem-body">
                  <div className="compare">
                    <div className="col modern">
                      <h4>🩺 {t('rem.modern')}</h4>
                      <p>{r.modern.approach}</p>
                      <p className="small muted">{r.modern.notes}</p>
                      <span className={`ev ${EV_CLASS[r.evidence.modern]}`}>{t('rem.evidence')}: {t(`ev.${r.evidence.modern}`)}</span>
                    </div>
                    <div className="col trad">
                      <h4>🌿 {t('rem.traditional')}</h4>
                      <p>{r.traditional.approach}</p>
                      <p className="small muted">{r.traditional.notes}</p>
                      <span className={`ev ${EV_CLASS[r.evidence.traditional]}`}>{t('rem.evidence')}: {t(`ev.${r.evidence.traditional}`)}</span>
                      <p className="small trad-note">{t('info.traditionalNote')}</p>
                    </div>
                  </div>
                  {r.home && (
                    <div className="home-box">
                      <h4>🏠 {t('rem.home')}</h4>
                      <p>{r.home.approach}</p>
                      {r.home.notes && <p className="small muted">{r.home.notes}</p>}
                    </div>
                  )}
                  {r.traditional.practices?.length > 0 && (
                    <div className="practices">
                      <h4>🌿 {t('rem.practices')}</h4>
                      <div className="practice-grid">
                        {r.traditional.practices.map((p, i) => (
                          <div key={i} className={`practice ${/harmful/i.test(`${p.name} ${p.description} ${p.risks || ''}`) ? 'harmful' : ''}`}>
                            <div className="row between"><b>{p.name}</b><span className={`ev ${EV_CLASS[p.evidence] || 'ev-none'}`}>{t(`ev.${p.evidence}`) || p.evidence}</span></div>
                            {p.region && <p className="small muted">{p.region}</p>}
                            <p className="small">{p.description}</p>
                            {p.risks && <p className="small risk">⚠ {p.risks}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="danger-box">
                    <h4>⚠ {t('info.safety')}</h4>
                    <ul>{r.safetyFlags.map((f, i) => <li key={i}>{f}</li>)}</ul>
                  </div>
                  <div className="seevet-box">
                    <h4>{t('info.seeVet')}</h4>
                    <ul>{r.seeVetIf.map((f, i) => <li key={i}>{f}</li>)}</ul>
                  </div>
                  {r.references?.length > 0 && (
                    <p className="small muted refs">{t('rem.refs')}: {r.references.map((x) => srcName(x)).join(' · ')}</p>
                  )}
                  <div className="row gap between">
                    <button className="btn-small" onClick={() => go(pid, 'explore', { focus: r.focus })}>👁 {t('pb.show')}</button>
                    <ReviewBadge review={r.review} />
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
