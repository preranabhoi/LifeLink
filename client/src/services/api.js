/**
 * LifeLink Frontend API Client
 * Configurable HTTP client supporting backend health probes and future feature endpoints.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * Base HTTP request handler with JSON serialization and unified error formatting
 */
export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, headers = {}, timeoutMs = 8000 } = options;

  // Build clean URL
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${normalizedEndpoint}`;

  const requestHeaders = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...headers,
  };

  // Optional Authorization header from localStorage if present
  const token = localStorage.getItem('lifelink_token');
  if (token && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const contentType = response.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');
    const data = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const errorMsg =
        (typeof data === 'object' && data?.message) ||
        `HTTP request failed with status ${response.status}`;
      const error = new Error(errorMsg);
      error.status = response.status;
      error.response = data;
      throw error;
    }

    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      const timeoutError = new Error(`Request timed out after ${timeoutMs}ms`);
      timeoutError.status = 408;
      throw timeoutError;
    }
    throw error;
  }
}

/**
 * API Service Methods
 */
export const api = {
  // Base HTTP helpers
  get: (endpoint, options = {}) => apiRequest(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, body, options = {}) =>
    apiRequest(endpoint, { ...options, method: 'POST', body }),
  put: (endpoint, body, options = {}) =>
    apiRequest(endpoint, { ...options, method: 'PUT', body }),
  delete: (endpoint, options = {}) =>
    apiRequest(endpoint, { ...options, method: 'DELETE' }),

  // Health & Diagnostics Endpoints
  checkHealth: () => apiRequest('/health'),
  checkDatabaseHealth: () => apiRequest('/health/db'),
};

export const checkHealth = api.checkHealth;
export const checkDatabaseHealth = api.checkDatabaseHealth;

export default api;
