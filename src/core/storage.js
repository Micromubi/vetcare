// Safe localStorage wrapper — never throws (private mode, blocked storage, etc.).
const mem = {};
export function load(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return key in mem ? mem[key] : fallback;
  }
}
export function save(key, value) {
  mem[key] = value;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}
