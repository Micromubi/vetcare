import React from 'react';
import { useApp } from '../App.jsx';

export default function SettingsPanel({ onClose, locales }) {
  const { t, settings, setSettings } = useApp();
  const set = (k, v) => setSettings((s) => ({ ...s, [k]: v }));
  return (
    <div className="settings" role="dialog" aria-label={t('settings.title')}>
      <div className="row between"><h3>{t('settings.title')}</h3><button className="icon-btn" onClick={onClose} aria-label={t('info.close')}>✕</button></div>
      <label>Level
        <select value={settings.level || 'standard'} onChange={(e) => set('level', e.target.value)}>
          <option value="simple">Simple — pictures & voice</option>
          <option value="standard">Standard — owners & farmers</option>
          <option value="pro">Professional — vets & students</option>
        </select>
      </label>
      <label>My vet's phone number
        <input type="tel" value={settings.vetPhone || ''} onChange={(e) => set('vetPhone', e.target.value)} placeholder="e.g. 0803 000 0000" />
      </label>
      <label>{t('settings.text')}
        <input type="range" min="0.85" max="1.5" step="0.05" value={settings.textScale} onChange={(e) => set('textScale', parseFloat(e.target.value))} />
      </label>
      <label>{t('settings.highlight')}
        <select value={settings.highlight} onChange={(e) => set('highlight', e.target.value)}>
          <option value="default">Yellow (default)</option>
          <option value="cyan">Cyan</option>
          <option value="magenta">Magenta</option>
          <option value="white">White</option>
        </select>
      </label>
      <label>{t('settings.quality')}
        <select value={settings.quality} onChange={(e) => set('quality', e.target.value)}>
          <option value="high">{t('settings.high')}</option>
          <option value="low">{t('settings.low')}</option>
        </select>
      </label>
      <label>{t('settings.language')}
        <select value={settings.locale} onChange={(e) => set('locale', e.target.value)}>
          {Object.entries(locales).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </label>
      <label>{t('settings.theme')}
        <select value={settings.theme} onChange={(e) => set('theme', e.target.value)}>
          <option value="light">{t('settings.light')}</option>
          <option value="dark">{t('settings.dark')}</option>
        </select>
      </label>
      <label className="row gap"><input type="checkbox" checked={settings.scenery !== false} onChange={(e) => set('scenery', e.target.checked)} /> {t('settings.scenery')}</label>
      <label className="row gap"><input type="checkbox" checked={settings.contrast} onChange={(e) => set('contrast', e.target.checked)} /> {t('settings.contrast')}</label>
    </div>
  );
}
