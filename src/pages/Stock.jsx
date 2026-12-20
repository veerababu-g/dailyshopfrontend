import { tr } from '../lib/i18n.jsx';
import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import api, { errMsg, useApi } from '../lib/api.js';
import { DataTable, Field, Page, useToast } from '../components/ui.jsx';
import { addDays, dateTime, money, num, today } from '../lib/format.js';

export default function Stock() {
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const { data: products, reload: reloadProducts } = useApi('/products', {}, toast.error);
  const [from, setFrom] = useState(addDays(today(), -6));
  const [to, setTo] = useState(today());
  const { data: entries, reload } = useApi('/stock/entries', { from, to }, toast.error);
  const { data: moves } = useApi(isAdmin ? '/stock/movements' : '/settings', {}, () => {});
  const [tab, setTab] = useState('entries');
  const blank = { product: '', arrivalDate: today(), quantity: '', purchaseRate: '', supplier: '' };
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const total = (Number(f.quantity) || 0) * (Number(f.purchaseRate) || 0);
  const chosen = (products || []).find((p) => p._id === f.product);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      await api.post('/stock/entries', f);
      toast.success(tr('Stock saved. Inventory updated.'));
      setF({ ...blank, arrivalDate: f.arrivalDate }); reload(); reloadProducts();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <Page title={isAdmin ? tr('Stock Management') : tr('Stock Entry')}>
      <form onSubmit={submit} className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Product">
          <select className="input" value={f.product} onChange={set('product')} required>
            <option value="">{tr('Select product')}</option>
            {(products || []).map((p) => <option key={p._id} value={p._id}>{p.name} ({p.productId})</option>)}
          </select></Field>
        <Field label="Date of arrival"><input type="date" max={today()} className="input" value={f.arrivalDate} onChange={set('arrivalDate')} required /></Field>
        <Field label={`Quantity received${chosen ? ' (' + chosen.unit + ')' : ''}`}><input type="number" min="0" step="any" className="input" value={f.quantity} onChange={set('quantity')} required /></Field>
        <Field label="Purchase rate (₹ per unit)"><input type="number" min="0" step="0.01" className="input" value={f.purchaseRate} onChange={set('purchaseRate')} required /></Field>
        <Field label="Total purchase amount"><div className="input bg-slate-50 font-semibold">{money(total)}</div></Field>
        <Field label="Supplier name (optional)"><input className="input" value={f.supplier} onChange={set('supplier')} /></Field>
        <div className="sm:col-span-2 lg:col-span-3">
          {chosen && <span className="mr-3 text-sm text-slate-500">{tr('Current stock:')} <b>{num(chosen.currentStock)} {chosen.unit}</b></span>}
          <button className="btn-primary" disabled={busy}>{busy ? tr('Saving…') : tr('Save stock entry')}</button>
        </div>
      </form>

      {isAdmin && (
        <div className="flex gap-2">
          {[['entries', 'Stock entries'], ['current', 'Current stock'], ['moves', 'Movement history']].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={tab === k ? 'btn-primary' : 'btn-ghost'}>{l}</button>))}
        </div>)}

      {tab === 'entries' && <>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From"><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To"><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
        <DataTable rows={entries || []} columns={[
          { key: 'arrivalDate', label: 'Arrival date' }, { key: 'productName', label: 'Product' },
          { key: 'quantity', label: 'Quantity', align: 'right', render: (e) => num(e.quantity) },
          { key: 'purchaseRate', label: 'Rate', align: 'right', render: (e) => money(e.purchaseRate) },
          { key: 'totalAmount', label: 'Total', align: 'right', render: (e) => money(e.totalAmount) },
          { key: 'supplier', label: 'Supplier' }, { key: 'enteredByName', label: 'Entered by' },
          { key: 'createdAt', label: 'Saved at', render: (e) => dateTime(e.createdAt) }]} />
      </>}
      {isAdmin && tab === 'current' && (
        <DataTable rows={products || []} columns={[
          { key: 'productId', label: 'ID' }, { key: 'name', label: 'Product' }, { key: 'category', label: 'Category' },
          { key: 'currentStock', label: 'In stock', align: 'right', render: (p) => `${num(p.currentStock)} ${p.unit}` },
          { key: 'minStockLevel', label: 'Minimum', align: 'right', render: (p) => num(p.minStockLevel) },
          { key: 'v', label: 'Stock value (cost)', align: 'right', value: (p) => p.currentStock * p.purchasePrice, render: (p) => money(p.currentStock * p.purchasePrice) }]} />)}
      {isAdmin && tab === 'moves' && (
        <DataTable pageSize={15} rows={Array.isArray(moves) ? moves : []} columns={[
          { key: 'createdAt', label: 'When', render: (m) => dateTime(m.createdAt) }, { key: 'productName', label: 'Product' },
          { key: 'type', label: 'Type' }, { key: 'qty', label: 'Change', align: 'right', render: (m) => <span className={m.qty < 0 ? 'text-rose-600' : 'text-emerald-600'}>{m.qty > 0 ? '+' : ''}{num(m.qty)}</span> },
          { key: 'ref', label: 'Reference' }, { key: 'userName', label: 'By' }]} />)}
    </Page>
  );
}
