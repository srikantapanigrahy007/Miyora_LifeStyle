import { Link, useParams } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import { useOrder } from '../hooks/useOrders';
import Button from '../components/common/Button';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';
import { BRAND_NAME } from '../constants/config';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 });

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function InvoicePage() {
  const { id } = useParams();
  const { data: order, isLoading, isError, refetch } = useOrder(id);

  if (isLoading) return <FullPageSpinner />;
  if (isError || !order) {
    return (
      <ErrorState
        title="Invoice not found"
        message="This order doesn't exist or you don't have access to it."
        onRetry={refetch}
      />
    );
  }

  if (!order.razorpayPaymentId || !['PAID', 'REFUNDED'].includes(order.paymentStatus)) {
    return (
      <ErrorState title="No invoice yet" message="An invoice is available once the order has been paid." />
    );
  }

  const address = order.shippingAddress;
  const refundStatus = order.refundStatus || 'NONE';

  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Button as={Link} to={`/orders/${order._id}`} variant="ghost" size="sm">
          <ArrowLeft size={16} />
          Back to order
        </Button>
        <Button onClick={() => window.print()} size="sm">
          <Printer size={16} />
          Print / Save as PDF
        </Button>
      </div>

      <div className="invoice-sheet rounded-2xl border border-line bg-white p-6 text-sm text-ink sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
          <div>
            <p className="font-display text-2xl">{BRAND_NAME}</p>
            <p className="mt-1 text-xs text-ink-soft">Order invoice</p>
          </div>
          <div className="text-right">
            <h1 className="text-xl font-semibold uppercase tracking-wide">Invoice</h1>
            <p className="mt-1 text-xs text-ink-soft">Invoice no: INV-{order.orderNumber}</p>
            <p className="text-xs text-ink-soft">Order date: {formatDate(order.createdAt)}</p>
            <p className="text-xs text-ink-soft">Payment ID: {order.razorpayPaymentId}</p>
          </div>
        </div>

        <div className="border-b border-line py-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Ship to</p>
          <p className="mt-1 font-medium">{address.fullName}</p>
          <p className="text-ink-soft">
            {address.line1}
            {address.line2 ? `, ${address.line2}` : ''}
          </p>
          <p className="text-ink-soft">
            {address.city}, {address.state} {address.postalCode}
          </p>
          <p className="text-ink-soft">{address.country}</p>
          <p className="text-ink-soft">Phone: {address.phone}</p>
        </div>

        <div className="overflow-x-auto py-6">
          <table className="w-full min-w-[520px] text-left">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
                <th className="py-2 pr-2 font-medium">Item</th>
                <th className="py-2 pr-2 font-medium">SKU</th>
                <th className="py-2 pr-2 text-right font-medium">Qty</th>
                <th className="py-2 pr-2 text-right font-medium">Unit price</th>
                <th className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, idx) => (
                <tr key={`${item.product}-${item.variantId || idx}`} className="border-b border-line last:border-0">
                  <td className="py-2 pr-2">{item.productName}</td>
                  <td className="py-2 pr-2 text-ink-soft">{item.sku}</td>
                  <td className="py-2 pr-2 text-right">{item.quantity}</td>
                  <td className="py-2 pr-2 text-right">{inr.format(item.unitPrice)}</td>
                  <td className="py-2 text-right">{inr.format(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ml-auto flex w-full max-w-xs flex-col gap-1.5 border-t border-line pt-4">
          <div className="flex justify-between text-ink-soft">
            <span>Subtotal</span>
            <span className="text-ink">{inr.format(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>Shipping</span>
            <span className="text-ink">{inr.format(order.shippingAmount || 0)}</span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>Discount</span>
            <span className="text-ink">-{inr.format(order.discountAmount || 0)}</span>
          </div>
          <div className="mt-1 flex justify-between border-t border-line pt-2 text-base font-semibold">
            <span>Total (INR)</span>
            <span>{inr.format(order.totalAmount)}</span>
          </div>
          {refundStatus !== 'NONE' && (
            <div className="mt-2 flex justify-between text-ink-soft">
              <span>Refund</span>
              <span className="text-ink">
                {refundStatus}
                {order.refundAmount ? ` · ${inr.format(order.refundAmount)}` : ''}
              </span>
            </div>
          )}
        </div>

        <p className="mt-8 text-center text-xs text-ink-soft">Thank you for shopping with {BRAND_NAME}.</p>
      </div>
    </div>
  );
}
