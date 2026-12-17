import { apiClient } from './client.js';

/**
 * Fetch latest snapshots for dev, staging, and prod of a project.
 * @param {string} projectId
 * @param {{ reveal?: boolean }} [options]
 * @returns {Promise<{ dev: object|null, staging: object|null, prod: object|null }>}
 */
export async function fetchLatestConfigs(projectId, { reveal = false } = {}) {
  const { data } = await apiClient.get(`/projects/${projectId}/configs`, {
    params: reveal ? { reveal: 'true' } : undefined,
  });
  return data.data;
}

/**
 * Save a new immutable config snapshot for a project environment.
 * @param {string} projectId
 * @param {'dev' | 'staging' | 'prod'} environment
 * @param {{ variables: Array<object>, changeSummary?: string }} payload
 * @returns {Promise<object>}
 */
export async function saveConfigSnapshot(projectId, environment, payload) {
  const { data } = await apiClient.post(`/projects/${projectId}/configs/${environment}`, payload);
  return data.data;
}

/**
 * List version history for a project environment.
 * @param {string} projectId
 * @param {'dev' | 'staging' | 'prod'} environment
 * @returns {Promise<Array<object>>}
 */
export async function fetchConfigHistory(projectId, environment) {
  const { data } = await apiClient.get(`/projects/${projectId}/configs/${environment}/history`);
  return data.data;
}

/**
 * Roll back an environment to a target version by creating a new immutable snapshot.
 * @param {string} projectId
 * @param {'dev' | 'staging' | 'prod'} environment
 * @param {number} targetVersion
 * @returns {Promise<object>}
 */
export async function rollbackConfig(projectId, environment, targetVersion) {
  const { data } = await apiClient.post(`/projects/${projectId}/configs/${environment}/rollback`, {
    targetVersion,
  });
  return data.data;
}

/**
 * Export the latest environment snapshot as .env text.
 * @param {string} projectId
 * @param {'dev' | 'staging' | 'prod'} environment
 * @returns {Promise<{ filename: string, content: string }>}
 */
export async function exportEnvFile(projectId, environment) {
  const response = await apiClient.get(`/projects/${projectId}/configs/${environment}/export`, {
    responseType: 'text',
  });
  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="([^"]+)"/);
  return {
    filename: match ? match[1] : `${environment}.env`,
    content: response.data,
  };
}

/**
 * Compare two environments for a project.
 * @param {string} projectId
 * @param {'dev' | 'staging' | 'prod'} fromEnv
 * @param {'dev' | 'staging' | 'prod'} toEnv
 * @param {{ reveal?: boolean }} [options]
 * @returns {Promise<object>}
 */
export async function compareEnvironments(projectId, fromEnv, toEnv, { reveal = false } = {}) {
  const { data } = await apiClient.get(`/projects/${projectId}/diff`, {
    params: {
      from: fromEnv,
      to: toEnv,
      ...(reveal ? { reveal: 'true' } : {}),
    },
  });
  return data.data;
}
