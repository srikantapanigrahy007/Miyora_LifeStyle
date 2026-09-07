import { PackageSearch } from 'lucide-react';

export default function EmptyState({
  icon: Icon = PackageSearch,
  title = 'Nothing here yet',
  message,
  action,
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-paper-muted/40 px-6 py-16 text-center">
      <Icon size={36} className="text-ink-soft/50" />
      <p className="font-display text-lg text-ink">{title}</p>
      {message && <p className="max-w-sm text-sm text-ink-soft">{message}</p>}
      {action}
    </div>
  );
}
