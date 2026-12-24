import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { MessageCircle, X, Send } from 'lucide-react';
import { askShoppingAssistant } from '../../services/ai.service';
import { useAuthStore } from '../../store/authStore';
import { formatCurrency } from '../../utils/formatCurrency';

const WELCOME = {
  role: 'assistant',
  text: 'Hi! Tell me what you are looking for, like "running shoes under 3000", and I will suggest products from our store.',
  products: [],
};

const formatStatus = (status) => status.replaceAll('_', ' ').toLowerCase();

function OrderCard({ order, onClick }) {
  return (
    <Link
      to={`/orders/${order._id}`}
      onClick={onClick}
      className="rounded-lg bg-white px-2 py-1.5 text-xs text-ink hover:text-brand-600"
    >
      <span className="flex items-center justify-between gap-2 font-semibold">
        <span>{order.orderNumber}</span>
        <span className="shrink-0">{formatCurrency(order.totalAmount)}</span>
      </span>
      <span className="block text-ink-soft">
        {new Date(order.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
      </span>
      <span className="line-clamp-2">{order.items.join(', ')}</span>
      <span className="block">Order: {formatStatus(order.orderStatus)}</span>
      <span className="block">Payment: {formatStatus(order.paymentStatus)}</span>
      {order.returnStatus && <span className="block">Return: {formatStatus(order.returnStatus)}</span>}
      {order.refundStatus && <span className="block">Refund: {formatStatus(order.refundStatus)}</span>}
    </Link>
  );
}

export default function ShoppingAssistant() {
  const [open, setOpen] = useState(false);
  const userId = useAuthStore((s) => s.user?.id || 'guest');
  return <AssistantChat key={userId} open={open} setOpen={setOpen} />;
}

function AssistantChat({ open, setOpen }) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([WELCOME]);
  const ask = useMutation({ mutationFn: askShoppingAssistant });

  function handleSubmit(event) {
    event.preventDefault();
    const text = question.trim();
    if (text.length < 2 || ask.isPending) return;

    setMessages((prev) => [...prev, { role: 'user', text, products: [] }]);
    setQuestion('');
    ask.mutate(text, {
      onSuccess: (data) =>
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: data.answer, products: data.products || [], orders: data.orders || [] },
        ]),
      onError: (err) =>
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: err.response?.data?.message || 'Sorry, something went wrong. Please try again.',
            products: [],
          },
        ]),
    });
  }

  return (
    <div className="no-print fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="flex h-[480px] max-h-[75vh] w-[min(92vw,360px)] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-ink">Shopping assistant</p>
              <p className="text-xs text-ink-soft">AI answers from our product list</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close shopping assistant"
              className="rounded-full p-1 text-ink-soft hover:bg-paper-muted"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {messages.map((message, idx) => (
              <div key={idx} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={
                    message.role === 'user'
                      ? 'max-w-[85%] rounded-2xl bg-brand-500 px-3 py-2 text-sm text-white'
                      : 'max-w-[85%] rounded-2xl bg-paper-muted px-3 py-2 text-sm text-ink'
                  }
                >
                  <p className="whitespace-pre-line">{message.text}</p>
                  {message.products.length > 0 && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      {message.products.map((product) => (
                        <Link
                          key={product._id}
                          to={`/products/${product.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between gap-2 rounded-lg bg-white px-2 py-1.5 text-xs text-ink hover:text-brand-600"
                        >
                          <span className="line-clamp-2">{product.name}</span>
                          <span className="shrink-0 font-semibold">{formatCurrency(product.price)}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {message.orders?.length > 0 && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      {message.orders.map((order) => (
                        <OrderCard key={order._id} order={order} onClick={() => setOpen(false)} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {ask.isPending && <p className="text-xs text-ink-soft">Thinking...</p>}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-line px-3 py-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={300}
              placeholder="Ask about products..."
              aria-label="Ask the shopping assistant"
              className="flex-1 rounded-full border border-line px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={ask.isPending || question.trim().length < 2}
              aria-label="Send question"
              className="rounded-full bg-brand-500 p-2 text-white hover:bg-brand-600 disabled:bg-brand-300"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? 'Close shopping assistant' : 'Open shopping assistant'}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500 text-white shadow-lg hover:bg-brand-600"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </div>
  );
}
