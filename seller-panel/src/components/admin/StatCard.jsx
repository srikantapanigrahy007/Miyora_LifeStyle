import { cn } from '../../utils/cn';

export default function StatCard({ icon: Icon, label, value, tone = 'default' }) {
  const toneClass = tone === 'warning' ? 'bg-amber-50 text-amber-600' : 'bg-brand-50 text-brand-600';

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5">
      <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', toneClass)}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium uppercase tracking-wide text-ink-soft">{label}</p>
        <p className="mt-0.5 truncate text-xl font-semibold text-ink">{value}</p>
      </div>
    </div>
  );
}
