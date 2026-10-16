/**
 * LifeLink Frontend API Client
 * Configurable HTTP client supporting backend health probes and future feature endpoints.
 */

const getBaseUrl = () => {
  let envBase = (import.meta.env.VITE_API_BASE_URL || '').trim();

  // If no env base provided, fallback to relative /api
  if (!envBase) return '/api';

  // Strip trailing slashes
  envBase = envBase.replace(/\/+$/, '');

  // If user provided origin without /api (e.g. https://lifelink-api.onrender.com), automatically append /api
  if (
    (envBase.startsWith('http://') || envBase.startsWith('https://')) &&
    !envBase.endsWith('/api')
  ) {
    return `${envBase}/api`;
  }

  return envBase;
};

const API_BASE_URL = getBaseUrl();

/**
 * Base HTTP request handler with JSON serialization and unified error formatting
 */
export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, headers = {}, timeoutMs = 20000 } = options;

  // Build clean URL without double slashes
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  let url = `${API_BASE_URL}${cleanEndpoint}`;

  // Fix any accidental duplicate slashes in path (preserving protocol https://)
  url = url.replace(/([^:]\/)\/+/g, '$1');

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

  // Active Role header (e.g. 'doctor')
  const activeRole = localStorage.getItem('lifelink_active_role');
  if (activeRole && !requestHeaders['x-active-role']) {
    requestHeaders['x-active-role'] = activeRole;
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
