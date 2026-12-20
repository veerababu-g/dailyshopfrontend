import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { today } from '../lib/format.js';
import { tr, currentLang } from '../lib/i18n.jsx';

const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((type, text) => {
    const id = Math.random();
    setItems((a) => [...a, { id, type, text: tr(text) }]);
    setTimeout(() => setItems((a) => a.filter((x) => x.id !== id)), 4500);
  }, []);
  const api = useMemo(() => ({ success: (t) => push('ok', t), error: (t) => push('err', t) }), [push]);
  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="fixed right-3 top-3 z-[60] flex w-80 max-w-[calc(100vw-1.5rem)] flex-col gap-2">
        {items.map((t) => (
          <div key={t.id} role="status" className={`rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${t.type === 'ok' ? 'bg-emerald-600' : 'bg-rose-600'}`}>{t.text}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const Page = ({ title, actions, children }) => (
  <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-xl font-bold text-ink">{tr(title)}</h1>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
    {children}
  </div>
);

export const Stat = ({ label, value, hint, tone }) => (
  <div className="card">
    <div className="text-xs font-semibold text-slate-500">{tr(label)}</div>
    <div className={`mt-1 text-2xl font-bold tabular-nums ${tone || 'text-ink'}`}>{value}</div>
    {hint && <div className="mt-0.5 text-xs text-slate-400">{tr(hint)}</div>}
  </div>
);

export const Field = ({ label, children }) => (<label className="block"><span className="label">{tr(label)}</span>{children}</label>);

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/50 p-3 sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-xl bg-white shadow-2xl`}>
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="font-bold text-ink">{tr(title)}</h2>
          <button onClick={onClose} className="rounded px-2 text-xl text-slate-400 hover:text-slate-700" aria-label="Close">×</button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

export function DataTable({ columns, rows, pageSize = 10, onRowClick, footer }) {
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(0);
  const val = (c, r) => (c.value ? c.value(r) : r[c.key]);
  const sorted = useMemo(() => {
    if (!sort) return rows || [];
    const c = columns.find((x) => x.key === sort.key);
    return [...(rows || [])].sort((a, b) => {
      const x = val(c, a), y = val(c, b);
      const d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true });
      return sort.dir === 'asc' ? d : -d;
    });
  }, [rows, sort]);
  useEffect(() => setPage(0), [rows]);
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const view = sorted.slice(page * pageSize, (page + 1) * pageSize);
  const right = (c) => (c.align === 'right' ? 'text-right tabular-nums' : 'text-left');
  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>{columns.map((c) => (
              <th key={c.key} className={`whitespace-nowrap px-3 py-2 font-semibold ${right(c)} ${c.sortable === false ? '' : 'cursor-pointer select-none hover:text-ink'}`}
                onClick={() => c.sortable !== false && setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: c.key, dir: 'asc' }))}>
                {tr(c.label)}{sort?.key === c.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
              </th>))}</tr>
          </thead>
          <tbody>
            {view.length === 0 ? (
              <tr><td colSpan={columns.length} className="px-3 py-8 text-center text-slate-400">{tr('Nothing to show for this selection.')}</td></tr>
            ) : view.map((r, i) => (
              <tr key={r._id || r.product || r.id || i} onClick={() => onRowClick?.(r)} className={`border-t border-slate-100 ${onRowClick ? 'cursor-pointer hover:bg-berry-soft/60' : ''}`}>
                {columns.map((c) => <td key={c.key} className={`px-3 py-2 ${right(c)}`}>{c.render ? c.render(r) : r[c.key]}</td>)}
              </tr>))}
          </tbody>
          {footer && <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold"><tr>{footer.map((f, i) => <td key={i} className={`px-3 py-2 ${right(columns[i])}`}>{f}</td>)}</tr></tfoot>}
        </table>
      </div>
      {sorted.length > pageSize && (
        <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
          <span>{sorted.length} {tr('records')}</span>
          <div className="flex items-center gap-2">
            <button className="btn-ghost !px-2 !py-1" disabled={page === 0} onClick={() => setPage(page - 1)}>{tr('Previous')}</button>
            <span>{tr('Page')} {page + 1} / {pages}</span>
            <button className="btn-ghost !px-2 !py-1" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>{tr('Next')}</button>
          </div>
        </div>)}
    </div>
  );
}

export function Calendar({ value, onChange }) {
  const [view, setView] = useState(value.slice(0, 7));
  const [y, m] = view.split('-').map(Number);
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const shift = (n) => setView(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));
  const iso = (d) => `${view}-${String(d).padStart(2, '0')}`;
  const t = today();
  return (
    <div className="card w-full max-w-xs select-none">
      <div className="mb-2 flex items-center justify-between">
        <button className="btn-ghost !px-2 !py-1" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
        <div className="text-sm font-bold text-ink">{new Date(Date.UTC(y, m - 1, 1)).toLocaleString(currentLang() === 'te' ? 'te-IN' : 'en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</div>
        <button className="btn-ghost !px-2 !py-1" onClick={() => shift(1)} aria-label="Next month">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {(currentLang() === 'te' ? ['ఆ', 'సో', 'మం', 'బు', 'గు', 'శు', 'శ'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']).map((d, i) => <div key={i} className="py-1 font-semibold text-slate-400">{d}</div>)}
        {cells.map((d, i) => d == null ? <div key={i} /> : (
          <button key={i} onClick={() => onChange(iso(d))}
            className={`rounded-md py-1.5 tabular-nums ${iso(d) === value ? 'bg-berry font-bold text-white' : iso(d) === t ? 'border border-berry text-berry' : 'hover:bg-slate-100'} ${iso(d) > t ? 'text-slate-300' : ''}`}>{d}</button>))}
      </div>
    </div>
  );
}
