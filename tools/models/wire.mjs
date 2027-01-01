// Points every pack manifest at its realistic model layers, sets camera + credits, and registers all packs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const P = path.join(HERE, '..', '..', 'public', 'packs') + path.sep;
const credits = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(HERE, 'credits.json'), 'utf8')).map((c) => [c.key, c]));
const A = {
  dog:     { h: 0.91, layers: { integumentary: ['skin', 'dog_skin'], skeletal: ['skeleton', 'wolf_skeleton'] }, skeletonOffset: [0.12, 0, 0] },
  cat:     { h: 0.88, layers: { muscular: ['muscles', 'cat_ecorche'], skeletal: ['skeleton', 'cat_skeleton'] } },
  horse:   { h: 1.53, layers: { integumentary: ['skin', 'horse_skin'], skeletal: ['skeleton', 'horse_skeleton'] } },
  cow:     { h: 1.41, layers: { integumentary: ['skin', 'cow_skin'], skeletal: ['skeleton', 'cow_skeleton'] } },
  goat:    { h: 1.64, layers: { integumentary: ['skin', 'goat_skin'] } },
  sheep:   { h: 1.51, layers: { integumentary: ['skin', 'sheep_skin'] } },
  pig:     { h: 1.22, layers: { integumentary: ['skin', 'pig_skin'], skeletal: ['skeleton', 'pig_skeleton'] } },
  rabbit:  { h: 1.25, layers: { integumentary: ['skin', 'rabbit_skin'], skeletal: ['skeleton', 'rabbit_skeleton'] } },
  chicken: { h: 1.4, layers: { integumentary: ['skin', 'chicken_skin'], skeletal: ['skeleton', 'chicken_skeleton'] } },
  parrot:  { h: 1.6, layers: { integumentary: ['skin', 'parrot_skin'] } },
};
const USED_FOR = { integumentary: 'Skin & body', skeletal: 'Skeleton', muscular: 'Muscles' };
const index = { packs: [] };
for (const [id, a] of Object.entries(A)) {
  const f = P + id + '/manifest.json';
  const m = JSON.parse(fs.readFileSync(f, 'utf8'));
  index.packs.push({ id, path: `${id}/manifest.json` });
  if (m.model?.layers?.some(l => l.segmented)) {
    console.log('Preserving custom manifest for segmented pack', id);
    continue;
  }
  m.model = {
    type: 'layers',
    note: 'Free CC-licensed models for demo use. Unsegmented layers use approximate locations or open a list of structures. Replace with segmented, vet-verified models before release (docs/ASSET_SOURCING.md).',
    layers: Object.entries(a.layers).map(([system, [file]]) => ({
      system,
      lods: [{ quality: 'high', url: `models/${file}_high.glb` }, { quality: 'low', url: `models/${file}_low.glb` }],
      ...(system === 'skeletal' && a.skeletonOffset ? { position: a.skeletonOffset } : {}),
    })),
  };
  m.credits = Object.entries(a.layers).map(([system, [, key]]) => {
    const c = credits[key];
    return { usedFor: USED_FOR[system], title: c.title, author: c.author, authorUrl: c.authorUrl, license: c.license, licenseUrl: c.licenseUrl, url: c.url, changes: 'Re-oriented, scaled, stand removed where present, simplified and compressed.' };
  });
  for (const s of m.systems) {
    if (a.layers[s.id]) { s.defaultVisible = true; s.defaultOpacity = 1; }
  }
  if (!a.layers.integumentary) { const s = m.systems.find((x) => x.id === 'integumentary'); s.defaultVisible = false; }
  const t = [0, +(a.h * 0.48).toFixed(3), 0];
  const dist = 1.25 * Math.max(1.8, a.h * 1.6);
  const d = [1.45, 0.42, 1.85]; const n = Math.hypot(...d);
  m.camera = { position: d.map((v, i) => +(t[i] + (v / n) * dist).toFixed(3)), target: t, height: a.h };
  m.version = '0.2.0';
  fs.writeFileSync(f, JSON.stringify(m, null, 1));
  console.log(id, m.model.layers.map((l) => l.system).join('+'), 'camera', JSON.stringify(m.camera));
}
fs.writeFileSync(P + 'index.json', JSON.stringify(index, null, 1));
