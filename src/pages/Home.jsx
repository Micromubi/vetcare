import React, { useEffect } from 'react';
import { useApp, go, goPage } from '../App.jsx';
import { useProgress } from '../core/progress.js';
import { useTracker } from '../core/tracker.js';
import { analyze } from '../core/analysis.js';

const FEATURES = [
  ['🧬', 'Realistic 3D anatomy', 'Peel each animal from skin to skeleton, tap a structure for its card, cut cross-sections.'],
  ['📈', 'Growth & health tracker', 'Log weight, body condition and daily signs. Get alerts compared with breed and species norms.'],
  ['🩺', 'Clinical reference', 'Normal vital signs, blood values, vaccination and parasite schedules, diseases and toxins.'],
  ['🌿', 'Traditional vs modern', 'Honest evidence ratings for home and traditional remedies, with safety flags.'],
];

const LEVELS = [
  { id: 'simple', icon: '👆🔊', title: 'Pictures & voice', text: 'Big pictures, sound, simple words. English and Pidgin now; Hausa, Yorùbá, Igbo coming.' },
  { id: 'standard', icon: '🐕📋', title: 'Owners & farmers', text: 'Care guides, remedies, symptom checker, animal tracker, 3D body.' },
  { id: 'pro', icon: '🩺🎓', title: 'Vets & students', text: 'Latin terms, clinical reference, atlas-style 3D joints and conditions.' },
];

function LevelPicker() {
  const { setSettings } = useApp();
  return (
    <section className="level-picker" aria-label="Choose how you want to use VetCare 3D">
      <h2>How do you want to use VetCare 3D?</h2>
      <div className="level-grid">
        {LEVELS.map((l) => (
          <button key={l.id} className={`level-card lv-${l.id}`} onClick={() => setSettings((s) => ({ ...s, level: l.id }))}>
            <span className="level-icon" aria-hidden>{l.icon}</span>
            <b>{l.title}</b>
            <span className="small muted">{l.text}</span>
          </button>
        ))}
      </div>
      <p className="small muted">You can change this any time in ⚙ Settings.</p>
    </section>
  );
}

function SimpleHome() {
  const { manifests, setSettings } = useApp();
  const dog = manifests.find((m) => m.id === 'dog');
  const tiles = [
    { icon: '🤒', label: 'Is my dog sick?', sub: 'Touch the picture', go: () => go('dog', 'simple'), cls: 't-sick' },
    { icon: '🚨', label: 'Danger signs', sub: 'Go to the vet now', go: () => go('dog', 'simple', { params: { f: 'emergency' } }), cls: 't-danger' },
    { icon: '📈', label: 'My animals', sub: 'Weight & records', go: () => goPage('animals'), cls: 't-track' },
    { icon: '🦴', label: 'See inside', sub: '3D body', go: () => go('dog', 'explore'), cls: 't-body' },
  ];
  return (
    <div className="home simple-home">
      <div className="simple-hero">
        {dog && <img src={`${dog._base}thumb.webp`} alt="" />}
        <div>
          <h1>VetCare 3D</h1>
          <p>🐕 Dog · more animals soon: 🐔 🐐 🐑 🐄 🐇</p>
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
  const { t, manifests, getPack, requestPack, settings } = useApp();
  const prog = useProgress();
  const tr = useTracker();
  const species = [...new Set(tr.animals.map((a) => a.species))];
  useEffect(() => species.forEach(requestPack), [species.join(), requestPack]); // eslint-disable-line react-hooks/exhaustive-deps
  const attention = tr.animals
    .map((a) => {
      const p = getPack(a.species);
      return { a, r: analyze({ animal: a, logs: tr.logs, events: tr.events, clinical: p?.clinical, breed: p?.breeds?.find((b) => b.id === a.breedId) }) };
    })
    .filter(({ r }) => r.status !== 'ok' || (r.next && r.next.date <= new Date().toISOString().slice(0, 10)));

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">Veterinary anatomy & care · 10 animals</p>
          <h1>See inside. <span className="grad">Care better.</span></h1>
          <p className="lead">{t('app.tagline')} Interactive 3D anatomy, breed profiles, clinical reference data and a private health tracker for pets and farm animals.</p>
          <div className="row gap">
            <button className="btn btn-lg" onClick={() => document.getElementById('animals')?.scrollIntoView({ behavior: 'smooth' })}>Explore anatomy</button>
            <button className="btn-ghost btn-lg" onClick={() => goPage('animals')}>📈 Track my animals</button>
          </div>
        </div>
        <div className="hero-art" aria-hidden>
          {['horse', 'dog', 'chicken'].map((id, i) => {
            const m = manifests.find((x) => x.id === id);
            return m ? <img key={id} className={`hero-img h${i}`} src={`${m._base}thumb.webp`} alt="" /> : null;
          })}
        </div>
      </section>

      {!settings.level && <LevelPicker />}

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

      <h2 className="h-sub" id="animals">{t('home.choose')}</h2>
      <div className="pack-grid">
        {manifests.map((m) => {
          const explored = prog.explored[m.id]?.length || 0;
          return (
            <button key={m.id} className="pack-card" onClick={() => go(m.id, 'explore')}>
              <div className="pack-thumb"><img src={`${m._base}thumb.webp`} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.display = 'none')} /></div>
              <div className="pack-body">
                <div className="row between">
                  <span className="pack-name">{m.emoji} {m.name}</span>
                  {explored > 0 && <span className="badge ok">{explored} explored</span>}
                </div>
                <span className="latin">{m.species}</span>
                <span className="muted small">{m.tagline}</span>
              </div>
            </button>
          );
        })}
      </div>

      <section className="features">
        {FEATURES.map(([icon, title, text]) => (
          <div key={title} className="feature">
            <span className="feature-icon" aria-hidden>{icon}</span>
            <h3>{title}</h3>
            <p className="muted small">{text}</p>
          </div>
        ))}
      </section>

      <footer className="home-foot small muted">
        <span>All veterinary content is a draft awaiting review by licensed veterinarians.</span>
        <a href="#/credits">3D model credits & licences</a>
      </footer>
    </div>
  );
}
