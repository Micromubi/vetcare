import React, { useEffect, useState } from 'react';
import { useApp } from '../App.jsx';
import { content } from '../core/content.js';
import { load, save } from '../core/storage.js';

// Caches a pack's files via the service worker's cache so it works with no connection.
export default function OfflineButton({ manifest }) {
  const { t } = useApp();
  const key = `vetcare3d.offline.${manifest.id}@${manifest.version}`;
  const [state, setState] = useState(() => (load(key, false) ? 'ready' : 'idle'));
  useEffect(() => setState(load(key, false) ? 'ready' : 'idle'), [key]);

  const download = async () => {
    if (!('caches' in window)) { console.warn(t('offline.unsupported')); return; }
    setState('busy');
    try {
      const cache = await caches.open('vetcare3d-packs-v1');
      await cache.addAll(content.packFileUrls(manifest));
      save(key, true);
      setState('ready');
    } catch (e) {
      console.warn(e);
      setState('idle');
    }
  };
  return (
    <button className="btn-small" onClick={download} disabled={state !== 'idle'} title={t('offline.download')} aria-label={t('offline.download')}>
      <span aria-hidden>{state === 'ready' ? '✓' : state === 'busy' ? '…' : '⬇'}</span>{' '}
      <span className="hide-sm">{state === 'ready' ? t('offline.ready') : state === 'busy' ? t('offline.downloading') : t('offline.download')}</span>
    </button>
  );
}
