import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { content } from './core/content.js';
import { makeT, LOCALES } from './core/i18n.js';
import { load, save } from './core/storage.js';
import Home from './pages/Home.jsx';
import Explore from './pages/Explore.jsx';
import Playbooks from './pages/Playbooks.jsx';
import Remedies from './pages/Remedies.jsx';
import Symptoms from './pages/Symptoms.jsx';
import Quiz from './pages/Quiz.jsx';
import Progress from './pages/Progress.jsx';
import Breeds from './pages/Breeds.jsx';
import Clinical from './pages/Clinical.jsx';
import Animals from './pages/Animals.jsx';
import Credits from './pages/Credits.jsx';
import Joints from './pages/Joints.jsx';
import SimpleCheck from './pages/SimpleCheck.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import Disclaimer from './components/Disclaimer.jsx';
import OfflineButton from './components/OfflineButton.jsx';

export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

const DEFAULT_SETTINGS = { textScale: 1, highlight: 'default', quality: 'high', locale: 'en', contrast: false, theme: 'light', scenery: true, level: null, simpleLang: 'en', vetPhone: '' };

// Hash routes: #/                       -> home
//              #/:pack/:tab[/:sub][?focus=a,b]
//              #/animals[/:id|new]      -> "My animals" tracker (not tied to one pack)
//              #/credits                -> 3D model credits & licences
const GLOBAL = ['animals', 'credits'];
function parseHash() {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [path, query = ''] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  const params = Object.fromEntries(new URLSearchParams(query));
  if (GLOBAL.includes(parts[0])) return { page: parts[0], sub: parts[1], params, focus: [] };
  const [packId, tab = 'explore', sub] = parts;
  return { packId, tab, sub, params, focus: params.focus ? params.focus.split(',') : [] };
}

export function go(packId, tab = 'explore', opts = {}) {
  let h = packId ? `#/${packId}/${tab}${opts.sub ? '/' + opts.sub : ''}` : '#/';
  const q = new URLSearchParams();
  if (opts.focus?.length) q.set('focus', opts.focus.join(','));
  Object.entries(opts.params || {}).forEach(([k, v]) => q.set(k, v));
  if ([...q].length) h += `?${q.toString().replace(/%2C/g, ',')}`;
  window.location.hash = h;
}
export const goPage = (page, sub, params) => {
  const q = params ? '?' + new URLSearchParams(params).toString() : '';
  window.location.hash = `#/${page}${sub ? '/' + sub : ''}${q}`;
};

// Simple level: big icon bar fixed at the bottom of every page (thumb reach, readable without English).
function SimpleNav({ route, setSettings }) {
  const pid = route.packId || 'dog';
  const items = [
    { icon: '🏠', label: 'Home', href: '#/', on: !route.packId && !route.page },
    { icon: '🤒', label: 'Sick?', href: `#/${pid}/simple`, on: route.tab === 'simple' && route.params?.f !== 'emergency' },
    { icon: '🚨', label: 'Danger', href: `#/${pid}/simple?f=emergency`, on: route.tab === 'simple' && route.params?.f === 'emergency' },
    { icon: '📈', label: 'My animals', href: '#/animals', on: route.page === 'animals' },
    { icon: '🦴', label: '3D body', href: `#/${pid}/explore`, on: route.tab === 'explore' },
  ];
  return (
    <nav className="simple-nav" aria-label="Main">
      {items.map((it) => (
        <a key={it.label} href={it.href} className={it.on ? 'on' : ''} aria-current={it.on ? 'page' : undefined}>
          <span aria-hidden>{it.icon}</span>{it.label}
        </a>
      ))}
      <button onClick={() => setSettings((s) => ({ ...s, level: 'standard' }))}><span aria-hidden>☰</span>Full app</button>
    </nav>
  );
}

const TABS = ['explore', 'joints', 'breeds', 'playbooks', 'remedies', 'symptoms', 'clinical', 'quiz', 'progress'];

