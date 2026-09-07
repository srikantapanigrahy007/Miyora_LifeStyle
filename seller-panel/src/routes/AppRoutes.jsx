import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import SellerRoute from './SellerRoute';
import SellerLayout from '../layouts/SellerLayout';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import GoogleCallbackPage from '../pages/GoogleCallbackPage';
import { FullPageSpinner } from '../components/common/Spinner';

// Route-level code-splitting: each seller section only downloads when actually
// visited (e.g. the product editor's variant/attribute/image editors don't need to
// load just to view the orders list).
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const ProductsPage = lazy(() => import('../pages/ProductsPage'));
const ProductEditorPage = lazy(() => import('../pages/ProductEditorPage'));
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
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />

      <Route
        element={
          <SellerRoute>
            <SellerLayout />
          </SellerRoute>
        }
      >
        <Route path="/" element={<LazyPage><DashboardPage /></LazyPage>} />
        <Route path="/products" element={<LazyPage><ProductsPage /></LazyPage>} />
        <Route path="/products/new" element={<LazyPage><ProductEditorPage /></LazyPage>} />
        <Route path="/products/:id/edit" element={<LazyPage><ProductEditorPage /></LazyPage>} />
        <Route path="/inventory" element={<LazyPage><InventoryPage /></LazyPage>} />
        <Route path="/orders" element={<LazyPage><OrdersPage /></LazyPage>} />
        <Route path="/orders/:id" element={<LazyPage><OrderDetailPage /></LazyPage>} />
        <Route path="/reviews" element={<LazyPage><ReviewsPage /></LazyPage>} />
        <Route path="*" element={<LazyPage><NotFoundPage /></LazyPage>} />
      </Route>
    </Routes>
  );
}
