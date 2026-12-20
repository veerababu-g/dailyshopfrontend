import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import api, { errMsg, useApi } from '../lib/api.js';
import { DataTable, Field, Modal, Page, useToast } from '../components/ui.jsx';
import { dateOnly, money } from '../lib/format.js';
import { tr } from '../lib/i18n.jsx';

const blank = { name: '', shopName: '', phone: '', address: '', notes: '' };

export default function Retailers() {
  const toast = useToast();
  const isAdmin = useAuth().user.role === 'admin';
  const { data, reload } = useApi('/retailers', {}, toast.error);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const rows = (data || []).filter((r) => (r.name + r.shopName + r.phone).toLowerCase().includes(q.toLowerCase()));

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      if (form._id) await api.put('/retailers/' + form._id, form); else await api.post('/retailers', form);
      toast.success(tr('Retailer saved')); setForm(null); reload();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const toggle = async (r) => {
    try { await api.put('/retailers/' + r._id, { active: !r.active }); reload(); } catch (err) { toast.error(errMsg(err)); }
  };
  const cols = [
    { key: 'name', label: 'Retailer name' }, { key: 'shopName', label: 'Shop name' }, { key: 'phone', label: 'Phone' }, { key: 'address', label: 'Address' },
    ...(isAdmin ? [
      { key: 'orders', label: 'Orders', align: 'right' },
      { key: 'total', label: 'Total purchases', align: 'right', render: (r) => money(r.total) },
      { key: 'discount', label: 'Discounts given', align: 'right', render: (r) => money(r.discount) },
      { key: 'last', label: 'Last order', render: (r) => (r.last ? dateOnly(r.last) : '–') },
      { key: 'active', label: 'Status', render: (r) => <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${r.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{r.active ? tr('Active') : tr('Inactive')}</span> },
      { key: 'a', label: '', sortable: false, render: (r) => (
        <span className="flex gap-1"><button className="btn-ghost !px-2 !py-1" onClick={() => setForm({ ...r })}>{tr('Edit')}</button>
          <button className="btn-ghost !px-2 !py-1" onClick={() => toggle(r)}>{r.active ? tr('Disable') : tr('Enable')}</button></span>) }] : []),
  ];
  return (
    <Page title="Retailers" actions={<><input className="input !w-56" placeholder={tr('Search retailers')} value={q} onChange={(e) => setQ(e.target.value)} />
      <button className="btn-primary" onClick={() => setForm({ ...blank })}>{tr('Add retailer')}</button></>}>
      <DataTable columns={cols} rows={rows} />
      {form && (
        <Modal title={form._id ? 'Edit retailer' : 'Add retailer'} onClose={() => setForm(null)}>
          <form onSubmit={save} className="space-y-3">
            <Field label="Retailer name"><input className="input" value={form.name} onChange={set('name')} required autoFocus /></Field>
            <Field label="Shop name"><input className="input" value={form.shopName} onChange={set('shopName')} /></Field>
            <Field label="Phone"><input className="input" value={form.phone} onChange={set('phone')} inputMode="tel" /></Field>
            <Field label="Address"><input className="input" value={form.address} onChange={set('address')} /></Field>
            <Field label="Notes"><input className="input" value={form.notes} onChange={set('notes')} /></Field>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setForm(null)}>{tr('Cancel')}</button>
              <button className="btn-primary" disabled={busy}>{busy ? tr('Saving…') : tr('Save')}</button>
            </div>
          </form>
        </Modal>)}
    </Page>
  );
}