export default function App() {
  const [route, setRoute] = useState(parseHash());
  const [manifests, setManifests] = useState(null);
  const [packs, setPacks] = useState({});
  const [error, setError] = useState(null);
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...load('vetcare3d.settings', {}) }));
  const [showSettings, setShowSettings] = useState(false);
  const t = useMemo(() => makeT(settings.locale), [settings.locale]);
  const inflight = useRef({});

  useEffect(() => {
    const on = () => {
      setRoute(parseHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  useEffect(() => {
    save('vetcare3d.settings', settings);
    document.documentElement.style.setProperty('--text-scale', settings.textScale);
    document.documentElement.dataset.contrast = settings.contrast ? 'high' : 'normal';
    document.documentElement.dataset.theme = settings.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.lang = settings.locale;
  }, [settings]);

  useEffect(() => {
    content.listPacks().then(setManifests).catch((e) => setError(e.message));
  }, []);

  // Load any pack on demand (the tracker needs breeds/clinical data for every species the user tracks).
  const requestPack = useCallback(
    (id) => {
      const key = `${id}:${settings.locale}`;
      const m = manifests?.find((x) => x.id === id);
      if (!m || packs[key] || inflight.current[key]) return;
      inflight.current[key] = true;
      content
        .loadPack(m, settings.locale)
        .then((p) => setPacks((prev) => ({ ...prev, [key]: p })))
        .catch((e) => setError(e.message))
        .finally(() => delete inflight.current[key]);
    },
    [manifests, packs, settings.locale]
  );
  const getPack = useCallback((id) => packs[`${id}:${settings.locale}`], [packs, settings.locale]);

  const manifest = manifests?.find((m) => m.id === route.packId);
  const pack = manifest ? getPack(manifest.id) : null;
  useEffect(() => {
    if (manifest && !pack) requestPack(manifest.id);
  }, [manifest, pack, requestPack]);

  const ctx = { t, settings, setSettings, route, manifests, pack, getPack, requestPack };

  let body;
  if (error) body = <div className="center-msg">⚠ {error}</div>;
  else if (!manifests) body = <div className="center-msg">{t('loading')}</div>;
  else if (route.page === 'animals') body = <Animals key={route.sub || 'list'} />;
  else if (route.page === 'credits') body = <Credits />;
  else if (!route.packId || !manifest) body = <Home />;
  else if (!pack) body = <div className="center-msg">{t('loading')}</div>;
  else {
    const Page = { explore: Explore, simple: SimpleCheck, joints: Joints, breeds: Breeds, playbooks: Playbooks, remedies: Remedies, symptoms: Symptoms, clinical: Clinical, quiz: Quiz, progress: Progress }[route.tab] || Explore;
    body = <Page key={`${route.packId}-${route.tab}`} />;
  }

  return (
    <AppCtx.Provider value={ctx}>
      <div className="app">
        <header className="topbar">
          <a className="brand" href="#/" aria-label={t('nav.home')}>
            <span className="brand-mark" aria-hidden>
              <svg viewBox="0 0 32 32" width="28" height="28"><defs><linearGradient id="bm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#14b87e" /><stop offset="1" stopColor="#0b7a55" /></linearGradient></defs><rect x="1" y="1" width="30" height="30" rx="9" fill="url(#bm)" /><path d="M10 19c0-3 3-5 6-5s6 2 6 5-2.5 4-6 4-6-1-6-4Z" fill="#fff" /><circle cx="9" cy="12" r="2.4" fill="#fff" /><circle cx="14" cy="8.5" r="2.4" fill="#fff" /><circle cx="19" cy="8.5" r="2.4" fill="#fff" /><circle cx="23.5" cy="12" r="2.4" fill="#fff" /></svg>
            </span>
            <span>{t('app.title')}</span>
          </a>
          {manifest && !route.page && settings.level !== 'simple' && (
            <nav className="tabs" aria-label="Sections">
              {TABS.filter((tab) => tab !== 'joints' || manifest.regions?.length).map((tab) => (
                <a key={tab} href={`#/${manifest.id}/${tab}`} className={route.tab === tab ? 'active' : ''} aria-current={route.tab === tab ? 'page' : undefined}>
                  {t(`nav.${tab}`)}
                </a>
              ))}
            </nav>
          )}
          <div className="topbar-right">
            <a className={`nav-pill ${route.page === 'animals' ? 'active' : ''}`} href="#/animals">🐾 {t('nav.animals')}</a>
            {manifest && !route.page && (
              <select className="pack-switch" value={manifest.id} onChange={(e) => go(e.target.value, route.tab)} aria-label="Animal">
                {manifests.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.emoji} {m.name}
                  </option>
                ))}
              </select>
            )}
            {manifest && !route.page && <OfflineButton manifest={manifest} />}
            <button className="icon-btn" onClick={() => setShowSettings((v) => !v)} aria-label={t('settings.title')} aria-expanded={showSettings}>
              ⚙
            </button>
          </div>
        </header>
        {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} locales={LOCALES} />}
        <main className="main">{body}</main>
        {settings.level === 'simple' && <SimpleNav route={route} setSettings={setSettings} />}
        <Disclaimer />
      </div>
    </AppCtx.Provider>
  );
}
