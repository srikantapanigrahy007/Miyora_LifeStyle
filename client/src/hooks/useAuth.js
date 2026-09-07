import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import * as authService from '../services/auth.service';
import { queryKeys } from '../constants/queryKeys';

// Runs once at app start: tries to silently exchange the httpOnly refresh cookie
// (if any) for a fresh access token, then loads the current user. Never throws —
// a failure just means "not logged in".
//
// Module-level (not per-render) so React StrictMode's intentional double-invoke of
// this effect in dev can't fire two real refresh-token requests back to back: the
// backend rotates the refresh token on every use and treats a second request still
// bearing the now-stale token as replay/theft, revoking the session it just created
// (see server's auth.service.js#rotateRefreshToken's reuse-detection). The second
// invocation here just awaits the same in-flight promise instead of issuing its own
// request.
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

  const register = async (payload) => {
    const res = await authService.register(payload);
    setAuth(res.data.user, res.data.accessToken);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      clearAuth();
      // Drop any previously-authenticated user's commerce state so it can never
      // flash for the next person who logs in on this tab.
      queryClient.removeQueries({ queryKey: queryKeys.cart });
      queryClient.removeQueries({ queryKey: queryKeys.wishlist });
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

