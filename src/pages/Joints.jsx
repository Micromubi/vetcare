import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, useGLTF, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { useApp, go } from '../App.jsx';
import { ViewerBoundary } from '../viewer/AnatomyViewer.jsx';
import ReviewBadge from '../components/ReviewBadge.jsx';

// Clinical region viewer (atlas style): one GLB per region with one named mesh per structure,
// described by regions/<id>.json. Exact tap-to-select, numbered labels + legend, standard views,
// tissue toggles, and condition demos (e.g. cruciate rupture with a drawer test).

const TISSUE = {
  bone: { color: '#e4d6b8', roughness: 0.62, metalness: 0 },
  ligament: { color: '#eef0f2', roughness: 0.38, metalness: 0 },
  tendon: { color: '#f1efe8', roughness: 0.4, metalness: 0 },
  meniscus: { color: '#a79de2', roughness: 0.32, metalness: 0 },
  cartilage: { color: '#8fd0e0', roughness: 0.22, metalness: 0 },
  muscle: { color: '#a8383d', roughness: 0.55, metalness: 0 },
  fat: { color: '#f2d98a', roughness: 0.5, metalness: 0 },
};
const HL = new THREE.Color('#ffc928');

function useRegion(pack, regionId) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const entry = (pack.manifest.regions || []).find((r) => r.id === regionId) || (pack.manifest.regions || [])[0];
  useEffect(() => {
    if (!entry) return;
    const abort = new AbortController();
    setFailed(false);
    fetch(pack.manifest._base + entry.file, {signal:abort.signal}).then(r => {
      if (!r.ok) throw new Error('Region unavailable');
      return r.json();
    }).then(setData).catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => abort.abort();
  }, [entry, pack, attempt]);
  return { entry, data, failed, retry: () => setAttempt(n => n + 1) };
}

function Loader() {
  const { active, progress } = useProgress();
  return active ? <Html center><div className="model-loading">Loading model… {Math.round(progress)}%</div></Html> : null;
}

