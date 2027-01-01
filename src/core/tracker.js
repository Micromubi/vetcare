// "My animals" tracker — profiles, periodic check-ins and health records.
// Stored on this device only (localStorage, no account). Export/import as JSON for backup or moving devices.
// Shape (v1):
//   { version: 1, animals: [Animal], logs: [Log], events: [HealthEvent] }
//   Animal      { id, name, species (pack id), breedId|null, sex: 'male'|'female'|'unknown', neutered, birthDate (YYYY-MM-DD)|null,
//                 birthEstimated, photo (data URL)|null, idTag, notes, createdAt }
//   Log         { id, animalId, date (YYYY-MM-DD), metrics: { [metricId]: number }, note }
//   HealthEvent { id, animalId, date, type: vaccination|deworming|vet-visit|treatment|illness|test|breeding|other, title, notes, nextDue|null }
import { useEffect, useState } from 'react';
import { today } from './dates.js';
import { mergeBackup } from './backup.js';
import { load, save } from './storage.js';

const KEY = 'vetcare3d.tracker.v1';
const EMPTY = { version: 1, animals: [], logs: [], events: [] };
const listeners = new Set();
let state = normalise(load(KEY, EMPTY));

function normalise(s) {
  return { version: 1, animals: s?.animals || [], logs: s?.logs || [], events: s?.events || [] };
}
function commit(next) {
  state = next;
  const persisted = save(KEY, state);
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('tracker-storage', { detail: persisted }));
  listeners.forEach((l) => l(state));
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export { today };

export function useTracker() {
  const [s, set] = useState(state);
  useEffect(() => {
    listeners.add(set);
    return () => listeners.delete(set);
  }, []);
  return s;
}
export const getTracker = () => state;

export function saveAnimal(a) {
  const exists = state.animals.some((x) => x.id === a.id);
  const animal = exists ? a : { ...a, id: a.id || uid(), createdAt: new Date().toISOString() };
  commit({ ...state, animals: exists ? state.animals.map((x) => (x.id === a.id ? animal : x)) : [...state.animals, animal] });
  return animal;
}
export function deleteAnimal(id) {
  commit({ ...state, animals: state.animals.filter((a) => a.id !== id), logs: state.logs.filter((l) => l.animalId !== id), events: state.events.filter((e) => e.animalId !== id) });
}
export function addLog(log) {
  const metrics = Object.fromEntries(Object.entries(log.metrics || {}).filter(([, v]) => v !== '' && v != null && Number.isFinite(+v)).map(([k, v]) => [k, +v]));
  if (!Object.keys(metrics).length && !log.note) return null;
  const entry = { id: uid(), date: today(), note: '', ...log, metrics };
  commit({ ...state, logs: [...state.logs, entry] });
  return entry;
}
export function deleteLog(id) {
  commit({ ...state, logs: state.logs.filter((l) => l.id !== id) });
}
export function addEvent(ev) {
  const entry = { id: uid(), date: today(), notes: '', nextDue: null, ...ev };
  commit({ ...state, events: [...state.events, entry] });
  return entry;
}
export function deleteEvent(id) {
  commit({ ...state, events: state.events.filter((e) => e.id !== id) });
}

export function exportJSON() {
  return JSON.stringify({ ...state, exportedAt: new Date().toISOString(), app: 'VetCare 3D' }, null, 2);
}
// Merges by id so importing a backup twice does not duplicate records.
export function importJSON(text, species) {
  const next = mergeBackup(state, text, species);
  const added = ['animals','logs','events'].reduce((n, k) => n + next[k].length - state[k].length, 0);
  if (added) commit(next);
  return added;
}

// Downscale a picked photo to a small JPEG data URL (keeps storage small).
export function photoToDataUrl(file, max = 320) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = e => { URL.revokeObjectURL(img.src); reject(e); };
    img.src = URL.createObjectURL(file);
  });
}
