import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Plus } from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { useAddresses, useAddAddress } from '../hooks/useAddresses';
import { useCreatePaymentOrder, useVerifyPayment } from '../hooks/useOrders';
import { useAuth } from '../hooks/useAuth';
import AddressCard from '../components/address/AddressCard';
import AddressForm from '../components/address/AddressForm';
import ImageWithFallback from '../components/common/ImageWithFallback';
import Button from '../components/common/Button';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';
import { formatCurrency } from '../utils/formatCurrency';
import { loadRazorpayScript } from '../utils/loadRazorpayScript';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: cart, isLoading: cartLoading, isError: cartError, refetch: refetchCart } = useCart();
  const { data: addresses, isLoading: addressesLoading } = useAddresses();
  const addAddress = useAddAddress();
  const createPaymentOrder = useCreatePaymentOrder();
  const verifyPayment = useVerifyPayment();

  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | creating | awaitingPayment | verifying
  const [paymentError, setPaymentError] = useState('');

  // Derived during render rather than synced via an effect: falls back to the
  // customer's default (or first) address until they explicitly pick one.
  const effectiveAddressId =
    selectedAddressId ?? (addresses?.find((a) => a.isDefault) || addresses?.[0])?._id ?? null;

  useEffect(() => {
    if (!cartLoading && !cartError && cart && cart.items.length === 0) {
      navigate('/cart', { replace: true });
    }
  }, [cart, cartLoading, cartError, navigate]);

  if (cartLoading || addressesLoading) return <FullPageSpinner />;
  if (cartError) return <ErrorState message="We couldn't load your cart." onRetry={refetchCart} />;
  if (!cart || cart.items.length === 0) return <FullPageSpinner />;

  const hasUnavailable = cart.items.some((item) => !item.available);

  async function handleAddAddress(data) {
    try {
      const updated = await addAddress.mutateAsync(data);
      const newest = updated[updated.length - 1];
      setSelectedAddressId(newest._id);
      setShowAddForm(false);
    } catch {
      // AddressForm surfaces addAddress.error via its `error` prop already.
    }
  }

  async function handleProceedToPayment() {
    if (!effectiveAddressId) {
      setPaymentError('Please select a delivery address.');
      return;
    }
    if (hasUnavailable) {
      setPaymentError('Some items in your cart are unavailable. Please review your cart before checking out.');
      return;
    }

    setPaymentError('');
    setPhase('creating');

    let created;
    try {
      created = await createPaymentOrder.mutateAsync(effectiveAddressId);
    } catch (err) {
      setPaymentError(err.response?.data?.message || 'Could not start checkout. Please try again.');
      setPhase('idle');
      return;
    }

    const { order, razorpay } = created;

    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded || !window.Razorpay) {
      setPaymentError('Could not load the payment gateway. Please check your connection and try again.');
      setPhase('idle');
      return;
    }

    setPhase('awaitingPayment');

    const rzp = new window.Razorpay({
      key: razorpay.keyId,
      amount: razorpay.amount,
      currency: razorpay.currency,
      order_id: razorpay.orderId,
      name: 'Miyora Lifestyle',
      description: `Order ${order.orderNumber}`,
      prefill: { name: user?.name, email: user?.email },
      theme: { color: '#c1502e' },
      handler: async (response) => {
        setPhase('verifying');
        try {
          const verifiedOrder = await verifyPayment.mutateAsync({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          navigate(`/orders/${verifiedOrder._id}`, { replace: true, state: { justPlaced: true } });
        } catch (err) {
          setPaymentError(
            err.response?.data?.message ||
              'We could not verify your payment. If an amount was deducted, it will be reconciled — please check your orders shortly.'
          );
          setPhase('idle');
        }
      },
      modal: {
        ondismiss: () => setPhase('idle'),
      },
    });

    rzp.on('payment.failed', (response) => {
      setPaymentError(response.error?.description || 'Payment failed. Please try again.');
      setPhase('idle');
    });

    rzp.open();
  }

  const busy = phase !== 'idle';
  const payLabel =
    phase === 'creating'
      ? 'Preparing payment...'
      : phase === 'awaitingPayment'
        ? 'Waiting for payment...'
        : phase === 'verifying'
          ? 'Confirming order...'
          : 'Proceed to Payment';

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display mb-6 text-2xl text-ink sm:text-3xl">Checkout</h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-soft">Delivery Address</h2>
              {!showAddForm && (
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
                >
                  <Plus size={14} /> Add new address
                </button>
              )}
            </div>

            {addresses && addresses.length > 0 && !showAddForm && (
              <div className="flex flex-col gap-3">
                {addresses.map((address) => (
                  <AddressCard
                    key={address._id}
                    address={address}
                    selected={effectiveAddressId === address._id}
                    onSelect={setSelectedAddressId}
                  />
                ))}
              </div>
            )}

            {(showAddForm || !addresses || addresses.length === 0) && (
              <AddressForm
                onSubmit={handleAddAddress}
                onCancel={addresses && addresses.length > 0 ? () => setShowAddForm(false) : undefined}
                submitting={addAddress.isPending}
                error={addAddress.error?.response?.data?.message}
              />
            )}
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-soft">Order Items</h2>
            <div className="rounded-2xl border border-line bg-white px-4 sm:px-6">
              {cart.items.map((item) => (
                <div key={item._id} className="flex gap-4 border-b border-line py-4 last:border-0">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-paper-muted">
                    <ImageWithFallback src={item.image} alt={item.name} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium text-ink">{item.name}</p>
                    {Object.entries(item.selectedAttributes || {}).length > 0 && (
                      <p className="text-xs text-ink-soft">
                        {Object.entries(item.selectedAttributes)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(' · ')}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-ink-soft">Qty {item.quantity}</p>
                    {!item.available && (
                      <p className="mt-1 text-xs font-medium text-red-600">{item.unavailableReason}</p>
                    )}
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-ink">{formatCurrency(item.subtotal)}</p>
                </div>
              ))}
            </div>
            {hasUnavailable && (
              <p className="mt-2 text-xs font-medium text-amber-600">
                Some items need attention —{' '}
                <Link to="/cart" className="underline">
                  review your cart
                </Link>
                .
              </p>
            )}
          </section>
        </div>

        <div className="h-fit rounded-2xl border border-line bg-paper-muted/40 p-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg text-ink">Price Details</h2>
          <div className="mt-4 flex flex-col gap-2 text-sm">
            <div className="flex items-center justify-between text-ink-soft">
              <span>Subtotal</span>
              <span className="text-ink">{formatCurrency(cart.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-ink-soft">
              <span>Shipping</span>
              <span className="text-ink">Free</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-base font-semibold text-ink">
              <span>Total</span>
              <span>{formatCurrency(cart.subtotal)}</span>
            </div>
          </div>

          {paymentError && (
            <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{paymentError}</p>
          )}

          <Button
            onClick={handleProceedToPayment}
            disabled={busy || !effectiveAddressId || hasUnavailable}
            className="mt-5 w-full"
            size="lg"
          >
            {payLabel}
          </Button>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-ink-soft">
            <ShieldCheck size={14} className="text-accent-emerald" />
            Payments are securely processed by Razorpay
          </p>
        </div>
      </div>
    </div>
  );
}
