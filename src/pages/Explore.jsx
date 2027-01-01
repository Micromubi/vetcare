import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp, go } from '../App.jsx';
import AnatomyViewer, { ViewerBoundary, clearModel } from '../viewer/AnatomyViewer.jsx';
import { meshLabel } from '../viewer/selection.js';
import LayerPanel from '../components/LayerPanel.jsx';
import InfoCard from '../components/InfoCard.jsx';
import StructureList from '../components/StructureList.jsx';
import { markExplored, useSessionTracker } from '../core/progress.js';
import { track } from '../core/analytics.js';

const uncut = { enabled: false, axis: 'z', value: 0 };

function initialLayers(manifest, desired) {
  const models = manifest.model?.layers || [];
  const allowed = new Set(models.map(l => l.system));
  const chosen = desired.filter(id => allowed.has(id));
  if (!chosen.length) {
    for (const s of manifest.systems) if (s.defaultVisible && allowed.has(s.id)) chosen.push(s.id);
  }
  if (!chosen.length && models.length) chosen.push(models[0].system);
  return Object.fromEntries(manifest.systems.map(s => [s.id, {
    visible: chosen.includes(s.id), opacity: desired.includes(s.id) ? 1 : s.defaultOpacity ?? 1,
  }]));
}

export default function Explore() {
  const { pack, route, settings, t } = useApp();
  const { manifest, structures } = pack;
  const models = manifest.model?.layers || [];
  const byId = useMemo(() => new Map(structures.map(s => [s.id, s])), [structures]);
  const initialFocus = route.focus.filter(id => byId.has(id));
  const [layers, setLayers] = useState(() => initialLayers(manifest,
    initialFocus.length ? initialFocus.map(id => byId.get(id).system) : [route.params.layer]));
  const [selectedId, setSelectedId] = useState(initialFocus.length === 1 ? initialFocus[0] : null);
  const [focus, setFocus] = useState(initialFocus.length > 1 ? initialFocus : []);
  const [mesh, setMesh] = useState(null);
  const [hidden, setHidden] = useState([]);
  const [isolate, setIsolate] = useState(false);
  const [clip, setClip] = useState(uncut);
  const [view, setView] = useState(route.params.layer ? 'right' : 'orbit');
  const [resetKey, setResetKey] = useState(0);
  const [panel, setPanel] = useState('layers');
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const [loaded, setLoaded] = useState({});
  const [failure, setFailure] = useState(null);
  const [retry, setRetry] = useState(0);
  const side = useRef(null);
  const viewSession = useSessionTracker(manifest.id);
  const active = useMemo(() => selectedId ? [selectedId] : focus, [selectedId, focus]);
  const selected = byId.get(selectedId);
  const inventory = loaded[selected?.system];
  const parts = selected?.meshNames?.filter(name => inventory?.get(name) === selected.id) || [];
  const exact = parts.length > 0 && !failure;
  const segmented = models.some(l => l.segmented && layers[l.system].visible);
  const report = useCallback((system, names) => {
    setLoaded(prev => ({ ...prev, [system]: names }));
  }, []);
  useEffect(() => {
    if (side.current) side.current.scrollTop = 0;
    if (!selectedId) return;
    markExplored(manifest.id, selectedId);
    viewSession(selectedId);
    track('structure_view', { packId: manifest.id, id: selectedId });
  }, [manifest.id, selectedId, viewSession]);

  function select(id, name = null) {
    setSelectedId(id);
    setMesh(name);
    setIsolate(false);
    if (!id) { setFocus([]); return; }
    const system = byId.get(id).system;
    if (models.some(l => l.system === system) && (!layers[system].visible || !name)) {
      setLayers(initialLayers(manifest, [system]));
      setHidden([]);
      setClip(uncut);
    }
    if (!name) setHidden(prev => prev.filter(n => !byId.get(id).meshNames?.includes(n)));
  }
  function browse(system = '') {
    select(null);
    setFilter(system);
    setQuery('');
    setPanel('list');
  }
  function reset() {
    select(null);
    setLayers(initialLayers(manifest, [route.params.layer]));
    setHidden([]);
    setClip(uncut);
    setView(route.params.layer ? 'right' : 'orbit');
    setResetKey(k => k + 1);
    setPanel('layers');
    setFilter('');
    setQuery('');
    if (route.focus.length) go(manifest.id, 'explore');
  }
  function fail(system, url) {
    setFailure({ system, url });
    setIsolate(false);
    if (!selectedId) setPanel('list');
  }
  function retryModel() {
    if (failure?.url) clearModel(failure.url);
    setLoaded({});
    setFailure(null);
    setRetry(n => n + 1);
  }
  function changeLayers(next) {
    if (failure?.url) retryModel();
    setLayers(next);
    setFocus([]);
    setHidden([]);
  }
  function toggleIsolation() {
    setClip(uncut);
    setIsolate(v => !v);
  }
  function hidePart() {
    setHidden(prev => [...new Set([...prev, ...(mesh ? [mesh] : parts)])]);
    select(null);
  }
  const hasModel = models.some(l => layers[l.system].visible);
  const canHide = inventory && [...inventory.keys()].some(n => !hidden.includes(n) && !(mesh ? mesh === n : parts.includes(n)));
  const status = failure ? 'unavailable' : exact ? 'mapped' : selected?.geometry?.length ? 'estimate' : 'text';
  const needsHelp = failure || !hasModel;
  const studio = !settings.scenery || isolate;
  const dark = studio && (segmented || settings.theme === 'dark' || isolate);

  return (
    <div className="explore">
      <section className={['viewer-wrap', studio && 'studio', dark && 'night'].filter(Boolean).join(' ')} aria-label={t('nav.explore')}>
        <ViewerBoundary key={retry} onFail={() => fail()}>
          <AnatomyViewer key={settings.quality} pack={pack} layers={layers} active={active} mesh={mesh} hidden={hidden}
            isolate={isolate} clip={clip} settings={settings} onSelect={select} onBrowse={browse}
            report={report} onFail={fail} resetKey={resetKey} view={view} t={t} />
        </ViewerBoundary>
        <div className="viewer-toolbar" role="group" aria-label={t('viewer.controls')}>
          <select value={view} aria-label={t('viewer.view')} onChange={e => setView(e.target.value)}>
            {['orbit', 'right', 'left', 'front'].map(v => <option key={v} value={v}>{t('view.' + v)}</option>)}
          </select>
          <button onClick={() => setClip(c => ({ ...c, enabled: !c.enabled }))} disabled={isolate} aria-pressed={clip.enabled}>{t('viewer.clip')}</button>
          <button onClick={reset}>{t('viewer.reset')}</button>
        </div>
        {clip.enabled && (
          <div className="clip-controls">
            <label>{t('viewer.axis')}{' '}
              <select value={clip.axis} onChange={e => setClip({ enabled: true, axis: e.target.value, value: e.target.value === 'y' ? 0.5 : 0 })}>
                {['z','x','y'].map(a => <option value={a} key={a}>{t('viewer.axis.' + a)}</option>)}
              </select>
            </label>
            <input type="range" min={clip.axis === 'y' ? 0 : -1.1} max={clip.axis === 'y' ? 1 : 1.1}
              step="0.005" value={clip.value} onChange={e => setClip(c => ({ ...c, value: +e.target.value }))} aria-label={t('viewer.cut')} />
          </div>
        )}
        {needsHelp ? (
          <div className="viewer-error" role="status">
            <p>{t(failure ? 'viewer.failed' : 'viewer.empty')}</p>
            <button className="btn-small" onClick={failure ? retryModel : reset}>{t(failure ? 'retry' : 'viewer.reset')}</button>
            <button className="chip" onClick={() => browse()}>{t('list.title')}</button>
          </div>
        ) : (
          <div className="viewer-foot">
            {!!hidden.length && <button className="chip" onClick={() => setHidden([])}>{t('viewer.restore', { n: hidden.length })}</button>}
            {!!focus.length && <div className="focus-chips">{focus.map(id =>
              <button key={id} className="chip" onClick={() => select(id)}>{byId.get(id).name}</button>)}</div>}
            <p className="viewer-hint">{mesh ? meshLabel(mesh, t) : t('viewer.hint')}</p>
          </div>
        )}
      </section>
      <aside className="side" ref={side}>
        {selected ? (
          <InfoCard s={selected} system={manifest.systems.find(x => x.id === selected.system)} onClose={() => select(null)}>
            <p className="mapping-note">{t('selection.' + status)}</p>
            {exact && <>
              {parts.length > 1 && <div className="part-buttons">
                {[null, ...parts].map(name => <button key={name || 'all'} className="chip" aria-pressed={mesh === name}
                  onClick={() => {
                    setHidden(prev => prev.filter(n => name ? n !== name : !parts.includes(n)));
                    setMesh(name);
                  }}>{name ? meshLabel(name, t) : t('viewer.both')}</button>)}
              </div>}
              <div className="row gap">
                <button className="btn-small" onClick={toggleIsolation} aria-pressed={isolate}>{t(isolate ? 'viewer.showAll' : 'viewer.isolate')}</button>
                {canHide && <button className="chip" onClick={hidePart}>{t('viewer.hide')}</button>}
              </div>
            </>}
          </InfoCard>
        ) : (
          <>
            <div className="atlas-head"><div><h2>{manifest.name}</h2><p className="latin">{manifest.species}</p></div>
              <span className="tag warn">{t('review.short')}</span>
            </div>
            <div className="seg" role="group" aria-label={t('viewer.controls')}>
              <button aria-pressed={panel === 'layers'} onClick={() => setPanel('layers')}>{t('layers.title')}</button>
              <button aria-pressed={panel === 'list'} onClick={() => browse()}>{t('list.title')}</button>
            </div>
            {panel === 'layers' ? <LayerPanel systems={manifest.systems} layers={layers} setLayers={changeLayers} onBrowse={browse} />
              : <StructureList structures={structures} systems={manifest.systems} onSelect={select} filter={filter}
                  setFilter={setFilter} query={query} setQuery={setQuery} />}
          </>
        )}
      </aside>
    </div>
  );
}
