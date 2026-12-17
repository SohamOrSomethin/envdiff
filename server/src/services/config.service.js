import { Project } from '../models/Project.js';
import { EnvConfig, ENVIRONMENTS } from '../models/EnvConfig.js';
import { ApiError } from '../utils/ApiError.js';
import { decryptSecret, encryptSecret } from '../utils/crypto.js';

const SECRET_MASK = '••••••••';

/**
 * Format a snapshot for API output, masking secret values unless reveal is true.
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
 * @returns {Promise<object>}
 */
async function ensureProjectExists(projectId) {
  const project = await Project.findById(projectId).select('_id slug name').lean();
  if (!project) {
    throw ApiError.notFound('Project not found', 'PROJECT_NOT_FOUND');
  }
  return project;
}

/**
 * Safely resolve a variable's plaintext value for internal comparison or authorized reveal.
 * @param {{ value: string, isSecret?: boolean }} variable
 * @returns {string}
 */
function resolvePlaintext(variable) {
  if (!variable) return '';
  return variable.isSecret ? decryptSecret(variable.value) : variable.value;
}

/**
 * Format a .env value safely, quoting special characters and neutralizing CRLF injection.
 * @param {string} rawValue
 * @returns {string}
 */
function formatEnvValue(rawValue) {
  const str = String(rawValue ?? '');
  const needsQuotes =
    str === '' || /[\s#="'$\r\n\\]/.test(str);

  if (!needsQuotes) {
    return str;
  }

  const escaped = str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');

  return `"${escaped}"`;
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
 * List version history for a project environment without exposing secret values.
 * @param {string} projectId
 * @param {'dev' | 'staging' | 'prod'} environment
 * @returns {Promise<Array<object>>}
 */
export async function getConfigHistory(projectId, environment) {
  await ensureProjectExists(projectId);

  const snapshots = await EnvConfig.find({ projectId, environment })
    .sort({ version: -1 })
    .lean();

  return snapshots.map((snap) => ({
    _id: snap._id,
    version: snap.version,
    changeSummary: snap.changeSummary || '',
    createdAt: snap.createdAt,
    variableCount: (snap.variables || []).length,
    secretCount: (snap.variables || []).filter((v) => v.isSecret).length,
  }));
}

/**
 * Roll back an environment to a previous snapshot version by creating a new immutable version.
 * @param {string} projectId
 * @param {'dev' | 'staging' | 'prod'} environment
 * @param {number} targetVersion
 * @returns {Promise<object>}
 */
export async function rollbackConfig(projectId, environment, targetVersion) {
  await ensureProjectExists(projectId);

  const target = await EnvConfig.findOne({
    projectId,
    environment,
    version: targetVersion,
  }).lean();

  if (!target) {
    throw ApiError.notFound(
      `Snapshot v${targetVersion} not found for ${environment}`,
      'SNAPSHOT_NOT_FOUND'
    );
  }

  const latest = await EnvConfig.findOne({ projectId, environment })
    .sort({ version: -1 })
    .select('version')
    .lean();

  const nextVersion = latest ? latest.version + 1 : 1;

  const clonedVariables = (target.variables || []).map((v) => ({
    key: v.key,
    value: v.isSecret ? encryptSecret(decryptSecret(v.value)) : v.value,
    isSecret: Boolean(v.isSecret),
    note: v.note || '',
  }));

  const created = await EnvConfig.create({
    projectId,
    environment,
    version: nextVersion,
    variables: clonedVariables,
    changeSummary: `Rollback to v${targetVersion}`,
  });

  await Project.findByIdAndUpdate(projectId, { $set: { updatedAt: new Date() } });

  return formatSnapshot(created.toObject(), false);
}

/**
 * Export the latest environment snapshot as a .env formatted string.
 * @param {string} projectId
 * @param {'dev' | 'staging' | 'prod'} environment
 * @param {{ reveal?: boolean }} [options]
 * @returns {Promise<{ filename: string, content: string }>}
 */
export async function exportEnvFile(projectId, environment, { reveal = true } = {}) {
  const project = await ensureProjectExists(projectId);

  const latest = await EnvConfig.findOne({ projectId, environment })
    .sort({ version: -1 })
    .lean();

  if (!latest) {
    throw ApiError.notFound(
      `No snapshot found for ${environment}`,
      'SNAPSHOT_NOT_FOUND'
    );
  }

  const header = [
    `# EnvDiff export for ${project.slug} (${environment} v${latest.version})`,
    `# Generated at ${new Date().toISOString()}`,
    '',
  ];

  const lines = (latest.variables || []).map((v) => {
    const val = v.isSecret ? (reveal ? decryptSecret(v.value) : SECRET_MASK) : v.value;
    return `${v.key}=${formatEnvValue(val)}`;
  });

  const safeSlug = String(project.slug).replace(/[^a-z0-9-_]/gi, '_');
  const safeEnv = String(environment).replace(/[^a-z0-9-_]/gi, '_');

  return {
    filename: `${safeSlug}-${safeEnv}-v${latest.version}.env`,
    content: [...header, ...lines, ''].join('\n'),
  };
}

/**
 * Compare two environments (e.g. staging vs prod) for a project.
 * Secret values are decrypted internally for accurate equality checks and masked in output unless reveal=true.
 *
 * @param {string} projectId
 * @param {'dev' | 'staging' | 'prod'} fromEnv
 * @param {'dev' | 'staging' | 'prod'} toEnv
 * @param {{ reveal?: boolean }} [options]
 * @returns {Promise<object>}
 */
export async function compareEnvironments(projectId, fromEnv, toEnv, { reveal = false } = {}) {
  await ensureProjectExists(projectId);

  const [fromSnap, toSnap] = await Promise.all([
    EnvConfig.findOne({ projectId, environment: fromEnv }).sort({ version: -1 }).lean(),
    EnvConfig.findOne({ projectId, environment: toEnv }).sort({ version: -1 }).lean(),
  ]);

  const fromMap = new Map((fromSnap?.variables || []).map((v) => [v.key, v]));
  const toMap = new Map((toSnap?.variables || []).map((v) => [v.key, v]));
  const allKeys = Array.from(new Set([...fromMap.keys(), ...toMap.keys()])).sort();

  const added = [];
  const removed = [];
  const changed = [];
  const unchanged = [];

  for (const key of allKeys) {
    const fromVar = fromMap.get(key);
    const toVar = toMap.get(key);

    if (!fromVar && toVar) {
      const plainTo = resolvePlaintext(toVar);
      added.push({
        key,
        value: toVar.isSecret && !reveal ? SECRET_MASK : plainTo,
        isSecret: Boolean(toVar.isSecret),
        note: toVar.note || '',
      });
      continue;
    }

    if (fromVar && !toVar) {
      const plainFrom = resolvePlaintext(fromVar);
      removed.push({
        key,
        value: fromVar.isSecret && !reveal ? SECRET_MASK : plainFrom,
        isSecret: Boolean(fromVar.isSecret),
        note: fromVar.note || '',
      });
      continue;
    }

    const plainFrom = resolvePlaintext(fromVar);
    const plainTo = resolvePlaintext(toVar);
    const sameValue = plainFrom === plainTo;
    const sameSecretFlag = Boolean(fromVar.isSecret) === Boolean(toVar.isSecret);

    if (sameValue && sameSecretFlag) {
      unchanged.push({
        key,
        value: toVar.isSecret && !reveal ? SECRET_MASK : plainTo,
        isSecret: Boolean(toVar.isSecret),
        note: toVar.note || fromVar.note || '',
      });
    } else {
      changed.push({
        key,
        fromValue: fromVar.isSecret && !reveal ? SECRET_MASK : plainFrom,
        toValue: toVar.isSecret && !reveal ? SECRET_MASK : plainTo,
        fromIsSecret: Boolean(fromVar.isSecret),
        toIsSecret: Boolean(toVar.isSecret),
        note: toVar.note || fromVar.note || '',
      });
    }
  }

  return {
    projectId,
    from: fromEnv,
    to: toEnv,
    fromVersion: fromSnap?.version ?? null,
    toVersion: toSnap?.version ?? null,
    summary: {
      added: added.length,
      removed: removed.length,
      changed: changed.length,
      unchanged: unchanged.length,
    },
    added,
    removed,
    changed,
    unchanged,
  };
}
