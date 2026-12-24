import axios from 'axios';
import { API_BASE_URL, AUTH_AUDIENCE } from '../constants/config';
import { useAuthStore } from '../store/authStore';
import { withRefreshLock } from '../utils/refreshLock';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// A single in-flight refresh is shared across concurrent 401s so a page that fires
// several requests at once doesn't trigger a refresh-token race.
let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || '';
    const isAuthFlowEndpoint =
      url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh-token');

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthFlowEndpoint) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = withRefreshLock(() =>
            apiClient.post('/auth/refresh-token', { audience: AUTH_AUDIENCE })
          ).finally(() => {
            refreshPromise = null;
          });
        }
        const { data } = await refreshPromise;
        const newAccessToken = data.data.accessToken;
        useAuthStore.getState().setAccessToken(newAccessToken);
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        useAuthStore.getState().clearAuth();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
