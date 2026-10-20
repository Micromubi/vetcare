import React from 'react';
import { useApp } from '../App.jsx';

// Attribution for every Creative Commons 3D model used (required by CC BY / CC BY-SA).
export default function Credits() {
  const { manifests } = useApp();
  return (
    <div className="page narrow">
      <p className="eyebrow">Open licences</p>
      <h1>3D model credits</h1>
      <p className="lead">The realistic 3D models in this demo are free models shared under Creative Commons licences. They were re-oriented, scaled, cleaned (stands removed), simplified and compressed for mobile. Thank you to the creators.</p>
      {manifests.map((m) => (
        <section key={m.id} className="card credit-card">
          <h3>{m.emoji} {m.name}</h3>
          {(m.credits || []).length === 0 ? <p className="muted small">Procedural placeholder geometry (original work).</p> : (
            <ul>
              {m.credits.map((c, i) => (
                <li key={i}>
                  <b>{c.usedFor}:</b> “<a href={c.url} target="_blank" rel="noreferrer">{c.title}</a>” by{' '}
                  {c.authorUrl ? <a href={c.authorUrl} target="_blank" rel="noreferrer">{c.author}</a> : c.author}, licensed{' '}
                  {c.licenseUrl ? <a href={c.licenseUrl} target="_blank" rel="noreferrer">{c.license}</a> : c.license}. <span className="muted small">{c.changes}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <p className="small muted">Models are for demonstration; anatomical accuracy has not been verified by a veterinary anatomist. CC BY-SA models (cow skeleton) require derivatives of that model to be shared under the same licence.</p>
    </div>
  );
}
