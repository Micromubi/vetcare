import React from 'react';
import { useApp, go } from '../App.jsx';
import ReviewBadge from './ReviewBadge.jsx';

function Section({ title, items, className = '', note }) {
  if (!items?.length) return null;
  return (
    <section className={`info-sec ${className}`}>
      <h4>{title}</h4>
      {note && <p className="small muted">{note}</p>}
      <ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
    </section>
  );
}

export default function InfoCard({ s, system, onClose, onIsolate, isolated }) {
  const { t, pack } = useApp();
  const related = pack.playbooks.filter((p) => p.steps.some((st) => st.focus.includes(s.id)));
  return (
    <article className="info-card" aria-live="polite">
      <header>
        <div>
          <span className="sys-chip" style={{ '--c': system?.color }}>{system?.name}</span>
          <h2>{s.name}</h2>
          {s.latin && <p className="latin">{s.latin}</p>}
        </div>
        <button className="icon-btn" onClick={onClose} aria-label={t('info.close')}>✕</button>
      </header>
      <div className="row gap">
        <button className="btn-small" onClick={onIsolate} aria-pressed={isolated}>{isolated ? t('viewer.showAll') : t('viewer.isolate')}</button>
        <ReviewBadge review={s.review} />
      </div>
      <section className="info-sec"><h4>{t('info.function')}</h4><p>{s.function}</p></section>
      <Section title={t('info.conditions')} items={s.commonConditions} />
      <Section title={t('info.care')} items={s.careTips} className="care" />
      <Section title={t('info.vet')} items={s.vetNotes} />
      <Section title={t('info.traditional')} items={s.traditionalNotes} className="trad" note={t('info.traditionalNote')} />
      <Section title={t('info.safety')} items={s.safetyFlags} className="danger" />
      <Section title={t('info.seeVet')} items={s.seeVetIf} className="seevet" />
      {related.length > 0 && (
        <section className="info-sec">
          <h4>{t('info.related')}</h4>
          <div className="preset-row">
            {related.map((p) => <button key={p.id} className="chip" onClick={() => go(pack.manifest.id, 'playbooks', { sub: p.id })}>{p.title}</button>)}
          </div>
        </section>
      )}
    </article>
  );
}
