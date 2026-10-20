import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../App.jsx';
import AnatomyViewer from '../viewer/AnatomyViewer.jsx';
import LayerPanel from '../components/LayerPanel.jsx';
import InfoCard from '../components/InfoCard.jsx';
import StructureList from '../components/StructureList.jsx';
import { markExplored, useSessionTracker } from '../core/progress.js';
import { track } from '../core/analytics.js';

export default function Explore() {
  const { pack, route, settings, t } = useApp();
  const { manifest } = pack;
  const byId = useMemo(() => Object.fromEntries(pack.structures.map((s) => [s.id, s])), [pack]);

  const [layers, setLayers] = useState(() =>
    Object.fromEntries(manifest.systems.map((s) => [s.id, { visible: s.defaultVisible, opacity: s.defaultOpacity }]))
  );
  const [selectedId, setSelectedId] = useState(null);
  const [focusIds, setFocusIds] = useState(route.focus.filter((id) => byId[id]));
  const [isolate, setIsolate] = useState(false);
  const [clip, setClip] = useState({ enabled: false, axis: 'z', value: 0 });
  const [resetKey, setResetKey] = useState(0);
  const [panel, setPanel] = useState('layers');
  const viewSession = useSessionTracker(manifest.id);

  // Deep-link focus (?focus=a,b): make sure the focused structures' layers are visible.
  useEffect(() => {
    const ids = route.focus.filter((id) => byId[id]);
    setFocusIds(ids);
    if (ids.length === 1) setSelectedId(ids[0]);
    if (ids.length) {
      setLayers((prev) => {
        const next = { ...prev };
        ids.forEach((id) => {
          const sys = byId[id].system;
          next[sys] = { ...next[sys], visible: true };
        });
        if (next.integumentary && !ids.some((id) => byId[id].system === 'integumentary')) next.integumentary = { ...next.integumentary, opacity: 0.12 };
        return next;
      });
    }
  }, [route.focus.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  const select = (id) => {
    setSelectedId(id);
    if (id) {
      markExplored(manifest.id, id);
      viewSession(id);
      track('structure_view', { packId: manifest.id, id });
    } else setIsolate(false);
  };

  const selected = selectedId ? byId[selectedId] : null;

  return (
    <div className="explore">
      <section className="viewer-wrap" aria-label="3D viewer">
        <AnatomyViewer
          pack={pack}
          layers={layers}
          selectedId={selectedId}
          focusIds={focusIds}
          isolate={isolate}
          clip={clip}
          quality={settings.quality}
          highlightKey={settings.highlight}
          onSelect={select}
          resetKey={resetKey}
          nameOf={(id) => byId[id]?.name || id}
          scenery={settings.scenery !== false}
          dark={settings.theme === 'dark'}
        />
        <div className="viewer-toolbar" role="toolbar" aria-label="Viewer controls">
          <button onClick={() => setIsolate((v) => !v)} disabled={!selectedId && !focusIds.length} aria-pressed={isolate}>
            {isolate ? t('viewer.showAll') : t('viewer.isolate')}
          </button>
          <button onClick={() => setClip((c) => ({ ...c, enabled: !c.enabled }))} aria-pressed={clip.enabled}>
            ✂ {t('viewer.clip')}
          </button>
          <button onClick={() => { setResetKey((k) => k + 1); setFocusIds([]); select(null); }}>⟲ {t('viewer.reset')}</button>
        </div>
        {clip.enabled && (
          <div className="clip-controls">
            <label>
              {t('viewer.axis')}{' '}
              <select value={clip.axis} onChange={(e) => setClip((c) => ({ ...c, axis: e.target.value, value: e.target.value === 'y' ? 0.5 : 0 }))}>
                <option value="z">Left / right (sagittal)</option>
                <option value="x">Head / tail (transverse)</option>
                <option value="y">Top / bottom (dorsal)</option>
              </select>
            </label>
            <input type="range" min={clip.axis === 'y' ? 0 : -1.1} max={clip.axis === 'y' ? 1 : 1.1} step="0.005" value={clip.value} onChange={(e) => setClip((c) => ({ ...c, value: parseFloat(e.target.value) }))} aria-label="Cross-section position" />
          </div>
        )}
        <p className="viewer-hint">{t('viewer.hint')}</p>
        {focusIds.length > 1 && (
          <div className="focus-chips">
            {focusIds.map((id) => (
              <button key={id} className="chip" onClick={() => select(id)}>{byId[id].name}</button>
            ))}
          </div>
        )}
      </section>

      <aside className="side">
        {selected ? (
          <InfoCard s={selected} system={manifest.systems.find((x) => x.id === selected.system)} onClose={() => select(null)} onIsolate={() => setIsolate((v) => !v)} isolated={isolate} />
        ) : (
          <>
            <div className="seg" role="tablist">
              <button role="tab" aria-selected={panel === 'layers'} onClick={() => setPanel('layers')}>{t('layers.title')}</button>
              <button role="tab" aria-selected={panel === 'list'} onClick={() => setPanel('list')}>{t('list.title')}</button>
            </div>
            {panel === 'layers' ? (
              <LayerPanel systems={manifest.systems} layers={layers} setLayers={setLayers} structures={pack.structures} />
            ) : (
              <StructureList structures={pack.structures} systems={manifest.systems} onSelect={select} />
            )}
          </>
        )}
      </aside>
    </div>
  );
}
