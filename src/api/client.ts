import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import type { ApiResponse, ApiError } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://api.dashboard.example.com';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: true,
    });

    this.client.interceptors.request.use((config) => {
      const token = this.getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response) {
          const apiError: ApiError = {
            message: error.response.data?.message || 'An error occurred',
            code: error.response.data?.code || 'UNKNOWN_ERROR',
            statusCode: error.response.status,
            details: error.response.data?.details,
          };

          if (error.response.status === 401) {
            this.handleUnauthorized();
          }

          return Promise.reject(apiError);
        }
        return Promise.reject({
          message: 'Network error',
          code: 'NETWORK_ERROR',
          statusCode: 0,
        } as ApiError);
      }
    );
  }

  private getAccessToken(): string | null {
    try {
      const stored = localStorage.getItem('dashboard_tokens');
      if (!stored) return null;
      const tokens = JSON.parse(stored);
      return tokens.accessToken || null;
    } catch {
      return null;
    }
  }

  private handleUnauthorized(): void {
    localStorage.removeItem('dashboard_tokens');
    localStorage.removeItem('dashboard_user');
    window.location.href = '/login';
  }

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.get<ApiResponse<T>>(url, config);
    return response.data;
  }

  async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.post<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  async put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.put<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.delete<ApiResponse<T>>(url, config);
    return response.data;
  }
}

export const apiClient = new ApiClient();
