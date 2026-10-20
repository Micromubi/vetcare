import React, { useMemo, useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

// Procedural backdrops for the viewer (no downloads): sky, ground texture, grass and simple props.
// Animals are normalised to ~1.8 units long, standing on y = 0, facing +x.

const PRESETS = {
  yard:          { sky: ['#cfe8ff', '#f4f9ff'], fog: '#eef5fb', ground: 'grass',  grass: 2600, props: ['fenceBack', 'kennel', 'trees'] },
  'living-room': { sky: ['#f6f1ea', '#fbf8f3'], fog: '#f6f1ea', ground: 'wood',   grass: 0,    props: ['wall', 'rug', 'plant'] },
  pasture:       { sky: ['#bfe0ff', '#f2f8ff'], fog: '#e8f2f8', ground: 'grass',  grass: 4200, props: ['fenceBack', 'rocks', 'trees', 'hills'] },
  paddock:       { sky: ['#bcdcff', '#f3f8ff'], fog: '#e9f2f9', ground: 'grass',  grass: 3600, props: ['fenceRing', 'trees', 'hills'] },
  pen:           { sky: ['#d6e9fb', '#f5f9fd'], fog: '#eef3f7', ground: 'straw',  grass: 0,    props: ['penWalls', 'trough'] },
  hutch:         { sky: ['#d9ecfb', '#f6fafd'], fog: '#eff5f9', ground: 'grass',  grass: 2200, props: ['hutch', 'hay'] },
  farmyard:      { sky: ['#cfe6fb', '#f5f9fd'], fog: '#eef4f8', ground: 'dirt',   grass: 900,  props: ['fenceBack', 'hay', 'feeder', 'trees'] },
  perch:         { sky: ['#eef3f6', '#f9fbfc'], fog: '#f1f5f7', ground: 'tiles',  grass: 0,    props: ['wall', 'plant'] },
};
export const SCENE_NAMES = Object.keys(PRESETS);
// Used when a manifest has no "scene" field.
export const DEFAULT_SCENE = { dog: 'yard', cat: 'living-room', horse: 'paddock', cow: 'pasture', goat: 'pasture', sheep: 'pasture', pig: 'pen', rabbit: 'hutch', chicken: 'farmyard', parrot: 'perch' };

function canvasTexture(kind) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const rnd = mulberry(kind.length * 977);
  const fill = (col) => { g.fillStyle = col; g.fillRect(0, 0, 256, 256); };
  const speck = (n, cols, size) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(rnd() * cols.length)]; const s = size * (0.4 + rnd()); g.fillRect(rnd() * 256, rnd() * 256, s, s * (0.5 + rnd())); } };
  if (kind === 'grass') { fill('#7fb35a'); speck(2600, ['#6fa64c', '#8cc063', '#77ad55', '#9ccb6e', '#5e9442'], 3); }
  else if (kind === 'straw') { fill('#d8bf7d'); g.lineWidth = 1.2; for (let i = 0; i < 900; i++) { g.strokeStyle = ['#c9a95e', '#e6d299', '#b8954a', '#efdca8'][Math.floor(rnd() * 4)]; const x = rnd() * 256, y = rnd() * 256, a = rnd() * Math.PI, l = 6 + rnd() * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
  else if (kind === 'dirt') { fill('#b99a72'); speck(2200, ['#a88a63', '#c7a983', '#9c7d58', '#d1b690'], 3); g.lineWidth = 1; for (let i = 0; i < 160; i++) { g.strokeStyle = '#e2cf98'; const x = rnd() * 256, y = rnd() * 256, a = rnd() * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); } }
  else if (kind === 'wood') { for (let i = 0; i < 8; i++) { g.fillStyle = ['#c89b6d', '#bf905f', '#d0a676', '#c49565'][i % 4]; g.fillRect(0, i * 32, 256, 31); g.fillStyle = 'rgb(90 60 30 / 0.25)'; g.fillRect(0, i * 32 + 31, 256, 1); } speck(500, ['rgb(120 80 40 / 0.15)', 'rgb(255 240 210 / 0.12)'], 6); }
  else if (kind === 'tiles') { fill('#eef0f2'); g.strokeStyle = '#d9dde2'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); } }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function Sky({ top, bottom }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.15,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, h),1.0); }',
  }), [top, bottom]);
  return <mesh material={mat} renderOrder={-10}><sphereGeometry args={[40, 32, 16]} /></mesh>;
}

function Ground({ kind, size = 30 }) {
  const tex = useMemo(() => { const t = canvasTexture(kind); t.repeat.set(size / (kind === 'tiles' ? 1.2 : 2.2), size / (kind === 'tiles' ? 1.2 : 2.2)); return t; }, [kind, size]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
      <circleGeometry args={[size / 2, 64]} />
      <meshStandardMaterial map={tex} roughness={0.95} metalness={0} />
    </mesh>
  );
}

