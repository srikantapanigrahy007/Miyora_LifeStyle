import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import * as authService from '../services/auth.service';

// Runs once at app start: tries to silently exchange the httpOnly refresh cookie
// (if any) for a fresh access token, then loads the current user. Never throws —
// a failure just means "not logged in". The audience-gated refresh (see
// server/src/services/auth.service.js#rotateRefreshToken) means this correctly
// comes back empty if the only session cookie present belongs to a non-seller
// account from a sibling app, rather than briefly showing their data.
//
// Module-level (not per-render) so React StrictMode's intentional double-invoke of
// this effect in dev can't fire two real refresh-token requests back to back: the
// backend rotates the refresh token on every use and treats a second request still
// bearing the now-stale token as replay/theft, revoking the session it just created
// (see rotateRefreshToken's reuse-detection). This was most visible right after a
// Google OAuth redirect — the callback page mounts and this effect fires
// immediately, both StrictMode invocations racing on the exact same cookie value —
// landing on "Google sign-in failed" even though the backend had already succeeded.
// The second invocation here just awaits the same in-flight promise instead of
// issuing its own request.
let bootstrapPromise = null;

function runBootstrap() {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const refreshed = await authService.refreshSession();
      const accessToken = refreshed.data.accessToken;
      useAuthStore.getState().setAccessToken(accessToken);
      const me = await authService.fetchMe();
      return { user: me.data.user, accessToken };
    })().finally(() => {
      bootstrapPromise = null;
    });
  }
  return bootstrapPromise;
}

export function useAuthBootstrap() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const setStatus = useAuthStore((s) => s.setStatus);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');

    runBootstrap()
      .then(({ user, accessToken }) => {
        if (!cancelled) setAuth(user, accessToken);
      })
      .catch(() => {
        if (!cancelled) clearAuth();
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);
  const setAuth = useAuthStore((s) => s.setAuth);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const queryClient = useQueryClient();

  const login = async (payload) => {
    const res = await authService.login(payload);
    setAuth(res.data.user, res.data.accessToken);
    return res.data.user;
  };

  // Registering here always requests SELLER access, but the account only comes
  // back with role:'SELLER' if an admin had already provisioned it some other way
  // — the normal case is a fresh account that's still role:'CUSTOMER' with a
  // PENDING sellerApplication attached (see server's auth.service.js#registerUser).
  // Only set this SPA's auth state when the returned account can actually use it —
  // otherwise SellerRoute would immediately bounce a just-registered, still-pending
  // applicant off to the customer app. RegisterPage reads sellerApplication off the
  // returned user to show the right confirmation screen either way.
  const register = async (payload) => {
    const res = await authService.register(payload);
    if (res.data.user.role === 'SELLER') {
      setAuth(res.data.user, res.data.accessToken);
    }
    return res.data.user;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      clearAuth();
      // Drop this seller's cached data so it can never flash for the next person
      // who logs in on this tab/browser.
      queryClient.removeQueries({ queryKey: ['seller'] });
    }
  };

  return {
    user,
    isAuthenticated: status === 'authenticated',
    isLoading: status === 'idle' || status === 'loading',
    login,
    register,
    logout,
  };
}
