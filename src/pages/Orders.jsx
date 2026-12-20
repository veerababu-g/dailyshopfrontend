import { tr } from '../lib/i18n.jsx';
import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { useApi } from '../lib/api.js';
import { DataTable, Field, Page, useToast } from '../components/ui.jsx';
import { BillModal } from '../components/Bill.jsx';
import { dateOnly, money, num, timeOnly } from '../lib/format.js';

export default function Orders() {
  const toast = useToast();
  const isAdmin = useAuth().user.role === 'admin';
  const [f, setF] = useState({ orderId: '', date: '', month: '', product: '', staff: '', status: '', retailer: '' });
  const [open, setOpen] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, ...(k === 'date' ? { month: '' } : {}), ...(k === 'month' ? { date: '' } : {}) });
  const { data: orders } = useApi('/orders', f, toast.error);
  const { data: products } = useApi('/products', {}, toast.error);
  const { data: retailers } = useApi('/retailers', {}, toast.error);
  const { data: users } = useApi(isAdmin ? '/users' : '/settings', {}, () => {});
  return (
    <Page title="Orders" actions={<button className="btn-ghost" onClick={() => setF({ orderId: '', date: '', month: '', product: '', staff: '', status: '', retailer: '' })}>{tr('Clear filters')}</button>}>
      <div className="card grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Field label="Order ID"><input className="input" value={f.orderId} onChange={set('orderId')} placeholder={tr('ORD-…')} /></Field>
        <Field label="Date"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
        <Field label="Month"><input type="month" className="input" value={f.month} onChange={set('month')} /></Field>
        <Field label="Product"><select className="input" value={f.product} onChange={set('product')}><option value="">{tr('All')}</option>{(products || []).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select></Field>
        <Field label="Customer"><select className="input" value={f.retailer} onChange={set('retailer')}><option value="">{tr('All')}</option><option value="walkin">{tr('Walk-in customer')}</option>{(retailers || []).map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}</select></Field>
        {isAdmin && <Field label="Staff member"><select className="input" value={f.staff} onChange={set('staff')}><option value="">{tr('All')}</option>{(Array.isArray(users) ? users : []).map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}</select></Field>}
        <Field label="Payment status"><select className="input" value={f.status} onChange={set('status')}><option value="">{tr('All')}</option><option>{tr('Paid')}</option></select></Field>
      </div>
      <DataTable rows={orders || []} onRowClick={setOpen} columns={[
        { key: 'orderId', label: 'Order ID' },
        { key: 'createdAt', label: 'Date', render: (o) => dateOnly(o.createdAt) }, { key: 't', label: 'Time', value: (o) => o.createdAt, render: (o) => timeOnly(o.createdAt) },
        { key: 'items', label: 'Products', sortable: false, render: (o) => o.items.map((i) => `${i.name} × ${num(i.qty)}`).join(', ') },
        { key: 'q', label: 'Qty', align: 'right', value: (o) => o.items.reduce((s, i) => s + i.qty, 0), render: (o) => num(o.items.reduce((s, i) => s + i.qty, 0)) },
        { key: 'customer', label: 'Customer', value: (o) => o.retailerName || '', render: (o) => o.retailerName || tr('Walk-in customer') },
        { key: 'discount', label: 'Discount', align: 'right', render: (o) => (o.discount ? money(o.discount) : '–') },
        { key: 'grandTotal', label: 'Total', align: 'right', render: (o) => money(o.grandTotal) },
        { key: 'paymentMethod', label: 'Payment' }, { key: 'paymentStatus', label: 'Status' }, { key: 'staffName', label: 'Staff' }]} />
      <p className="text-xs text-slate-400">{tr('Click an order to open its bill.')}</p>
      {open && <BillModal order={open} onClose={() => setOpen(null)} />}
    </Page>
  );
}
