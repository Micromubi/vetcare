import { METRICS } from './analysis.js';
import { validDay } from './dates.js';

function check(valid) {
  if (!valid) throw new TypeError('Invalid VetCare 3D backup');
}
const isId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]+$/.test(id);
const text = value => typeof value === 'string' && value.trim().length > 0;
const optionalText = value => value == null || typeof value === 'string';
const types = ['vaccination','deworming','vet-visit','treatment','illness','test','breeding','other'];

// Verify the entire file before a single write. Treat the file as data, including
// the photo, which should never cause a request to an external URL.
export function mergeBackup(state, json, species) {
  const input = JSON.parse(json);
  check(input?.version === 1 && (!input.app || input.app === 'VetCare 3D'));
  const ids = new Set();
  for (const key of ['animals', 'logs', 'events']) {
    check(Array.isArray(input[key]));
    for (const item of input[key]) {
      check(isId(item?.id) && !ids.has(item.id));
      ids.add(item.id);
    }
  }
  const animals = new Set(input.animals.map(a => a.id));
  for (const a of input.animals) {
    check(a.id !== 'new' && text(a.name) && isId(a.species) && (!species || species.includes(a.species)));
    check([a.notes, a.idTag, a.breedId, a.createdAt].every(optionalText));
    check(!a.birthDate || validDay(a.birthDate));
    check(!a.sex || ['male','female','unknown'].includes(a.sex));
    check(a.photo == null || (text(a.photo) && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(a.photo)));
  }
  for (const row of [...input.logs, ...input.events]) {
    check(animals.has(row.animalId) && validDay(row.date));
  }
  for (const log of input.logs) {
    check(log.metrics && typeof log.metrics === 'object' && !Array.isArray(log.metrics) && optionalText(log.note));
    for (const [key, value] of Object.entries(log.metrics)) {
      check(Object.hasOwn(METRICS, key) && Number.isFinite(value) && value >= 0);
      const options = METRICS[key].options;
      if (options) check(Number.isInteger(value) && value < options.length);
    }
  }
  for (const e of input.events) {
    check(types.includes(e.type) && text(e.title) && optionalText(e.notes) && (!e.nextDue || validDay(e.nextDue)));
  }
  const merged = { version: 1 };
  for (const key of ['animals','logs','events']) {
    const existing = new Map(state[key].map(item => [item.id, item]));
    for (const item of input[key]) {
      const previous = existing.get(item.id);
      if (!previous) existing.set(item.id, item);
      else check(key === 'animals' ? previous.species === item.species : previous.animalId === item.animalId);
    }
    merged[key] = [...existing.values()];
  }
  return merged;
}
