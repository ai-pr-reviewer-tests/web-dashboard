import { apiClient } from './client';
import type { User, Payment, DashboardMetrics, AppSettings } from '../types';

export const usersApi = {
  list: (page = 1, perPage = 20) =>
    apiClient.get<User[]>('/users', { params: { page, perPage } }),

  getById: (id: string) =>
    apiClient.get<User>(`/users/${id}`),

  update: (id: string, data: Partial<User>) =>
    apiClient.put<User>(`/users/${id}`, data),

  deactivate: (id: string) =>
    apiClient.post<void>(`/users/${id}/deactivate`),
};

export const paymentsApi = {
  list: (page = 1, perPage = 20, status?: string) =>
    apiClient.get<Payment[]>('/payments', { params: { page, perPage, status } }),

  getById: (id: string) =>
    apiClient.get<Payment>(`/payments/${id}`),

  refund: (id: string, reason: string) =>
    apiClient.post<Payment>(`/payments/${id}/refund`, { reason }),
};

export const dashboardApi = {
  getMetrics: () =>
    apiClient.get<DashboardMetrics>('/dashboard/metrics'),
};

export const settingsApi = {
  get: () =>
    apiClient.get<AppSettings>('/settings'),

  update: (settings: Partial<AppSettings>) =>
    apiClient.put<AppSettings>('/settings', settings),
};
