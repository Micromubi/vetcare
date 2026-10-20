// Normalises a downloaded GLB into an app-ready layer: bake transforms, drop stands, orient (+x head, +y up),
// scale, ground at y=0, simplify, shrink textures to WebP, meshopt-compress. Writes <out>_high.glb and <out>_low.glb.
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { normals, flatten, clearNodeTransform, join, weld, dedup, prune, simplify, textureCompress, transformPrimitive, meshopt, reorder, quantize, unpartition } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { mat4 } from 'gl-matrix';
import fs from 'node:fs';
await MeshoptSimplifier.ready; await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

function prims(doc) { return doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()); }
function bounds(doc) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (const p of prims(doc)) { const a = p.getAttribute('POSITION'); const v = []; const ix = p.getIndices()?.getArray();
    for (let j = 0; j < (ix ? ix.length : a.getCount()); j++) { const i = ix ? ix[j] : j; a.getElement(i, v); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], v[k]); mx[k] = Math.max(mx[k], v[k]); } } }
  return { mn, mx };
}
function applyAll(doc, m) { for (const p of prims(doc)) transformPrimitive(p, m); }
function smoothNormals(doc, p) {
  const pos = p.getAttribute("POSITION"), ia = p.getIndices().getArray(), n = pos.getCount();
  const P = pos.getArray(), N = new Float32Array(n * 3);
  for (let t = 0; t < ia.length; t += 3) { const a = ia[t] * 3, b = ia[t + 1] * 3, c = ia[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { N[i] += nx; N[i + 1] += ny; N[i + 2] += nz; } }
  for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  p.setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(N).setBuffer(doc.getRoot().listBuffers()[0]));
}
function tris(doc) { return prims(doc).reduce((s, p) => s + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0); }

// Keep only connected components passing cfg.keep(stats, globalBounds). stats: {tris, mn, mx}
function filterComponents(doc, keep) {
  const g = bounds(doc); let removed = 0;
  for (const p of prims(doc)) {
    const idx = p.getIndices(); if (!idx) continue; const ia = idx.getArray(); const pos = p.getAttribute('POSITION');
    const n = pos.getCount(); const par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
    const f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    for (let t = 0; t < ia.length; t += 3) { const a = f(ia[t]), b = f(ia[t + 1]), c = f(ia[t + 2]); par[b] = a; par[f(c)] = a; }
    const comps = new Map(); const v = [];
    for (let t = 0; t < ia.length; t += 3) { const r = f(ia[t]); let s = comps.get(r); if (!s) comps.set(r, (s = { tris: 0, mn: [Infinity, Infinity, Infinity], mx: [-Infinity, -Infinity, -Infinity] }));
      s.tris++; for (let k = 0; k < 3; k++) { pos.getElement(ia[t + k], v); for (let j = 0; j < 3; j++) { s.mn[j] = Math.min(s.mn[j], v[j]); s.mx[j] = Math.max(s.mx[j], v[j]); } } }
    if (process.env.DEBUGCOMP) for (const s of [...comps.values()].sort((a,b)=>b.tris-a.tris).slice(0,+process.env.DEBUGCOMP)) console.log("comp", s.tris, s.mn.map(v=>v.toFixed(2)).join(","), s.mx.map(v=>v.toFixed(2)).join(","));
    const ok = new Set(); for (const [r, s] of comps) if (keep(s, g)) ok.add(r);
    const out = []; for (let t = 0; t < ia.length; t += 3) if (ok.has(f(ia[t]))) out.push(ia[t], ia[t + 1], ia[t + 2]); else removed++;
    idx.setArray(new Uint32Array(out));
  }
  return removed;
}

