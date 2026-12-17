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
