import { useCallback, useEffect, useState } from 'react';
import { createProject, deleteProject, fetchProjects } from '../api/projects.js';
import { normalizeApiError } from '../api/client.js';

/**
 * Hook for loading, creating, and deleting projects.
 */
export function useProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchProjects();
      setProjects(list);
    } catch (err) {
      setError(normalizeApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const addProject = useCallback(async (payload) => {
    const created = await createProject(payload);
    await loadProjects();
    return created;
  }, [loadProjects]);

  const removeProject = useCallback(async (projectId) => {
    await deleteProject(projectId);
    setProjects((prev) => prev.filter((p) => p._id !== projectId));
  }, []);

  return {
    projects,
    loading,
    error,
    reload: loadProjects,
    addProject,
    removeProject,
  };
}