export async function processModel(cfg) {
  const doc = await io.read(cfg.src);
  await doc.transform(unpartition(), flatten());
  for (const n of doc.getRoot().listNodes()) if (n.getMesh()) clearNodeTransform(n);
  if (cfg.dropNodes) for (const n of doc.getRoot().listNodes()) if (cfg.dropNodes.test(n.getName())) n.dispose();
  doc.getRoot().listExtensionsUsed().filter((e) => /unlit|specular|clearcoat|sheen|transmission|volume|ior/i.test(e.extensionName)).forEach((e) => e.dispose());
  doc.getRoot().listAnimations().forEach((a) => a.dispose());
  doc.getRoot().listSkins().forEach((s) => s.dispose());
  for (const p of prims(doc)) { for (const s of p.listSemantics()) if (/JOINTS|WEIGHTS|COLOR/.test(s)) p.setAttribute(s, null); p.listTargets().forEach((t) => t.dispose()); }
  if (cfg.rebuildNormals) for (const p of prims(doc)) for (const sm of p.listSemantics()) if (sm !== "POSITION") p.setAttribute(sm, null);
  await doc.transform(prune(), dedup(), join({ keepNamed: false }), weld({}));
  // orientation (Euler degrees, applied X then Y then Z) — target: +x head, +y up
  const R = mat4.create(); const [rx, ry, rz] = cfg.rot || [0, 0, 0];
  mat4.rotateZ(R, R, (rz * Math.PI) / 180); mat4.rotateY(R, R, (ry * Math.PI) / 180); mat4.rotateX(R, R, (rx * Math.PI) / 180);
  if (cfg.autoYaw) { let cxx=0,czz=0,cxz=0,n=0,mx=0,mz=0; const v=[]; for (const p of prims(doc)) { const a=p.getAttribute("POSITION"); for (let i=0;i<a.getCount();i+=7){a.getElement(i,v);mx+=v[0];mz+=v[2];n++;} } mx/=n;mz/=n;
    for (const p of prims(doc)) { const a=p.getAttribute("POSITION"); for (let i=0;i<a.getCount();i+=7){a.getElement(i,v);const x=v[0]-mx,z=v[2]-mz;cxx+=x*x;czz+=z*z;cxz+=x*z;} }
    const ang=0.5*Math.atan2(2*cxz,cxx-czz); console.log(cfg.name,"autoYaw deg",(ang*180/Math.PI).toFixed(1)); const Y=mat4.create(); mat4.rotateY(Y,Y,ang); applyAll(doc,Y); }
  applyAll(doc, R);
  if (cfg.keep) console.log(cfg.name, 'removed tris (stand):', filterComponents(doc, cfg.keep));
  if (cfg.crop) { // keep triangles whose centroid lies inside a box given as fractions of the current bounds
    const g = bounds(doc); const lo = [0,1,2].map(k=>g.mn[k]+cfg.crop.min[k]*(g.mx[k]-g.mn[k])), hi = [0,1,2].map(k=>g.mn[k]+cfg.crop.max[k]*(g.mx[k]-g.mn[k]));
    let cut = 0; const v = [];
    for (const p of prims(doc)) { const idx = p.getIndices(); const ia = idx.getArray(); const pos = p.getAttribute("POSITION"); const out = [];
      for (let t = 0; t < ia.length; t += 3) { const c = [0,0,0]; for (let k=0;k<3;k++){ pos.getElement(ia[t+k], v); c[0]+=v[0]/3; c[1]+=v[1]/3; c[2]+=v[2]/3; }
        if (c.every((x,k)=>x>=lo[k]&&x<=hi[k])) out.push(ia[t],ia[t+1],ia[t+2]); else cut++; }
      idx.setArray(new Uint32Array(out)); }
    console.log(cfg.name, "cropped tris:", cut);
  }
  // normalise: scale so length (x extent) = cfg.length (or height = cfg.height), ground at y=0, centre x/z, then offset
  let { mn, mx } = bounds(doc);
  const s = cfg.height ? cfg.height / (mx[1] - mn[1]) : cfg.length / (mx[0] - mn[0]);
  const T = mat4.create(); const o = cfg.offset || [0, 0, 0];
  mat4.translate(T, T, [o[0], o[1], o[2]]); mat4.scale(T, T, [s, s, s]);
  mat4.translate(T, T, [-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2]);
  if (cfg.centerAt) { // place object's centre at a point (organs)
    mat4.identity(T); mat4.translate(T, T, cfg.centerAt); mat4.scale(T, T, [s, s, s]); mat4.translate(T, T, [-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -(mn[2] + mx[2]) / 2]);
  }
  applyAll(doc, T);
  ({ mn, mx } = bounds(doc));
  const before = tris(doc);
  const results = [];
  for (const [q, target, tex] of [['high', cfg.tris || 150000, cfg.tex || 1024], ['low', Math.round((cfg.tris || 150000) / 3), (cfg.tex || 1024) / 2]]) {
    const d = await io.readBinary(await io.writeBinary(doc)); // clone
    const ratio = Math.min(1, target / before);
    if (ratio < 1) await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: cfg.simplifyError || 0.01, lockBorder: false }));
    for (const t of d.getRoot().listTextures()) {
      const buf = await sharp(Buffer.from(t.getImage())).resize(tex, tex, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
      t.setImage(new Uint8Array(buf)).setMimeType("image/webp").setURI("");
    }
    if (d.getRoot().listTextures().length) d.createExtension(EXTTextureWebP).setRequired(true);
    for (const m of d.getRoot().listMaterials()) { if (cfg.color && !m.getBaseColorTexture()) m.setBaseColorFactor(cfg.color); if (cfg.roughness != null) m.setRoughnessFactor(cfg.roughness); m.setMetallicFactor(0); m.setEmissiveFactor([0, 0, 0]); m.setEmissiveTexture(null); m.setName(cfg.name); }
    for (const m of d.getRoot().listMeshes()) m.setName(cfg.name);
    for (const n of d.getRoot().listNodes()) n.setName(cfg.name);
    if (cfg.rebuildNormals) for (const p of prims(d)) smoothNormals(d, p);
    const out = `${cfg.out}_${q}.glb`;
    const plain = await io.writeBinary(d);
    try { await d.transform(prune(), reorder({ encoder: MeshoptEncoder }), quantize(), meshopt({ encoder: MeshoptEncoder, level: "medium" })); await io.write(out, d); }
    catch (e) { console.log(cfg.name, "meshopt failed, writing uncompressed:", e.message); fs.writeFileSync(out, plain); }
    results.push(`${q}: ${Math.round(tris(d))} tris, ${(fs.statSync(out).size / 1e6).toFixed(2)} MB`);
  }
  console.log(cfg.name, `src ${Math.round(before)} tris -> ${results.join(' | ')}  bbox`, mn.map((v) => +v.toFixed(3)), mx.map((v) => +v.toFixed(3)));
}
