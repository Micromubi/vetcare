import { today as localDay, addDays, daysBetween } from './dates.js';
export { daysBetween };

// Health analysis for one tracked animal. Pure functions — no UI, no storage — so they are easy to test and to move server-side later.
// Inputs: the animal, its logs and health events, plus the species pack's clinical.json (reference ranges + alert rules)
// and the breed record (growth band). Output: status, alerts, insights, growth position and the next check-in date.
// This is decision SUPPORT for owners, not a diagnosis; every alert tells the user when to involve a vet.

export const METRICS = {
  weight: { label: 'Body weight', unit: 'kg', step: 0.01, kind: 'number', frequency: 'weekly' },
  bcs: { label: 'Body condition score', unit: '', step: 0.5, kind: 'number', frequency: 'monthly' },
  temperature: { label: 'Temperature', unit: '°C', step: 0.1, kind: 'number', frequency: 'when unwell' },
  heartRate: { label: 'Heart rate', unit: 'beats/min', step: 1, kind: 'number', frequency: 'when unwell' },
  respRate: { label: 'Breathing rate (at rest)', unit: 'breaths/min', step: 1, kind: 'number', frequency: 'weekly' },
  appetite: { label: 'Appetite', kind: 'scale', options: ['None', 'Reduced', 'Normal', 'Increased'], frequency: 'daily' },
  waterIntake: { label: 'Water intake', unit: 'L/day', step: 0.05, kind: 'number', frequency: 'when unwell' },
  faeces: { label: 'Droppings / faeces', kind: 'scale', options: ['None passed', 'Diarrhoea', 'Soft', 'Normal'], frequency: 'daily' },
  eggs: { label: 'Eggs laid', unit: 'per day', step: 1, kind: 'number', frequency: 'daily' },
  milk: { label: 'Milk yield', unit: 'L/day', step: 0.1, kind: 'number', frequency: 'daily' },
  feedIntake: { label: 'Feed intake', unit: 'kg/day', step: 0.01, kind: 'number', frequency: 'weekly' },
  activity: { label: 'Activity / alertness', kind: 'scale', options: ['Lethargic', 'Quieter than usual', 'Normal', 'Very active'], frequency: 'daily' },
};
const DEFAULT_METRICS = ['weight', 'bcs', 'temperature', 'appetite', 'faeces', 'activity'];
const FREQ_DAYS = { daily: 1, weekly: 7, fortnightly: 14, monthly: 30, quarterly: 90 };
const RANK = { ok: 0, monitor: 1, soon: 2, emergency: 3 };

export function metricsFor(clinical, species) {
  const ids = (clinical?.monitoring?.metrics || []).map((m) => m.id).filter((id) => METRICS[id]);
  const list = ids.length ? ids : [...DEFAULT_METRICS, ...(species === 'chicken' ? ['eggs'] : []), ...(['cow', 'goat'].includes(species) ? ['milk'] : [])];
  const extra = Object.fromEntries((clinical?.monitoring?.metrics || []).map((m) => [m.id, m]));
  return list.map((id) => ({ id, ...METRICS[id], ...(extra[id] ? { label: extra[id].label || METRICS[id].label, unit: extra[id].unit ?? METRICS[id].unit, frequency: extra[id].frequency || METRICS[id].frequency, help: extra[id].help } : {}) }));
}

export function ageInDays(animal, at = localDay()) {
  return animal.birthDate ? Math.max(0, daysBetween(animal.birthDate, at)) : null;
}
export function ageLabel(days) {
  if (days == null) return 'Age unknown';
  if (days < 14) return `${days} day${days === 1 ? '' : 's'}`;
  if (days < 120) return `${Math.round(days / 7)} weeks`;
  if (days < 730) return `${Math.round(days / 30.4)} months`;
  const months = Math.round(days / 30.4375);
  const y = Math.floor(months / 12), m = months % 12;
  return `${y} yr${y > 1 ? 's' : ''}${m ? ` ${m} mo` : ''}`;
}

// Expected weight band at an age (days) from breed.growth, linear interpolation; beyond the last point the adult band holds.
export function growthBand(breed, days, sex) {
  const g = breed?.growth;
  if (!g?.points?.length || days == null) return null;
  const unit = { days: 1, weeks: 7, months: 30.4 }[g.ageUnit] || 7;
  const pts = [...g.points].sort((a, b) => a.age - b.age).map((p) => ({ d: p.age * unit, min: p.min, max: p.max }));
  let band;
  if (days <= pts[0].d) band = pts[0];
  else if (days >= pts[pts.length - 1].d) {
    const last = pts[pts.length - 1];
    const adult = breed.adultWeightKg?.[sex];
    band = adult ? { d: days, min: adult[0], max: adult[1] } : last;
  } else {
    const i = pts.findIndex((p) => p.d >= days);
    const a = pts[i - 1], b = pts[i], t = (days - a.d) / (b.d - a.d);
    band = { d: days, min: a.min + t * (b.min - a.min), max: a.max + t * (b.max - a.max) };
  }
  return { min: +band.min.toFixed(3), max: +band.max.toFixed(3) };
}

