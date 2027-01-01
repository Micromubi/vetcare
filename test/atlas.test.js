import test from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { makeLayer, meshIndex, nearestTo, resolvePick, updateLayer } from '../src/viewer/selection.js';
import { checkLayer, sceneNames } from '../scripts/model-check.mjs';

const dir = 'public/packs/dog';
const json = path => JSON.parse(readFileSync(dir + '/' + path));
const structures = json('structures.json');
const layer = json('manifest.json').model.layers.find(l => l.system === 'skeletal');
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const state = { planes: [], opacity: 1, active: [], hidden: [], isolate: false, highlight: '#ffae29' };
const visible = model => model.meshes.filter(m => m.object.visible);
const neverEstimate = () => assert.fail('Named picks must not use proximity');

// Compare every decoded vertex in world space with the v0.2 exports. A triangle
// can start on any corner, but its winding and number of occurrences matter.
function geometryDigest(root) {
  root.updateMatrixWorld(true);
  const rows = [];
  const point = new THREE.Vector3();
  root.traverse(o => {
    if (!o.isMesh) return;
    const { index, attributes: { position } } = o.geometry;
    const vertices = Array.from({ length: position.count }, (_, i) =>
      point.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld)
        .toArray().map(v => Math.round(v * 1e7)).join(','));
    for (let i = 0; i < index.count; i += 3) {
      const a = vertices[index.getX(i)], b = vertices[index.getX(i+1)], c = vertices[index.getX(i+2)];
      rows.push([a+'/'+b+'/'+c, b+'/'+c+'/'+a, c+'/'+a+'/'+b].sort()[0]);
    }
  });
  return createHash('sha256').update(rows.sort().join('\n')).digest('hex');
}

const originalGeometry = {
  high: '20d5a23a523671a5d4f6f3552ed5aa2f3f1ae11d4b9b1a00af9fd0beb4212711',
  low: '84d663c70ed42868057cb8cb56a1c42abfcbc55de91297f56421d815d02b719a',
};

for (const lod of layer.lods) {
  test('real ' + lod.quality + ' GLB preserves separate, reachable left and right parts', async () => {
    const bytes = readFileSync(dir + '/' + lod.url);
    const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
    assert.equal(geometryDigest(scene), originalGeometry[lod.quality]);
    const model = makeLayer(scene, structures, 'skeletal');
    const byName = Object.fromEntries(model.meshes.map(m => [m.name, m.object]));
    model.root.updateMatrixWorld(true);
    assert.equal(model.mapped.size, 30);
    assert.equal(new Set(model.mapped.values()).size, 15);
    assert.equal(model.meshes.reduce((n,m) => n + m.object.geometry.index.count / 3, 0),
      lod.quality === 'high' ? 159993 : 53331);
    for (const name of model.mapped.keys()) {
      const object = byName[name];
      const box = new THREE.Box3().setFromObject(object, true);
      if (name.endsWith('_L')) assert(box.max.z < 0, name);
      if (name.endsWith('_R')) assert(box.min.z > 0, name);
      assert(!box.isEmpty());
      updateLayer(model, { ...state, active: [model.mapped.get(name)], mesh: name, isolate: true });
      assert.deepEqual(visible(model).map(x => x.name), [name]);
      assert.equal(visible(model)[0].object, object);
    }
    for (const part of ['scapula', 'femur']) {
      for (const side of ['L', 'R']) {
        const name = part + '_' + side;
        const other = part + (side === 'L' ? '_R' : '_L');
        const obj = byName[name];
        assert.notEqual(obj.geometry, byName[other].geometry);
        // Cast towards an actual triangle from the outside of the animal.
        const p = obj.geometry.getAttribute('position');
        const triangle = new THREE.Triangle();
        const direction = new THREE.Vector3(0,0,side === 'L' ? 1 : -1);
        updateLayer(model, state);
        let ray;
        for (let i = 0; i < obj.geometry.index.count; i += 15) {
          const point = triangle.setFromAttributeAndIndices(p, ...obj.geometry.index.array.slice(i, i+3))
            .getMidpoint(new THREE.Vector3()).applyMatrix4(obj.matrixWorld);
          const candidate = new THREE.Raycaster(point.addScaledVector(direction, -1), direction);
          if (candidate.intersectObject(model.root)[0]?.object === obj) { ray = candidate; break; }
        }
        assert(ray, name + ' must be reachable from its own side');
        assert.deepEqual(resolvePick(ray.intersectObject(model.root)[0], true, neverEstimate), {id:part,name});
        updateLayer(model, { ...state, hidden:[name] });
        assert.equal(visible(model).length, 29);
        assert(!obj.visible && byName[other].visible && byName.ribs_L.visible && byName.ribs_R.visible);
        assert(!ray.intersectObject(model.root).some(hit => hit.object === obj));
        updateLayer(model, { ...state, planes: [new THREE.Plane(direction, 0)] });
        assert(!ray.intersectObject(model.root).some(hit => hit.object === obj));
        updateLayer(model, { ...state, opacity: .1 });
        assert.equal(ray.intersectObject(model.root).length, 0);
      }
    }
    model.dispose();
  });
}

test('duplicate, missing and fused model mappings are rejected', () => {
  const a = {system:'s',id:'a',meshNames:['same']};
  assert.throws(() => meshIndex([a, {...a,id:'b'}], 's'), /duplicate/);
  assert.throws(() => checkLayer(dir, layer, structures.filter(s => s.id !== 'scapula')), /unmapped/);
  assert.throws(() => checkLayer(dir, {...layer, lods:layer.lods.slice(0,1)}, structures), /detail levels/);
  assert.throws(() => checkLayer(dir, {...layer, lods:layer.lods.map(l => ({ ...l,url:'models/skin_low.glb' }))}, structures), /unmapped/);
  assert.throws(() => sceneNames(readFileSync(dir + '/' + layer.lods[0].url).subarray(0, 100)), /truncated/);
});

test('approximate targets are a fallback only on unsegmented layers', () => {
  const hit = { object:{userData:{}}, point:new THREE.Vector3() };
  assert.equal(resolvePick(hit, true, neverEstimate), null);
  assert.deepEqual(resolvePick(hit, false, () => 'ear'), {id:'ear',name:null});
  assert.equal(resolvePick(hit, false, p => nearestTo([],p)), null);
  hit.object.userData.pick = { id:'ear', name:'ear_L' };
  assert.equal(resolvePick(hit, false, neverEstimate).name, 'ear_L');
});
