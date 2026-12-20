import { tr } from '../lib/i18n.jsx';
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { errMsg, useApi } from '../lib/api.js';
import { DataTable, Field, Page, Stat, useToast } from '../components/ui.jsx';
import ProductReportTable from '../components/ProductReportTable.jsx';
import { dateTime, money, num, thisMonth } from '../lib/format.js';

export default function MonthlyReports() {
  const toast = useToast();
  const [month, setMonth] = useState(thisMonth());
  const [pdf, setPdf] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data: r, loading } = useApi('/reports/monthly', { month }, toast.error);
  const { data: history, reload } = useApi('/reports/monthly/history', {}, () => {});
  useEffect(() => setPdf(null), [month]);

  const fetchPdf = async () => {
    const { data } = await api.get('/reports/monthly/pdf', { params: { month }, responseType: 'blob' });
    return URL.createObjectURL(data);
  };
  const generate = async () => {
    setBusy(true);
    try { setPdf(await fetchPdf()); toast.success(tr('PDF generated. Use Download PDF to save it.')); reload(); }
    catch (e) { toast.error(e.response?.data instanceof Blob ? 'Could not generate the PDF' : errMsg(e)); } finally { setBusy(false); }
  };
  const t = r?.totals, p = r?.performance;
  return (
    <Page title="Monthly reports" actions={<>
      <input type="month" className="input !w-44" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Report month" />
      <button className="btn-primary" disabled={busy || !r} onClick={generate}>{busy ? tr('Generating…') : tr('Generate PDF')}</button>
      {pdf ? <a className="btn-ghost" href={pdf} download={`monthly-report-${month}.pdf`}>{tr('Download PDF')}</a> : <button className="btn-ghost" disabled>{tr('Download PDF')}</button>}
    </>}>
      {loading && !r ? <p className="text-slate-500">{tr('Loading…')}</p> : r && (<>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Opening stock" value={num(t.openingStock)} /><Stat label="Stock received" value={num(t.received)} />
          <Stat label="Stock sold" value={num(t.sold)} /><Stat label="Remaining stock" value={num(t.closing)} />
          <Stat label="Total sales revenue" value={money(t.salesRevenue)} tone="text-berry" /><Stat label="Total purchase amount" value={money(t.purchaseAmount)} />
          <Stat label="Total orders" value={t.orders} /><Stat label="Discounts given" value={money(t.discount)} /><Stat label="Cash payments" value={money(r.payments.cash.amount)} />
        </div>
        <div className="card">
          <h2 className="mb-2 font-bold text-ink">{tr('Business performance')}</h2>
          <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div><div className="text-xs text-slate-500">{tr('Avg sales per trading day')}</div><div className="font-bold">{money(p.avgDailyRevenue)}</div></div>
            <div><div className="text-xs text-slate-500">{tr('Avg order value')}</div><div className="font-bold">{money(p.avgOrderValue)}</div></div>
            <div><div className="text-xs text-slate-500">{tr('Best day')}</div><div className="font-bold">{p.bestDay ? `${p.bestDay.date} · ${money(p.bestDay.revenue)}` : '–'}</div></div>
            <div><div className="text-xs text-slate-500">{tr('Revenue vs previous month')}</div><div className="font-bold">{p.growthPct == null ? 'No earlier data' : `${p.growthPct >= 0 ? '+' : ''}${p.growthPct}%`}</div></div>
          </div>
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <BarChart data={r.daily.map((d) => ({ ...d, day: d.date.slice(8) }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" /><YAxis width={50} />
                <Tooltip formatter={(v) => money(v)} labelFormatter={(l) => `Day ${l}`} /><Bar dataKey="revenue" name="Sales" fill="#d6336c" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div><h2 className="mb-2 font-bold text-ink">{tr('Product-wise report')}</h2><ProductReportTable rows={r.products} totals={t} showPurchase /></div>
        <div><h2 className="mb-2 font-bold text-ink">{tr('Daily breakdown')}</h2>
          <DataTable pageSize={31} rows={r.daily} footer={['Month total', t.orders, num(t.sold), money(t.salesRevenue), money(t.purchaseAmount)]} columns={[
            { key: 'date', label: 'Date' }, { key: 'orders', label: 'Orders', align: 'right' }, { key: 'items', label: 'Items sold', align: 'right', render: (d) => num(d.items) },
            { key: 'revenue', label: 'Sales', align: 'right', render: (d) => money(d.revenue) }, { key: 'purchase', label: 'Purchases', align: 'right', render: (d) => money(d.purchase) }]} /></div>
      </>)}
      <div><h2 className="mb-2 font-bold text-ink">{tr('PDF history')}</h2>
        <DataTable pageSize={6} rows={history || []} columns={[
          { key: 'month', label: 'Month' }, { key: 'generatedAt', label: 'Last generated', render: (h) => dateTime(h.generatedAt) },
          { key: 'generatedByName', label: 'By' }, { key: 's', label: 'Revenue then', align: 'right', value: (h) => h.summary?.salesRevenue, render: (h) => money(h.summary?.salesRevenue) }]} /></div>
    </Page>
  );
}
