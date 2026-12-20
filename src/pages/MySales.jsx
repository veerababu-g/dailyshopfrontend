import { tr } from '../lib/i18n.jsx';
import { useState } from 'react';
import { useApi } from '../lib/api.js';
import { DataTable, Field, Page, Stat, useToast } from '../components/ui.jsx';
import { BillModal } from '../components/Bill.jsx';
import { addDays, dateTime, money, num, today } from '../lib/format.js';

export default function MySales() {
  const toast = useToast();
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [open, setOpen] = useState(null);
  const { data } = useApi('/orders', { from, to }, toast.error);
  const rows = data || [];
  return (
    <Page title="My sales">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="From"><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To"><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        <button className="btn-ghost" onClick={() => { setFrom(today()); setTo(today()); }}>{tr('Today')}</button>
        <button className="btn-ghost" onClick={() => { setFrom(addDays(today(), -6)); setTo(today()); }}>{tr('Last 7 days')}</button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Orders" value={rows.length} />
        <Stat label="Items sold" value={num(rows.reduce((s, o) => s + o.items.reduce((a, i) => a + i.qty, 0), 0))} />
        <Stat label="Cash collected" value={money(rows.reduce((s, o) => s + o.grandTotal, 0))} tone="text-berry" />
      </div>
      <DataTable rows={rows} onRowClick={setOpen} columns={[
        { key: 'orderId', label: 'Order ID' }, { key: 'createdAt', label: 'When', render: (o) => dateTime(o.createdAt) },
        { key: 'items', label: 'Products', sortable: false, render: (o) => o.items.map((i) => `${i.name} × ${num(i.qty)}`).join(', ') },
        { key: 'grandTotal', label: 'Total', align: 'right', render: (o) => money(o.grandTotal) }]} />
      {open && <BillModal order={open} onClose={() => setOpen(null)} />}
    </Page>
  );
}
