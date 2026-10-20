// ASCII silhouettes (side: x→, y↑; front: z→, y↑) of each animal's processed layers, for placing proxy geometry.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const P = path.join(HERE, '..', '..', 'public', 'packs') + path.sep;
const OUT = path.join(HERE, 'profiles') + '/'; fs.mkdirSync(OUT, { recursive: true });
async function pts(file, offset = [0, 0, 0], scale = 1) {
  const doc = await io.read(file); const out = []; const v = [];
  for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const M = n.getWorldMatrix();
    for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'); const ix = p.getIndices()?.getArray();
      const W = (i) => { a.getElement(i, v); return [M[0]*v[0]+M[4]*v[1]+M[8]*v[2]+M[12], M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13], M[2]*v[0]+M[6]*v[1]+M[10]*v[2]+M[14]].map((c, k) => c*scale+offset[k]); };
      const cell = 0.012;
      for (let t = 0; t < ix.length; t += 3) { const A = W(ix[t]), B = W(ix[t+1]), C = W(ix[t+2]);
        const e = Math.max(Math.hypot(...A.map((q,k)=>q-B[k])), Math.hypot(...B.map((q,k)=>q-C[k])), Math.hypot(...C.map((q,k)=>q-A[k])));
        const n = Math.min(40, Math.ceil(e / cell));
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n || 0, w = j / n || 0; out.push(A.map((q,k)=>q + u*(B[k]-q) + w*(C[k]-q))); } } } }
  return out;
}
function grid(points, ax, ay, lo, hi, cols, rows) {
  const g = Array.from({ length: rows }, () => Array(cols).fill(' '));
  for (const p of points) { const c = Math.floor(((p[ax] - lo[0]) / (hi[0] - lo[0])) * cols), r = Math.floor(((p[ay] - lo[1]) / (hi[1] - lo[1])) * rows);
    if (c >= 0 && c < cols && r >= 0 && r < rows) g[rows - 1 - r][c] = '#'; }
  return g;
}
for (const { id } of JSON.parse(fs.readFileSync(P + 'index.json')).packs) {
  const m = JSON.parse(fs.readFileSync(P + id + '/manifest.json'));
  let txt = `# ${id} — silhouettes of the realistic model layers in pack coordinates (+x head, +y up, +z animal's right, ground y=0)\n`;
  for (const l of m.model.layers) {
    const p = await pts(P + id + '/' + l.lods[0].url, l.position || [0, 0, 0], l.scale || 1);
    const mn = [1e9,1e9,1e9], mx = [-1e9,-1e9,-1e9]; for (const q of p) for (let k=0;k<3;k++){ if(q[k]<mn[k])mn[k]=q[k]; if(q[k]>mx[k])mx[k]=q[k]; }
    txt += `\n## layer: ${l.system}  bbox min ${mn.map((v) => v.toFixed(3))}  max ${mx.map((v) => v.toFixed(3))}\n`;
    const H = Math.max(mx[1], 0.9);
    const cols = 72, rows = Math.round(26 * H / 1.8 * (cols / 72) * 2.2);
    const side = grid(p, 0, 1, [-0.9, 0], [0.9, H], cols, rows);
    txt += `### SIDE view (x from -0.900 at left to +0.900 at right, each column = ${(1.8 / cols).toFixed(3)}; y from 0 at bottom to ${H.toFixed(2)} at top, each row = ${(H / rows).toFixed(3)})\n`;
    side.forEach((r, i) => (txt += `${(H - (i + 0.5) * (H / rows)).toFixed(2).padStart(5)} |${r.join('')}|\n`));
    txt += '       ' + Array.from({ length: cols / 8 + 1 }, (_, i) => (-0.9 + i * 0.2).toFixed(1).padEnd(8)).join('').slice(0, cols + 4) + '\n';
    const W = 0.9, fc = 36;
    const front = grid(p, 2, 1, [-W, 0], [W, H], fc, rows);
    txt += `### FRONT view looking from the head (z from -0.9 (animal's LEFT) at left to +0.9 (RIGHT) at right, col = ${(2 * W / fc).toFixed(3)})\n`;
    front.forEach((r, i) => (txt += `${(H - (i + 0.5) * (H / rows)).toFixed(2).padStart(5)} |${r.join('')}|\n`));
    // per-x-slice extents of the body
    txt += `### slices: x -> y range, z half-width (all vertices in the slice)\n`;
    for (let x = -0.9; x < 0.9 - 1e-6; x += 0.1) { let y0 = 1e9, y1 = -1e9, zm = 0, c = 0;
      for (const q of p) if (q[0] >= x && q[0] < x + 0.1) { c++; y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); zm = Math.max(zm, Math.abs(q[2])); }
      if (c) txt += `x ${x.toFixed(1)}..${(x + 0.1).toFixed(1)}: y ${y0.toFixed(3)}–${y1.toFixed(3)}, |z|max ${zm.toFixed(3)}\n`; }
  }
  fs.writeFileSync(OUT + id + '.txt', txt); console.log(id, txt.length);
}
