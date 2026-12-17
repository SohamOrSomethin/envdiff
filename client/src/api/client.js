import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Shared Axios instance configured for the EnvDiff API.
 */
export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

/**
 * Normalize Axios / API error responses into a predictable object.
 * @param {unknown} error
 * @returns {{ message: string, code: string, details: Array<object>, status?: number }}
 */
export function normalizeApiError(error) {
  if (axios.isAxiosError(error)) {
    const apiErr = error.response?.data?.error;
    if (apiErr) {
      return {
        message: apiErr.message || 'Request failed',
        code: apiErr.code || 'API_ERROR',
        details: apiErr.details || [],
        status: error.response?.status,
      };
    }
    if (error.request) {
      return {
        message: 'Unable to reach EnvDiff API. Make sure the server is running.',
        code: 'NETWORK_ERROR',
        details: [],
      };
    }
  }

  return {
    message: error instanceof Error ? error.message : 'Unexpected error occurred',
    code: 'UNKNOWN_ERROR',
    details: [],
  };
}
