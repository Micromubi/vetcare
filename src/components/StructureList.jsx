import React, { useState } from 'react';
import { useApp } from '../App.jsx';

// Text alternative to the 3D view: every structure, grouped by system, keyboard accessible.
export default function StructureList({ structures, systems, onSelect }) {
  const { t } = useApp();
  const [q, setQ] = useState('');
  const ql = q.trim().toLowerCase();
  const match = (s) => !ql || s.name.toLowerCase().includes(ql) || (s.latin || '').toLowerCase().includes(ql) || s.commonConditions.some((c) => c.toLowerCase().includes(ql));
  return (
    <div className="panel">
      <input className="search" type="search" placeholder={t('list.search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('list.search')} />
      {[...systems].sort((a, b) => a.order - b.order).map((sys) => {
        const items = structures.filter((s) => s.system === sys.id && match(s));
        if (!items.length) return null;
        return (
          <div key={sys.id} className="struct-group">
            <h4><span className="swatch" style={{ background: sys.color }} aria-hidden /> {sys.name}</h4>
            <ul>
              {items.map((s) => (
                <li key={s.id}><button className="link-btn" onClick={() => onSelect(s.id)}>{s.name}</button></li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
