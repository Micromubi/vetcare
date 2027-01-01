import { processModel } from './process.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const P = path.join(HERE, '..', '..', 'public', 'packs') + path.sep;
const D = (process.env.MODELS_SRC || path.join(HERE, 'source')) + path.sep;
const flatPlate = (s, g) => !((s.mx[1] - s.mn[1]) < 0.02 * (g.mx[1] - g.mn[1]) && (s.mx[0] - s.mn[0]) > 0.05 * (g.mx[0] - g.mn[0]));
const jobs = [
  { name: 'dog_skin', src: D + 'dog_skin.glb', rot: [0, 0, 0], length: 1.8, tris: 120000, out: P + 'dog/models/skin' },
  { name: 'dog_skeleton', src: D + 'wolf_skeleton.glb', rot: [0, 90, 0], rebuildNormals: true, height: 0.86, tris: 160000, color: [0.93, 0.9, 0.82, 1], roughness: 0.7, out: P + 'dog/models/skeleton' },
  { name: 'cat_skeleton', rebuildNormals: true, src: D + 'cat_skeleton.glb', rot: [0, 90, 0], length: 1.8, tris: 160000, color: [0.93, 0.9, 0.82, 1], roughness: 0.7, out: P + 'cat/models/skeleton' },
  { name: 'cat_muscles', rebuildNormals: true, src: D + 'cat_ecorche.glb', rot: [0, 90, 0], length: 1.8, tris: 140000, color: [0.72, 0.27, 0.25, 1], roughness: 0.55, out: P + 'cat/models/muscles' },
  { name: 'horse_skeleton', rebuildNormals: true, src: D + 'horse_skeleton.glb', rot: [0, 90, 0], length: 1.8, tris: 130000, color: [0.93, 0.9, 0.82, 1], roughness: 0.7, out: P + 'horse/models/skeleton' },
  { name: 'horse_skin', rebuildNormals: true, src: D + 'horse_skin.glb', rot: [0, 90, 0], keep: (s) => s.tris > 20, length: 1.8, tris: 60000, color: [0.55, 0.36, 0.2, 1], roughness: 0.6, out: P + 'horse/models/skin' },
  { name: 'cow_skin', src: D + 'cow_skin.glb', autoYaw: true, rot: [0, 0, 0], length: 1.8, tris: 120000, out: P + 'cow/models/skin' },
  { name: 'goat_skin', simplifyError: 0.05, src: D + 'goat_skin.glb', rot: [0, 180, 0], length: 1.8, tris: 120000, out: P + 'goat/models/skin' },
  { name: 'sheep_skin', src: D + 'sheep_skin.glb', autoYaw: true, simplifyError: 0.05, rot: [0, 0, 0], length: 1.8, tris: 120000, out: P + 'sheep/models/skin' },
  { name: 'pig_skin', simplifyError: 0.05, src: D + 'pig_skin.glb', rot: [0, 180, 0], length: 1.8, tris: 120000, out: P + 'pig/models/skin' },
  { name: 'rabbit_skin', src: D + 'rabbit_skin.glb', rot: [0, 90, 0], height: 1.25, tris: 100000, out: P + 'rabbit/models/skin' },
  { name: 'chicken_skin', src: D + 'chicken_skin.glb', rot: [0, 90, 0], height: 1.4, tris: 120000, simplifyError: 0.05, out: P + 'chicken/models/skin' },
  { name: 'parrot_skin', src: D + 'parrot_skin.glb', autoYaw: true, rot: [0, 0, 0], height: 1.6, tris: 120000, simplifyError: 0.05, out: P + 'parrot/models/skin' },
  { name: 'cow_skeleton', crop: { min: [0, 0.035, 0], max: [1, 1, 1] }, src: D + 'cow_skeleton.glb', rot: [0, 180, 0], keep: () => true, rebuildNormals: true, length: 1.8, tris: 160000, simplifyError: 0.05, color: [0.93, 0.9, 0.82, 1], roughness: 0.7, out: P + 'cow/models/skeleton' },
  { name: 'pig_skeleton', crop: { min: [0, 0.03, 0], max: [1, 1, 1] }, src: D + 'pig_skeleton.glb', rot: [0, 180, 0], keep: () => true, rebuildNormals: true, color: [0.93, 0.9, 0.82, 1], roughness: 0.7, length: 1.8, tris: 160000, simplifyError: 0.05, out: P + 'pig/models/skeleton' },
  { name: 'rabbit_skeleton', crop: { min: [0, 0.05, 0], max: [1, 1, 1] }, src: D + 'rabbit_skeleton.glb', rot: [0, 180, 0], keep: () => true, rebuildNormals: true, color: [0.93, 0.9, 0.82, 1], roughness: 0.7, length: 1.8, tris: 160000, simplifyError: 0.05, out: P + 'rabbit/models/skeleton' },
  { name: 'chicken_skeleton', crop: { min: [0.36, 0.17, 0.36], max: [0.64, 1, 0.64] }, src: D + 'chicken_skeleton.glb', rot: [0, 180, 0], keep: () => true, rebuildNormals: true, color: [0.93, 0.9, 0.82, 1], roughness: 0.7, height: 1.12, offset: [0.08, 0.02, 0], tris: 120000, simplifyError: 0.05, out: P + 'chicken/models/skeleton' },
];
const only = process.argv[2];
for (const job of jobs) {
  if (only && !job.name.includes(only)) continue;
  // The general-purpose processor joins geometry by material. Never run it
  // over a hand-mapped layer, even when regenerating all models at once.
  const dir = path.dirname(path.dirname(job.out));
  const manifest = path.join(dir, 'manifest.json');
  const layers = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, 'utf8')).model?.layers : [];
  if (layers?.some(l => l.segmented && l.lods.some(lod => path.join(dir, lod.url).startsWith(job.out + '_')))) {
    console.log('Preserving segmented layer', job.name);
    continue;
  }
  try {
    await processModel(job);
  } catch (e) {
    console.error('FAILED', job.name, e.stack);
    process.exitCode = 1;
  }
}
