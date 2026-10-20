import * as THREE from 'three';

// Builds THREE geometries from the pack's primitive descriptions.
// Primitive types: sphere | capsule | tube | box. `mirror: true` duplicates across z (left/right).
// Detail level scales segment counts (LOD for low-end devices).

const SEG = {
  high: { sphere: 28, radial: 12, tube: 48, cap: 10 },
  low: { sphere: 12, radial: 6, tube: 16, cap: 4 },
};

const UP = new THREE.Vector3(0, 1, 0);

function mirrorPart(part) {
  const m = (v) => [v[0], v[1], -v[2]];
  switch (part.type) {
    case 'sphere':
    case 'box':
      return { ...part, pos: m(part.pos), rot: part.rot ? [-part.rot[0], -part.rot[1], part.rot[2]] : part.rot };
    case 'capsule':
      return { ...part, from: m(part.from), to: m(part.to) };
    case 'tube':
      return { ...part, points: part.points.map(m) };
    default:
      return part;
  }
}

function buildOne(part, seg) {
  switch (part.type) {
    case 'sphere': {
      const g = new THREE.SphereGeometry(1, seg.sphere, Math.round(seg.sphere * 0.7));
      g.scale(...part.scale);
      if (part.rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...part.rot)));
      g.translate(...part.pos);
      return g;
    }
    case 'box': {
      const g = new THREE.BoxGeometry(...part.size);
      if (part.rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...part.rot)));
      g.translate(...part.pos);
      return g;
    }
    case 'capsule': {
      const a = new THREE.Vector3(...part.from);
      const b = new THREE.Vector3(...part.to);
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = Math.max(dir.length(), 1e-4);
      const g = new THREE.CapsuleGeometry(part.radius, len, seg.cap, seg.radial + 4);
      const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
      g.applyQuaternion(q);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      g.translate(mid.x, mid.y, mid.z);
      return g;
    }
    case 'tube': {
      const pts = part.points.map((p) => new THREE.Vector3(...p));
      const curve = new THREE.CatmullRomCurve3(pts);
      const segs = Math.max(seg.tube, pts.length * 6);
      return new THREE.TubeGeometry(curve, segs, part.radius, seg.radial, false);
    }
    default:
      console.warn('Unknown primitive', part.type);
      return null;
  }
}

function mergeGeometries(geoms) {
  // Minimal merge (position/normal/index) to avoid importing examples/jsm utils.
  const nonIndexed = geoms.filter(Boolean).map((g) => (g.index ? g.toNonIndexed() : g));
  let count = 0;
  nonIndexed.forEach((g) => (count += g.attributes.position.count));
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  let off = 0;
  nonIndexed.forEach((g) => {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, off * 3);
    nor.set(g.attributes.normal.array, off * 3);
    off += g.attributes.position.count;
    g.dispose();
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.computeBoundingSphere();
  return out;
}

export function buildStructureGeometry(parts, quality = 'high') {
  const seg = SEG[quality] || SEG.high;
  const all = [];
  parts.forEach((p) => {
    all.push(buildOne(p, seg));
    if (p.mirror) all.push(buildOne(mirrorPart(p), seg));
  });
  return mergeGeometries(all);
}
