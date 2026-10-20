import React from 'react';
import { useApp, go } from '../App.jsx';
import { useProgress, toggleStep, completePlaybook } from '../core/progress.js';
import ReviewBadge from '../components/ReviewBadge.jsx';
import { VetGate } from '../components/Disclaimer.jsx';

export default function Playbooks() {
  const { t, pack, route } = useApp();
  const prog = useProgress();
  const pid = pack.manifest.id;
  const current = pack.playbooks.find((p) => p.id === route.sub);
  const stateOf = (p) => prog.playbooks[pid]?.[p.id] || { done: [], completedAt: null };

  if (!current) {
    return (
      <div className="page">
        <h1>{t('nav.playbooks')}</h1>
        <div className="card-grid">
          {pack.playbooks.map((p) => {
            const st = stateOf(p);
            return (
              <button key={p.id} className="pb-card" onClick={() => go(pid, 'playbooks', { sub: p.id })}>
                <span className="eyebrow">{p.category} · {p.minutes} min</span>
                <h3>{p.title}</h3>
                <p className="muted small">{p.summary}</p>
                <div className="meter" aria-label={t('pb.progress', { done: st.done.length, total: p.steps.length })}>
                  <span style={{ width: `${(st.done.length / p.steps.length) * 100}%` }} />
                </div>
                <span className="small">{st.completedAt ? `✓ ${t('pb.done')}` : t('pb.progress', { done: st.done.length, total: p.steps.length })}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const st = stateOf(current);
  return (
    <div className="page narrow">
      <a href={`#/${pid}/playbooks`} className="back">← {t('pb.back')}</a>
      <span className="eyebrow">{current.category} · {current.frequency}</span>
      <h1>{current.title}</h1>
      <p className="lead">{current.summary}</p>
      <ReviewBadge review={current.review} />
      <ol className="steps">
        {current.steps.map((s, i) => {
          const done = st.done.includes(i);
          return (
            <li key={i} className={done ? 'done' : ''}>
              <label className="step-head">
                <input type="checkbox" checked={done} onChange={() => toggleStep(pid, current.id, i)} />
                <strong>{s.title}</strong>
              </label>
              <p>{s.body}</p>
              {s.why && <p className="why"><b>{t('pb.why')}:</b> {s.why}</p>}
              {s.warning && <p className="warn">⚠ {s.warning}</p>}
              {s.focus.length > 0 && (
                <button className="btn-small" onClick={() => go(pid, 'explore', { focus: s.focus })}>👁 {t('pb.show')}</button>
              )}
            </li>
          );
        })}
      </ol>
      <button className="btn" onClick={() => completePlaybook(pid, current.id, current.steps.length)} disabled={!!st.completedAt}>
        {st.completedAt ? `✓ ${t('pb.done')}` : t('pb.complete')}
      </button>
      <VetGate />
    </div>
  );
}
