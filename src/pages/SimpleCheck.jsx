import React, { useEffect, useRef, useState } from 'react';
import { useApp, go } from '../App.jsx';
import Pictogram, { UrgencyBadge } from '../components/Pictogram.jsx';

// Simple level: picture-first symptom checker for people who read little or no English.
// Works fully offline (content is part of the pack). Voice: recorded audio when present
// (packs/<id>/audio/<lang>/<signId>.mp3), otherwise the phone's built-in text-to-speech.

const ORDER = { emergency: 0, soon: 1, monitor: 2 };

export function useSpeech() {
  const audio = useRef(null);
  const [speaking, setSpeaking] = useState(false);
  const stop = () => {
    try { window.speechSynthesis?.cancel(); } catch {}
    if (audio.current) { audio.current.pause(); audio.current = null; }
    setSpeaking(false);
  };
  useEffect(() => stop, []);
  const speak = async (text, lang, recordedUrl) => {
    stop();
    if (recordedUrl) {
      try {
        const a = new Audio(recordedUrl);
        await a.play();
        audio.current = a; setSpeaking(true);
        a.onended = () => setSpeaking(false);
        return;
      } catch { /* no recording — fall back to TTS */ }
    }
    try {
      const u = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      // Pidgin is English-based, so an English (ideally Nigerian) voice reads it acceptably until recordings exist.
      const want = { en: ['en-NG', 'en-GB', 'en'], pcm: ['en-NG', 'en-GB', 'en'], ha: ['ha'], yo: ['yo'], ig: ['ig'] }[lang] || ['en'];
      u.voice = want.map((w) => voices.find((v) => v.lang?.toLowerCase().startsWith(w.toLowerCase()))).find(Boolean) || null;
      u.rate = 0.9;
      u.onend = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(u);
    } catch { setSpeaking(false); }
  };
  return { speak, stop, speaking };
}

export default function SimpleCheck() {
  const { pack, route, settings, setSettings } = useApp();
  const data = pack.simple;
  const [lang, setLang] = useState(settings.simpleLang && data?.ui[settings.simpleLang] ? settings.simpleLang : 'en');
  const { speak, stop, speaking } = useSpeech();
  if (!data) return <div className="page narrow"><p>Picture checker for this animal is coming soon.</p></div>;

  const ui = data.ui[lang] || data.ui.en;
  const filter = route.params?.f;
  const signs = [...data.signs].filter((s) => !filter || s.urgency === filter).sort((a, b) => ORDER[a.urgency] - ORDER[b.urgency]);
  const sel = route.sub ? data.signs.find((s) => s.id === route.sub) : null;
  const pickLang = (l) => { setLang(l); setSettings((s) => ({ ...s, simpleLang: l })); stop(); };
  const T = (s) => s[lang] || s.en;
  const audioUrl = (id) => `${pack.manifest._base}audio/${lang}/${id}.mp3`;

  const langBar = (
    <div className="lang-bar" role="radiogroup" aria-label="Language">
      {Object.entries(data.languages).map(([k, v]) => (
        <button key={k} role="radio" aria-checked={lang === k} disabled={!data.ui[k]} onClick={() => pickLang(k)}>
          {v.label}{!data.ui[k] && <small> · soon</small>}
        </button>
      ))}
    </div>
  );

  if (sel) {
    const t = T(sel);
    const say = `${t.label}. ${ui[sel.urgency]}. ${ui.now}: ${t.now.join('. ')}. ${ui.dont}: ${t.dont.join('. ')}. ${ui.vet}: ${t.vet}`;
    return (
      <div className={`simple simple-result u-${sel.urgency}`}>
        <div className="simple-top">
          <button className="big-back" onClick={() => { stop(); go(pack.manifest.id, 'simple', filter ? { params: { f: filter } } : {}); }}>← {ui.back}</button>
          {langBar}
        </div>
        <div className="result-hero">
          <Pictogram region={sel.region} glyph={sel.glyph} urgency={sel.urgency} size={240} />
          <div>
            <UrgencyBadge urgency={sel.urgency} label={ui[sel.urgency]} />
            <h1>{t.label}</h1>
            <button className={`listen-btn ${speaking ? 'on' : ''}`} onClick={() => (speaking ? stop() : speak(say, lang, audioUrl(sel.id)))}>{speaking ? '■' : '🔊'} {ui.listen}</button>
          </div>
        </div>
        <section className="step-card do">
          <h2>✅ {ui.now}</h2>
          <ol>{t.now.map((x, i) => <li key={i}><span className="step-n">{i + 1}</span>{x}</li>)}</ol>
        </section>
        <section className="step-card dont">
          <h2>⛔ {ui.dont}</h2>
          <ul>{t.dont.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
        <section className="step-card vet">
          <h2>🏥 {ui.vet}</h2>
          <p>{t.vet}</p>
          <CallVet ui={ui} />
        </section>
        <p className="simple-foot">Draft — awaiting veterinary review. This helps you act; it does not replace a vet.</p>
      </div>
    );
  }

  return (
    <div className="simple">
      <div className="simple-top">
        <button className="big-back" onClick={() => { stop(); window.location.hash = '#/'; }}>← {ui.back}</button>
        {langBar}
      </div>
      <h1 className="simple-title">{pack.manifest.emoji} {ui.title}</h1>
      <p className="simple-sub">👆 {ui.pick}</p>
      <div className="simple-filter">
        <button aria-pressed={!filter} onClick={() => go(pack.manifest.id, 'simple')}>{ui.all}</button>
        <button aria-pressed={filter === 'emergency'} className="danger" onClick={() => go(pack.manifest.id, 'simple', { params: { f: 'emergency' } })}>▲ {ui.danger}</button>
      </div>
      <div className="sign-grid">
        {signs.map((s) => (
          <button key={s.id} className={`sign-card u-${s.urgency}`} onClick={() => go(pack.manifest.id, 'simple', { sub: s.id, params: filter ? { f: filter } : {} })}>
            <Pictogram region={s.region} glyph={s.glyph} urgency={s.urgency} size={150} />
            <span className="sign-label">{T(s).label}</span>
            <span className={`sign-urg u-${s.urgency}`} aria-label={ui[s.urgency]}>{{ emergency: '▲', soon: '●', monitor: '■' }[s.urgency]}</span>
          </button>
        ))}
      </div>
      <CallVet ui={ui} />
    </div>
  );
}

export function CallVet({ ui }) {
  const { settings, setSettings } = useApp();
  const [edit, setEdit] = useState(false);
  const [num, setNum] = useState(settings.vetPhone || '');
  if (settings.vetPhone && !edit)
    return (
      <div className="call-row">
        <a className="call-btn" href={`tel:${settings.vetPhone.replace(/[^\d+]/g, '')}`}>📞 {ui.call}</a>
        <button className="link-btn" onClick={() => setEdit(true)}>✎</button>
      </div>
    );
  return (
    <form className="call-row" onSubmit={(e) => { e.preventDefault(); setSettings((s) => ({ ...s, vetPhone: num.trim() })); setEdit(false); }}>
      <input type="tel" inputMode="tel" placeholder="📞 Vet phone number" value={num} onChange={(e) => setNum(e.target.value)} aria-label="Vet phone number" />
      <button className="btn-small" type="submit" disabled={!num.trim()}>Save</button>
    </form>
  );
}
