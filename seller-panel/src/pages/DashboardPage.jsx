import { Package, CheckCircle2, XCircle, AlertTriangle, PackageX, ClipboardList, IndianRupee } from 'lucide-react';
import { useSellerDashboard } from '../hooks/useSellerDashboard';
import StatCard from '../components/admin/StatCard';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';
import { formatCurrency } from '../utils/formatCurrency';

export default function DashboardPage() {
  const { data, isLoading, isError, refetch } = useSellerDashboard();

  if (isLoading) return <FullPageSpinner />;
  if (isError || !data) {
    return <ErrorState message="We couldn't load your dashboard." onRetry={refetch} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl text-ink">Dashboard</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Package} label="Total Products" value={data.totalProducts.toLocaleString('en-IN')} />
        <StatCard icon={CheckCircle2} label="Active Products" value={data.activeProducts.toLocaleString('en-IN')} />
        <StatCard icon={XCircle} label="Inactive Products" value={data.inactiveProducts.toLocaleString('en-IN')} />
        <StatCard icon={AlertTriangle} label="Low Stock" value={data.lowStockProducts.toLocaleString('en-IN')} tone="warning" />
        <StatCard icon={PackageX} label="Out of Stock" value={data.outOfStockProducts.toLocaleString('en-IN')} tone="warning" />
        <StatCard icon={ClipboardList} label="Orders" value={data.orders.toLocaleString('en-IN')} />
        <StatCard icon={IndianRupee} label="Revenue" value={formatCurrency(data.revenue)} />
      </div>

      {data.totalProducts === 0 && (
        <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-center text-sm text-ink-soft">
          You haven&apos;t added any products yet — once you do, your stats will show up here.
        </p>
      )}
    </div>
  );
}
