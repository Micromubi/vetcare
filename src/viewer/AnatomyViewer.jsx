import React, { Component, Suspense, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Html, useGLTF, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { buildStructureGeometry } from './geometry.js';
import { makeLayer, nearestTo, resolvePick, updateLayer, meshLabel } from './selection.js';
import Scene from './Scene.jsx';

const HIGHLIGHTS = { default: '#ffae29', cyan: '#00e5ff', magenta: '#ff2bd6', white: '#ffffff' };

export class ViewerBoundary extends Component {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  componentDidCatch(error) { console.warn('3D view unavailable', error); this.props.onFail?.(); }
  render() { return this.state.error ? this.props.fallback || null : this.props.children; }
}

function GlbLayer({ url, layer, structures, opacity, planes, isolate, active, mesh, hidden,
                    highlight, report, onSelect, onHover, onBrowse, onFrame }) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => makeLayer(scene, structures, layer.system), [scene, structures, layer.system]);
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => {
    report(layer.system, model.mapped);
    return () => model.dispose();
  }, [model, layer.system, report]);

  // Only unsegmented layers need the approximate targets. Do not build hundreds
  // of high resolution primitives for hidden layers on a phone.
  const targets = useMemo(() => {
    if (layer.segmented) return [];
    const mapped = new Set(model.mapped.values());
    return structures.filter(s => s.system === layer.system && !mapped.has(s.id) && s.geometry?.length)
      .map(s => [s.id, buildStructureGeometry(s.geometry, 'low')]);
  }, [structures, layer, model]);
  useEffect(() => () => targets.forEach(([, g]) => g.dispose()), [targets]);

  useLayoutEffect(() => {
    updateLayer(model, { opacity, planes, active, mesh, isolate, hidden, highlight });
    if (isolate) {
      const box = new THREE.Box3();
      for (const { object } of model.meshes) if (object.visible) box.expandByObject(object, true);
      if (!box.isEmpty()) onFrame(box.getBoundingSphere(new THREE.Sphere()));
    }
    invalidate();
  }, [model, opacity, planes, active, mesh, isolate, hidden, highlight, onFrame, invalidate]);

  function pick(e) {
    e.stopPropagation();
    return resolvePick(e, layer.segmented, point => nearestTo(targets, point));
  }
  return (
    <group position={layer.position} scale={layer.scale}>
      <primitive object={model.root} dispose={null}
        onClick={e => {
          if (e.delta > 5) return;
          const target = pick(e);
          onHover(null);
          if (target) onSelect(target.id, target.name);
          else onBrowse(layer.system);
        }}
        onPointerMove={e => {
          if (e.buttons || e.pointerType === 'touch') return;
          const target = pick(e);
          onHover(target ? { ...target, point: e.point.clone() } : null);
        }}
        onPointerOut={() => onHover(null)}
      />
    </group>
  );
}

function Locator({ structure, planes, highlight, quality }) {
  const geometry = useMemo(() => buildStructureGeometry(structure.geometry, quality), [structure, quality]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} renderOrder={10} raycast={() => null}>
    <meshBasicMaterial color={highlight} transparent opacity={0.52} depthTest={false} depthWrite={false} clippingPlanes={planes} />
  </mesh>;
}

function CameraRig({ camera, resetKey, frame, view }) {
  const { camera: cam, controls, size, invalidate } = useThree();
  useLayoutEffect(() => {
    if (!controls) return;
    const aspect = size.width / Math.max(size.height, 1);
    const t = new THREE.Vector3(...camera.target);
    const dir = new THREE.Vector3(...camera.position).sub(t);
    const initial = dir.length();
    if (view === 'right' || view === 'left') dir.set(0, 0, view === 'right' ? 1 : -1);
    else if (view === 'front') dir.set(1, 0, 0);
    const margin = Math.max(1, 1.22 / aspect);
    const distance = frame
      ? frame.radius * 1.3 / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) / Math.min(aspect, 1)
      : initial * 1.08 * margin;
    if (frame) t.copy(frame.center);
    controls.target.copy(t);
    controls.maxDistance = Math.max(7, distance * 1.5);
    cam.position.copy(dir.normalize().multiplyScalar(distance).add(t));
    controls.update();
    invalidate();
  }, [camera, resetKey, controls, size.width, size.height, frame, cam, view, invalidate]);
  return null;
}

