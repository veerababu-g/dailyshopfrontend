import { tr } from '../lib/i18n.jsx';
import { Modal, useToast } from './ui.jsx';
import { useApi } from '../lib/api.js';
import { dateOnly, money, num, timeOnly } from '../lib/format.js';

export function Bill({ order, shop }) {
  return (
    <div id="bill" className="mx-auto max-w-sm bg-white p-4 font-mono text-[13px] text-black">
      <div className="text-center">
        <div className="text-base font-bold">{shop?.shopName}</div>
        {shop?.address && <div>{shop.address}</div>}
        {shop?.phone && <div>Ph: {shop.phone}</div>}
      </div>
      <hr className="my-2 border-dashed border-slate-400" />
      <div>Order: {order.orderId}</div>
      <div>Date: {dateOnly(order.createdAt)} {timeOnly(order.createdAt)}</div>
      <div>Staff: {order.staffName}</div>
      {order.retailerName && <div>{tr('Retailer')}: {order.retailerName}</div>}
      <hr className="my-2 border-dashed border-slate-400" />
      <table className="w-full">
        <thead><tr className="text-left"><th>{tr('Item')}</th><th className="text-right">{tr('Qty')}</th><th className="text-right">{tr('Price')}</th><th className="text-right">{tr('Total')}</th></tr></thead>
        <tbody>{order.items.map((i, k) => (
          <tr key={k}><td className="pr-1">{i.name}</td><td className="text-right">{num(i.qty)}</td><td className="text-right">{money(i.price)}</td><td className="text-right">{money(i.total)}</td></tr>))}</tbody>
      </table>
      <hr className="my-2 border-dashed border-slate-400" />
      {order.discount > 0 && <>
        <div className="flex justify-between"><span>{tr('Subtotal')}</span><span>{money(order.subtotal)}</span></div>
        <div className="flex justify-between"><span>{tr('Discount')}{order.discountType === 'percent' ? ` (${num(order.discountValue)}%)` : ''}</span><span>- {money(order.discount)}</span></div></>}
      <div className="flex justify-between text-base font-bold"><span>{tr('Grand total')}</span><span>{money(order.grandTotal)}</span></div>
      <div className="flex justify-between"><span>{tr('Payment')}</span><span>{order.paymentMethod} - {order.paymentStatus}</span></div>
      {order.amountReceived != null && <>
        <div className="flex justify-between"><span>{tr('Cash received')}</span><span>{money(order.amountReceived)}</span></div>
        <div className="flex justify-between"><span>{tr('Change')}</span><span>{money(order.changeGiven)}</span></div></>}
      <div className="mt-3 text-center">{tr('Thank you. Visit again!')}</div>
    </div>
  );
}

export function BillModal({ order, onClose }) {
  const toast = useToast();
  const { data: shop } = useApi('/settings', {}, toast.error);
  return (
    <Modal title={`Bill ${order.orderId}`} onClose={onClose}>
      <Bill order={order} shop={shop} />
      <div className="mt-4 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>{tr('Close')}</button>
        <button className="btn-primary" onClick={() => window.print()}>{tr('Print bill')}</button>
      </div>
    </Modal>
  );
}
