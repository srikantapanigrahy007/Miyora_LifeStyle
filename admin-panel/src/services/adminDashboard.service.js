import apiClient from './apiClient';

export const getAdminDashboard = (params = {}) =>
  apiClient.get('/admin/dashboard', { params }).then((r) => r.data.data);
