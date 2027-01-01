import React, { useEffect, useMemo, useState } from 'react';
import { useApp, go, goPage } from '../App.jsx';
import { useTracker, saveAnimal, deleteAnimal, addLog, deleteLog, addEvent, deleteEvent, exportJSON, importJSON, photoToDataUrl, today } from '../core/tracker.js';
import { analyze, metricsFor, growthBand, ageInDays, ageLabel, daysBetween, METRICS } from '../core/analysis.js';
import { addDays } from '../core/dates.js';
import LineChart from '../components/LineChart.jsx';

const STATUS = {
  ok: { label: 'No recorded alerts', cls: 'st-ok', icon: '✓' },
  monitor: { label: 'Keep an eye on', cls: 'st-monitor', icon: '•' },
  soon: { label: 'See a vet soon', cls: 'st-soon', icon: '!' },
  emergency: { label: 'Emergency — go now', cls: 'st-emergency', icon: '‼' },
};
const EVENT_TYPES = { vaccination: '💉 Vaccination', deworming: '🪱 Deworming', 'vet-visit': '🩺 Vet visit', treatment: '💊 Treatment', illness: '🤒 Illness / injury', test: '🧪 Test / lab result', breeding: '🍼 Breeding / birth', other: '📝 Other' };

// Loads the species pack (breeds + clinical) for every tracked species.
function useSpeciesData(species) {
  const { getPack, requestPack } = useApp();
  useEffect(() => {
    species.forEach((s) => requestPack(s));
  }, [species.join(), requestPack]); // eslint-disable-line react-hooks/exhaustive-deps
  return (id) => getPack(id);
}

function Avatar({ animal, manifest, size = 56 }) {
  return animal.photo ? (
    <img className="avatar" src={animal.photo} alt="" width={size} height={size} />
  ) : (
    <span className="avatar emoji" style={{ width: size, height: size, fontSize: size * 0.5 }} aria-hidden>{manifest?.emoji || '🐾'}</span>
  );
}

function StatusPill({ status }) {
  const s = STATUS[status] || STATUS.ok;
  return <span className={`status-pill ${s.cls}`}><b aria-hidden>{s.icon}</b> {s.label}</span>;
}

export default function Animals() {
  const { route } = useApp();
  if (route.sub === 'new') return <AnimalForm />;
  if (route.sub) return <AnimalDetail id={route.sub} />;
  return <AnimalList />;
}

