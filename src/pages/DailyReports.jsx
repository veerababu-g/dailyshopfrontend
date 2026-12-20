import { tr } from '../lib/i18n.jsx';
import { useState } from 'react';
import { useApi } from '../lib/api.js';
import { Calendar, DataTable, Field, Page, Stat, useToast } from '../components/ui.jsx';
import ProductReportTable from '../components/ProductReportTable.jsx';
import { money, num, today } from '../lib/format.js';

export default function DailyReports() {
  const toast = useToast();
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [product, setProduct] = useState('');
  const [staff, setStaff] = useState('');
  const { data: products } = useApi('/products', {}, toast.error);
  const { data: users } = useApi('/users', {}, toast.error);
  const { data: r, loading } = useApi('/reports/daily', { from, to, product, staff }, toast.error);
  const pick = (d) => { setFrom(d); setTo(d); };
  const t = r?.totals;
  return (
    <Page title="Daily reports">
      <div className="flex flex-col gap-4 lg:flex-row">
        <Calendar value={from} onChange={pick} />
        <div className="card flex-1">
          <h2 className="mb-2 font-bold text-ink">{tr('Filters')}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="From date"><input type="date" className="input" value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value > to) setTo(e.target.value); }} /></Field>
            <Field label="To date"><input type="date" className="input" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
            <Field label="Product"><select className="input" value={product} onChange={(e) => setProduct(e.target.value)}><option value="">{tr('All products')}</option>{(products || []).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select></Field>
            <Field label="Staff member"><select className="input" value={staff} onChange={(e) => setStaff(e.target.value)}><option value="">{tr('All staff')}</option>{(users || []).map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}</select></Field>
            <Field label="Payment method"><div className="input bg-slate-50">{tr('Cash (the only method in use)')}</div></Field>
          </div>
          <p className="mt-2 text-sm text-slate-500">Showing {from === to ? from : `${from} to ${to}`}. Pick any past date on the calendar.</p>
        </div>
      </div>
      {loading && !r ? <p className="text-slate-500">{tr('Loading…')}</p> : r && (<>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Opening stock" value={num(t.openingStock)} /><Stat label="Stock received" value={num(t.received)} />
          <Stat label="Items sold" value={num(t.sold)} /><Stat label="Closing stock" value={num(t.closing)} />
          <Stat label="Total sales revenue" value={money(t.salesRevenue)} tone="text-berry" /><Stat label="Total purchase amount" value={money(t.purchaseAmount)} />
          <Stat label="Number of orders" value={t.orders} /><Stat label="Discounts given" value={money(t.discount)} /><Stat label="Cash payments" value={money(r.payments.cash.amount)} hint="UPI / other: not used" />
        </div>
        <div><h2 className="mb-2 font-bold text-ink">{tr('Product-wise stock and sales')}</h2><ProductReportTable rows={r.products} totals={t} showPurchase /></div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div><h2 className="mb-2 font-bold text-ink">{tr('Stock entries')}</h2>
            <DataTable pageSize={8} rows={r.stockEntries} columns={[
              { key: 'arrivalDate', label: 'Date' }, { key: 'productName', label: 'Product' }, { key: 'quantity', label: 'Qty', align: 'right', render: (e) => num(e.quantity) },
              { key: 'totalAmount', label: 'Amount', align: 'right', render: (e) => money(e.totalAmount) }, { key: 'enteredByName', label: 'By' }]} /></div>
          <div><h2 className="mb-2 font-bold text-ink">{tr('Staff-wise sales')}</h2>
            <DataTable pageSize={8} rows={r.staffWise} columns={[
              { key: 'staffName', label: 'Staff' }, { key: 'orders', label: 'Orders', align: 'right' }, { key: 'revenue', label: 'Sales', align: 'right', render: (s) => money(s.revenue) }]} /></div>
        </div>
        {from !== to && <div><h2 className="mb-2 font-bold text-ink">{tr('Day by day')}</h2>
          <DataTable pageSize={10} rows={r.daily} columns={[
            { key: 'date', label: 'Date' }, { key: 'orders', label: 'Orders', align: 'right' }, { key: 'items', label: 'Items sold', align: 'right', render: (d) => num(d.items) },
            { key: 'revenue', label: 'Sales', align: 'right', render: (d) => money(d.revenue) }, { key: 'purchase', label: 'Purchases', align: 'right', render: (d) => money(d.purchase) }]} /></div>}
      </>)}
    </Page>
  );
}
