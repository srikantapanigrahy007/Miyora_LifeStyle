import apiClient from './apiClient';

export const getAdminUsers = (params = {}) => apiClient.get('/admin/users', { params }).then((r) => r.data.data);

export const getAdminUser = (id) => apiClient.get(`/admin/users/${id}`).then((r) => r.data.data.user);

export const updateUserStatus = ({ id, isActive }) =>
  apiClient.patch(`/admin/users/${id}/status`, { isActive }).then((r) => r.data.data.user);

export const updateUserRole = ({ id, role }) =>
  apiClient.patch(`/admin/users/${id}/role`, { role }).then((r) => r.data.data.user);

export const getAdminSellers = (params = {}) => apiClient.get('/admin/sellers', { params }).then((r) => r.data.data);

export const getSellerApplications = (params = {}) =>
  apiClient.get('/admin/seller-applications', { params }).then((r) => r.data.data);

export const approveSellerApplication = (id) =>
  apiClient.patch(`/admin/seller-applications/${id}/approve`).then((r) => r.data.data.application);

export const rejectSellerApplication = ({ id, reason }) =>
  apiClient.patch(`/admin/seller-applications/${id}/reject`, reason ? { reason } : {}).then((r) => r.data.data.application);