function Grass({ count, height }) {
  const mesh = useMemo(() => {
    const blade = new THREE.ConeGeometry(0.007, 1, 3, 1, true);
    blade.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: '#79b04f', roughness: 0.9, side: THREE.DoubleSide });
    const m = new THREE.InstancedMesh(blade, mat, count);
    const rnd = mulberry(count);
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const r = 0.4 + Math.sqrt(rnd()) * 7.5, a = rnd() * Math.PI * 2;
      const x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r;
      const near = Math.abs(x) < 1.1 && Math.abs(z) < 0.55; // keep hooves/feet visible
      const h = height * (near ? 0.25 : 0.6 + rnd() * 0.8);
      o.position.set(x, 0, z);
      o.rotation.set((rnd() - 0.5) * 0.5, rnd() * Math.PI, (rnd() - 0.5) * 0.5);
      o.scale.set(1, h, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, col.setHSL(0.26 + rnd() * 0.05, 0.45, 0.36 + rnd() * 0.14));
    }
    m.instanceMatrix.needsUpdate = true;
    return m;
  }, [count, height]);
  useEffect(() => () => { mesh.geometry.dispose(); mesh.material.dispose(); }, [mesh]);
  return <primitive object={mesh} raycast={() => null} />;
}

const WOOD = '#a77b52';
const Box = ({ p, s, c = WOOD, r = [0, 0, 0] }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow raycast={() => null}><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={0.85} /></mesh>
);

function FenceLine({ from, to, h = 0.7, posts = 6 }) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b), ang = Math.atan2(b.z - a.z, b.x - a.x);
  return (
    <group>
      {Array.from({ length: posts }, (_, i) => { const p = a.clone().lerp(b, i / (posts - 1)); return <Box key={i} p={[p.x, h / 2, p.z]} s={[0.07, h, 0.07]} />; })}
      {[0.35, 0.8].map((f) => <Box key={f} p={[mid.x, h * f, mid.z]} s={[len, 0.06, 0.03]} r={[0, -ang, 0]} c="#b88a5f" />)}
    </group>
  );
}

function Tree({ p, s = 1 }) {
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 0.6, 0]} raycast={() => null}><cylinderGeometry args={[0.08, 0.12, 1.2, 8]} /><meshStandardMaterial color="#7a5638" roughness={0.9} /></mesh>
      <mesh position={[0, 1.6, 0]} raycast={() => null}><sphereGeometry args={[0.75, 16, 12]} /><meshStandardMaterial color="#5f9b48" roughness={0.9} /></mesh>
      <mesh position={[0.35, 1.3, 0.2]} raycast={() => null}><sphereGeometry args={[0.5, 14, 10]} /><meshStandardMaterial color="#6aa851" roughness={0.9} /></mesh>
    </group>
  );
}

