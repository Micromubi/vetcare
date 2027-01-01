import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { meshIndex } from '../src/viewer/selection.js';

// Validate glTF's active scene, not just a list of strings in structures.json.
// An orphaned mesh or a transform-only node cannot be selected.
export function sceneNames(buffer, strict = true, mapped = new Map()) {
  assert.equal(buffer.toString('ascii', 0, 4), 'glTF', 'invalid GLB magic');
  assert.equal(buffer.readUInt32LE(4), 2, 'expected glTF 2.0');
  assert.equal(buffer.readUInt32LE(8), buffer.length, 'truncated GLB');
  assert.equal(buffer.toString('ascii', 16, 20), 'JSON');
  const gltf = JSON.parse(buffer.toString('utf8', 20, 20 + buffer.readUInt32LE(12)));
  const names = new Set(), visited = new Set();
  function visit(index) {
    assert(!visited.has(index), 'repeated scene node');
    visited.add(index);
    const node = gltf.nodes[index];
    if (node.mesh != null) {
      const mesh = gltf.meshes[node.mesh];
      const name = node.name || mesh.name;
      // Legacy layers can contain line helpers, empty primitives and several
      // materials sharing one unassigned name. None may become exact targets.
      const named = strict || mapped.has(name);
      if (named) assert(name && !names.has(name), 'missing or duplicate mesh name ' + name);
      let visible = false;
      assert(mesh.primitives.length > 0, 'empty mesh ' + name);
      for (const p of mesh.primitives) {
        const count = gltf.accessors[p.indices ?? p.attributes.POSITION].count;
        if (!named && (!count || (p.mode ?? 4) !== 4)) continue;
        visible = true;
        assert((p.mode ?? 4) === 4 && count >= 3 && count % 3 === 0, 'invalid triangles ' + name);
      }
      if (visible) names.add(name);
    }
    node.children?.forEach(visit);
  }
  gltf.scenes[gltf.scene ?? 0].nodes.forEach(visit);
  return names;
}

export function checkLayer(dir, layer, structures) {
  const index = meshIndex(structures, layer.system);
  const qualities = layer.lods.map(l => l.quality);
  assert(qualities.includes('high') && qualities.includes('low') && new Set(qualities).size === qualities.length,
    'expected unique high and low detail levels');
  if (layer.preview) readFileSync(join(dir, layer.preview));
  let first;
  for (const lod of layer.lods) {
    const names = sceneNames(readFileSync(join(dir, lod.url)), !!layer.segmented, index);
    assert(names.size > 0, lod.url + ' has no meshes');
    const matched = new Set([...names].filter(n => index.has(n)));
    if (layer.segmented) {
      for (const name of names) assert(index.has(name), lod.url + ' has unmapped part ' + name);
      for (const name of index.keys()) assert(names.has(name), lod.url + ' missing part ' + name);
    }
    if (first) assert.deepEqual(matched, first, lod.url + ' changes named targets between detail levels');
    first = matched;
  }
}
