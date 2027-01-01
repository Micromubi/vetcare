// Rebuild the draft dog skeleton from the two v0.2 Wolf Skeleton exports.
// Run from repo root with tools/models dependencies installed. See pilot/dog-skeleton/README.md.
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dequantize, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const sources = {
  high: 'b32295de29c036688b1107468fda3bc6e7b9a7f39deb914528b052927cd66b09',
  low: 'fe97cafabd52128bb5f7df2e870a22062c345fa7ff0c86d85b2806b05951ca60',
};
const dir = process.argv[2];
assert(dir, 'Pass a directory containing both original skeleton GLBs');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

// Each island is intact. The table describes the bounds of this particular export only.
// Head +X, dorsal +Y, the animal's right +Z. Several cards describe a group of bones.
function label({ min: [x, y, z], max: [X, Y, Z] }) {
  if (x > 0.42) return Y > 0.84 ? 'skull' : 'mandible';
  if (z < 0 && Z > 0) {
    if (x < -0.4 && Z - z > 0.16) return 'pelvis';
    if (x < -0.35) return 'sacrum-tail';
    if (x < -0.12) return 'lumbar-spine';
    if (Y < 0.54) return 'sternum';
    return x > 0.27 ? 'cervical-spine' : 'thoracic-spine';
  }
  const side = Z < 0 ? '_L' : '_R';
  if (x < -0.28) {
    if (Y < 0.23) return 'tarsus-hindpaw' + side;
    if (Y > 0.56) return 'femur' + side;
    if (y > 0.38) return 'knee' + side;
    return (X < -0.33 ? 'fibula' : 'tibia') + side;
  }
  if (Math.min(Math.abs(z), Math.abs(Z)) < 0.04) return 'ribs' + side;
  if (Y > 0.60) return 'scapula' + side;
  if (Y > 0.45) return 'humerus' + side;
  if (Y > 0.30) return (x < 0.20 ? 'ulna' : 'radius') + side;
  return 'carpus-forepaw' + side;
}

function partition(node) {
  const prim = node.getMesh().listPrimitives()[0];
  const ix = prim.getIndices().getArray();
  const pos = prim.getAttribute('POSITION');
  const parent = Int32Array.from({ length: pos.getCount() }, (_, i) => i);
  function root(i) {
    while (i !== parent[i]) i = parent[i] = parent[parent[i]];
    return i;
  }
  for (let i = 0; i < ix.length; i += 3) {
    const a = root(ix[i]);
    parent[root(ix[i + 1])] = a;
    parent[root(ix[i + 2])] = a;
  }
  const components = new Map();
  const offset = node.getTranslation(), scale = node.getScale(), v = [];
  for (const i of ix) {
    const key = root(i);
    if (!components.has(key)) components.set(key, { min: [1,1,1], max: [-1,-1,-1], indices: [] });
    const component = components.get(key);
    component.indices.push(i);
    pos.getElement(i, v);
    for (let d = 0; d < 3; d++) {
      const value = v[d] * scale[d] + offset[d];
      component.min[d] = Math.min(component.min[d], value);
      component.max[d] = Math.max(component.max[d], value);
    }
  }
  assert.equal(components.size, 184);
  const groups = new Map();
  for (const component of components.values()) {
    const name = label(component);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(component);
  }
  return groups;
}

const output = [];
for (const [quality, digest] of Object.entries(sources)) {
  const file = 'skeleton_' + quality + '.glb';
  const bytes = readFileSync(join(dir, file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, 'Unexpected source ' + file);
  const doc = await io.readBinary(bytes);
  const scene = doc.getRoot().listScenes()[0];
  const original = scene.listChildren()[0];
  const prim = original.getMesh().listPrimitives()[0];
  const groups = partition(original);
  const counts = Object.fromEntries([...groups].map(([name, pieces]) => [name, pieces.length]));
  console.log(quality, counts);
  if (output.length) assert.deepEqual(counts, output[0].counts);
  for (const [name, pieces] of [...groups].sort()) {
    const source = pieces.flatMap(c => c.indices);
    const vertices = [...new Set(source)];
    const index = new Map(vertices.map((v, i) => [v, i]));
    const indices = Uint16Array.from(source, v => index.get(v));
    assert(vertices.length < 65535);
    const next = doc.createPrimitive().setMaterial(prim.getMaterial())
      .setIndices(prim.getIndices().clone().setArray(indices));
    for (const semantic of prim.listSemantics()) {
      const attribute = prim.getAttribute(semantic);
      const a = attribute.getArray(), size = attribute.getElementSize();
      const remapped = new a.constructor(vertices.length * size);
      vertices.forEach((v, i) => remapped.set(a.subarray(v * size, (v + 1) * size), i * size));
      next.setAttribute(semantic, attribute.clone().setArray(remapped));
    }
    scene.addChild(doc.createNode(name).setMatrix(original.getMatrix()).setMesh(doc.createMesh(name).addPrimitive(next)));
  }
  original.dispose();
  await doc.transform(prune());
  doc.getRoot().getAsset().copyright = 'Wolf Skeleton by Ahnaf Tauseef, CC BY 4.0. Adapted for VetCare 3D. See pack manifest.';
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  const encoded = await io.writeBinary(doc);
  output.push({ file, encoded, counts });
  // Optional interchange file for Blender, which cannot import meshopt compression directly.
  if (quality === 'high' && process.argv[3]) {
    for (const ext of doc.getRoot().listExtensionsUsed()) if (ext.extensionName === 'EXT_meshopt_compression') ext.dispose();
    await doc.transform(dequantize());
    await io.write(process.argv[3], doc);
  }
}
for (const { file, encoded } of output) writeFileSync(join('public/packs/dog/models', file), encoded);
