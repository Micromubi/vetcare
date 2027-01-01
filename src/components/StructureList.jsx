import React from 'react';
import { useApp } from '../App.jsx';

export default function StructureList({ structures, systems, onSelect, filter, setFilter, query, setQuery }) {
  const { t } = useApp();
  const q = query.trim().toLowerCase();
  const results = structures.filter(s => (!filter || filter === s.system) &&
    [s.name, s.id, s.latin, ...s.commonConditions, ...(s.meshNames || [])].some(x => x?.toLowerCase().includes(q)));
  return (
    <div className="panel">
      <input className="search" type="search" placeholder={t('list.search')} value={query}
        onChange={e => setQuery(e.target.value)} aria-label={t('list.search')} />
      <select className="system-filter" value={filter} onChange={e => setFilter(e.target.value)} aria-label={t('list.systems')}>
        <option value="">{t('list.systems')}</option>
        {systems.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      {!results.length && <p role="status">{t('list.none')}</p>}
      {[...systems].sort((a,b) => a.order - b.order).map(sys => {
        const items = results.filter(s => s.system === sys.id);
        if (!items.length) return null;
        return <div key={sys.id} className="struct-group">
          <h4><span className="swatch" style={{ background: sys.color }} aria-hidden /> {sys.name}</h4>
          <ul>{items.map(s => (
            <li key={s.id}><button className="link-btn" onClick={() => onSelect(s.id)}>{s.name}</button></li>
          ))}</ul>
        </div>;
      })}
    </div>
  );
}
