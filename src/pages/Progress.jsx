import React from 'react';
import { useApp } from '../App.jsx';
import { useProgress, resetProgress } from '../core/progress.js';
import { topViewed } from '../core/analytics.js';

export default function Progress() {
  const { t, pack } = useApp();
  const p = useProgress();
  const pid = pack.manifest.id;
  const explored = p.explored[pid] || [];
  const total = pack.structures.length;
  const pbs = pack.playbooks.filter((pb) => p.playbooks[pid]?.[pb.id]?.completedAt);
  const quizzes = p.quizzes.filter((q) => q.packId === pid);
  const sessions = p.sessions.filter((s) => s.packId === pid);
  const avg = sessions.length ? (sessions.reduce((m, s) => m + s.structuresViewed, 0) / sessions.length).toFixed(1) : '–';
  const byId = Object.fromEntries(pack.structures.map((s) => [s.id, s.name]));
  const top = topViewed(10).filter(([k]) => k.startsWith(pid + ':')).slice(0, 5);
  const bySys = pack.manifest.systems.map((sys) => {
    const all = pack.structures.filter((s) => s.system === sys.id);
    return { ...sys, n: all.length, done: all.filter((s) => explored.includes(s.id)).length };
  });

  return (
    <div className="page">
      <h1>{t('nav.progress')} — {pack.manifest.name}</h1>
      <div className="stat-row">
        <div className="stat"><b>{explored.length}/{total}</b><span>{t('progress.explored')}</span></div>
        <div className="stat"><b>{pbs.length}/{pack.playbooks.length}</b><span>{t('progress.playbooks')}</span></div>
        <div className="stat"><b>{quizzes.length ? `${quizzes[quizzes.length - 1].score}/${quizzes[quizzes.length - 1].total}` : '–'}</b><span>Latest quiz</span></div>
        <div className="stat"><b>{avg}</b><span>Structures / session</span></div>
      </div>
      <h3>By body system</h3>
      <ul className="sys-progress">
        {bySys.map((s) => (
          <li key={s.id}>
            <span><span className="swatch" style={{ background: s.color }} /> {s.name}</span>
            <div className="meter"><span style={{ width: `${(s.done / s.n) * 100}%` }} /></div>
            <span className="small">{s.done}/{s.n}</span>
          </li>
        ))}
      </ul>
      <h3>{t('progress.quizzes')}</h3>
      {quizzes.length ? (
        <div className="quiz-bars" aria-label="Quiz scores over time">
          {quizzes.slice(-12).map((q, i) => (
            <div key={i} className="qbar" title={`${q.score}/${q.total} · ${new Date(q.at).toLocaleDateString()}`}>
              <span style={{ height: `${(q.score / q.total) * 100}%` }} />
              <small>{q.score}</small>
            </div>
          ))}
        </div>
      ) : <p className="muted">{t('progress.none')}</p>}
      <h3>{t('progress.top')}</h3>
      {top.length ? <ol>{top.map(([k, n]) => <li key={k}>{byId[k.split(':')[1]]} <span className="muted small">×{n}</span></li>)}</ol> : <p className="muted">{t('progress.none')}</p>}
      <button className="btn-small danger" onClick={() => resetProgress()}>{t('progress.reset')}</button>
    </div>
  );
}
