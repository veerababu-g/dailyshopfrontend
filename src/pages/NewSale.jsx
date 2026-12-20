import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg, useApi } from '../lib/api.js';
import { Page, useToast } from '../components/ui.jsx';
import { BillModal } from '../components/Bill.jsx';
import { money, num, uid } from '../lib/format.js';
import { tr } from '../lib/i18n.jsx';

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export default function NewSale() {
  const toast = useToast();
  const { data: products, reload } = useApi('/products', {}, toast.error);
  const { data: retailers } = useApi('/retailers', {}, toast.error);
  const [q, setQ] = useState('');
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState('walkin'); // 'walkin' | 'retailer'
  const [retailerId, setRetailerId] = useState('');
  const [discType, setDiscType] = useState('amount');
  const [discValue, setDiscValue] = useState('');
  const [received, setReceived] = useState('');
  const [busy, setBusy] = useState(false);
  const [bill, setBill] = useState(null);
  const requestId = useRef(uid()); // same id on retry => the server never saves the sale twice

  const list = (products || []).filter((p) => (p.name + p.productId + p.category).toLowerCase().includes(q.toLowerCase()));
  const add = (p) => setCart((c) => {
    const i = c.findIndex((x) => x._id === p._id);
    if (i >= 0) {
      if (Number(c[i].qty) + 1 > p.currentStock) { toast.error(`${tr('Only')} ${num(p.currentStock)} ${p.name} ${tr('in stock')}`); return c; }
      return c.map((x, j) => (j === i ? { ...x, qty: Number(x.qty) + 1 } : x));
    }
    return [...c, { _id: p._id, name: p.name, unit: p.unit, listPrice: p.sellingPrice, price: p.sellingPrice, stock: p.currentStock, qty: 1 }];
  });
  const patch = (id, k, v) => setCart((c) => c.map((x) => (x._id === id ? { ...x, [k]: v } : x)));
  const remove = (id) => setCart((c) => c.filter((x) => x._id !== id));

  const lineTotal = (x) => r2((Number(x.qty) || 0) * (Number(x.price) || 0));
  const subtotal = r2(cart.reduce((s, x) => s + lineTotal(x), 0));
  const dv = Number(discValue) || 0;
  const discount = discType === 'percent' ? r2((subtotal * dv) / 100) : r2(dv);
  const discountBad = dv < 0 || (discType === 'percent' && dv > 100) || discount > subtotal;
  const total = r2(subtotal - (discountBad ? 0 : discount));
  const change = received === '' ? null : Number(received) - total;

  const confirmSale = async () => {
    const bad = cart.find((x) => !(Number(x.qty) > 0) || Number(x.qty) > x.stock);
    if (bad) return toast.error(`${tr('Check the quantity for')} ${bad.name} (${tr('In stock')}: ${num(bad.stock)})`);
    const badPrice = cart.find((x) => x.price === '' || !(Number(x.price) >= 0));
    if (badPrice) return toast.error(`${tr('Check the price for')} ${badPrice.name}`);
    if (discountBad) return toast.error(tr('Discount cannot be more than the bill total'));
    if (customer === 'retailer' && !retailerId) return toast.error(tr('Select a retailer'));
    if (change !== null && change < 0) return toast.error(tr('Cash received is less than the total'));
    setBusy(true);
    try {
      const { data } = await api.post('/orders', {
        items: cart.map((x) => ({ product: x._id, qty: Number(x.qty), price: Number(x.price) })),
        clientRequestId: requestId.current, amountReceived: received,
        discountType: discType, discountValue: dv, retailerId: customer === 'retailer' ? retailerId : undefined,
      });
      setBill(data); setCart([]); setReceived(''); setDiscValue(''); requestId.current = uid(); reload();
      toast.success(`${tr('Sale saved')}: ${data.orderId}`);
    } catch (err) { toast.error(errMsg(err)); reload(); } finally { setBusy(false); }
  };

  return (
    <Page title="New sale">
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <input className="input mb-3" placeholder={tr('Search product by name, ID or category')} value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {list.map((p) => {
              const out = p.currentStock <= 0;
              return (
                <button key={p._id} disabled={out} onClick={() => add(p)}
                  className="rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:border-berry disabled:cursor-not-allowed disabled:opacity-50">
                  <div className="text-sm font-semibold text-ink">{p.name}</div>
                  <div className="mt-1 text-lg font-bold text-berry">{money(p.sellingPrice)}</div>
                  <div className={`text-xs ${out ? 'font-semibold text-rose-600' : p.currentStock <= p.minStockLevel ? 'text-amber-600' : 'text-slate-400'}`}>
                    {out ? tr('Out of stock') : `${num(p.currentStock)} ${p.unit} ${tr('left')}`}</div>
                </button>);
            })}
            {list.length === 0 && <p className="col-span-full py-8 text-center text-slate-400">{tr('No products match your search.')}</p>}
          </div>
        </div>

        <div className="card h-fit lg:col-span-2">
          <h2 className="mb-2 font-bold text-ink">{tr('Current bill')}</h2>

          <div className="mb-3 rounded-lg bg-slate-50 p-3">
            <div className="label">{tr('Customer type')}</div>
            <div className="flex gap-2">
              {[['walkin', 'Walk-in customer'], ['retailer', 'Retailer']].map(([k, l]) => (
                <button key={k} onClick={() => setCustomer(k)} className={`${customer === k ? 'btn-primary' : 'btn-ghost'} flex-1 !py-1.5`}>{tr(l)}</button>))}
            </div>
            {customer === 'retailer' && (
              <div className="mt-2">
                <select className="input" aria-label={tr('Retailer')} value={retailerId} onChange={(e) => setRetailerId(e.target.value)}>
                  <option value="">{tr('Select retailer')}</option>
                  {(retailers || []).map((r) => <option key={r._id} value={r._id}>{r.name}{r.shopName ? ` - ${r.shopName}` : ''}</option>)}
                </select>
                <Link to="/retailers" className="mt-1 inline-block text-xs font-semibold text-berry">{tr('Add a new retailer')}</Link>
              </div>)}
          </div>

          {cart.length === 0 ? <p className="py-6 text-center text-sm text-slate-400">{tr('Tap a product to add it to the bill.')}</p> : (
            <div className="divide-y divide-slate-100">
              {cart.map((x) => {
                const changed = Number(x.price) !== x.listPrice;
                return (
                  <div key={x._id} className="py-2 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 truncate font-medium">{x.name}</div>
                      <button onClick={() => remove(x._id)} className="text-slate-400 hover:text-rose-600" aria-label={`${tr('Remove')} ${x.name}`}>×</button>
                    </div>
                    <div className="mt-1 flex items-end gap-2">
                      <label className="flex-1"><span className="text-[11px] text-slate-400">{tr('Price (₹)')}</span>
                        <input type="number" min="0" step="any" aria-label={`${tr('Price of')} ${x.name}`} className={`input text-center ${changed ? '!border-amber-400 !bg-amber-50' : ''}`}
                          value={x.price} onChange={(e) => patch(x._id, 'price', e.target.value)} /></label>
                      <label className="w-20"><span className="text-[11px] text-slate-400">{tr('Qty')}</span>
                        <input type="number" min="0" step="any" aria-label={`${tr('Quantity of')} ${x.name}`} className="input text-center" value={x.qty} onChange={(e) => patch(x._id, 'qty', e.target.value)} /></label>
                      <div className="w-20 pb-2 text-right font-semibold tabular-nums">{money(lineTotal(x))}</div>
                    </div>
                    {changed && <div className="mt-0.5 flex items-center justify-between text-[11px] text-amber-700">
                      <span>{tr('Price changed from')} {money(x.listPrice)}</span>
                      <button className="font-semibold underline" onClick={() => patch(x._id, 'price', x.listPrice)}>{tr('Reset')}</button></div>}
                  </div>);
              })}
            </div>)}

          <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
            <div className="flex items-center justify-between text-sm"><span>{tr('Subtotal')}</span><span className="tabular-nums">{money(subtotal)}</span></div>
            <div>
              <div className="label">{tr('Discount')}</div>
              <div className="flex gap-2">
                <select className="input !w-24" aria-label={tr('Discount type')} value={discType} onChange={(e) => setDiscType(e.target.value)}>
                  <option value="amount">₹</option><option value="percent">%</option></select>
                <input type="number" min="0" step="any" className="input" aria-label={tr('Discount')} placeholder="0" value={discValue} onChange={(e) => setDiscValue(e.target.value)} />
              </div>
              {discountBad ? <div className="mt-1 text-xs font-semibold text-rose-600">{tr('Discount cannot be more than the bill total')}</div>
                : discount > 0 && <div className="mt-1 flex justify-between text-sm text-emerald-700"><span>{tr('Discount')}</span><span className="tabular-nums">- {money(discount)}</span></div>}
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2">
              <span className="font-semibold">{tr('Grand total')}</span><span className="text-2xl font-bold text-ink">{money(total)}</span>
            </div>
          </div>

          <div className="mt-3 rounded-lg bg-slate-50 p-3">
            <div className="text-xs font-semibold text-slate-500">{tr('Payment method')}</div>
            <div className="mb-2 font-semibold text-ink">{tr('Cash')}</div>
            <label className="label" htmlFor="recv">{tr('Cash received (optional)')}</label>
            <input id="recv" type="number" min="0" step="any" className="input" value={received} onChange={(e) => setReceived(e.target.value)} />
            {change !== null && <div className={`mt-1 text-sm font-semibold ${change < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{change < 0 ? `${tr('Short by')} ${money(-change)}` : `${tr('Change to return')}: ${money(change)}`}</div>}
          </div>
          <button className="btn-primary mt-3 w-full !py-3" disabled={busy || !cart.length} onClick={confirmSale}>{busy ? tr('Saving…') : tr('Confirm sale')}</button>
          {cart.length > 0 && <button className="btn-ghost mt-2 w-full" onClick={() => { setCart([]); setDiscValue(''); }}>{tr('Clear bill')}</button>}
        </div>
      </div>
      {bill && <BillModal order={bill} onClose={() => setBill(null)} />}
    </Page>
  );
}
