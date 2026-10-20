import React, { useMemo, useState } from 'react';
import { useApp, go } from '../App.jsx';
import { recordQuiz, useProgress } from '../core/progress.js';

function shuffle(a) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export default function Quiz() {
  const { t, pack } = useApp();
  const prog = useProgress();
  const pid = pack.manifest.id;
  const [round, setRound] = useState(0);
  const qs = useMemo(() => shuffle(pack.quiz), [pack, round]);
  const [i, setI] = useState(-1);
  const [picked, setPicked] = useState(null);
  const [answers, setAnswers] = useState([]);
  const history = prog.quizzes.filter((q) => q.packId === pid);
  const best = history.reduce((m, q) => Math.max(m, q.score), 0);

  if (i === -1)
    return (
      <div className="page narrow">
        <h1>{t('nav.quiz')}</h1>
        <p className="lead">{t('quiz.intro', { n: pack.quiz.length })}</p>
        {history.length > 0 && <p>{t('quiz.best')}: {best}/{pack.quiz.length}</p>}
        <button className="btn" onClick={() => setI(0)}>{t('quiz.start')}</button>
      </div>
    );

  if (i >= qs.length) {
    const score = answers.filter((a) => a.ok).length;
    return (
      <div className="page narrow">
        <h1>{t('quiz.score', { score, total: qs.length })}</h1>
        <ul className="quiz-review">
          {answers.map((a) => (
            <li key={a.q.id} className={a.ok ? 'ok' : 'bad'}>
              {a.ok ? '✓' : '✗'} {a.q.prompt}
              {!a.ok && <div className="small">→ {a.q.options[a.q.correct]}</div>}
            </li>
          ))}
        </ul>
        <button className="btn" onClick={() => { setRound((r) => r + 1); setAnswers([]); setPicked(null); setI(0); }}>{t('quiz.retry')}</button>
      </div>
    );
  }

  const q = qs[i];
  const answered = picked !== null;
  const ok = picked === q.correct;
  const next = () => {
    const all = [...answers, { q, ok }];
    setAnswers(all);
    setPicked(null);
    if (i + 1 >= qs.length) recordQuiz(pid, all.filter((a) => a.ok).length, qs.length, all.filter((a) => !a.ok).map((a) => a.q.id));
    setI(i + 1);
  };
  return (
    <div className="page narrow">
      <div className="meter"><span style={{ width: `${(i / qs.length) * 100}%` }} /></div>
      <p className="muted small">{i + 1} / {qs.length}</p>
      <h2>{q.prompt}</h2>
      <div className="options" role="radiogroup">
        {q.options.map((o, k) => (
          <button key={k} role="radio" aria-checked={picked === k} disabled={answered}
            className={`opt ${answered && k === q.correct ? 'right' : ''} ${answered && picked === k && !ok ? 'wrong' : ''}`}
            onClick={() => setPicked(k)}>
            {answered && k === q.correct ? '✓ ' : answered && picked === k ? '✗ ' : ''}{o}
          </button>
        ))}
      </div>
      {answered && (
        <div className={`feedback ${ok ? 'ok' : 'bad'}`} aria-live="polite">
          <b>{ok ? t('quiz.correct') : t('quiz.wrong')}</b> {q.explanation}
          <div className="row gap" style={{ marginTop: 10 }}>
            {q.focus.length > 0 && <button className="btn-small" onClick={() => go(pid, 'explore', { focus: q.focus })}>👁 {t('quiz.show')}</button>}
            <button className="btn" onClick={next}>{i + 1 >= qs.length ? t('quiz.finish') : t('quiz.next')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
