import { useState } from 'react';
import {
  Users,
  Store,
  Package,
  ClipboardList,
  IndianRupee,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useAdminDashboard } from '../hooks/useAdminDashboard';
import StatCard from '../components/admin/StatCard';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';
import { formatCurrency } from '../utils/formatCurrency';

const RANGE_OPTIONS = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: '1y', label: '1 year' },
];

const PIE_COLORS = ['#c1502e', '#2f5d50', '#dd7c4c', '#4a433c', '#eda078', '#82311c', '#a53f23', '#f5c3ab'];

function ChartEmptyState({ message }) {
  return (
    <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-line text-sm text-ink-soft">
      {message}
    </div>
  );
}

export default function DashboardPage() {
  const [range, setRange] = useState('30d');
  const { data, isLoading, isError, refetch } = useAdminDashboard(range);

  if (isLoading) return <FullPageSpinner />;
  if (isError || !data) {
    return <ErrorState message="We couldn't load the dashboard." onRetry={refetch} />;
  }

  const { metrics, revenueSeries, ordersSeries, categoryDistribution } = data;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl text-ink">Dashboard</h1>
        <div className="flex gap-1 rounded-full border border-line bg-white p-1">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRange(opt.value)}
              className={
                'rounded-full px-3 py-1.5 text-xs font-medium transition ' +
                (range === opt.value ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink')
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total Users" value={metrics.totalUsers.toLocaleString('en-IN')} />
        <StatCard icon={Store} label="Total Sellers" value={metrics.totalSellers.toLocaleString('en-IN')} />
        <StatCard icon={Package} label="Total Products" value={metrics.totalProducts.toLocaleString('en-IN')} />
        <StatCard icon={ClipboardList} label="Total Orders" value={metrics.totalOrders.toLocaleString('en-IN')} />
        <StatCard icon={IndianRupee} label="Total Revenue" value={formatCurrency(metrics.totalRevenue)} />
        <StatCard icon={Clock} label="Pending Orders" value={metrics.pendingOrders.toLocaleString('en-IN')} tone="warning" />
        <StatCard
          icon={AlertTriangle}
          label="Low Stock Products"
          value={metrics.lowStockProducts.toLocaleString('en-IN')}
          tone="warning"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-ink-soft">Revenue over time</h2>
          {revenueSeries.length === 0 ? (
            <ChartEmptyState message="No paid orders in this period yet." />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={revenueSeries}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#c1502e" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#c1502e" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4dcd0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#4a433c' }} tickLine={false} axisLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#4a433c' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCurrency(v)}
                  width={72}
                />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Area type="monotone" dataKey="revenue" stroke="#c1502e" fill="url(#revenueFill)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-ink-soft">Orders over time</h2>
          {ordersSeries.length === 0 ? (
            <ChartEmptyState message="No orders placed in this period yet." />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={ordersSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4dcd0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#4a433c' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#4a433c' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="orders" fill="#2f5d50" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-white p-5 lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-ink-soft">
            Product distribution by category
          </h2>
          {categoryDistribution.length === 0 ? (
            <ChartEmptyState message="No active products yet." />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={categoryDistribution}
                  dataKey="count"
                  nameKey="category"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                >
                  {categoryDistribution.map((entry, index) => (
                    // eslint-disable-next-line react/no-array-index-key
                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
