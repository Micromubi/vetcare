// Store calendar days in the owner's time zone. Once stored, dates have no time zone.
export function today(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

const epoch = day => Date.parse(day + 'T00:00:00Z');
export const daysBetween = (a, b) => (epoch(b) - epoch(a)) / 86400000;
export const addDays = (day, n) => new Date(epoch(day) + Math.round(n) * 86400000).toISOString().slice(0, 10);

export function validDay(day) {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(epoch(day)) && addDays(day, 0) === day;
}
