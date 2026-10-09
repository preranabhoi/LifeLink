/**
 * LifeLink API Client Service
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * Perform health check probe against backend
 */
export const checkHealth = async () => {
  const response = await fetch(`${API_BASE_URL}/health`, {
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`API health check failed with HTTP ${response.status}`);
  }

  return response.json();
};

export default {
  checkHealth,
};