function Loader({ text }) {
  const { active } = useProgress();
  return active ? <Html center zIndexRange={[5, 0]}><div className="model-loading">{text}</div></Html> : null;
}

export default function AnatomyViewer({ pack, layers, active, mesh, hidden, isolate, clip, settings,
                                        onSelect, onBrowse, report, onFail, resetKey, view, t }) {
  const [hover, setHover] = useState(null);
  const [frame, setFrame] = useState(null);
  const { manifest, structures } = pack;
  const { quality, scenery, highlight: highlightKey } = settings;
  const highlight = HIGHLIGHTS[highlightKey] || HIGHLIGHTS.default;
  const height = manifest.camera.height || 1;
  const planes = useMemo(() => {
    if (!clip.enabled) return [];
    const normal = new THREE.Vector3();
    normal[clip.axis] = -1;
    return [new THREE.Plane(normal, clip.value * (clip.axis === 'y' ? height : 1))];
  }, [clip, height]);

  const glbs = (manifest.model?.layers || []).filter(l => layers[l.system].visible);
  const locators = structures.filter(s => active.includes(s.id) && s.geometry?.length && !isolate &&
    !glbs.some(l => l.system === s.system && l.segmented) && !(mesh && active.length === 1));
  useEffect(() => setHover(null), [layers, active, view, isolate, clip, hidden, quality]);
  const label = hover && (hover.name ? meshLabel(hover.name, t) : structures.find(s => s.id === hover.id)?.name);
  const outside = scenery && !isolate;
  return (
    <Canvas className="viewer-canvas" frameloop="demand" dpr={quality === 'low' ? 1 : [1, 1.7]}
      camera={{ position: manifest.camera.position, fov: 38, near: 0.005, far: 60 }}
      gl={{ localClippingEnabled: true, antialias: quality !== 'low', alpha: true }}
      onPointerMissed={() => onSelect(null)} aria-label={t('viewer.label', { animal: manifest.name })}>
      {outside && <Scene name={manifest.scene} packId={manifest.id} height={height} />}
      <hemisphereLight args={['#fffaf0', outside ? '#6f8f5a' : '#95adbd', 1.48]} />
      <directionalLight position={[2.5, 4, 2]} intensity={1.9} color="#fff6e8" />
      <directionalLight position={[-2, 1.5, -2]} intensity={1.4} color="#e1ffff" />
      <directionalLight position={[0, 1, 3]} intensity={0.35} />
      {glbs.map(l => {
        const url = manifest._base + (l.lods.find(x => x.quality === quality) || l.lods[0]).url;
        return <ViewerBoundary key={url} onFail={() => onFail(l.system, url)}>
          <Suspense fallback={null}>
            <GlbLayer url={url} layer={l} structures={structures} opacity={layers[l.system].opacity}
              active={active} mesh={mesh} hidden={hidden} isolate={isolate} planes={planes} highlight={highlight}
              onSelect={onSelect} onBrowse={onBrowse} onFrame={setFrame} report={report} onHover={setHover} />
          </Suspense>
        </ViewerBoundary>;
      })}
      {locators.map(s => <Locator key={s.id} structure={s} planes={planes} highlight={highlight} quality={quality} />)}
      <Loader text={t('loading')} />
      {label && <Html position={hover.point} style={{ pointerEvents: 'none' }} zIndexRange={[4, 0]}>
        <div className="hover-tip">{label}</div>
      </Html>}
      <OrbitControls makeDefault target={manifest.camera.target} enableDamping dampingFactor={0.12}
        minDistance={0.07} maxPolarAngle={outside ? Math.PI / 2 - 0.04 : Math.PI} />
      <CameraRig camera={manifest.camera} resetKey={resetKey} frame={isolate ? frame : null} view={view} />
    </Canvas>
  );
}

export function clearModel(url) { useGLTF.clear(url); }
