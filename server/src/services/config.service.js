import { Project } from '../models/Project.js';
import { EnvConfig, ENVIRONMENTS } from '../models/EnvConfig.js';
import { ApiError } from '../utils/ApiError.js';
import { decryptSecret, encryptSecret } from '../utils/crypto.js';

const SECRET_MASK = '••••••••';

/**
 * Format a snapshot for API output, masking secret values unless reveal is true.
 * NOTE: The `?reveal=true` bypass is temporary until AES-256-GCM encryption in
 * `utils/crypto.js` and a proper authorized reveal flow are implemented.
 *
 * @param {object | null} snapshot
 * @param {boolean} reveal
 * @returns {object | null}
 */
function formatSnapshot(snapshot, reveal = false) {
  if (!snapshot) return null;

  return {
    _id: snapshot._id,
    projectId: snapshot.projectId,
    environment: snapshot.environment,
    version: snapshot.version,
    changeSummary: snapshot.changeSummary,
    createdAt: snapshot.createdAt,
    variables: (snapshot.variables || []).map((v) => ({
      key: v.key,
      value: v.isSecret ? (reveal ? decryptSecret(v.value) : SECRET_MASK) : v.value,
      isSecret: Boolean(v.isSecret),
      note: v.note || '',
    })),
  };
}

/**
 * Ensure the parent project exists before operating on its configs.
 * @param {string} projectId
 */
async function ensureProjectExists(projectId) {
  const exists = await Project.exists({ _id: projectId });
  if (!exists) {
    throw ApiError.notFound('Project not found', 'PROJECT_NOT_FOUND');
  }
}

/**
 * Fetch the latest snapshot for each environment (dev, staging, prod) of a project.
 * @param {string} projectId
 * @param {{ reveal?: boolean }} [options]
 * @returns {Promise<{ dev: object|null, staging: object|null, prod: object|null }>}
 */
export async function getLatestConfigs(projectId, { reveal = false } = {}) {
  await ensureProjectExists(projectId);

  const snapshots = await Promise.all(
    ENVIRONMENTS.map((environment) =>
      EnvConfig.findOne({ projectId, environment }).sort({ version: -1 }).lean()
    )
  );

  return {
    dev: formatSnapshot(snapshots[0], reveal),
    staging: formatSnapshot(snapshots[1], reveal),
    prod: formatSnapshot(snapshots[2], reveal),
  };
}

/**
 * Save a new immutable environment snapshot with auto-incremented version.
 * @param {string} projectId
 * @param {'dev' | 'staging' | 'prod'} environment
 * @param {{ variables: Array<object>, changeSummary?: string }} payload
 * @returns {Promise<object>}
 */
export async function createConfigSnapshot(projectId, environment, payload) {
  await ensureProjectExists(projectId);

  const latest = await EnvConfig.findOne({ projectId, environment })
    .sort({ version: -1 })
    .select('version')
    .lean();

  const nextVersion = latest ? latest.version + 1 : 1;

  const preparedVariables = payload.variables.map((v) => ({
    key: v.key,
    value: v.isSecret ? encryptSecret(v.value) : v.value,
    isSecret: Boolean(v.isSecret),
    note: v.note || '',
  }));

  const created = await EnvConfig.create({
    projectId,
    environment,
    version: nextVersion,
    variables: preparedVariables,
    changeSummary: payload.changeSummary || '',
  });

  await Project.findByIdAndUpdate(projectId, { $set: { updatedAt: new Date() } });

  return formatSnapshot(created.toObject(), false);
}

/**
 * List version history for a project environment.
 * @param {string} _projectId
 * @param {string} _environment
 */
export async function getConfigHistory(_projectId, _environment) {
  // TODO(code0): Query all EnvConfig versions for (projectId, environment) sorted by version desc,
  // returning version metadata and variable counts without exposing secret values.
  throw ApiError.notImplemented(
    'TODO(code0): Version history listing is not yet implemented',
    'TODO_VERSION_HISTORY'
  );
}

/**
 * Roll back an environment to a previous snapshot version by creating a new immutable version.
 * @param {string} _projectId
 * @param {string} _environment
 * @param {number} _targetVersion
 */
export async function rollbackConfig(_projectId, _environment, _targetVersion) {
  // TODO(code0): Fetch targetVersion snapshot, clone its variables into latestVersion + 1
  // with an auto-generated changeSummary (e.g. "Rollback to v2"), and return the new snapshot.
  throw ApiError.notImplemented(
    'TODO(code0): Snapshot rollback is not yet implemented',
    'TODO_ROLLBACK'
  );
}

/**
 * Export the latest environment snapshot as a .env formatted string.
 * @param {string} _projectId
 * @param {string} _environment
 */
export async function exportEnvFile(_projectId, _environment) {
  // TODO(code0): Fetch latest snapshot, decrypt secrets if authorized, and serialize as KEY=VALUE lines.
  throw ApiError.notImplemented(
    'TODO(code0): .env file export is not yet implemented',
    'TODO_ENV_EXPORT'
  );
}

/**
 * Compare two environments (e.g. staging vs prod) for a project.
 * @param {string} _projectId
 * @param {string} _fromEnv
 * @param {string} _toEnv
 */
export async function compareEnvironments(_projectId, _fromEnv, _toEnv) {
  // TODO(code0): Compare latest snapshots of fromEnv and toEnv, returning added, removed,
  // changed, and unchanged keys (masking secret values in diff output).
  throw ApiError.notImplemented(
    'TODO(code0): Environment diff comparison engine is not yet implemented',
    'TODO_DIFF_ENGINE'
  );
}
