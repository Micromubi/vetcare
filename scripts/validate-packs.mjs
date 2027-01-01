// Validates every animal pack against the schema in docs/PACK_SCHEMA.md.
// Run: npm run validate   (also runs automatically before `npm run build`)
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { checkLayer } from './model-check.mjs';

const ROOT = join(process.cwd(), 'public', 'packs');
const errors = [];
const err = (pack, msg) => errors.push(`[${pack}] ${msg}`);
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const PRIMS = new Set(['sphere', 'capsule', 'tube', 'box']);
const REQ_S = ['id', 'name', 'system', 'function', 'commonConditions', 'careTips', 'vetNotes', 'traditionalNotes', 'safetyFlags', 'mediaRefs'];

const index = read(join(ROOT, 'index.json'));
for (const entry of index.packs) {
  const dir = join(ROOT, entry.id);
  const m = read(join(ROOT, entry.path));
  if (m.id !== entry.id) err(entry.id, 'manifest id mismatch');
  if (m.schemaVersion !== 1) err(entry.id, 'unsupported schemaVersion');
  const systems = new Set(m.systems.map((s) => s.id));
  for (const [k, f] of Object.entries(m.files)) if (!existsSync(join(dir, f))) err(entry.id, `missing file ${k}: ${f}`);
  (m.model?.lods || []).forEach((l) => !existsSync(join(dir, l.url)) && err(entry.id, `missing model ${l.url}`));
  (m.model?.layers || []).forEach((layer) => {
    if (!systems.has(layer.system)) err(entry.id, `model layer has unknown system ${layer.system}`);
    layer.lods.forEach((l) => !existsSync(join(dir, l.url)) && err(entry.id, `missing model ${l.url}`));
  });
  if (m.model?.layers?.length && !m.credits?.length) err(entry.id, 'model layers need a credits list (CC BY attribution)');

  const structures = read(join(dir, m.files.structures));
  for (const layer of m.model?.layers || []) {
    try { checkLayer(dir, layer, structures); }
    catch (e) { err(entry.id, layer.system + ' — ' + e.message); }
  }
  for (const region of m.regions || []) {
    const data = read(join(dir, region.file));
    if (data.id !== region.id || !existsSync(join(dir, data.model))) err(entry.id, 'invalid region ' + region.id);
  }
  const ids = new Set();
  for (const s of structures) {
    REQ_S.forEach((k) => s[k] === undefined && err(entry.id, `structure ${s.id} missing ${k}`));
    if (ids.has(s.id)) err(entry.id, `duplicate structure id ${s.id}`);
    ids.add(s.id);
    if (!systems.has(s.system)) err(entry.id, `structure ${s.id} has unknown system ${s.system}`);
    if (m.model?.type === 'proxy') {
      if (!Array.isArray(s.geometry) || !s.geometry.length) err(entry.id, `structure ${s.id} has no proxy geometry`);
      (s.geometry || []).forEach((g) => !PRIMS.has(g.type) && err(entry.id, `structure ${s.id} unknown primitive ${g.type}`));
    }
  }
  const checkFocus = (where, list) => (list || []).forEach((id) => !ids.has(id) && err(entry.id, `${where} references unknown structure "${id}"`));
  const pbs = read(join(dir, m.files.playbooks));
  pbs.forEach((p) => p.steps.forEach((st, i) => checkFocus(`playbook ${p.id} step ${i + 1}`, st.focus)));
  const rems = read(join(dir, m.files.remedies));
  rems.forEach((r) => {
    checkFocus(`remedy ${r.id}`, r.focus);
    if (!r.safetyFlags?.length) err(entry.id, `remedy ${r.id} must have at least one safety flag`);
    if (!r.seeVetIf?.length) err(entry.id, `remedy ${r.id} must have "seeVetIf" escalation`);
  });
  const quiz = read(join(dir, m.files.quiz));
  quiz.forEach((q) => {
    checkFocus(`quiz ${q.id}`, q.focus);
    if (q.correct < 0 || q.correct >= q.options.length) err(entry.id, `quiz ${q.id} correct index out of range`);
  });
  read(join(dir, m.files.symptoms)).forEach((s) => {
    checkFocus(`symptom ${s.id}`, s.focus);
    if (!['emergency', 'soon', 'monitor'].includes(s.urgency)) err(entry.id, `symptom ${s.id} bad urgency`);
  });
  const EV = ['strong', 'moderate', 'limited', 'none'];
  rems.forEach((r) => {
    if (r.evidence && (!EV.includes(r.evidence.modern) || !EV.includes(r.evidence.traditional))) err(entry.id, `remedy ${r.id} bad evidence value`);
    (r.traditional?.practices || []).forEach((p, i) => {
      if (!p.name || !p.description) err(entry.id, `remedy ${r.id} practice ${i + 1} needs name and description`);
      if (p.evidence && !EV.includes(p.evidence)) err(entry.id, `remedy ${r.id} practice "${p.name}" bad evidence "${p.evidence}"`);
    });
  });
  // Structures used as tap targets on realistic layers need proxy geometry.
  const layerSystems = new Set((m.model?.layers || []).filter(l => !l.segmented).map((l) => l.system));
  const noGeo = structures.filter((s) => layerSystems.has(s.system) && !s.geometry?.length).length;
  if (noGeo) console.log(`  ℹ ${entry.id}: ${noGeo} cards on view-only layers have no location markers`);

  let extra = '';
  if (m.files.breeds) {
    const breeds = read(join(dir, m.files.breeds));
    const bids = new Set();
    breeds.forEach((b) => {
      ['id', 'name', 'origin', 'purpose'].forEach((k) => b[k] === undefined && err(entry.id, `breed ${b.id} missing ${k}`));
      if (bids.has(b.id)) err(entry.id, `duplicate breed id ${b.id}`);
      bids.add(b.id);
      (b.growth?.points || []).forEach((p) => (typeof p.age !== 'number' || !(p.min <= p.max)) && err(entry.id, `breed ${b.id} bad growth point ${JSON.stringify(p)}`));
    });
    extra += `, ${breeds.length} breeds`;
  }
  if (m.files.clinical) {
    const c = read(join(dir, m.files.clinical));
    const METRIC_IDS = ['weight', 'bcs', 'temperature', 'heartRate', 'respRate', 'appetite', 'waterIntake', 'faeces', 'eggs', 'milk', 'feedIntake', 'activity'];
    const RULES = ['pctChange', 'outOfRange', 'belowGrowthCurve', 'missingLog'];
    (c.diseases || []).forEach((d) => {
      checkFocus(`disease ${d.id}`, d.focus);
      if (d.urgency && !['emergency', 'soon', 'monitor'].includes(d.urgency)) err(entry.id, `disease ${d.id} bad urgency`);
    });
    (c.monitoring?.metrics || []).forEach((x) => !METRIC_IDS.includes(x.id) && err(entry.id, `monitoring metric "${x.id}" is not a known metric id`));
    (c.monitoring?.alerts || []).forEach((a) => {
      if (!METRIC_IDS.includes(a.metric)) err(entry.id, `alert ${a.id} unknown metric ${a.metric}`);
      if (!RULES.includes(a.rule?.type)) err(entry.id, `alert ${a.id} unknown rule type ${a.rule?.type}`);
      if (!['emergency', 'soon', 'monitor'].includes(a.urgency)) err(entry.id, `alert ${a.id} bad urgency`);
    });
    const srcIds = new Set((c.sources || []).map((s) => s.id));
    if (!srcIds.size) err(entry.id, 'clinical.json needs sources');
    extra += `, clinical (${(c.diseases || []).length} diseases, ${srcIds.size} sources)`;
  }
  console.log(`✓ ${entry.id}: ${structures.length} structures, ${pbs.length} playbooks, ${rems.length} remedies, ${quiz.length} quiz${extra}, review=${m.review?.status}`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('All packs valid.');
