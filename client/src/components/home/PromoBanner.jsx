import { Truck, RotateCcw, ShieldCheck } from 'lucide-react';

const items = [
  { icon: Truck, title: 'Free shipping', desc: 'On every order, no minimum' },
  { icon: RotateCcw, title: 'Easy returns', desc: '7-day returns after delivery' },
  { icon: ShieldCheck, title: 'Secure checkout', desc: 'Your payments, protected' },
];

export default function PromoBanner() {
  return (
    <section className="mt-16 grid grid-cols-1 gap-4 rounded-2xl border border-line bg-white p-6 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.title} className="flex items-center gap-3">
          <item.icon size={22} className="text-brand-500" />
          <div>
            <p className="text-sm font-semibold text-ink">{item.title}</p>
            <p className="text-xs text-ink-soft">{item.desc}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
