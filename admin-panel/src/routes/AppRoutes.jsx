import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import AdminRoute from './AdminRoute';
import AdminLayout from '../layouts/AdminLayout';
import LoginPage from '../pages/LoginPage';
import { FullPageSpinner } from '../components/common/Spinner';

// Route-level code-splitting: each admin section only downloads when actually
// visited. DashboardPage alone pulls in Recharts (the app's single largest
// dependency) — without this, every page (Users, Orders, ...) would pay for that
// weight on first load even if the admin never opens the dashboard.
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const UsersPage = lazy(() => import('../pages/UsersPage'));
const SellersPage = lazy(() => import('../pages/SellersPage'));
const SellerApplicationsPage = lazy(() => import('../pages/SellerApplicationsPage'));
const CategoriesPage = lazy(() => import('../pages/CategoriesPage'));
const BrandsPage = lazy(() => import('../pages/BrandsPage'));
const ProductsPage = lazy(() => import('../pages/ProductsPage'));
const InventoryPage = lazy(() => import('../pages/InventoryPage'));
const OrdersPage = lazy(() => import('../pages/OrdersPage'));
const OrderDetailPage = lazy(() => import('../pages/OrderDetailPage'));
const ReviewsPage = lazy(() => import('../pages/ReviewsPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

function LazyPage({ children }) {
  return <Suspense fallback={<FullPageSpinner />}>{children}</Suspense>;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route path="/" element={<LazyPage><DashboardPage /></LazyPage>} />
        <Route path="/users" element={<LazyPage><UsersPage /></LazyPage>} />
        <Route path="/sellers" element={<LazyPage><SellersPage /></LazyPage>} />
        <Route path="/seller-applications" element={<LazyPage><SellerApplicationsPage /></LazyPage>} />
        <Route path="/categories" element={<LazyPage><CategoriesPage /></LazyPage>} />
        <Route path="/brands" element={<LazyPage><BrandsPage /></LazyPage>} />
        <Route path="/products" element={<LazyPage><ProductsPage /></LazyPage>} />
        <Route path="/inventory" element={<LazyPage><InventoryPage /></LazyPage>} />
        <Route path="/orders" element={<LazyPage><OrdersPage /></LazyPage>} />
        <Route path="/orders/:id" element={<LazyPage><OrderDetailPage /></LazyPage>} />
        <Route path="/reviews" element={<LazyPage><ReviewsPage /></LazyPage>} />
        <Route path="*" element={<LazyPage><NotFoundPage /></LazyPage>} />
      </Route>
    </Routes>
  );
}