function RegionModel({ onCentre, url, data, groupsOn, selected, hovered, setHovered, onSelect, isolate, condition, playing, numbers, showLabels, viewDir }) {
  const { scene } = useGLTF(url);
  const root = useMemo(() => scene.clone(true), [scene]);
  const byId = useMemo(() => Object.fromEntries(data.structures.map((s) => [s.id, s])), [data]);
  const meshes = useMemo(() => {
    const m = {};
    root.traverse((o) => {
      if (!o.isMesh) return;
      const id = o.name.replace(/_\d+$/, '').replace(/\.\d+$/, '');
      const s = byId[id] || byId[o.parent?.name];
      if (!s) return;
      const t = TISSUE[s.group] || TISSUE.bone;
      o.material = new THREE.MeshStandardMaterial({ color: t.color, roughness: t.roughness, metalness: t.metalness, side: THREE.DoubleSide });
      const cast = o.raycast;
      o.raycast = function(ray, hits) {
        if (this.visible && this.material.opacity >= .3) cast.call(this, ray, hits);
      };
      o.userData.sid = s.id;
      o.userData.home = o.position.clone();
      o.userData.homeRot = o.rotation.clone();
      o.castShadow = o.receiveShadow = false;
      m[s.id] = o;
    });
    return m;
  }, [root, byId]);

  useEffect(() => () => {
    Object.values(meshes).forEach(o => o.material.dispose());
    document.body.style.cursor = '';
  }, [meshes]);

  // Frame on the joint line (menisci) once loaded.
  useEffect(() => {
    const box = new THREE.Box3();
    ['meniscus_lateral', 'meniscus_medial', 'patella'].forEach((id) => meshes[id] && box.expandByObject(meshes[id]));
    if (!box.isEmpty()) onCentre?.(box.getCenter(new THREE.Vector3()));
  }, [meshes]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bounding box centre for framing; per-structure anchor points for numbered labels (most camera-facing vertex near the centre).
  const anchors = useMemo(() => {
    const out = {};
    const dir = new THREE.Vector3(...viewDir).normalize();
    for (const [id, o] of Object.entries(meshes)) {
      o.updateWorldMatrix(true, false);
      const pos = o.geometry.attributes.position;
      const box = new THREE.Box3().setFromObject(o);
      const c = box.getCenter(new THREE.Vector3());
      const r = box.getSize(new THREE.Vector3()).length() / 2;
      let best = null, bestS = -Infinity;
      const v = new THREE.Vector3();
      const step = Math.max(1, Math.floor(pos.count / 1500));
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        const d = v.clone().sub(c);
        const along = d.dot(dir);
        const lateral = d.clone().sub(dir.clone().multiplyScalar(along)).length();
        const s = along - 2.2 * lateral + 0.0 * r;
        if (s > bestS) { bestS = s; best = v.clone(); }
      }
      out[id] = best || c;
    }
    return out;
  }, [meshes, viewDir]);

  // Condition effects: rupture (split a ligament with clipping planes) + drawer / luxation animations.
  const stumps = useMemo(() => {
    const eff = condition?.effect;
    if (!eff || eff.type !== 'rupture' || !meshes[eff.target]) return null;
    const src = meshes[eff.target];
    const box = new THREE.Box3().setFromObject(src);
    const mid = (box.min.y + box.max.y) / 2, gap = (box.max.y - box.min.y) * 0.12;
    const mk = (keepUpper) => {
      const m = new THREE.Mesh(src.geometry, new THREE.MeshStandardMaterial({ color: '#d9534f', roughness: 0.5, emissive: '#5a0d0b', emissiveIntensity: 0.6, side: THREE.DoubleSide }));
      m.material.clippingPlanes = [keepUpper ? new THREE.Plane(new THREE.Vector3(0, 1, 0), -(mid + gap)) : new THREE.Plane(new THREE.Vector3(0, -1, 0), mid - gap)];
      m.position.copy(src.position); m.quaternion.copy(src.quaternion); m.scale.copy(src.scale);
      m.userData.sid = eff.target;
      return m;
    };
    return { parent: src.parent, upper: mk(true), lower: mk(false) };
  }, [condition, meshes]);
  useEffect(() => {
    if (!stumps) return undefined;
    stumps.parent.add(stumps.upper, stumps.lower);
    return () => {
      stumps.parent.remove(stumps.upper, stumps.lower);
      stumps.upper.material.dispose();
      stumps.lower.material.dispose();
    };
  }, [stumps]);

  const t0 = useRef(0);
  useEffect(() => { t0.current = 0; }, [condition]);
  useFrame((_, dt) => {
    t0.current += playing ? dt : 0;
    const k = 0.5 - 0.5 * Math.cos(t0.current * 2.2);
    for (const o of Object.values(meshes)) { o.position.copy(o.userData.home); o.rotation.copy(o.userData.homeRot); }
    const eff = condition?.effect;
    const move = eff?.type === 'rupture' ? eff.drawer : eff?.type === 'luxate' ? eff : null;
    if (move) {
      const ax = new THREE.Vector3(...move.axis).normalize().multiplyScalar(move.amount * k);
      for (const id of move.move) {
        const o = meshes[id]; if (!o) continue;
        o.position.add(o.parent ? ax.clone().applyQuaternion(o.parent.getWorldQuaternion(new THREE.Quaternion()).invert()) : ax);
        if (eff.type === 'luxate' && eff.rotate) o.rotation.x += eff.rotate * k * 0.3;
      }
    }
    // appearance
    const isoSet = isolate && selected ? new Set([selected]) : null;
    for (const [id, o] of Object.entries(meshes)) {
      const s = byId[id];
      const on = groupsOn[s.group] !== false;
      const ruptured = eff?.type === 'rupture' && eff.target === id;
      o.visible = on && !ruptured && (!isoSet || isoSet.has(id));
      const m = o.material;
      const hot = id === selected || id === hovered || (condition?.focus || []).includes(id) && !selected;
      m.emissive.copy(hot ? HL : new THREE.Color(0));
      m.emissiveIntensity = id === selected ? 0.55 : id === hovered ? 0.3 : hot ? 0.18 : 0;
      const moving = eff ? (eff.drawer?.move || eff.move || []) : [];
      const condGhost = eff && !selected && !(condition.focus || []).includes(id) && !moving.includes(id) && id !== 'femur';
      const ghost = condGhost;
      const fem = eff && !selected && id === 'femur';
      m.transparent = !!(ghost || fem); m.opacity = ghost ? 0.1 : fem ? 0.32 : 1; m.depthWrite = !(ghost || fem);
    }
    if (stumps) {
      const target = condition.effect.target;
      stumps.upper.visible = stumps.lower.visible = groupsOn[byId[target].group] !== false && (!isoSet || isoSet.has(target));
      const pos = meshes[target].position;
      // stumps follow their bone: upper stays with femur, lower moves with the tibia during the drawer test
      stumps.upper.position.copy(meshes[condition.effect.target].userData.home);
      stumps.lower.position.copy(pos).add(move ? new THREE.Vector3(...move.axis).normalize().multiplyScalar(move.amount * k) : new THREE.Vector3());
    }
  });

  return (
    <group>
      <primitive
        object={root}
        onClick={(e) => { e.stopPropagation(); if (e.object.userData.sid) onSelect(e.object.userData.sid); }}
        onPointerMove={(e) => { e.stopPropagation(); setHovered(e.object.userData.sid || null); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(null); document.body.style.cursor = ''; }}
      />
      {showLabels && data.structures.map((s) => ((!isolate || !selected || selected === s.id) && groupsOn[s.group] !== false && anchors[s.id] && (!condition || (condition.focus || []).includes(s.id)) ? (
        <Html key={s.id} position={anchors[s.id]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <span className={`num-badge ${s.id === selected ? 'sel' : ''} ${s.id === hovered ? 'hov' : ''}`}>{numbers[s.id]}</span>
        </Html>
      ) : null))}
    </group>
  );
}

function CameraTo({ target, viewDir, dist, nonce }) {
  const { camera, controls } = useThree();
  const anim = useRef(null);
  useEffect(() => {
    const to = new THREE.Vector3(...viewDir).normalize().multiplyScalar(dist).add(target);
    anim.current = { from: camera.position.clone(), to, t: 0 };
  }, [nonce]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame((_, dt) => {
    const a = anim.current;
    if (!a) return;
    a.t = Math.min(1, a.t + dt * 2.5);
    const e = 1 - Math.pow(1 - a.t, 3);
    camera.position.lerpVectors(a.from, a.to, e);
    camera.up.set(0, 1, 0);
    camera.lookAt(target);
    if (controls) { controls.target.copy(target); controls.update(); }
    if (a.t >= 1) anim.current = null;
  });
  return null;
}

export default function Joints() {
  const { pack, route, t, settings } = useApp();
  const { entry, data, failed, retry } = useRegion(pack, route.sub);
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [groupsOn, setGroupsOn] = useState({});
  const [view, setView] = useState('lateral');
  const [nonce, setNonce] = useState(0);
  const [isolate, setIsolate] = useState(false);
  const [labels, setLabels] = useState(false);
  const [condId, setCondId] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [tab, setTab] = useState('parts');
  const [centre, setCentre] = useState(() => new THREE.Vector3(0, 0, 0));

  if (!entry) return <div className="page narrow"><h1>Joints & regions</h1><p className="muted">No detailed regions for this animal yet. The dog stifle is the first pilot.</p></div>;
  if (failed) return <div className="center-msg" role="alert"><p>{t('load.failed')}</p><button className="btn" onClick={retry}>{t('retry')}</button></div>;
  if (!data) return <div className="center-msg">{t('loading')}</div>;

  const byId = Object.fromEntries(data.structures.map((s) => [s.id, s]));
  const numbers = Object.fromEntries(data.structures.map((s, i) => [s.id, i + 1]));
  const sel = selected ? byId[selected] : null;
  const cond = data.conditions.find((c) => c.id === condId) || null;
  const viewDir = data.views[view].dir;
  const pickCond = (id) => { setCondId(id === condId ? null : id); setPlaying(false); setSelected(null); setIsolate(false); setGroupsOn({}); };

  return (
    <div className="joints">
      <section className="joint-stage" aria-label="3D region viewer">
        <div className="joint-viewport">
        <ViewerBoundary fallback={<div className="viewer-error">{t('viewer.failed')} <button className="chip" onClick={() => window.location.reload()}>{t('retry')}</button></div>}>
        <Canvas camera={{ position: [0, 0, 0.48], fov: 30, near: 0.005, far: 10 }} gl={{ localClippingEnabled: true, antialias: true }} onPointerMissed={() => { setSelected(null); setIsolate(false); }} dpr={settings.quality === 'low' ? 1 : [1, 1.7]}>
          <color attach="background" args={['#123039']} />
          <hemisphereLight args={['#fdf8f0', '#20262c', 0.9]} />
          <directionalLight position={[0.4, 0.6, 0.5]} intensity={2.2} color="#fff4e6" />
          <directionalLight position={[-0.5, 0.2, -0.4]} intensity={0.9} color="#cfe3ff" />
          <directionalLight position={[0.1, -0.5, 0.3]} intensity={0.45} />
          <Suspense fallback={<Loader />}>
            <RegionModel onCentre={(c) => { setCentre(c); setNonce((n) => n + 1); }} url={pack.manifest._base + data.model} data={data} groupsOn={groupsOn} selected={selected} hovered={hovered} setHovered={setHovered}
              onSelect={(id) => { setSelected(id); setTab('parts'); }} isolate={isolate} condition={cond} playing={playing} numbers={numbers} showLabels={labels} viewDir={viewDir} />
          </Suspense>
          <OrbitControls makeDefault enableDamping dampingFactor={0.1} minDistance={0.08} maxDistance={1.25} />
          <CameraTo target={centre} viewDir={viewDir} dist={0.64} nonce={`${view}-${nonce}`} />
        </Canvas>
        </ViewerBoundary>
        </div>
        <div className="joint-title">
          <h1>{data.name}</h1>
          <p><i>{data.latin}</i> · {data.side}</p>
        </div>
        <div className="view-bar" role="group" aria-label="Standard views">
          {Object.entries(data.views).map(([k, v]) => (
            <button key={k} aria-pressed={view === k} onClick={() => { setView(k); setNonce((n) => n + 1); }}>{v.label}</button>
          ))}
          <span className="sep" />
          <button aria-pressed={labels} onClick={() => setLabels((x) => !x)}>Labels</button>
          <button aria-pressed={isolate} disabled={!selected} onClick={() => setIsolate((x) => !x)}>Isolate</button>
        </div>
        {hovered && hovered !== selected && <div className="joint-hover">{numbers[hovered]}. {byId[hovered].name}</div>}
        {cond && (
          <div className="cond-bar">
            <b>{cond.name}</b>
            <button className="btn-small" onClick={() => setPlaying((p) => !p)}>{playing ? '⏸ Pause' : '▶ Play'}</button>
            <button className="btn-ghost sm" onClick={() => pickCond(cond.id)}>Normal joint</button>
          </div>
        )}
      </section>

      <aside className="joint-side">
        <div className="seg">
          <button aria-selected={tab === 'parts'} onClick={() => setTab('parts')}>Structures</button>
          <button aria-selected={tab === 'conditions'} onClick={() => { setTab('conditions'); setIsolate(false); }}>Conditions</button>
        </div>

        {tab === 'parts' && sel && (
          <article className="info-card">
            <header>
              <div>
                <span className="sys-chip" style={{ '--c': (data.groups.find((g) => g.id === sel.group) || {}).color }}>{(data.groups.find((g) => g.id === sel.group) || {}).name}</span>
                <h2>{numbers[sel.id]}. {sel.name}</h2>
                <p className="latin">{sel.latin}</p>
              </div>
              <button className="icon-btn" onClick={() => { setSelected(null); setIsolate(false); }} aria-label="Close">✕</button>
            </header>
            <section className="info-sec"><h4>What it does</h4><p>{sel.function}</p></section>
            {sel.clinical?.length > 0 && <section className="info-sec care"><h4>Clinical relevance</h4><ul>{sel.clinical.map((c, i) => <li key={i}>{c}</li>)}</ul></section>}
            <div className="row gap"><button className="btn-small" onClick={() => setIsolate((x) => !x)}>{isolate ? 'Show all' : 'Isolate'}</button><ReviewBadge review={data.review} /></div>
          </article>
        )}

        {tab === 'parts' && !sel && (
          <div className="panel">
            <p className="small muted">{data.intro}</p>
            {data.groups.map((g) => {
              const items = data.structures.filter((s) => s.group === g.id);
              if (!items.length) return null;
              const on = groupsOn[g.id] !== false;
              return (
                <div key={g.id} className={`legend-group ${on ? '' : 'off'}`}>
                  <label className="legend-head">
                    <input type="checkbox" checked={on} onChange={(e) => setGroupsOn((x) => ({ ...x, [g.id]: e.target.checked }))} />
                    <span className="swatch" style={{ background: g.color }} />
                    <b>{g.name}</b><span className="muted small">{items.length}</span>
                  </label>
                  <ol className="legend-list">
                    {items.map((s) => (
                      <li key={s.id}>
                        <button className={`legend-item ${hovered === s.id ? 'hov' : ''}`} onMouseEnter={() => setHovered(s.id)} onMouseLeave={() => setHovered(null)} onClick={() => { setGroupsOn(prev => ({ ...prev, [s.group]:true })); setSelected(s.id); }}>
                          <span className="num">{numbers[s.id]}</span>{s.name}
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'conditions' && (
          <div className="panel">
            {data.conditions.map((c) => (
              <article key={c.id} className={`cond-card ${condId === c.id ? 'on' : ''}`}>
                <button className="cond-head" onClick={() => pickCond(c.id)} aria-expanded={condId === c.id}>
                  <b>{c.name}</b><span>{condId === c.id ? 'Showing' : 'Show in 3D'}</span>
                </button>
                {condId === c.id && (
                  <div className="cond-body">
                    <p>{c.summary}</p>
                    <h4>Signs</h4><ul>{c.signs.map((x, i) => <li key={i}>{x}</li>)}</ul>
                    <p className="test">{c.test}</p>
                    <button className="btn-small" onClick={() => setPlaying((p) => !p)}>{playing ? '⏸ Pause' : '▶ Play the test'}</button>
                    <h4>What to do</h4><ul>{c.care.map((x, i) => <li key={i}>{x}</li>)}</ul>
                    <div className="seevet-box"><h4>See a vet</h4><p>{c.seeVet}</p></div>
                  </div>
                )}
              </article>
            ))}
            <p className="small muted">Educational illustration — not a diagnosis. <button className="link-btn" onClick={() => go(pack.manifest.id, 'clinical')}>Clinical reference →</button></p>
          </div>
        )}
        <p className="joint-credit">{data.credits}</p>
      </aside>
    </div>
  );
}
