import { create } from 'zustand';

// status: 'idle' (before bootstrap runs) | 'loading' | 'authenticated' | 'unauthenticated'
export const useAuthStore = create((set) => ({
  user: null,
  accessToken: null,
  status: 'idle',
  setStatus: (status) => set({ status }),
  setAccessToken: (accessToken) => set({ accessToken }),
  setAuth: (user, accessToken) => set({ user, accessToken, status: 'authenticated' }),
  clearAuth: () => set({ user: null, accessToken: null, status: 'unauthenticated' }),
}));
