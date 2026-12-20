import { tr } from '../lib/i18n.jsx';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { LanguageSelect } from '../lib/i18n.jsx';
import api from '../lib/api.js';

const ADMIN = [['/', 'Overview'], ['/products', 'Products'], ['/stock', 'Stock Management'], ['/sale', 'Sales & Billing'], ['/orders', 'Orders'], ['/retailers', 'Retailers'],
  ['/daily', 'Daily Reports'], ['/monthly', 'Monthly Reports'], ['/staff', 'Staff Management'], ['/settings', 'Settings']];
const STAFF = [['/', 'Overview'], ['/stock', 'Stock Entry'], ['/sale', 'New Sale'], ['/orders', 'Orders'], ['/retailers', 'Retailers'], ['/my-sales', 'My Sales']];

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const links = user.role === 'admin' ? ADMIN : STAFF;
  return (
    <div className="flex min-h-screen">
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col bg-ink text-slate-200 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="px-5 py-5">
          <div className="text-lg font-bold text-white">{tr('Dairy Shop')}</div>
          <div className="text-xs text-slate-400">{user.role === 'admin' ? tr('Admin panel') : tr('Staff panel')}</div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => `block rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-berry text-white' : 'hover:bg-ink-light'}`}>{tr(label)}</NavLink>))}
        </nav>
        <div className="border-t border-white/10 p-4 text-sm">
          <div className="font-semibold text-white">{user.name}</div>
          <div className="mb-2 text-xs text-slate-400">{tr('ID')}: {user.userId}</div>
          <LanguageSelect className="mb-2 w-full rounded-lg border border-white/20 bg-ink px-2 py-1.5 text-xs text-white" onChange={(l) => api.put('/auth/language', { language: l }).catch(() => {})} />
          <button onClick={logout} className="w-full rounded-lg border border-white/20 py-1.5 text-xs font-semibold hover:bg-white/10">{tr('Sign out')}</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded border border-slate-300 px-2.5 py-1 text-lg leading-none" aria-label="Open menu">☰</button>
          <span className="font-bold text-ink">{tr('Dairy Shop')}</span>
        </header>
        <main className="mx-auto max-w-7xl p-3 sm:p-5"><Outlet /></main>
      </div>
    </div>
  );
}
