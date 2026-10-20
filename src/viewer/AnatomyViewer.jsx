import React, { Suspense, useEffect, useMemo, useRef, useState, Component } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Html, ContactShadows, useGLTF, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { buildStructureGeometry } from './geometry.js';
import Scene from './Scene.jsx';

const HIGHLIGHTS = {
  default: '#ffd400', // yellow — distinguishable for most colour-vision types
  cyan: '#00e5ff',
  magenta: '#ff2bd6',
  white: '#ffffff',
};

/* ---------------- Proxy (procedural) structure mesh ---------------- */
function StructureMesh({ s, geometry, color, opacity, visible, selected, focused, ghost, clipPlanes, highlight, onSelect, onHover, overlay }) {
  const isHot = selected || focused;
  const finalOpacity = ghost ? 0.06 : opacity;
  if (!visible || !geometry) return null;
  // Near-transparent or ghosted structures are click-through so you can tap what's underneath.
  const pickable = isHot || finalOpacity >= 0.4;
  return (
    <mesh
      geometry={geometry}
      raycast={pickable ? THREE.Mesh.prototype.raycast : () => null}
      userData={{ structureId: s.id }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(s.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(s.id, e.point);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = '';
      }}
      renderOrder={overlay ? 10 : finalOpacity < 1 ? 2 : 1}
    >
      <meshStandardMaterial
        color={overlay ? highlight : color}
        roughness={s.system === 'skeletal' ? 0.75 : 0.5}
        metalness={0.02}
        transparent={overlay || finalOpacity < 1}
        opacity={overlay ? 0.5 : finalOpacity}
        depthWrite={!overlay && finalOpacity >= 0.6}
        depthTest={!overlay}
        emissive={isHot ? highlight : '#000000'}
        emissiveIntensity={isHot ? (selected ? 0.75 : 0.45) : 0}
        clippingPlanes={clipPlanes}
        clipShadows
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/* Proxy structures. Systems covered by a realistic model layer only show their proxies as highlight overlays
   (the selected / focused structure glows through the realistic mesh). */
function ProxyModel({ pack, geoms, glbSystems, layers, selectedId, focusIds, isolate, clipPlanes, highlight, onSelect, onHover }) {
  const sysMap = useMemo(() => Object.fromEntries(pack.manifest.systems.map((s) => [s.id, s])), [pack]);
  const isolateSet = isolate ? new Set(selectedId ? [selectedId] : focusIds) : null;
  return (
    <group>
      {pack.structures.map((s) => {
        const layer = layers[s.system] || { visible: true, opacity: 1 };
        const forced = focusIds.includes(s.id) || s.id === selectedId;
        // Placeholder primitives are never drawn as anatomy. They only appear as a highlight for the
        // selected / focused structure. Systems without a realistic model show nothing.
        const covered = true;
        if (!forced) return null;
        return (
          <StructureMesh
            key={s.id}
            s={s}
            geometry={geoms[s.id]}
            color={s.color || sysMap[s.system]?.color || '#cccccc'}
            opacity={forced ? Math.max(layer.opacity, 0.9) : layer.opacity}
            visible={layer.visible || forced}
            selected={s.id === selectedId}
            focused={focusIds.includes(s.id)}
            ghost={isolateSet ? !isolateSet.has(s.id) : false}
            overlay={covered}
            clipPlanes={clipPlanes}
            highlight={highlight}
            onSelect={onSelect}
            onHover={onHover}
          />
        );
      })}
    </group>
  );
}

/* ---------------- Realistic model layers ----------------
   manifest.model = { type: 'layers', layers: [ { system, lods: [{quality, url}], position?, scale? } ] }
   Each layer is one GLB shown/hidden by its system's layer toggle. A tap on it picks the nearest proxy
   structure of that system, so info cards, quizzes and playbooks keep working with unsegmented models. */
function GlbLayer({ url, layer, ghost, clipPlanes, onPick, onHoverPoint, position, scale }) {
  const { scene } = useGLTF(url);
  const root = useMemo(() => {
    const r = scene.clone(true);
    r.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      o.userData.baseTransparent = o.material.transparent;
    });
    return r;
  }, [scene]);

  useEffect(() => {
    const op = ghost ? 0.06 : layer.opacity;
    root.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      m.transparent = op < 1 || o.userData.baseTransparent;
      m.opacity = op;
      m.depthWrite = op >= 0.6;
      m.clippingPlanes = clipPlanes;
      m.clipShadows = true;
      m.side = clipPlanes.length ? THREE.DoubleSide : THREE.FrontSide;
      m.needsUpdate = true;
      o.renderOrder = op < 1 ? 3 : 1;
    });
    root.visible = layer.visible;
  }, [root, layer.visible, layer.opacity, ghost, clipPlanes]);

  const pickable = layer.visible && !ghost && layer.opacity >= 0.4;
  return (
    <primitive
      object={root}
      position={position || [0, 0, 0]}
      scale={scale || 1}
      onClick={(e) => {
        if (!pickable) return;
        e.stopPropagation();
        onPick(e.point);
      }}
      onPointerMove={(e) => {
        if (!pickable) return;
        e.stopPropagation();
        onHoverPoint(e.point);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        onHoverPoint(null);
        document.body.style.cursor = '';
      }}
    />
  );
}