function series(logs, metric) {
  return logs.filter((l) => l.metrics?.[metric] != null).map((l) => ({ date: l.date, v: l.metrics[metric] })).sort((a, b) => a.date.localeCompare(b.date));
}

// Least-squares slope in units/day over the last `days` days.
function slope(pts, days) {
  if (pts.length < 2) return null;
  const end = pts[pts.length - 1].date;
  const use = pts.filter((p) => daysBetween(p.date, end) <= days);
  if (use.length < 2) return null;
  const xs = use.map((p) => -daysBetween(p.date, end)), ys = use.map((p) => p.v);
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  const den = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  return den ? xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / den : null;
}

function vitalRange(clinical, metric, young) {
  const v = (clinical?.vitals || []).find((x) => x.id === metric || x.id === { heartRate: 'heart-rate', respRate: 'respiratory-rate' }[metric]);
  if (!v) return null;
  return (young && v.young) || v.adult || null;
}

function evalRule(alert, ctx) {
  const { rule } = alert;
  const pts = series(ctx.logs, alert.metric);
  const last = pts[pts.length - 1];
  switch (rule.type) {
    case 'pctChange': {
      if (!last) return null;
      const ref = [...pts].reverse().find((p) => daysBetween(p.date, last.date) >= rule.windowDays * 0.6 && daysBetween(p.date, last.date) <= rule.windowDays * 1.5) || null;
      if (!ref || !ref.v) return null;
      const pct = ((last.v - ref.v) / ref.v) * 100;
      const hit = rule.threshold < 0 ? pct <= rule.threshold : pct >= rule.threshold;
      return hit ? `${pct > 0 ? '+' : ''}${pct.toFixed(1)}% in ${daysBetween(ref.date, last.date)} days` : null;
    }
    case 'outOfRange': {
      if (!last || daysBetween(last.date, ctx.today) > 7) return null;
      const r = rule.range || vitalRange(ctx.clinical, alert.metric, ctx.young);
      if (!r) return null;
      return last.v < r[0] || last.v > r[1] ? `latest ${last.v}${METRICS[alert.metric]?.unit ? ' ' + METRICS[alert.metric].unit : ''} (normal ${r[0]}–${r[1]})` : null;
    }
    case 'belowGrowthCurve': {
      if (!last || !ctx.breed) return null;
      const band = growthBand(ctx.breed, ageInDays(ctx.animal, last.date), ctx.animal.sex);
      return band && last.v < band.min * 0.95 ? `${last.v} kg vs typical ${band.min.toFixed(1)}–${band.max.toFixed(1)} kg for age` : null;
    }
    case 'missingLog': {
      const lastAny = last?.date || (ctx.animal.createdAt && Number.isFinite(Date.parse(ctx.animal.createdAt)) ? localDay(new Date(ctx.animal.createdAt)) : null);
      const gap = lastAny ? daysBetween(lastAny, ctx.today) : null;
      return gap != null && gap > rule.days ? `no ${METRICS[alert.metric]?.label.toLowerCase() || alert.metric} entry for ${gap} days` : null;
    }
    default:
      return null;
  }
}