function AnimalList() {
  const { manifests, t } = useApp();
  const tr = useTracker();
  const pack = useSpeciesData([...new Set(tr.animals.map((a) => a.species))]);
  const [msg, setMsg] = useState('');
  const byId = Object.fromEntries((manifests || []).map((m) => [m.id, m]));

  const onImport = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const n = importJSON(await f.text(), manifests.map(m => m.id));
      setMsg(t('backup.added', { n }));
    } catch (err) {
      setMsg('That file could not be read as a VetCare 3D backup.');
    }
    e.target.value = '';
  };
  const onExport = () => {
    const blob = new Blob([exportJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vetcare3d-backup-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Health tracker</p>
          <h1>My animals</h1>
          <p className="lead">Record weight, body condition and daily signs. VetCare 3D compares each animal with its breed's normal growth and its species' reference ranges, and tells you when something needs attention.</p>
        </div>
        <button className="btn" onClick={() => goPage('animals', 'new')}>＋ Add an animal</button>
      </div>

      <p className="privacy-note">🔒 Stored only on this device — no account, nothing uploaded. Use <b>Back up</b> to save a copy or move to another phone.</p>

      {tr.animals.length === 0 ? (
        <div className="empty-state">
          <div className="empty-art" aria-hidden>🐕 🐄 🐔 🦜</div>
          <h2>Start tracking your first animal</h2>
          <p className="muted">Pets, a single cow or a whole flock — add a profile, then check in weekly.</p>
          <button className="btn" onClick={() => goPage('animals', 'new')}>＋ Add an animal</button>
        </div>
      ) : (
        <div className="animal-grid">
          {tr.animals.map((a) => {
            const p = pack(a.species);
            const breed = p?.breeds?.find((b) => b.id === a.breedId);
            const r = analyze({ animal: a, logs: tr.logs, events: tr.events, clinical: p?.clinical, breed });
            const dueIn = r.next ? daysBetween(today(), r.next.date) : null;
            return (
              <button key={a.id} className="animal-card" onClick={() => goPage('animals', a.id)}>
                <div className="row gap">
                  <Avatar animal={a} manifest={byId[a.species]} />
                  <div className="grow">
                    <h3>{a.name}</h3>
                    <p className="muted small">{breed?.name || byId[a.species]?.name} · {r.age}{a.sex !== 'unknown' ? ` · ${a.sex}` : ''}</p>
                  </div>
                </div>
                <StatusPill status={r.status} />
                {r.alerts[0] && <p className="small alert-line">{r.alerts[0].message}</p>}
                <p className="small muted">
                  {r.lastWeight ? `Last weight ${r.lastWeight.v} kg · ` : ''}
                  {dueIn == null ? '' : dueIn <= 0 ? 'Check-in due today' : `Next check-in in ${dueIn} day${dueIn === 1 ? '' : 's'}`}
                </p>
              </button>
            );
          })}
        </div>
      )}

      <div className="row gap tool-row">
        <button className="btn-ghost" onClick={onExport} disabled={!tr.animals.length}>⬇ Back up (JSON)</button>
        <label className="btn-ghost">⬆ Restore backup<input type="file" accept="application/json,.json" onChange={onImport} hidden /></label>
        {msg && <span className="small muted">{msg}</span>}
      </div>
    </div>
  );
}

function AnimalForm({ existing, onDone }) {
  const { manifests, route } = useApp();
  const [a, setA] = useState(
    existing || { name: '', species: route.params?.species || manifests[0].id, breedId: route.params?.breed || '', sex: 'unknown', neutered: false, birthDate: '', birthEstimated: false, idTag: '', notes: '', photo: null }
  );
  const pack = useSpeciesData([a.species]);
  const p = pack(a.species);
  const [ageMode, setAgeMode] = useState('date');
  const [approx, setApprox] = useState({ n: '', unit: 'months' });
  const set = (k, v) => setA((x) => ({ ...x, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    let birthDate = a.birthDate || null, birthEstimated = a.birthEstimated;
    if (ageMode === 'approx' && approx.n) {
      const days = +approx.n * { weeks: 7, months: 30.4, years: 365.25 }[approx.unit];
      birthDate = addDays(today(), -days);
      birthEstimated = true;
    }
    const saved = saveAnimal({ ...a, name: a.name.trim(), breedId: a.breedId || null, birthDate, birthEstimated });
    if (onDone) onDone();
    else goPage('animals', saved.id);
  };

  return (
    <div className="page narrow">
      {!existing && <a className="back" href="#/animals">← My animals</a>}
      <h1>{existing ? 'Edit profile' : 'Add an animal'}</h1>
      <form className="form-card" onSubmit={submit}>
        <div className="photo-row">
          <Avatar animal={a} manifest={manifests?.find((m) => m.id === a.species)} size={84} />
          <label className="btn-ghost">📷 {a.photo ? 'Change photo' : 'Add photo'}
            <input type="file" accept="image/*" hidden onChange={async (e) => e.target.files?.[0] && set('photo', await photoToDataUrl(e.target.files[0]))} />
          </label>
          {a.photo && <button type="button" className="link-btn" onClick={() => set('photo', null)}>Remove</button>}
        </div>
        <label>Name<input required pattern=".*\S.*" value={a.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Bingo, Cow 14, Layer flock A" /></label>
        <div className="two">
          <label>Species
            <select value={a.species} onChange={(e) => setA((x) => ({ ...x, species: e.target.value, breedId: '' }))}>
              {(manifests || []).map((m) => <option key={m.id} value={m.id}>{m.emoji} {m.name}</option>)}
            </select>
          </label>
          <label>Breed / type
            <select value={a.breedId} onChange={(e) => set('breedId', e.target.value)}>
              <option value="">Mixed / unknown</option>
              {(p?.breeds || []).map((b) => <option key={b.id} value={b.id}>{b.name}{b.localRelevance ? ' ★' : ''}</option>)}
            </select>
          </label>
        </div>
        {!p?.breeds && <p className="small muted">Breed list for this species is loading or not yet available — you can add it later.</p>}
        <div className="two">
          <label>Sex
            <select value={a.sex} onChange={(e) => set('sex', e.target.value)}>
              <option value="unknown">Unknown</option><option value="female">Female</option><option value="male">Male</option>
            </select>
          </label>
          <label className="row gap check"><input type="checkbox" checked={a.neutered} onChange={(e) => set('neutered', e.target.checked)} /> Neutered / spayed / castrated</label>
        </div>
        <fieldset>
          <legend>Age</legend>
          <div className="seg small-seg">
            <button type="button" aria-selected={ageMode === 'date'} onClick={() => setAgeMode('date')}>Birth / hatch date</button>
            <button type="button" aria-selected={ageMode === 'approx'} onClick={() => setAgeMode('approx')}>Approximate age</button>
          </div>
          {ageMode === 'date' ? (
            <input type="date" value={a.birthDate || ''} max={today()} onChange={(e) => set('birthDate', e.target.value)} />
          ) : (
            <div className="two">
              <input type="number" min="0" step="0.5" value={approx.n} onChange={(e) => setApprox((x) => ({ ...x, n: e.target.value }))} placeholder="e.g. 8" />
              <select value={approx.unit} onChange={(e) => setApprox((x) => ({ ...x, unit: e.target.value }))}><option>weeks</option><option>months</option><option>years</option></select>
            </div>
          )}
        </fieldset>
        <label>Ear tag / microchip / ring number (optional)<input value={a.idTag} onChange={(e) => set('idTag', e.target.value)} /></label>
        <label>Notes (optional)<textarea rows="3" value={a.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Diet, known conditions, purpose (layer, dairy, pet…)" /></label>
        <div className="row gap">
          <button className="btn" type="submit">{existing ? 'Save changes' : 'Create profile'}</button>
          {existing && <button type="button" className="btn-ghost" onClick={onDone}>Cancel</button>}
        </div>
      </form>
    </div>
  );
}

function AnimalDetail({ id }) {
  const { manifests, route, t } = useApp();
  const tr = useTracker();
  const animal = tr.animals.find((a) => a.id === id);
  const pack = useSpeciesData(animal ? [animal.species] : []);
  const [tab, setTab] = useState(route.params?.tab || 'overview');
  const [editing, setEditing] = useState(false);
  if (!animal) return <div className="page narrow"><a className="back" href="#/animals">← My animals</a><p>This animal was not found on this device.</p></div>;
  if (editing) return <AnimalForm existing={animal} onDone={() => setEditing(false)} />;

  const p = pack(animal.species);
  const m = manifests.find((x) => x.id === animal.species);
  const breed = p?.breeds?.find((b) => b.id === animal.breedId);
  const r = analyze({ animal, logs: tr.logs, events: tr.events, clinical: p?.clinical, breed });
  const logs = tr.logs.filter((l) => l.animalId === id).sort((a, b) => (a.date < b.date ? 1 : -1));
  const events = tr.events.filter((e) => e.animalId === id).sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <div className="page">
      <a className="back" href="#/animals">← My animals</a>
      <header className="animal-head">
        <Avatar animal={animal} manifest={m} size={92} />
        <div className="grow">
          <h1>{animal.name}</h1>
          <p className="muted">{m?.emoji} {breed?.name || 'Mixed / unknown breed'} · {m?.name} · {r.age}{animal.birthEstimated ? ' (estimated)' : ''}{animal.sex !== 'unknown' ? ` · ${animal.sex}${animal.neutered ? ' (neutered)' : ''}` : ''}{animal.idTag ? ` · ID ${animal.idTag}` : ''}</p>
          <StatusPill status={r.status} />
        </div>
        <div className="head-actions">
          <button className="btn" onClick={() => setTab('checkin')}>＋ Check-in</button>
          <button className="btn-ghost" onClick={() => go(animal.species, 'explore')}>👁 3D anatomy</button>
          <button className="btn-ghost" onClick={() => setEditing(true)}>✎ Edit</button>
        </div>
      </header>

      <div className="seg tabs-seg" role="tablist">
        {[['overview', 'Overview'], ['checkin', 'Check-in'], ['records', 'Health records'], ['history', 'History']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'overview' && <Overview animal={animal} r={r} logs={logs} breed={breed} clinical={p?.clinical} manifest={m} goCheckin={() => setTab('checkin')} />}
      {tab === 'checkin' && <CheckIn animal={animal} clinical={p?.clinical} onSaved={() => setTab('overview')} />}
      {tab === 'records' && <Records animal={animal} events={events} clinical={p?.clinical} due={r.due} />}
      {tab === 'history' && <History logs={logs} />}

      <div className="danger-zone">
        <button className="link-btn danger-link" onClick={() => { if (window.confirm(`Delete ${animal.name} and all of its records from this device?`)) { deleteAnimal(animal.id); goPage('animals'); } }}>Delete this animal</button>
      </div>
    </div>
  );
}

function Overview({ animal, r, logs, breed, clinical, manifest, goCheckin }) {
  const w = logs.filter((l) => l.metrics.weight != null).map((l) => ({ age: ageInDays(animal, l.date), date: l.date, v: l.metrics.weight }));
  const { t } = useApp();
  const useAge = animal.birthDate && w.every((p) => p.age != null);
  const toX = (p) => (useAge ? p.age / 7 : daysBetween(w[w.length - 1]?.date || today(), p.date) / 7);
  const points = w.map((p) => ({ x: +toX(p).toFixed(2), y: p.v, label: `${p.date}: ${p.v} kg` }));
  let band = [];
  if (breed && useAge && points.length) {
    const xMin = Math.max(0, Math.min(...points.map((p) => p.x)) - 4), xMax = Math.max(...points.map((p) => p.x)) + 8;
    for (let x = xMin; x <= xMax; x += (xMax - xMin) / 24) {
      const b = growthBand(breed, x * 7, animal.sex);
      if (b) band.push({ x, min: b.min, max: b.max });
    }
  }
  const other = ['bcs', 'temperature', 'eggs', 'milk', 'feedIntake', 'respRate'].filter((k) => logs.some((l) => l.metrics[k] != null));
  return (
    <div className="overview">
      <section className="ov-main">
        <div className="card">
          <div className="row between"><h3>Weight & growth</h3>{breed && <span className="small muted">Shaded = typical {breed.name} range</span>}</div>
          {points.length ? (
            <LineChart points={points} band={band} xLabel={useAge ? 'age (weeks)' : 'weeks (0 = latest)'} yLabel="kg" xFormat={(v) => Math.round(v)} />
          ) : (
            <div className="chart-empty"><p className="muted">No weights yet.</p><button className="btn-small" onClick={goCheckin}>Log first weight</button></div>
          )}
          {!animal.birthDate && points.length > 0 && <p className="small muted">Add a birth date or approximate age to compare with the breed's growth curve.</p>}
        </div>
        {other.map((k) => {
          const s = logs.filter((l) => l.metrics[k] != null).reverse();
          const last = s[s.length - 1].date;
          if (s.length < 2)
            return (
              <div className="card metric-single" key={k}>
                <h3>{METRICS[k].label}</h3>
                <p><b className="big-num">{s[0].metrics[k]}</b> {METRICS[k].unit} <span className="muted small">on {s[0].date}</span></p>
              </div>
            );
          return (
            <div className="card" key={k}>
              <h3>{METRICS[k].label}</h3>
              <LineChart height={160} points={s.map((l) => ({ x: daysBetween(last, l.date), y: l.metrics[k], label: `${l.date}: ${l.metrics[k]}` }))} xLabel="days (0 = latest)" yLabel={METRICS[k].unit || 'score'} xFormat={(v) => Math.round(v)} color="var(--info)" />
            </div>
          );
        })}
      </section>
      <aside className="ov-side">
        <div className="card">
          <h3>Analysis</h3>
          {!clinical && <p className="small muted">{t('tracker.noRanges')}</p>}
          {r.alerts.length === 0 ? <p className="muted">{t(r.logCount ? 'tracker.noAlerts' : 'tracker.noData')}</p> : (
            <ul className="alert-list">
              {r.alerts.map((a, i) => (
                <li key={i} className={`al al-${a.urgency}`}>
                  <b>{STATUS[a.urgency]?.label}</b>
                  <p>{a.message}</p>
                  {a.detail && <p className="small muted">{a.detail}</p>}
                </li>
              ))}
            </ul>
          )}
          {r.insights.length > 0 && <><h4>Insights</h4><ul className="insights">{r.insights.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
          {r.next && <p className="small muted">Next suggested check-in: <b>{r.next.date <= today() ? "today" : r.next.date}</b> ({r.next.metric})</p>}
          <p className="small muted">Decision support only — not a diagnosis. Reference ranges vary between laboratories and breeds.</p>
        </div>
        {r.due.length > 0 && (
          <div className="card">
            <h3>Coming up</h3>
            <ul className="due-list">{r.due.map((e) => <li key={e.id}><b>{e.title}</b> — {e.inDays < 0 ? `overdue by ${-e.inDays} d` : e.inDays === 0 ? 'today' : `in ${e.inDays} d`} <span className="muted small">({e.nextDue})</span></li>)}</ul>
          </div>
        )}
        {breed && (
          <div className="card">
            <h3>{breed.name}</h3>
            <p className="small">{breed.appearance}</p>
            {breed.healthPredispositions?.length > 0 && <><h4>Watch for</h4><ul className="small">{breed.healthPredispositions.slice(0, 5).map((x, i) => <li key={i}>{x}</li>)}</ul></>}
            <button className="link-btn" onClick={() => go(animal.species, 'breeds', { params: { b: breed.id } })}>Full breed profile →</button>
          </div>
        )}
        {clinical?.vitals?.length > 0 && (
          <div className="card">
            <h3>Normal values ({manifest?.name})</h3>
            <table className="mini-table"><tbody>{clinical.vitals.slice(0, 5).map((v) => <tr key={v.id}><td>{v.label}</td><td>{v.adult?.join('–')} {v.unit}</td></tr>)}</tbody></table>
            <button className="link-btn" onClick={() => go(animal.species, 'clinical')}>Clinical reference →</button>
          </div>
        )}
      </aside>
    </div>
  );
}

function CheckIn({ animal, clinical, onSaved }) {
  const metrics = metricsFor(clinical, animal.species);
  const [date, setDate] = useState(today());
  const [vals, setVals] = useState({});
  const [note, setNote] = useState('');
  const [invalid, setInvalid] = useState(false);
  const { t } = useApp();
  const save = (e) => {
    e.preventDefault();
    if (addLog({ animalId: animal.id, date, metrics: vals, note: note.trim() })) onSaved();
    else setInvalid(true);
  };
  const bcs = clinical?.bodyCondition;
  return (
    <form className="form-card checkin" onSubmit={save}>
      <div className="row between"><h3>Check-in</h3><input type="date" required value={date} max={today()} onChange={(e) => setDate(e.target.value)} aria-label="Date" /></div>
      <p className="small muted">Fill in what you can — even one value helps. Weigh at the same time of day, before feeding.</p>
      {invalid && <p role="alert">{t('tracker.empty')}</p>}
      <div className="metric-grid">
        {metrics.map((m) => (
          <label key={m.id} className="metric">
            <span>{m.label}{m.unit ? <em> ({m.unit})</em> : ''}</span>
            {m.kind === 'scale' ? (
              <div className="scale-row">
                {m.options.map((o, i) => (
                  <button type="button" key={o} className={`scale-btn ${vals[m.id] === i ? 'on' : ''}`} onClick={() => setVals((v) => ({ ...v, [m.id]: v[m.id] === i ? undefined : i }))}>{o}</button>
                ))}
              </div>
            ) : m.id === 'bcs' && bcs?.levels?.length ? (
              <select value={vals.bcs ?? ''} onChange={(e) => setVals((v) => ({ ...v, bcs: e.target.value === '' ? undefined : +e.target.value }))}>
                <option value="">—</option>
                {bcs.levels.map((l) => <option key={l.score} value={l.score}>{l.score} — {l.label}</option>)}
              </select>
            ) : (
              <input type="number" inputMode="decimal" step={m.step || 'any'} min="0" value={vals[m.id] ?? ''} onChange={(e) => setVals((v) => ({ ...v, [m.id]: e.target.value }))} />
            )}
            {m.help && <small className="muted">{m.help}</small>}
          </label>
        ))}
      </div>
      <label>Notes<textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything unusual? Coughing, limping, new food…" /></label>
      <button className="btn" type="submit">Save check-in</button>
    </form>
  );
}

function Records({ animal, events, clinical, due }) {
  const [ev, setEv] = useState({ type: 'vaccination', title: '', date: today(), nextDue: '', notes: '' });
  const set = (k, v) => setEv((x) => ({ ...x, [k]: v }));
  const suggestions = ev.type === 'vaccination' ? (clinical?.vaccination || []).map((v) => v.disease) : ev.type === 'deworming' ? (clinical?.parasiteControl || []).map((v) => v.parasite) : [];
  const submit = (e) => {
    e.preventDefault();
    addEvent({ ...ev, animalId: animal.id, title: ev.title.trim() || EVENT_TYPES[ev.type].replace(/^\S+\s/, ''), nextDue: ev.nextDue || null });
    setEv((x) => ({ ...x, title: '', notes: '', nextDue: '' }));
  };
  return (
    <div className="records">
      <form className="form-card" onSubmit={submit}>
        <h3>Add a health record</h3>
        <div className="two">
          <label>Type<select value={ev.type} onChange={(e) => set('type', e.target.value)}>{Object.entries(EVENT_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label>Date<input type="date" required value={ev.date} max={today()} onChange={(e) => set('date', e.target.value)} /></label>
        </div>
        <label>What<input list="ev-sugg" value={ev.title} onChange={(e) => set('title', e.target.value)} placeholder={ev.type === 'vaccination' ? 'e.g. Rabies, Newcastle disease, PPR' : 'Short title'} /></label>
        <datalist id="ev-sugg">{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
        <div className="two">
          <label>Next due (optional)<input type="date" value={ev.nextDue} min={ev.date} onChange={(e) => set('nextDue', e.target.value)} /></label>
          <label>Notes / vet / product<input value={ev.notes} onChange={(e) => set('notes', e.target.value)} /></label>
        </div>
        <button className="btn" type="submit">Add record</button>
      </form>
      <div className="card">
        <h3>Timeline</h3>
        {events.length === 0 ? <p className="muted">No records yet.</p> : (
          <ol className="timeline">
            {events.map((e) => (
              <li key={e.id}>
                <span className="tl-date">{e.date}</span>
                <div className="grow"><b>{EVENT_TYPES[e.type]?.split(' ')[0]} {e.title}</b>{e.notes && <p className="small muted">{e.notes}</p>}{e.nextDue && <p className="small">Next due: {e.nextDue}{due.some((d) => d.id === e.id) ? ' ⏰' : ''}</p>}</div>
                <button className="icon-btn sm" aria-label="Delete record" onClick={() => deleteEvent(e.id)}>✕</button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function History({ logs }) {
  const cols = [...new Set(logs.flatMap((l) => Object.keys(l.metrics)))];
  if (!logs.length) return <div className="card"><p className="muted">No check-ins yet.</p></div>;
  return (
    <div className="card table-wrap">
      <table className="data-table">
        <thead><tr><th>Date</th>{cols.map((c) => <th key={c}>{METRICS[c]?.label || c}</th>)}<th>Note</th><th /></tr></thead>
        <tbody>
          {logs.map((l) => (
            <tr key={l.id}>
              <td>{l.date}</td>
              {cols.map((c) => <td key={c}>{l.metrics[c] == null ? '' : METRICS[c]?.kind === 'scale' ? METRICS[c].options[l.metrics[c]] : l.metrics[c]}</td>)}
              <td className="small">{l.note}</td>
              <td><button className="icon-btn sm" aria-label="Delete entry" onClick={() => deleteLog(l.id)}>✕</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