class ModelErrorBoundary extends Component {
  constructor(p) {
    super(p);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err) {
    console.warn('GLB failed to load, falling back to proxy geometry', err);
    this.props.onFail?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Loader() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <Html center zIndexRange={[30, 0]}>
      <div className="model-loading">Loading 3D model… {Math.round(progress)}%</div>
    </Html>
  );
}

// Nearest proxy structure (within one system) to a point on a realistic mesh.
function makePicker(pack, geoms) {
  const bySystem = {};
  pack.structures.forEach((s) => {
    const g = geoms[s.id];
    if (!g) return;
    (bySystem[s.system] = bySystem[s.system] || []).push({ id: s.id, pos: g.attributes.position.array });
  });
  return (system, p) => {
    let best = null;
    let bestD = Infinity;
    for (const { id, pos } of bySystem[system] || []) {
      const step = pos.length > 6000 ? 9 : 3; // sample large meshes
      for (let i = 0; i < pos.length; i += step) {
        const d = (pos[i] - p.x) ** 2 + (pos[i + 1] - p.y) ** 2 + (pos[i + 2] - p.z) ** 2;
        if (d < bestD) {
          bestD = d;
          best = id;
        }
      }
    }
    return best;
  };
}

function CameraRig({ camera, resetKey }) {
  const { camera: cam, controls, size } = useThree();
  useEffect(() => {
    // Pull back on portrait screens so the whole animal fits.
    const aspect = size.width / Math.max(size.height, 1);
    const k = 1.22 * (aspect < 1.2 ? Math.min(2.2, 1.25 / Math.max(aspect, 0.4)) : 1);
    const t = new THREE.Vector3(...camera.target);
    const p = new THREE.Vector3(...camera.position).sub(t).multiplyScalar(k).add(t);
    cam.position.copy(p);
    if (controls) {
      controls.target.set(...camera.target);
      controls.update();
    } else cam.lookAt(...camera.target);
  }, [resetKey, controls, size.width > size.height]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function ClipHelper({ clip, height }) {
  if (!clip.enabled) return null;
  const h = Math.max(1.6, height * 1.2);
  const rot = clip.axis === 'x' ? [0, Math.PI / 2, 0] : clip.axis === 'y' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
  const pos = clip.axis === 'x' ? [clip.value, h / 2.5, 0] : clip.axis === 'y' ? [0, clip.value, 0] : [0, h / 2.5, clip.value];
  return (
    <mesh position={pos} rotation={rot}>
      <planeGeometry args={[2.4, h]} />
      <meshBasicMaterial color="#5ec8d8" transparent opacity={0.07} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

export default function AnatomyViewer({ pack, layers, selectedId, focusIds = [], isolate, clip, quality, highlightKey, onSelect, resetKey, nameOf, scenery = true, dark = false }) {
  const [hover, setHover] = useState(null);
  const [failed, setFailed] = useState({});
  const highlight = HIGHLIGHTS[highlightKey] || HIGHLIGHTS.default;
  const { manifest } = pack;
  const height = manifest.camera.height || 1;

  const clipPlanes = useMemo(() => {
    if (!clip.enabled) return [];
    const n = clip.axis === 'x' ? [-1, 0, 0] : clip.axis === 'y' ? [0, -1, 0] : [0, 0, -1];
    const v = clip.axis === 'y' ? clip.value * height : clip.value;
    return [new THREE.Plane(new THREE.Vector3(...n), v)];
  }, [clip, height]);

  const geoms = useMemo(() => {
    const m = {};
    pack.structures.forEach((s) => (m[s.id] = s.geometry?.length ? buildStructureGeometry(s.geometry, quality) : null));
    return m;
  }, [pack, quality]);
  useEffect(() => () => Object.values(geoms).forEach((g) => g?.dispose()), [geoms]);
  const pick = useMemo(() => makePicker(pack, geoms), [pack, geoms]);

  // Legacy single-GLB manifests are treated as one layer per mapped system by the proxy path; new packs use `layers`.
  const model = manifest.model || { type: 'proxy' };
  const glbLayers = (model.type === 'layers' ? model.layers : []).filter((l) => !failed[l.system]);
  const glbSystems = useMemo(() => new Set(glbLayers.map((l) => l.system)), [glbLayers.map((l) => l.system).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const urlOf = (l) => manifest._base + (l.lods.find((x) => x.quality === quality) || l.lods[0]).url;

  const isolateSet = isolate ? new Set(selectedId ? [selectedId] : focusIds) : null;
  const sysOfIsolated = isolateSet ? new Set([...isolateSet].map((id) => pack.structures.find((s) => s.id === id)?.system)) : null;
  const onHover = (id, p) => setHover(id ? { id, p } : null);

  return (
    <Canvas
      className="viewer-canvas"
      dpr={quality === 'low' ? 1 : [1, 2]}
      camera={{ position: manifest.camera.position, fov: 38, near: 0.01, far: 50 }}
      gl={{ localClippingEnabled: true, antialias: quality !== 'low', preserveDrawingBuffer: false }}
      onPointerMissed={() => onSelect(null)}
      aria-label={`3D anatomy model of a ${manifest.name}. Use the structure list for a text alternative.`}
    >
      {scenery ? (
        <Scene name={manifest.scene} packId={manifest.id} height={height} />
      ) : (
        <>
          <color attach="background" args={[dark ? '#0f1a1f' : '#eef3f6']} />
          <gridHelper args={[3, 12, dark ? '#28414a' : '#c9d4db', dark ? '#1b2d33' : '#dde5ea']} position={[0, -0.001, 0]} />
        </>
      )}
      <hemisphereLight args={['#fffaf0', scenery ? '#6f8f5a' : '#9aa9b0', 1.15]} />
      <directionalLight position={[2.5, 4, 2]} intensity={1.9} color="#fff6e8" />
      <directionalLight position={[-2, 1.5, -2]} intensity={0.55} />
      <directionalLight position={[0, 1, 3]} intensity={0.35} />
      {glbLayers.map((l) => (
        <ModelErrorBoundary key={l.system} onFail={() => setFailed((f) => ({ ...f, [l.system]: true }))}>
          <Suspense fallback={null}>
            <GlbLayer
              url={urlOf(l)}
              layer={layers[l.system] || { visible: true, opacity: 1 }}
              ghost={sysOfIsolated ? true : false}
              clipPlanes={clipPlanes}
              position={l.position}
              scale={l.scale}
              onPick={(p) => onSelect(pick(l.system, p))}
              onHoverPoint={(p) => {
                const id = p && pick(l.system, p);
                setHover(id ? { id, p } : null);
              }}
            />
          </Suspense>
        </ModelErrorBoundary>
      ))}
      <ProxyModel
        pack={pack}
        geoms={geoms}
        glbSystems={glbSystems}
        layers={layers}
        selectedId={selectedId}
        focusIds={focusIds}
        isolate={isolate}
        clipPlanes={clipPlanes}
        highlight={highlight}
        onSelect={onSelect}
        onHover={onHover}
      />
      <Loader />
      <ClipHelper clip={{ ...clip, value: clip.axis === 'y' ? clip.value * height : clip.value }} height={height} />
      {quality !== 'low' && <ContactShadows position={[0, 0.001, 0]} opacity={0.5} scale={3.4} blur={2.2} far={Math.max(1, height)} />}
      {hover && hover.id !== selectedId && (
        <Html position={hover.p} style={{ pointerEvents: 'none' }} zIndexRange={[20, 0]}>
          <div className="hover-tip">{nameOf(hover.id)}</div>
        </Html>
      )}
      <OrbitControls makeDefault target={manifest.camera.target} enableDamping dampingFactor={0.1} minDistance={0.3} maxDistance={7} maxPolarAngle={scenery ? Math.PI / 2 - 0.04 : Math.PI} />
      <CameraRig camera={manifest.camera} resetKey={resetKey} />
    </Canvas>
  );
}
