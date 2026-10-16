/**
 * LifeLink Frontend API Client
 * Configurable HTTP client supporting backend health probes and future feature endpoints.
 */

export const getBaseUrl = () => {
  let envBase = '';

  // Check localStorage override first (allows instant configuration on deployed sites without rebuild)
  if (typeof window !== 'undefined') {
    try {
      const localOverride = localStorage.getItem('lifelink_api_base_url');
      if (localOverride && localOverride.trim()) {
        envBase = localOverride.trim();
      }
    } catch {
      // Ignore storage access restrictions
    }
  }

  // Fall back to Vite environment variable
  if (!envBase) {
    envBase = (import.meta.env.VITE_API_BASE_URL || '').trim();
  }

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

/**
 * Base HTTP request handler with JSON serialization and unified error formatting
 */
export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, headers = {}, timeoutMs = 45000 } = options;

  // Build clean URL without double slashes
  const baseUrl = getBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  let url = `${baseUrl}${cleanEndpoint}`;

  // Fix protocol-relative leading // if any
  if (url.startsWith('//')) {
    url = url.replace(/^\/+/, '/');
  }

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

  // Active Role header (e.g. 'doctor') - exclude on public auth & health routes to avoid CORS preflight blocks
  const isAuthOrHealth =
    cleanEndpoint.startsWith('/auth/login') ||
    cleanEndpoint.startsWith('/auth/register') ||
    cleanEndpoint.startsWith('/health');

  const activeRole = localStorage.getItem('lifelink_active_role');
  if (activeRole && !requestHeaders['x-active-role'] && !isAuthOrHealth) {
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
      let errorMsg = (typeof data === 'object' && data?.message) || '';
      if (!errorMsg) {
        if (response.status === 404 && typeof data === 'string' && data.includes('<!doctype')) {
          errorMsg = 'Backend API endpoint not found. Your frontend may need the live backend URL configured.';
        } else {
          errorMsg = `HTTP request failed with status ${response.status}`;
        }
      }
      const error = new Error(errorMsg);
      error.status = response.status;
      error.response = data;
      throw error;
    }

    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      const timeoutError = new Error(
        `Request timed out after ${Math.round(timeoutMs / 1000)}s. Free Render instances sleep when inactive and take ~30-50s to spin up. Please retry in a few moments.`
      );
      timeoutError.status = 408;
      throw timeoutError;
    }
    if (error.message === 'Failed to fetch' || error.message.includes('NetworkError')) {
      const netError = new Error(
        'Unable to connect to backend server. If using Render free tier, it may be waking up, or configure your backend URL in settings.'
      );
      netError.status = 0;
      throw netError;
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
