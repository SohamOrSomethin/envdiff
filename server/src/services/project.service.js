import { Project } from '../models/Project.js';
import { EnvConfig, ENVIRONMENTS } from '../models/EnvConfig.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * List all projects sorted by updatedAt descending, including latest version per environment.
 * @returns {Promise<Array<object>>}
 */
export async function listProjects() {
  const projects = await Project.find().sort({ updatedAt: -1 }).lean();

  if (projects.length === 0) {
    return [];
  }

  const projectIds = projects.map((p) => p._id);
  const latestAgg = await EnvConfig.aggregate([
    { $match: { projectId: { $in: projectIds } } },
    { $sort: { version: -1 } },
    {
      $group: {
        _id: { projectId: '$projectId', environment: '$environment' },
        latestVersion: { $first: '$version' },
        variableCount: { $first: { $size: '$variables' } },
      },
    },
  ]);

  const metaByProject = new Map();
  for (const row of latestAgg) {
    const id = String(row._id.projectId);
    if (!metaByProject.has(id)) {
      metaByProject.set(id, { dev: 0, staging: 0, prod: 0 });
    }
    metaByProject.get(id)[row._id.environment] = row.latestVersion;
  }

  return projects.map((project) => {
    const versions = metaByProject.get(String(project._id)) || { dev: 0, staging: 0, prod: 0 };
    const totalSnapshots = ENVIRONMENTS.reduce((sum, env) => sum + (versions[env] || 0), 0);
    return {
      ...project,
      latestVersions: versions,
      totalSnapshots,
    };
  });
}

/**
 * Create a new project.
 * @param {{ name: string, slug?: string, description?: string }} payload
 * @returns {Promise<object>}
 */
export async function createProject(payload) {
  const project = await Project.create(payload);
  return project.toObject();
}

/**
 * Fetch a single project by its ID.
 * @param {string} projectId
 * @returns {Promise<object>}
 */
export async function getProjectById(projectId) {
  const project = await Project.findById(projectId).lean();
  if (!project) {
    throw ApiError.notFound('Project not found', 'PROJECT_NOT_FOUND');
  }
  return project;
}

/**
 * Update a project's name and/or description.
 * @param {string} projectId
 * @param {{ name?: string, description?: string }} updates
 * @returns {Promise<object>}
 */
export async function updateProject(projectId, updates) {
  const project = await Project.findByIdAndUpdate(
    projectId,
    { $set: updates },
    { new: true, runValidators: true }
  ).lean();

  if (!project) {
    throw ApiError.notFound('Project not found', 'PROJECT_NOT_FOUND');
  }
  return project;
}

/**
 * Delete a project and cascade-delete all of its EnvConfig snapshots.
 * @param {string} projectId
 * @returns {Promise<{ deletedProjectId: string, deletedConfigsCount: number }>}
 */
export async function deleteProject(projectId) {
  const project = await Project.findByIdAndDelete(projectId).lean();
  if (!project) {
    throw ApiError.notFound('Project not found', 'PROJECT_NOT_FOUND');
  }

  const result = await EnvConfig.deleteMany({ projectId });
  return {
    deletedProjectId: String(project._id),
    deletedConfigsCount: result.deletedCount || 0,
  };
}
