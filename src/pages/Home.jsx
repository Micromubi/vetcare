import React, { useEffect, useState } from 'react';
import { useApp, go, goPage } from '../App.jsx';
import { useProgress } from '../core/progress.js';
import Icon from '../components/Icon.jsx';
import { useTracker, today } from '../core/tracker.js';
import { analyze } from '../core/analysis.js';

function SimpleHome() {
  const { manifests, setSettings, t } = useApp();
  const guide = manifests.find(m => m.files.simple);
  if (!guide) return <StandardHome />;
  const tiles = [
    { icon: '🤒', label: t('home.sick', {animal:guide.name.toLowerCase()}), sub: 'Touch the picture', go: () => go(guide.id, 'simple'), cls: 't-sick' },
    { icon: '🚨', label: 'Danger signs', sub: 'Go to the vet now', go: () => go(guide.id, 'simple', { params: { f: 'emergency' } }), cls: 't-danger' },
    { icon: '📈', label: 'My animals', sub: 'Weight & records', go: () => goPage('animals'), cls: 't-track' },
    { icon: '🦴', label: 'See inside', sub: '3D body', go: () => go(guide.id, 'explore'), cls: 't-body' },
  ];
  return (
    <div className="home simple-home">
      <div className="simple-hero">
        {guide && <img src={`${guide._base}thumb.webp`} alt="" />}
        <div>
          <h1>VetCare 3D</h1>
          <p>{guide.emoji} {guide.name}</p>
        </div>
      </div>
      <div className="big-tiles">
        {tiles.map((t) => (
          <button key={t.label} className={`big-tile ${t.cls}`} onClick={t.go}>
            <span className="big-icon" aria-hidden>{t.icon}</span>
            <b>{t.label}</b>
            <span>{t.sub}</span>
          </button>
        ))}
      </div>
      <button className="link-btn switch-level" onClick={() => setSettings((s) => ({ ...s, level: 'standard' }))}>Switch to full app →</button>
    </div>
  );
}

export default function Home() {
  const { settings } = useApp();
  if (settings.level === 'simple') return <SimpleHome />;
  return <StandardHome />;
}

function StandardHome() {
  const { t, manifests, getPack, requestPack, setSettings } = useApp();
  const [query, setQuery] = useState('');
  const featured = manifests.find(m => m.model?.layers?.some(l => l.segmented && l.preview));
  const layer = featured?.model.layers.find(l => l.segmented && l.preview);
  const guide = manifests.find(m => m.files.simple);
  const matches = manifests.filter(m => [m.name, m.species].some(x => x.toLowerCase().includes(query.trim().toLowerCase())));
  const prog = useProgress();
  const tr = useTracker();
  const species = [...new Set(tr.animals.map((a) => a.species))];
  useEffect(() => species.forEach(requestPack), [species.join(), requestPack]); // eslint-disable-line react-hooks/exhaustive-deps
  const attention = tr.animals
    .map((a) => {
      const p = getPack(a.species);
      return { a, r: analyze({ animal: a, logs: tr.logs, events: tr.events, clinical: p?.clinical, breed: p?.breeds?.find((b) => b.id === a.breedId) }) };
    })
    .filter(({ r }) => r.status !== 'ok' || (r.next && r.next.date <= today()));

  return (
    <div className="home">
      {featured && <section className="spotlight">
        <div className="spotlight-text">
          <div className="kicker"><Icon name="cube" size={17} />{t('home.study')}</div>
          <h1>{t('home.feature', {animal:featured.name})}</h1>
          <p>{t('home.intro')}</p>
          <div className="row gap">
            <a className="launch" href={`#/${featured.id}/explore?layer=${layer.system}`}>{t('home.open')} <Icon name="arrow" /></a>
            {featured.regions?.length > 0 && <a className="joint-link" href={`#/${featured.id}/joints`}>{t('home.joint')}</a>}
          </div>
        </div>
        <img src={featured._base + layer.preview} alt="" width="1380" height="870" fetchpriority="high" />
      </section>}

      {attention.length > 0 && (
        <section className="attention card">
          <h3>⏰ Needs your attention</h3>
          <ul>
            {attention.slice(0, 4).map(({ a, r }) => (
              <li key={a.id}>
                <button className="link-btn" onClick={() => goPage('animals', a.id)}><b>{a.name}</b></button> — {r.alerts[0]?.message || `check-in due (${r.next?.metric})`}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="catalog-bar">
        <h2>{t('home.choose')}</h2>
        <label className="catalog-search">
          <Icon name="search" />
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('home.search')} aria-label={t('home.search')} />
        </label>
      </div>
      {!matches.length && <p role="status">{t('home.none')}</p>}
      <div className="pack-grid">
        {matches.map(m => {
          const explored = prog.explored[m.id]?.length || 0;
          return (
            <a key={m.id} className="pack-card" href={`#/${m.id}/explore`}>
              <div className="pack-thumb">
                <img src={m._base + 'thumb.webp'} alt="" loading="lazy" onError={e => { e.currentTarget.hidden = true; }} />
              </div>
              <div className="pack-body">
                <div className="row between"><span className="pack-name">{m.name}</span><Icon name="arrow" size={17} /></div>
                <span className="latin">{m.species}</span>
                {explored > 0 && <span className="explored">{t('home.explored', { n: explored })}</span>}
              </div>
            </a>
          );
        })}
      </div>
      {guide && <button className="guide-link" onClick={() => setSettings(s => ({...s,level:'simple'}))}>
        <Icon name="audio" />{t('home.pictures', {animal:guide.name})}<Icon name="arrow" />
      </button>}
      <footer className="home-foot small muted">
        <span>{t('review.draft')}</span>
        <a href="#/credits">{t('home.credits')}</a>
      </footer>
    </div>
  );
}
