// If a write fails, keep the latest data for this tab and let the caller warn
// the owner. An older on-disk copy must not mask an unsaved edit.
const pending = new Map();
export function load(key, fallback) {
  if (pending.has(key)) return pending.get(key);
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
export function save(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    pending.delete(key);
    return true;
  } catch {
    pending.set(key, value);
    return false;
  }
}
