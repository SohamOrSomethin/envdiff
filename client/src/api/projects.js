import { apiClient } from './client.js';

/**
 * Fetch all projects sorted by recent activity.
 * @returns {Promise<Array<object>>}
 */
export async function fetchProjects() {
  const { data } = await apiClient.get('/projects');
  return data.data;
}

/**
 * Fetch a single project by ID.
 * @param {string} projectId
 * @returns {Promise<object>}
 */
export async function fetchProject(projectId) {
  const { data } = await apiClient.get(`/projects/${projectId}`);
  return data.data;
}

/**
 * Create a new project.
 * @param {{ name: string, slug?: string, description?: string }} payload
 * @returns {Promise<object>}
 */
export async function createProject(payload) {
  const { data } = await apiClient.post('/projects', payload);
  return data.data;
}

/**
 * Delete a project and its snapshots.
 * @param {string} projectId
 * @returns {Promise<object>}
 */
export async function deleteProject(projectId) {
  const { data } = await apiClient.delete(`/projects/${projectId}`);
  return data.data;
}
