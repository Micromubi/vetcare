import * as THREE from 'three';

// Match only names actually present in this layer. Older packs contain aspirational
// meshNames for geometry that has never been split.
export function meshIndex(structures, system) {
  const index = new Map();
  for (const s of structures) {
    if (s.system !== system) continue;
    for (const name of s.meshNames || []) {
      if (!name || index.has(name)) throw new Error('Invalid or duplicate mesh mapping: ' + name);
      index.set(name, s.id);
    }
  }
  return index;
}

export function makeLayer(scene, structures, system) {
  const root = scene.clone(true);
  const index = meshIndex(structures, system);
  const meshes = [], mapped = new Map();
  root.traverse(o => {
    if (!o.isMesh) return;
    // GLTFLoader preserves the original node name in userData. A multi-primitive
    // glTF mesh has a group node and one child mesh per primitive.
    const name = [o.userData.name, o.name, o.parent?.userData.name, o.parent?.name].find(n => index.has(n));
    const id = index.get(name);
    if (id) mapped.set(name, id);
    const source = Array.isArray(o.material) ? o.material : [o.material];
    const materials = source.map(m => m.clone());
    o.material = Array.isArray(o.material) ? materials : materials[0];
    const entry = { object: o, name, id, source, materials, selectable: false, planes: [] };
    meshes.push(entry);
    // Three's raycaster tests invisible meshes and ignores GPU clipping by default.
    const raycast = o.raycast;
    o.raycast = function (ray, hits) {
      if (!this.visible || !entry.selectable) return;
      const found = [];
      raycast.call(this, ray, found);
      for (const hit of found) {
        if (entry.planes.every(plane => plane.distanceToPoint(hit.point) >= 0)) hits.push(hit);
      }
    };
    o.userData.pick = id ? { id, name } : null;
  });
  return { root, meshes, mapped, dispose: () => meshes.forEach(m => m.materials.forEach(mat => mat.dispose())) };
}

export function updateLayer(model, { opacity, planes, active, mesh, isolate, hidden, highlight }) {
  for (const item of model.meshes) {
    const { object, name, id } = item;
    const selected = id && active.includes(id) && (!mesh || mesh === name);
    object.visible = !hidden.includes(name) && (!isolate || !!selected);
    item.selectable = object.visible && (opacity >= 0.4 || !!selected);
    item.planes = planes;
    object.renderOrder = opacity < 1 ? 3 : 1;
    item.materials.forEach((m, i) => {
      const base = item.source[i];
      const transparent = base.transparent || opacity < 1;
      const side = planes.length ? THREE.DoubleSide : base.side;
      if (m.transparent !== transparent || m.side !== side || m.clippingPlanes?.length !== planes.length) m.needsUpdate = true;
      m.transparent = transparent;
      m.opacity = base.opacity * opacity;
      m.depthWrite = base.depthWrite && opacity >= 0.6;
      m.clippingPlanes = planes;
      m.side = side;
      m.color.set(selected ? highlight : base.color);
      if (m.emissive) {
        m.emissive.set(selected ? highlight : base.emissive);
        m.emissiveIntensity = selected ? 0.27 : base.emissiveIntensity;
      }
    });
  }
}

// Never infer a named part from proximity, even on a partially split layer.
export function resolvePick(hit, segmented, nearest) {
  if (hit.object.userData.pick) return hit.object.userData.pick;
  if (segmented) return null;
  const id = nearest(hit.point);
  return id ? { id, name: null } : null;
}

export function nearestTo(geometries, point) {
  let best = null, bestD = Infinity;
  for (const [id, g] of geometries) {
    const pos = g.attributes.position.array;
    const step = pos.length > 6000 ? 9 : 3;
    for (let i = 0; i < pos.length; i += step) {
      const d = (pos[i] - point.x) ** 2 + (pos[i+1] - point.y) ** 2 + (pos[i+2] - point.z) ** 2;
      if (d < bestD) { bestD = d; best = id; }
    }
  }
  return best;
}

export function meshLabel(name, t) {
  const side = name.endsWith('_L') ? 'left' : name.endsWith('_R') ? 'right' : null;
  const part = name.replace(/_[LR]$/, '').replace(/[-_]/g, ' ');
  return side ? t('viewer.' + side, { part }) : part;
}
