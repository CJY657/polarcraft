/**
 * API Client Configuration
 * API 客户端配置
 *
 * Authentication is handled via HTTP-only cookies
 * 认证通过 HTTP-only cookie 处理
 */

import { describeApiBaseUrl, resolveApiBaseUrl } from './api-base';

const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_URL);
const API_TARGET = describeApiBaseUrl(API_BASE_URL);

export function resolveApiEndpoint(endpoint: string): string {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${normalizedEndpoint}`;
}

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/**
 * Return the payload of a successful response, or throw the server-provided
 * error message (falling back to the given one). Mirrors the historical
 * per-call `response.success && response.data` unwrap used by the services.
 */
export function unwrapApiData<T>(response: ApiResponse<T>, fallbackMessage: string): T {
  if (response.success && response.data) {
    return response.data;
  }
  throw new Error(response.error?.message || fallbackMessage);
}

/**
 * Throw the server-provided error message (falling back to the given one)
 * unless the response reports success. For endpoints without a payload.
 */
export function ensureApiSuccess(response: ApiResponse<unknown>, fallbackMessage: string): void {
  if (!response.success) {
    throw new Error(response.error?.message || fallbackMessage);
  }
}

export class ApiRequestError extends Error {
  code?: string;
  details?: unknown;
  status?: number;

  constructor(
    message: string,
    options: { code?: string; details?: unknown; status?: number } = {}
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = options.code;
    this.details = options.details;
    this.status = options.status;
  }
}

async function parseApiResponse<T = unknown>(response: Response): Promise<ApiResponse<T>> {
  const text = await response.text();

  if (!text) {
    return { success: response.ok };
  }

  try {
    return JSON.parse(text) as ApiResponse<T>;
  } catch {
    throw new Error(
      response.ok
        ? 'Server returned an unexpected response'
        : `Request failed with status ${response.status}`
    );
  }
}

function normalizeRequestError(error: unknown, url: string): Error {
  if (error instanceof ApiRequestError) {
    return error;
  }

  if (
    error instanceof TypeError &&
    (error.message.includes('Failed to fetch') || error.message.includes('NetworkError'))
  ) {
    const sameOriginHint =
      API_BASE_URL === ''
        ? '当前是同域 /api 请求，请优先检查后端服务日志、实例重启、上传目录权限，以及 /api/health 返回中的 checks.uploads 和上传超时。'
        : '';
    return new Error(
      `无法连接到接口服务。请求: ${url}；API: ${API_TARGET}。请检查 VITE_API_URL、CORS、HTTPS，以及 API 服务是否在线。${sameOriginHint}`
    );
  }

  return error instanceof Error ? error : new Error('Unknown request error');
}

// Token refresh state management
// Token 刷新状态管理
let isRefreshing = false;
let refreshPromise: Promise<void> | null = null;
let failedQueue: Array<{
  resolve: () => void;
  reject: (error: Error) => void;
}> = [];

/**
 * Process the failed request queue
 * 处理失败的请求队列
 */
function processQueue(error: Error | null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
}

/**
 * Refresh access token via cookie
 * 通过 cookie 刷新访问令牌
 */
async function refreshAccessToken(): Promise<void> {
  // If already refreshing, return existing promise (avoid concurrent refresh)
  // 如果正在刷新，返回现有的 Promise（避免并发刷新）
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include', // Send cookies
      body: JSON.stringify({}), // Backend reads from cookie
    });

    if (!response.ok) {
      throw new Error('Token refresh failed');
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error('Invalid refresh response');
    }
    // New tokens are set via cookie by backend
    // 新 token 由后端通过 cookie 设置
  })();

  try {
    await refreshPromise;
  } finally {
    isRefreshing = false;
    refreshPromise = null;
  }
}

/**
 * API request wrapper with automatic token refresh
 * API 请求包装器（带自动 token 刷新）
 */
async function request<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;

  const makeRequest = async (): Promise<Response> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };
    return fetch(url, {
      ...options,
      headers,
      credentials: 'include', // Send cookies with every request
    });
  };

  try {
    const response = await makeRequest();
    const data = await parseApiResponse<T>(response);

    // Handle 401 error - attempt to refresh token
    // 处理 401 错误 - 尝试刷新 token
    if (response.status === 401 && !endpoint.includes('/auth/')) {
      // If already refreshing, queue this request
      // 如果正在刷新，将请求加入队列
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: () => {
              // Retry request after refresh
              // 刷新后重试请求
              makeRequest()
                .then((res) => res.json())
                .then(resolve)
                .catch(reject);
            },
            reject,
          });
        });
      }

      try {
        await refreshAccessToken();
        // Retry original request
        // 重试原始请求
        const retryResponse = await makeRequest();
        const retryData = await retryResponse.json();

        if (!retryResponse.ok) {
          throw new ApiRequestError(
            retryData.error?.message || 'Request failed after refresh',
            {
              code: retryData.error?.code,
              details: retryData.error?.details,
              status: retryResponse.status,
            }
          );
        }

        processQueue(null);
        return retryData;
      } catch (refreshError) {
        processQueue(refreshError as Error);
        // Trigger logout event for AuthContext to handle
        // 触发登出事件，让 AuthContext 处理
        window.dispatchEvent(new CustomEvent('auth:logout'));
        throw refreshError;
      }
    }

    if (!response.ok) {
      throw new ApiRequestError(data.error?.message || data.message || 'Request failed', {
        code: data.error?.code,
        details: data.error?.details,
        status: response.status,
      });
    }

    return data;
  } catch (error) {
    const normalizedError = normalizeRequestError(error, url);
    console.error('API request error:', normalizedError);
    throw normalizedError;
  }
}

/**
 * API Client Methods
 * API 客户端方法
 */
export const api = {
  get: <T = unknown>(endpoint: string) => request<T>(endpoint, { method: 'GET' }),

  post: <T = unknown>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  put: <T = unknown>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  patch: <T = unknown>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  delete: <T = unknown>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, {
      method: 'DELETE',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }),

  /**
   * Upload a file using FormData
   * 使用 FormData 上传文件
   */
  upload: async <T = unknown>(
    endpoint: string,
    file: File,
    additionalData?: Record<string, string>
  ): Promise<ApiResponse<T>> => {
    const url = `${API_BASE_URL}${endpoint}`;
    const formData = new FormData();

    if (additionalData) {
      Object.entries(additionalData).forEach(([key, value]) => {
        formData.append(key, value);
      });
    }

    formData.append('file', file);

    const makeUploadRequest = async (): Promise<Response> =>
      fetch(url, {
        method: 'POST',
        body: formData,
        credentials: 'include',
        // Don't set Content-Type - let browser set it with boundary
      });

    try {
      const response = await makeUploadRequest();
      const data = await parseApiResponse<T>(response);

      if (response.status === 401 && !endpoint.includes('/auth/')) {
        await refreshAccessToken();
        const retryResponse = await makeUploadRequest();
        const retryData = await parseApiResponse<T>(retryResponse);

        if (!retryResponse.ok) {
          throw new Error(retryData.error?.message || retryData.message || 'Upload failed');
        }

        return retryData;
      }

      if (!response.ok) {
        throw new Error(data.error?.message || data.message || 'Upload failed');
      }

      return data;
    } catch (error) {
      const normalizedError = normalizeRequestError(error, url);
      console.error('API upload error:', normalizedError);
      throw normalizedError;
    }
  },

  // Token is managed via HTTP-only cookie, these are kept for compatibility
  // Token 通过 HTTP-only cookie 管理，以下方法保留用于兼容
  setToken: () => {
    console.warn('Token is managed via cookie, this method has no effect');
  },

  removeToken: () => {
    console.warn('Token is managed via cookie, call logout API instead');
  },

  getToken: () => {
    // Cannot read httpOnly cookie from JS
    // 无法从 JS 读取 httpOnly cookie
    return null;
  },

  hasToken: () => {
    // Cannot determine from JS, assume true
    // 无法从 JS 判断，假设有
    return true;
  },
};

export type { ApiResponse };
