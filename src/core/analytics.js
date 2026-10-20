import { load, save } from './storage.js';

// Privacy-light analytics: events are queued locally and flushed to VITE_ANALYTICS_URL if configured.
// Events used for success metrics: structure_view, playbook_complete, quiz_complete, session.
const KEY = 'vetcare3d.analytics.queue';
const URL = import.meta.env.VITE_ANALYTICS_URL || '';

export function track(event, props = {}) {
  const q = load(KEY, []);
  q.push({ event, props, at: Date.now() });
  save(KEY, q.slice(-500));
  if (import.meta.env.DEV) console.debug('[analytics]', event, props);
  if (URL) flush();
}

export function flush() {
  if (!URL || !navigator.onLine) return;
  const q = load(KEY, []);
  if (!q.length) return;
  try {
    const ok = navigator.sendBeacon?.(URL, JSON.stringify(q));
    if (ok) save(KEY, []);
  } catch {
    /* keep queue */
  }
}

export function topViewed(limit = 5) {
  const counts = {};
  load(KEY, [])
    .filter((e) => e.event === 'structure_view')
    .forEach((e) => {
      const k = `${e.props.packId}:${e.props.id}`;
      counts[k] = (counts[k] || 0) + 1;
    });
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

if (typeof window !== 'undefined') window.addEventListener('online', flush);
