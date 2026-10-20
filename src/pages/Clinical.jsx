import React, { useState } from 'react';
import { useApp, go } from '../App.jsx';

const SECTIONS = [
  ['vitals', 'Vital signs'], ['labs', 'Blood values'], ['bcs', 'Body condition'], ['vaccination', 'Vaccination'],
  ['parasites', 'Parasite control'], ['diseases', 'Diseases'], ['toxins', 'Toxins'], ['repro', 'Reproduction & nutrition'], ['sources', 'Sources'],
];

function KV({ rows }) {
  if (!rows?.length) return null;
  return <dl className="kv">{rows.map((r, i) => <div key={i}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl>;
}

export default function Clinical() {
  const { pack } = useApp();
  const c = pack.clinical;
  const [sec, setSec] = useState('vitals');
  const [q, setQ] = useState('');
  const [openD, setOpenD] = useState(null);
  const pid = pack.manifest.id;
  if (!c)
    return (
      <div className="page narrow">
        <h1>Clinical reference</h1>
        <p className="muted">Clinical reference data for the {pack.manifest.name.toLowerCase()} is being prepared.</p>
      </div>
    );
  const src = Object.fromEntries((c.sources || []).map((s) => [s.id, s]));
  const diseases = (c.diseases || []).filter((d) => !q || `${d.name} ${d.cause} ${(d.clinicalSigns || []).join(' ')}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="page">
      <p className="eyebrow">{pack.manifest.emoji} {pack.manifest.name}</p>
      <h1>Clinical reference</h1>
      <p className="lead">Normal values, schedules and disease profiles for owners, farmers and students. Reference ranges vary between laboratories, breeds and ages — always interpret results with a veterinarian.</p>
      <div className="seg tabs-seg wrap" role="tablist">
        {SECTIONS.map(([k, l]) => <button key={k} role="tab" aria-selected={sec === k} onClick={() => setSec(k)}>{l}</button>)}
      </div>

      {sec === 'vitals' && (
        <div className="card table-wrap">
          <table className="data-table">
            <thead><tr><th>Measure</th><th>Adult</th><th>Young</th><th>How to measure</th></tr></thead>
            <tbody>{(c.vitals || []).map((v) => <tr key={v.id}><td><b>{v.label}</b>{v.notes && <div className="small muted">{v.notes}</div>}</td><td>{v.adult?.join('–')} {v.unit}</td><td>{v.young ? `${v.young.join('–')} ${v.unit}` : '—'}</td><td className="small">{v.howTo}</td></tr>)}</tbody>
          </table>
        </div>
      )}

      {sec === 'labs' && (
        <div className="two-col">
          {[['Haematology', c.haematology], ['Biochemistry', c.biochemistry]].map(([title, rows]) => (
            <div className="card table-wrap" key={title}>
              <h3>{title}</h3>
              <table className="data-table">
                <thead><tr><th>Analyte</th><th>Range</th><th>Unit</th></tr></thead>
                <tbody>{(rows || []).map((r, i) => <tr key={i}><td>{r.analyte}{r.notes && <div className="small muted">{r.notes}</div>}</td><td>{r.range?.join('–')}</td><td>{r.unit}</td></tr>)}</tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {sec === 'bcs' && c.bodyCondition && (
        <div className="card">
          <h3>Body condition score ({c.bodyCondition.scale}){c.bodyCondition.ideal ? ` — ideal ${c.bodyCondition.ideal.join('–')}` : ''}</h3>
          <ol className="bcs-list">
            {(c.bodyCondition.levels || []).map((l) => (
              <li key={l.score} className={c.bodyCondition.ideal && l.score >= c.bodyCondition.ideal[0] && l.score <= c.bodyCondition.ideal[1] ? 'ideal' : ''}>
                <span className="bcs-score">{l.score}</span><div><b>{l.label}</b><p className="small">{l.description}</p></div>
              </li>
            ))}
          </ol>
          {c.ageing?.length > 0 && <><h3>Age estimation</h3><KV rows={c.ageing} /></>}
        </div>
      )}

      {sec === 'vaccination' && (
        <div className="card">
          <p className="small muted">Schedules differ by country, product and disease risk. Confirm with a local veterinarian; in Nigeria some vaccines are supplied through state veterinary services.</p>
          <ul className="sched-list">{(c.vaccination || []).map((v, i) => <li key={i}><div className="row gap"><b>{v.disease}</b>{v.core && <span className="tag">core</span>}</div><p>{v.schedule}</p>{v.notes && <p className="small muted">{v.notes}</p>}</li>)}</ul>
        </div>
      )}

      {sec === 'parasites' && (
        <div className="card"><ul className="sched-list">{(c.parasiteControl || []).map((v, i) => <li key={i}><b>{v.parasite}</b><p>{v.schedule}</p>{v.notes && <p className="small muted">{v.notes}</p>}</li>)}</ul></div>
      )}

      {sec === 'diseases' && (
        <div>
          <input type="search" className="search" placeholder="Search diseases or signs…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="rem-list">
            {diseases.map((d) => {
              const isOpen = openD === d.id;
              return (
                <article key={d.id} className="rem">
                  <button className="rem-head" onClick={() => setOpenD(isOpen ? null : d.id)} aria-expanded={isOpen}>
                    <span className="row gap">
                      <span className={`urgency u-${d.urgency}`}>{d.urgency}</span>{d.name}
                      {d.zoonotic && <span className="tag warn" title="Can infect people">zoonotic</span>}
                      {d.notifiable && <span className="tag danger" title="Must be reported to veterinary authorities">notifiable</span>}
                    </span>
                    <span aria-hidden>{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && (
                    <div className="rem-body">
                      <p><b>Cause:</b> {d.cause}</p>
                      <div className="two-col">
                        <section className="info-sec"><h4>Clinical signs</h4><ul>{(d.clinicalSigns || []).map((x, i) => <li key={i}>{x}</li>)}</ul></section>
                        <section className="info-sec"><h4>Diagnosis</h4><ul>{(d.diagnosis || []).map((x, i) => <li key={i}>{x}</li>)}</ul></section>
                      </div>
                      <section className="info-sec"><h4>Treatment (overview)</h4><p>{d.treatmentOverview}</p></section>
                      <section className="info-sec care"><h4>Prevention</h4><ul>{(d.prevention || []).map((x, i) => <li key={i}>{x}</li>)}</ul></section>
                      {d.focus?.length > 0 && <button className="btn-small" onClick={() => go(pid, 'explore', { focus: d.focus })}>👁 Show affected areas in 3D</button>}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {sec === 'toxins' && (
        <div className="card table-wrap">
          <table className="data-table"><thead><tr><th>Toxin</th><th>Where found</th><th>Signs</th><th>Notes</th></tr></thead>
            <tbody>{(c.toxins || []).map((x, i) => <tr key={i}><td><b>{x.name}</b></td><td className="small">{x.source}</td><td className="small">{x.signs}</td><td className="small">{x.notes}</td></tr>)}</tbody>
          </table>
        </div>
      )}

      {sec === 'repro' && (
        <div className="two-col">
          <div className="card"><h3>Reproduction</h3><KV rows={c.reproduction} /></div>
          <div className="card"><h3>Nutrition</h3><KV rows={c.nutrition} /></div>
        </div>
      )}

      {sec === 'sources' && (
        <div className="card">
          <ol className="sources">{(c.sources || []).map((s) => <li key={s.id} id={`src-${s.id}`}>{s.citation} {s.url && <a href={s.url} target="_blank" rel="noreferrer">link</a>}</li>)}</ol>
          <p className="small muted">All clinical content is a draft awaiting review by a licensed veterinarian.</p>
        </div>
      )}
      {Object.keys(src).length > 0 && sec !== 'sources' && <p className="small muted cite-line">Sources: {Object.values(src).slice(0, 4).map((s) => s.citation.split(',')[0]).join(' · ')}{Object.keys(src).length > 4 ? ' …' : ''}</p>}
    </div>
  );
}
