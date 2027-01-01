import React, { useEffect, useState } from 'react';
import { useApp } from '../App.jsx';
import Icon from './Icon.jsx';

async function askWorker(id, type) {
  const { active } = await Promise.race([navigator.serviceWorker.ready, new Promise(resolve => setTimeout(() => resolve({}), 15000))]);
  if (!active) return false;
  const channel = new MessageChannel();
  return new Promise(resolve => {
    const timer = setTimeout(() => done(false), type === 'download' ? 180000 : 5000);
    function done(value) {
      clearTimeout(timer);
      channel.port1.close();
      resolve(value);
    }
    channel.port1.onmessage = e => done(e.data === true);
    active.postMessage({ type, id }, [channel.port2]);
  });
}

export default function OfflineButton({ manifest }) {
  const { t } = useApp();
  const [state, setState] = useState('download');
  const supported = import.meta.env.PROD && import.meta.env.VITE_CONTENT_SOURCE !== 'cms' &&
    'serviceWorker' in navigator && 'caches' in window;
  useEffect(() => {
    if (!supported) return;
    let live = true;
    const check = () => askWorker(manifest.id, 'status').then(ready => {
      if (live) setState(old => old === 'downloading' ? old : ready ? 'ready' : 'download');
    }).catch(() => {});
    check();
    window.addEventListener('focus', check);
    return () => { live = false; window.removeEventListener('focus', check); };
  }, [manifest.id, supported]);
  if (!supported) return null;
  async function download() {
    setState('downloading');
    try {
      const ready = await askWorker(manifest.id, 'download');
      setState(ready ? 'ready' : 'failed');
    } catch { setState('failed'); }
  }
  const label = state === 'failed' ? t('retry') : t('offline.' + state);
  return <>
    <button className="btn-small offline-btn" onClick={download} disabled={['ready','downloading'].includes(state)}
      title={label} aria-label={label} aria-busy={state === 'downloading'}>
      {state === 'downloading' ? '…' : <Icon name={state === 'ready' ? 'check' : 'download'} />}
      <span className="hide-sm">{label}</span>
    </button>
    {state === 'failed' && <div className="offline-error" role="alert">{t('offline.failed')}</div>}
  </>;
}