function Props({ list, height }) {
  const has = (k) => list.includes(k);
  const wallH = Math.max(2.2, height * 1.7);
  return (
    <group>
      {has('fenceBack') && <FenceLine from={[-3.2, 0, -1.8]} to={[3.2, 0, -1.8]} posts={9} h={Math.max(0.6, height * 0.5)} />}
      {has('fenceRing') && Array.from({ length: 10 }, (_, i) => {
        const a0 = (i / 10) * Math.PI * 2, a1 = ((i + 1) / 10) * Math.PI * 2, R = 4.2;
        return <FenceLine key={i} from={[Math.cos(a0) * R, 0, Math.sin(a0) * R]} to={[Math.cos(a1) * R, 0, Math.sin(a1) * R]} posts={3} h={height * 0.75} />;
      })}
      {has('trees') && [[-7, 0, -8, 1.3], [6.5, 0, -9, 1.6], [10, 0, -4, 1.2], [-10, 0, -3, 1.4], [1, 0, -11, 1.8]].map(([x, y, z, s], i) => <Tree key={i} p={[x, y, z]} s={s} />)}
      {has('hills') && [[-10, -14, 9], [6, -16, 11], [16, -9, 8]].map(([x, z, r], i) => (
        <mesh key={i} position={[x, -r * 0.82, z]} raycast={() => null}><sphereGeometry args={[r, 32, 16]} /><meshStandardMaterial color="#8fbf6a" roughness={1} /></mesh>
      ))}
      {has('rocks') && [[1.9, 0.05, 1.2, 0.12], [-2.2, 0.04, 1.5, 0.09], [2.6, 0.06, -0.8, 0.14]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} scale={[1.3, 0.7, 1]} raycast={() => null}><dodecahedronGeometry args={[r, 0]} /><meshStandardMaterial color="#9a9a92" roughness={1} flatShading /></mesh>
      ))}
      {has('kennel') && (
        <group position={[-2.4, 0, -1.1]} rotation={[0, 0.5, 0]}>
          <Box p={[0, 0.35, 0]} s={[0.9, 0.7, 0.8]} c="#c8a27a" />
          <Box p={[0.24, 0.85, 0]} s={[0.62, 0.05, 0.92]} r={[0, 0, -0.62]} c="#a14b3a" />
          <Box p={[-0.24, 0.85, 0]} s={[0.62, 0.05, 0.92]} r={[0, 0, 0.62]} c="#a14b3a" />
          <Box p={[0.46, 0.25, 0]} s={[0.02, 0.4, 0.34]} c="#5b3d28" />
        </group>
      )}
      {has('wall') && (
        <group>
          <Box p={[0, wallH / 2, -1.6]} s={[9, wallH, 0.1]} c="#f3efe8" />
          <Box p={[0, 0.06, -1.54]} s={[9, 0.12, 0.04]} c="#e2d9cc" />
          <Box p={[-3, wallH * 0.6, -1.54]} s={[1.2, 0.9, 0.04]} c="#dfe9ef" />
        </group>
      )}
      {has('rug') && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]} raycast={() => null}><circleGeometry args={[1.4, 48]} /><meshStandardMaterial color="#d9c7b0" roughness={1} /></mesh>}
      {has('plant') && (
        <group position={[2.4, 0, -1.1]}>
          <mesh position={[0, 0.2, 0]} raycast={() => null}><cylinderGeometry args={[0.2, 0.15, 0.4, 16]} /><meshStandardMaterial color="#d8d2c8" roughness={0.6} /></mesh>
          {[0, 1.2, 2.4, 3.6, 4.8].map((a, i) => <mesh key={i} position={[Math.cos(a) * 0.12, 0.62, Math.sin(a) * 0.12]} rotation={[Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5]} raycast={() => null}><coneGeometry args={[0.09, 0.6, 6]} /><meshStandardMaterial color="#4f8d45" roughness={0.8} /></mesh>)}
        </group>
      )}
      {has('penWalls') && [[-2.6, -1.6, 2.6, -1.6], [-2.6, -1.6, -2.6, 1.6], [2.6, -1.6, 2.6, 1.6]].map(([x0, z0, x1, z1], i) => {
        const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
        return [0.15, 0.4, 0.65].map((y) => <Box key={i + '-' + y} p={[(x0 + x1) / 2, y * height * 0.9, (z0 + z1) / 2]} s={[len, 0.12, 0.05]} r={[0, -ang, 0]} c="#9a7552" />);
      })}
      {has('trough') && <group position={[1.9, 0, -1.1]}><Box p={[0, 0.14, 0]} s={[0.9, 0.28, 0.35]} c="#8d8f93" /><Box p={[0, 0.27, 0]} s={[0.8, 0.02, 0.27]} c="#7fb4d6" /></group>}
      {has('hay') && <group position={[-2, 0, -1]}><mesh position={[0, 0.25, 0]} rotation={[0, 0, Math.PI / 2]} raycast={() => null}><cylinderGeometry args={[0.32, 0.32, 0.7, 20]} /><meshStandardMaterial color="#e2c56f" roughness={1} /></mesh></group>}
      {has('feeder') && <group position={[2.1, 0, -0.9]}><mesh position={[0, 0.25, 0]} raycast={() => null}><cylinderGeometry args={[0.16, 0.16, 0.5, 16]} /><meshStandardMaterial color="#c63d3d" roughness={0.6} /></mesh><mesh position={[0, 0.03, 0]} raycast={() => null}><cylinderGeometry args={[0.28, 0.28, 0.06, 20]} /><meshStandardMaterial color="#a33" roughness={0.6} /></mesh></group>}
      {has('hutch') && (
        <group position={[0, 0, -1.6]}>
          <Box p={[0, height * 0.55, 0]} s={[3.2, 0.06, 1]} c="#b88a5f" />
          <Box p={[0, height * 1.2, 0]} s={[3.4, 0.06, 1.1]} c="#a14b3a" />
          {[-1.55, 1.55].map((x) => <Box key={x} p={[x, height * 0.6, 0]} s={[0.08, height * 1.2, 0.08]} />)}
          <Box p={[0, height * 0.9, -0.45]} s={[3.2, height * 0.65, 0.05]} c="#c8a27a" />
        </group>
      )}
    </group>
  );
}

export default function Scene({ name, packId, height = 1 }) {
  const preset = PRESETS[name] || PRESETS[DEFAULT_SCENE[packId]] || PRESETS.pasture;
  const { scene } = useThree();
  useEffect(() => {
    scene.fog = new THREE.Fog(preset.fog, 9, 26);
    return () => { scene.fog = null; };
  }, [scene, preset.fog]);
  return (
    <group>
      <Sky top={preset.sky[0]} bottom={preset.sky[1]} />
      <Ground kind={preset.ground} />
      {preset.grass > 0 && <Grass count={Math.round(preset.grass * 1.6)} height={0.06 + height * 0.03} />}
      <Props list={preset.props} height={height} />
    </group>
  );
}
