import { DataTable } from './ui.jsx';
import { money, num } from '../lib/format.js';

export default function ProductReportTable({ rows, totals, showPurchase }) {
  const columns = [
    { key: 'name', label: 'Product', render: (r) => <span>{r.name} <span className="text-xs text-slate-400">{r.unit}</span></span>, value: (r) => r.name },
    { key: 'opening', label: 'Opening', align: 'right', render: (r) => num(r.opening) },
    { key: 'received', label: 'Received', align: 'right', render: (r) => num(r.received) },
    { key: 'sold', label: 'Sold', align: 'right', render: (r) => num(r.sold) },
    { key: 'closing', label: 'Closing', align: 'right', render: (r) => num(r.closing) },
    { key: 'salesAmount', label: 'Sales amount', align: 'right', render: (r) => money(r.salesAmount) },
    ...(showPurchase ? [{ key: 'purchaseAmount', label: 'Purchase amount', align: 'right', render: (r) => money(r.purchaseAmount) }] : []),
  ];
  const footer = totals && ['Total', num(totals.openingStock), num(totals.received), num(totals.sold), num(totals.closing), money(totals.salesRevenue), ...(showPurchase ? [money(totals.purchaseAmount)] : [])];
  return <DataTable columns={columns} rows={rows} pageSize={15} footer={footer} />;
}
