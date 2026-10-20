import React, { useMemo, useState } from 'react';
import { useApp, goPage } from '../App.jsx';
import ReviewBadge from '../components/ReviewBadge.jsx';
import LineChart from '../components/LineChart.jsx';

const range = (r, unit) => (r ? `${r[0]}–${r[1]} ${unit}` : '—');

export default function Breeds() {
  const { pack, route } = useApp();
  const breeds = pack.breeds || [];
  const [q, setQ] = useState('');
  const [purpose, setPurpose] = useState('');
  const [localOnly, setLocalOnly] = useState(false);
  const [open, setOpen] = useState(route.params?.b || null);
  const purposes = useMemo(() => [...new Set(breeds.flatMap((b) => b.purpose || []))].sort(), [breeds]);
  const list = breeds.filter(
    (b) =>
      (!q || `${b.name} ${(b.altNames || []).join(' ')} ${b.origin}`.toLowerCase().includes(q.toLowerCase())) &&
      (!purpose || b.purpose?.includes(purpose)) &&
      (!localOnly || b.localRelevance)
  );
  const sel = breeds.find((b) => b.id === open);

  if (!breeds.length)
    return (
      <div className="page narrow">
        <h1>Breeds</h1>
        <p className="muted">Breed profiles for the {pack.manifest.name.toLowerCase()} are being prepared.</p>
      </div>
    );

  return (
    <div className="page">
      <p className="eyebrow">{pack.manifest.emoji} {pack.manifest.name}</p>
      <h1>Breeds & varieties</h1>
      <p className="lead">{breeds.length} profiles — size, weight, temperament, production traits, health risks and typical growth. ★ = common in Nigeria / West Africa.</p>
      <div className="filter-bar">
        <input type="search" placeholder="Search breeds…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search breeds" />
        <select value={purpose} onChange={(e) => setPurpose(e.target.value)} aria-label="Purpose">
          <option value="">All purposes</option>
          {purposes.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <label className="row gap check"><input type="checkbox" checked={localOnly} onChange={(e) => setLocalOnly(e.target.checked)} /> Local breeds ★</label>
      </div>
      <div className={`breed-layout ${sel ? 'has-sel' : ''}`}>
        <div className="breed-grid">
          {list.map((b) => (
            <button key={b.id} className={`breed-card ${open === b.id ? 'active' : ''}`} onClick={() => setOpen(b.id)}>
              <div className="row between"><h3>{b.name}</h3>{b.localRelevance && <span className="star" title={b.localRelevance}>★</span>}</div>
              <p className="small muted">{b.origin}</p>
              <div className="tag-row">{(b.purpose || []).slice(0, 3).map((p) => <span key={p} className="tag">{p}</span>)}{b.sizeClass && <span className="tag soft">{b.sizeClass}</span>}</div>
              <p className="small">{b.adultWeightKg?.female ? `♀ ${range(b.adultWeightKg.female, 'kg')}` : ''}{b.adultWeightKg?.male ? ` · ♂ ${range(b.adultWeightKg.male, 'kg')}` : ''}</p>
            </button>
          ))}
          {!list.length && <p className="muted">No breeds match.</p>}
        </div>
        {sel && <BreedDetail b={sel} onClose={() => setOpen(null)} species={pack.manifest.id} />}
      </div>
    </div>
  );
}

function BreedDetail({ b, onClose, species }) {
  const unit = { days: 'days', weeks: 'weeks', months: 'months' }[b.growth?.ageUnit] || 'weeks';
  const pts = b.growth?.points || [];
  return (
    <article className="breed-detail card" aria-live="polite">
      <header className="row between">
        <div>
          <h2>{b.name} {b.localRelevance && <span className="star">★</span>}</h2>
          {b.altNames?.length > 0 && <p className="muted small">Also: {b.altNames.join(', ')}</p>}
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
      </header>
      {b.localRelevance && <p className="local-note">★ {b.localRelevance}</p>}
      <dl className="facts">
        <div><dt>Origin</dt><dd>{b.origin}</dd></div>
        <div><dt>Purpose</dt><dd>{(b.purpose || []).join(', ')}</dd></div>
        <div><dt>Adult weight</dt><dd>♀ {range(b.adultWeightKg?.female, 'kg')}<br />♂ {range(b.adultWeightKg?.male, 'kg')}</dd></div>
        {b.heightCm && <div><dt>Height</dt><dd>♀ {range(b.heightCm.female, 'cm')}<br />♂ {range(b.heightCm.male, 'cm')}</dd></div>}
        <div><dt>Lifespan</dt><dd>{range(b.lifespanYears, 'years')}</dd></div>
        <div><dt>Size</dt><dd>{b.sizeClass}</dd></div>
      </dl>
      {b.appearance && <section className="info-sec"><h4>Appearance</h4><p>{b.appearance}</p></section>}
      {b.temperament && <section className="info-sec"><h4>Temperament</h4><p>{b.temperament}</p></section>}
      {b.productionTraits && <section className="info-sec"><h4>Production</h4><p>{b.productionTraits}</p></section>}
      {pts.length > 1 && (
        <section className="info-sec">
          <h4>Typical growth (approximate)</h4>
          <LineChart height={180} band={pts.map((p) => ({ x: p.age, min: p.min, max: p.max }))} points={pts.map((p) => ({ x: p.age, y: +((p.min + p.max) / 2).toFixed(2), label: `${p.age} ${unit}: ${p.min}–${p.max} kg` }))} xLabel={unit} yLabel="kg" xFormat={(v) => Math.round(v)} />
        </section>
      )}
      {b.healthPredispositions?.length > 0 && <section className="info-sec danger"><h4>Health predispositions</h4><ul>{b.healthPredispositions.map((x, i) => <li key={i}>{x}</li>)}</ul></section>}
      {b.careNotes?.length > 0 && <section className="info-sec care"><h4>Care notes</h4><ul>{b.careNotes.map((x, i) => <li key={i}>{x}</li>)}</ul></section>}
      <div className="row gap between">
        <button className="btn-small" onClick={() => goPage('animals', 'new', { species, breed: b.id })}>＋ Track an animal of this breed</button>
        <ReviewBadge review={b.review} />
      </div>
    </article>
  );
}
