import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { FullPageSpinner } from '../components/common/Spinner';
import { CUSTOMER_URL, ADMIN_URL } from '../constants/config';

// Backend is still the real authorization boundary (every /seller/* API route
// enforces protect + authorize('SELLER') independently, and login/refresh are
// themselves audience-gated — see server/src/services/auth.service.js) — this only
// controls what this SPA renders. An authenticated non-seller never even reaches
// that point: they're bounced to their own app before any seller data is fetched.
export default function SellerRoute({ children }) {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const wrongRole = status === 'authenticated' && user?.role !== 'SELLER';

  useEffect(() => {
    if (!wrongRole) return;
    // Cross-origin — admin-panel, seller-panel, and client are three separate Vite
    // apps, so this must be a hard browser navigation, never a react-router
    // <Navigate> (which can only route within this same app). Because it's a real
    // navigation, the current app unmounts entirely — no redirect loop is possible.
    window.location.replace(user.role === 'ADMIN' ? ADMIN_URL : CUSTOMER_URL);
  }, [wrongRole, user]);

  if (status === 'idle' || status === 'loading') {
    return <FullPageSpinner />;
  }

  if (status !== 'authenticated') {
    return <Navigate to="/login" replace />;
  }

  if (wrongRole) {
    // Brief spinner while the hard redirect above takes effect.
    return <FullPageSpinner />;
  }

  return children;
}
