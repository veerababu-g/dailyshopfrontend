import { tr } from '../lib/i18n.jsx';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../lib/auth.jsx';
import { useApi } from '../lib/api.js';
import { DataTable, Page, Stat, useToast } from '../components/ui.jsx';
import ProductReportTable from '../components/ProductReportTable.jsx';
import { dateOnly, money, num, timeOnly, today } from '../lib/format.js';

export default function Overview() {
  return useAuth().user.role === 'admin' ? <AdminOverview /> : <StaffOverview />;
}

function AdminOverview() {
  const toast = useToast();
  const { data: d, loading, reload } = useApi('/reports/dashboard', {}, toast.error);
  if (loading && !d) return <p className="text-slate-500">{tr('Loading dashboard…')}</p>;
  if (!d) return null;
  const t = d.totals;
  return (
    <Page title="Overview" actions={<button className="btn-ghost" onClick={reload}>{tr('Refresh')}</button>}>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Total products" value={d.totalProducts} hint={`${d.activeProducts} active`} />
        <Stat label="Stock received today" value={num(t.received)} hint="units" />
        <Stat label="Items sold today" value={num(t.sold)} hint="units" />
        <Stat label="Total available stock" value={num(d.totalStock)} hint={`Worth ${money(d.inventoryValue)} at cost`} />
        <Stat label="Sales today" value={money(t.salesRevenue)} tone="text-berry" />
        <Stat label="Purchase stock value today" value={money(t.purchaseAmount)} />
        <Stat label="Orders today" value={t.orders} />
        <Stat label="Payment summary" value={money(d.payments.cash.amount)} hint={`Cash · ${d.payments.cash.orders} orders`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="mb-2 font-bold text-ink">{tr('Sales, last 7 days')}</h2>
          <div className="h-60">
            <ResponsiveContainer>
              <BarChart data={d.trend.map((x) => ({ ...x, day: x.date.slice(5) }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" /><YAxis width={50} />
                <Tooltip formatter={(v) => money(v)} /><Bar dataKey="revenue" name="Sales" fill="#d6336c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h2 className="mb-2 font-bold text-ink">{tr('Low stock')}</h2>
          {d.lowStock.length === 0 ? <p className="text-sm text-slate-400">{tr('All products are above their minimum level.')}</p> :
            <ul className="divide-y divide-slate-100 text-sm">{d.lowStock.map((p) => (
              <li key={p._id} className="flex justify-between py-1.5"><span>{p.name}</span><span className="font-semibold text-rose-600">{num(p.currentStock)} / min {num(p.minStockLevel)}</span></li>))}</ul>}
        </div>
      </div>
      <div>
        <h2 className="mb-2 font-bold text-ink">{tr('Product-wise sales today')}</h2>
        <ProductReportTable rows={d.products} totals={t} />
      </div>
    </Page>
  );
}

function StaffOverview() {
  const toast = useToast();
  const { user } = useAuth();
  const { data: orders } = useApi('/orders', { date: today() }, toast.error);
  const { data: products } = useApi('/products', {}, toast.error);
  const mine = orders || [];
  const low = (products || []).filter((p) => p.currentStock <= p.minStockLevel);
  return (
    <Page title={`Hello, ${user.name}`}>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="My orders today" value={mine.length} />
        <Stat label="My sales today" value={money(mine.reduce((s, o) => s + o.grandTotal, 0))} tone="text-berry" />
        <Stat label="Products available" value={(products || []).length} />
        <Stat label="Low stock items" value={low.length} />
      </div>
      <div className="flex gap-2"><Link to="/sale" className="btn-primary">{tr('New sale')}</Link><Link to="/stock" className="btn-ghost">{tr('Enter received stock')}</Link></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div><h2 className="mb-2 font-bold text-ink">{tr('My recent orders')}</h2>
          <DataTable pageSize={6} rows={mine} columns={[
            { key: 'orderId', label: 'Order' }, { key: 'createdAt', label: 'Time', render: (o) => timeOnly(o.createdAt) },
            { key: 'grandTotal', label: 'Total', align: 'right', render: (o) => money(o.grandTotal) }]} /></div>
        <div><h2 className="mb-2 font-bold text-ink">{tr('Current stock')}</h2>
          <DataTable pageSize={6} rows={products || []} columns={[
            { key: 'name', label: 'Product' }, { key: 'sellingPrice', label: 'Price', align: 'right', render: (p) => money(p.sellingPrice) },
            { key: 'currentStock', label: 'In stock', align: 'right', render: (p) => <span className={p.currentStock <= p.minStockLevel ? 'font-semibold text-rose-600' : ''}>{num(p.currentStock)} {p.unit}</span> }]} /></div>
      </div>
    </Page>
  );
}