export function analyze({ animal, logs, events, clinical, breed, today = localDay() }) {
  const mine = logs.filter((l) => l.animalId === animal.id && l.date <= today);
  const evs = events.filter((e) => e.animalId === animal.id && e.date <= today).sort((a, b) => b.date.localeCompare(a.date));
  const days = ageInDays(animal, today);
  const young = days != null && days < 180;
  const ctx = { animal, logs: mine, clinical, breed, today, young };
  const alerts = [];

  for (const a of clinical?.monitoring?.alerts || []) {
    if (!METRICS[a.metric] || !a.rule) continue;
    const detail = evalRule(a, ctx);
    if (detail) alerts.push({ id: a.id, urgency: a.urgency || 'monitor', message: a.message, detail, metric: a.metric });
  }

  // Built-in checks that apply to every species.
  const w = series(mine, 'weight');
  const lastW = w[w.length - 1];
  const band = lastW ? growthBand(breed, ageInDays(animal, lastW.date), animal.sex) : null;
  if (band && lastW.v > band.max * 1.12 && !alerts.some((x) => x.metric === 'weight'))
    alerts.push({ id: 'above-band', urgency: 'monitor', metric: 'weight', message: 'Weight is above the typical range for this breed and age. Check body condition and portion sizes; ask your vet about a target weight.', detail: `${lastW.v} kg vs ${band.min.toFixed(1)}–${band.max.toFixed(1)} kg` });
  if (band && lastW.v < band.min * 0.95 && !alerts.some((x) => x.metric === 'weight'))
    alerts.push({ id: 'below-band', urgency: 'monitor', metric: 'weight', message: 'Weight is below the typical range for this breed and age. Check feeding, parasites and body condition; see a vet if it keeps falling.', detail: `${lastW.v} kg vs ${band.min.toFixed(1)}–${band.max.toFixed(1)} kg` });
  const bcs = series(mine, 'bcs');
  const ideal = clinical?.bodyCondition?.ideal;
  const lastB = bcs[bcs.length - 1];
  if (ideal && lastB && (lastB.v < ideal[0] || lastB.v > ideal[1]))
    alerts.push({ id: 'bcs', urgency: lastB.v <= ideal[0] - 2 ? 'soon' : 'monitor', metric: 'bcs', message: lastB.v < ideal[0] ? 'Body condition is below ideal — the animal is too thin.' : 'Body condition is above ideal — the animal is carrying too much fat.', detail: `score ${lastB.v} (ideal ${ideal[0]}–${ideal[1]} on ${clinical.bodyCondition.scale})` });
  for (const [metric, bad, msg] of [['appetite', 0, 'Not eating at all.'], ['faeces', 0, 'No droppings / faeces passed.'], ['activity', 0, 'Lethargic.']]) {
    const s = series(mine, metric), l = s[s.length - 1];
    if (l && l.v === bad && daysBetween(l.date, today) <= 2 && !alerts.some((x) => x.metric === metric))
      alerts.push({ id: `${metric}-0`, urgency: 'soon', metric, message: `${msg} Contact a vet today — in rabbits, birds and young animals this can be an emergency.`, detail: `logged ${l.date}` });
  }

  // Health-record reminders.
  const due = [];
  const newest = new Map();
  for (const e of evs) {
    const key = e.type + '/' + (e.title || '').trim().toLowerCase();
    if (!newest.has(key) || newest.get(key).date === e.date) newest.set(key, e);
  }
  for (const e of newest.values()) {
    if (!e.nextDue) continue;
    const d = daysBetween(today, e.nextDue);
    if (d <= 14) due.push({ ...e, inDays: d });
  }
  due.sort((a, b) => a.inDays - b.inDays);
  for (const e of due) if (e.inDays < 0) alerts.push({ id: `due-${e.id}`, urgency: 'monitor', message: `${e.title} is overdue.`, detail: `was due ${e.nextDue}` });

  // Insights.
  const insights = [];
  const sl = slope(w, 42);
  if (sl != null) {
    const perWeek = sl * 7;
    let line = `Weight trend: ${perWeek >= 0 ? '+' : ''}${perWeek.toFixed(perWeek < 1 && perWeek > -1 ? 2 : 1)} kg/week over the last 6 weeks.`;
    if (breed && days != null) {
      const a = growthBand(breed, days, animal.sex), b = growthBand(breed, days + 28, animal.sex);
      if (a && b) {
        const exp = (((b.min + b.max) - (a.min + a.max)) / 2 / 4);
        if (exp > 0.001) line += ` Typical for this breed at this age: about +${exp.toFixed(exp < 1 ? 2 : 1)} kg/week.`;
      }
    }
    insights.push(line);
  }
  if (band && lastW) {
    const pos = (lastW.v - band.min) / Math.max(1e-6, band.max - band.min);
    insights.push(`Latest weight ${lastW.v} kg is ${pos < 0 ? 'below' : pos > 1 ? 'above' : 'within'} the typical ${breed.name} band (${band.min.toFixed(1)}–${band.max.toFixed(1)} kg) for ${ageLabel(ageInDays(animal, lastW.date))}.`);
  }
  const eggs = series(mine, 'eggs');
  if (eggs.length >= 7) {
    const last7 = eggs.slice(-7).reduce((s, p) => s + p.v, 0) / 7;
    insights.push(`Average egg count over the last 7 entries: ${last7.toFixed(1)}.`);
  }
  const milk = series(mine, 'milk');
  if (milk.length >= 3) insights.push(`Milk: average ${(milk.slice(-7).reduce((s, p) => s + p.v, 0) / Math.min(7, milk.length)).toFixed(1)} L/day recently.`);
  if (!mine.length) insights.push('No check-ins yet. Log a first weight and body condition score to start tracking.');

  // Next check-in: soonest due metric by its frequency.
  const metrics = metricsFor(clinical, animal.species);
  let next = null;
  for (const m of metrics) {
    const f = FREQ_DAYS[m.frequency];
    if (!f) continue;
    const s = series(mine, m.id);
    const base = s.length ? s[s.length - 1].date : today;
    let d = s.length ? addDays(base, f) : today;
    if (d < today) d = today; // overdue → due now
    if (!next || d < next.date) next = { date: d, metric: m.label };
  }

  const status = alerts.reduce((s, a) => (RANK[a.urgency] > RANK[s] ? a.urgency : s), 'ok');
  alerts.sort((a, b) => RANK[b.urgency] - RANK[a.urgency]);
  return { ageDays: days, age: ageLabel(days), status, alerts, insights, band, lastWeight: lastW, due, next, logCount: mine.length, eventCount: evs.length };
}
