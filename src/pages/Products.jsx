import { tr } from '../lib/i18n.jsx';
import { useState } from 'react';
import api, { errMsg, useApi } from '../lib/api.js';
import { DataTable, Field, Modal, Page, useToast } from '../components/ui.jsx';
import { money, num } from '../lib/format.js';

const UNITS = ['Packet', 'Piece', 'Litre', 'Box', 'Kg', 'Cup', 'Bottle'];
const blank = { name: '', category: '', productId: '', image: '', purchasePrice: '', sellingPrice: '', currentStock: '', minStockLevel: '', unit: 'Packet', status: 'Active' };

export default function Products() {
  const toast = useToast();
  const { data, reload } = useApi('/products', {}, toast.error);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const editing = !!form?._id;
  const rows = (data || []).filter((p) => (p.name + p.productId + p.category).toLowerCase().includes(q.toLowerCase()));

  const pickImage = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 200 * 1024) return toast.error(tr('Image must be under 200 KB'));
    const r = new FileReader();
    r.onload = () => setForm((x) => ({ ...x, image: r.result }));
    r.readAsDataURL(f);
  };
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      if (editing) await api.put('/products/' + form._id, form); else await api.post('/products', form);
      toast.success(editing ? tr('Product updated') : tr('Product added')); setForm(null); reload();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const remove = async (p) => {
    if (!confirm(`Delete ${p.name}? Products with history are archived instead.`)) return;
    try { const { data: r } = await api.delete('/products/' + p._id); toast.success(r.message || 'Product deleted'); reload(); } catch (err) { toast.error(errMsg(err)); }
  };
  const cols = [
    { key: 'productId', label: 'ID' },
    { key: 'name', label: 'Product', render: (p) => <span className="flex items-center gap-2">{p.image && <img src={p.image} alt="" className="h-8 w-8 rounded object-cover" />}{p.name}</span> },
    { key: 'category', label: 'Category' },
    { key: 'purchasePrice', label: 'Purchase', align: 'right', render: (p) => money(p.purchasePrice) },
    { key: 'sellingPrice', label: 'Selling', align: 'right', render: (p) => money(p.sellingPrice) },
    { key: 'currentStock', label: 'Stock', align: 'right', render: (p) => <span className={p.currentStock <= p.minStockLevel ? 'font-semibold text-rose-600' : ''}>{num(p.currentStock)} {p.unit}</span> },
    { key: 'minStockLevel', label: 'Min', align: 'right', render: (p) => num(p.minStockLevel) },
    { key: 'status', label: 'Status', render: (p) => <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{p.status}</span> },
    { key: 'a', label: '', sortable: false, render: (p) => (
      <span className="flex gap-1"><button className="btn-ghost !px-2 !py-1" onClick={() => setForm({ ...p })}>{tr('Edit')}</button>
        <button className="btn-ghost !px-2 !py-1 text-rose-600" onClick={() => remove(p)}>{tr('Delete')}</button></span>) },
  ];
  return (
    <Page title="Products" actions={<><input className="input !w-56" placeholder={tr('Search products')} value={q} onChange={(e) => setQ(e.target.value)} />
      <button className="btn-primary" onClick={() => setForm({ ...blank })}>{tr('Add product')}</button></>}>
      <DataTable columns={cols} rows={rows} />
      {form && (
        <Modal title={editing ? tr('Edit product') : tr('Add product')} onClose={() => setForm(null)} wide>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <Field label="Product name"><input className="input" value={form.name} onChange={set('name')} required /></Field>
            <Field label="Category"><input className="input" value={form.category} onChange={set('category')} placeholder={tr('Ice Cream, Milk, Curd…')} /></Field>
            <Field label="Product ID"><input className="input" value={form.productId} onChange={set('productId')} disabled={editing} placeholder={tr('Leave empty to auto-generate')} /></Field>
            <Field label="Unit"><select className="input" value={form.unit} onChange={set('unit')}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></Field>
            <Field label="Purchase price (₹)"><input type="number" min="0" step="0.01" className="input" value={form.purchasePrice} onChange={set('purchasePrice')} /></Field>
            <Field label="Selling price (₹)"><input type="number" min="0" step="0.01" className="input" value={form.sellingPrice} onChange={set('sellingPrice')} required /></Field>
            {!editing && <Field label="Opening stock"><input type="number" min="0" step="any" className="input" value={form.currentStock} onChange={set('currentStock')} /></Field>}
            <Field label="Minimum stock level"><input type="number" min="0" step="any" className="input" value={form.minStockLevel} onChange={set('minStockLevel')} /></Field>
            <Field label="Status"><select className="input" value={form.status} onChange={set('status')}><option>{tr('Active')}</option><option>{tr('Inactive')}</option></select></Field>
            <Field label="Image (optional, under 200 KB)"><input type="file" accept="image/*" className="input" onChange={pickImage} /></Field>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="btn-ghost" onClick={() => setForm(null)}>{tr('Cancel')}</button>
              <button className="btn-primary" disabled={busy}>{busy ? tr('Saving…') : tr('Save product')}</button>
            </div>
          </form>
        </Modal>)}
    </Page>
  );
}
