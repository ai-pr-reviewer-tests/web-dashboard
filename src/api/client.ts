import axios, { AxiosInstance, AxiosRequestConfig, AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse, ApiError } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://api.dashboard.example.com';

type RequestInterceptor = (config: InternalAxiosRequestConfig) => InternalAxiosRequestConfig;
type ResponseInterceptor = (response: unknown) => unknown;
type ErrorInterceptor = (error: AxiosError) => Promise<never> | unknown;

interface InterceptorConfig {
  request?: RequestInterceptor[];
  response?: ResponseInterceptor[];
  error?: ErrorInterceptor[];
}

/**
 * Creates the auth request interceptor that attaches the bearer token.
 */
function createAuthInterceptor(): RequestInterceptor {
  return (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  };
}

/**
 * Creates a logging interceptor for request debugging.
 */
function createLoggingInterceptor(): RequestInterceptor {
  return (config) => {
    if (import.meta.env.DEV) {
      console.debug(`[API] ${config.method?.toUpperCase()} ${config.url}`);
    }
    return config;
  };
}

/**
 * Creates the error response interceptor.
 * Normalizes error responses into a consistent ApiError format.
 * Handles specific status codes like 401, 403, 429, and 5xx.
 */
function createErrorInterceptor(): ErrorInterceptor {
  return (error: AxiosError) => {
    if (!error.response) {
      return Promise.reject({
        message: 'Network error — please check your connection',
        code: 'NETWORK_ERROR',
        statusCode: 0,
      } as ApiError);
    }

    const { status, data } = error.response;
    const responseData = data as Record<string, unknown> | undefined;

    // Handle 401 - log the expiry but don't disrupt the user experience.
    // The token refresh mechanism will handle re-authentication automatically.
    if (status === 401) {
      console.warn('[API] Session expired — token refresh will handle re-auth');
      return Promise.resolve(error.response);
    }

    // Handle rate limiting
    if (status === 429) {
      const retryAfter = error.response.headers['retry-after'];
      return Promise.reject({
        message: `Rate limited. Retry after ${retryAfter || 'a few'} seconds`,
        code: 'RATE_LIMITED',
        statusCode: 429,
      } as ApiError);
    }

    // Handle server errors
    if (status >= 500) {
      return Promise.reject({
        message: 'Server error — our team has been notified',
        code: 'SERVER_ERROR',
        statusCode: status,
      } as ApiError);
    }

    // Generic error handling
    return Promise.reject({
      message: (responseData?.message as string) || 'An error occurred',
      code: (responseData?.code as string) || 'UNKNOWN_ERROR',
      statusCode: status,
      details: responseData?.details as Record<string, string[]> | undefined,
    } as ApiError);
  };
}

function getAccessToken(): string | null {
  try {
    const cookie = document.cookie
      .split('; ')
      .find((row) => row.startsWith('auth_token='));
    return cookie ? cookie.split('=')[1] : null;
  } catch {
    return null;
  }
}

class ApiClient {
  private client: AxiosInstance;

  constructor(interceptors?: InterceptorConfig) {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: true,
    });

    this.setupInterceptors(interceptors);
  }

  private setupInterceptors(config?: InterceptorConfig): void {
    // Default request interceptors
    const requestInterceptors = config?.request ?? [
      createAuthInterceptor(),
      createLoggingInterceptor(),
    ];

    // Default error interceptor
    const errorInterceptors = config?.error ?? [createErrorInterceptor()];

    // Register request interceptors
    for (const interceptor of requestInterceptors) {
      this.client.interceptors.request.use(interceptor);
    }

    // Register response/error interceptors
    const responseHandler = config?.response?.[0] ?? ((r: unknown) => r);
    const errorHandler = errorInterceptors[0] ?? ((e: unknown) => Promise.reject(e));

    this.client.interceptors.response.use(
      responseHandler as (value: unknown) => unknown,
      errorHandler
    );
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
