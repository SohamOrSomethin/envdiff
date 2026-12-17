import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  GitCompare,
  History,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { fetchProject } from '../api/projects.js';
import {
  exportEnvFile,
  fetchConfigHistory,
  fetchLatestConfigs,
  rollbackConfig,
  saveConfigSnapshot,
} from '../api/configs.js';
import { normalizeApiError } from '../api/client.js';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ConfigTable } from '../components/projects/ConfigTable.jsx';

const ENVS = ['dev', 'staging', 'prod'];

const EMPTY_VAR = () => ({ key: '', value: '', isSecret: false, note: '' });

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [configs, setConfigs] = useState({ dev: null, staging: null, prod: null });
  const [activeEnv, setActiveEnv] = useState('dev');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // History & Export state
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  const [rollingBackVersion, setRollingBackVersion] = useState(null);
  const [exporting, setExporting] = useState(false);

  // Snapshot editor state
  const [editorVars, setEditorVars] = useState([EMPTY_VAR()]);
  const [changeSummary, setChangeSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [proj, latest] = await Promise.all([
        fetchProject(projectId),
        fetchLatestConfigs(projectId),
      ]);
      setProject(proj);
      setConfigs(latest);
    } catch (err) {
      setError(normalizeApiError(err));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    setHistoryError(null);
    try {
      const list = await fetchConfigHistory(projectId, activeEnv);
      setHistory(list);
    } catch (err) {
      setHistoryError(normalizeApiError(err));
    } finally {
      setLoadingHistory(false);
    }
  }, [projectId, activeEnv]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (showHistory) {
      loadHistory();
    }
  }, [showHistory, loadHistory]);

  // Pre-populate editor when switching tabs or loading a snapshot
  useEffect(() => {
    const current = configs[activeEnv];
    if (current?.variables?.length) {
      setEditorVars(
        current.variables.map((v) => ({
          key: v.key,
          value: v.isSecret ? '' : v.value,
          isSecret: v.isSecret,
          note: v.note || '',
        }))
      );
    } else {
      setEditorVars([EMPTY_VAR()]);
    }
    setChangeSummary('');
    setSaveError(null);
    setSaveSuccess('');
  }, [activeEnv, configs]);

  function updateRow(index, field, val) {
    setEditorVars((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: val } : row))
    );
  }

  function addRow() {
    setEditorVars((prev) => [...prev, EMPTY_VAR()]);
  }

  function removeRow(index) {
    setEditorVars((prev) => (prev.length === 1 ? [EMPTY_VAR()] : prev.filter((_, i) => i !== index)));
  }

  async function handleSaveSnapshot(e) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaveSuccess('');

    try {
      const cleaned = editorVars
        .filter((row) => row.key.trim() !== '')
        .map((row) => ({
          key: row.key.trim().toUpperCase(),
          value: row.value,
          isSecret: Boolean(row.isSecret),
          note: row.note.trim(),
        }));

      // Client-side duplicate key guard
      const seenKeys = new Set();
      for (const item of cleaned) {
        if (seenKeys.has(item.key)) {
          setSaveError({ message: `Duplicate variable key: ${item.key}`, details: [] });
          setSaving(false);
          return;
        }
        seenKeys.add(item.key);
      }

      const saved = await saveConfigSnapshot(projectId, activeEnv, {
        variables: cleaned,
        changeSummary: changeSummary.trim(),
      });

      setConfigs((prev) => ({ ...prev, [activeEnv]: saved }));
      setSaveSuccess(`Saved ${activeEnv} snapshot v${saved.version}`);
      setChangeSummary('');
      if (showHistory) {
        loadHistory();
      }
    } catch (err) {
      setSaveError(normalizeApiError(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleRollback(targetVersion) {
    if (
      !window.confirm(
        `Roll back ${activeEnv} to v${targetVersion}? This will create a new immutable snapshot.`
      )
    ) {
      return;
    }

    setRollingBackVersion(targetVersion);
    setHistoryError(null);
    try {
      const created = await rollbackConfig(projectId, activeEnv, targetVersion);
      setConfigs((prev) => ({ ...prev, [activeEnv]: created }));
      setSaveSuccess(`Rolled back ${activeEnv} to v${targetVersion} (created v${created.version})`);
      await loadHistory();
    } catch (err) {
      setHistoryError(normalizeApiError(err));
    } finally {
      setRollingBackVersion(null);
    }
  }

  async function handleExport() {
    setExporting(true);
    setSaveError(null);
    try {
      const { filename, content } = await exportEnvFile(projectId, activeEnv);
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setSaveError(normalizeApiError(err));
    } finally {
      setExporting(false);
    }
  }

  if (loading) return <LoadingState message="Loading project configuration..." />;
  if (error) return <ErrorBanner error={error} onRetry={loadData} />;
  if (!project) return null;

  const activeSnapshot = configs[activeEnv];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Projects
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-100">{project.name}</h1>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
              {project.slug}
            </span>
          </div>
          {project.description && (
            <p className="text-sm text-slate-400 mt-1">{project.description}</p>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              showHistory
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            History
          </button>
          <button
            type="button"
            disabled={!activeSnapshot || exporting}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? 'Exporting...' : 'Export .env'}
          </button>
          <Link
            to={`/diff?projectId=${projectId}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <GitCompare className="h-3.5 w-3.5 text-emerald-400" />
            Compare Envs
          </Link>
        </div>
      </div>

      {/* Environment Tabs */}
      <div className="border-b border-slate-800 flex items-center gap-2">
        {ENVS.map((env) => {
          const snap = configs[env];
          const isActive = activeEnv === env;
          return (
            <button
              key={env}
              type="button"
              onClick={() => setActiveEnv(env)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                isActive
                  ? 'border-emerald-400 text-emerald-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="uppercase tracking-wider text-xs">{env}</span>
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                {snap ? `v${snap.version}` : 'empty'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Version History Drawer */}
      {showHistory && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-200">
              <span className="uppercase text-emerald-400">{activeEnv}</span> Version History
            </h2>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              Close
            </button>
          </div>

          <ErrorBanner error={historyError} onRetry={loadHistory} />

          {loadingHistory ? (
            <LoadingState message={`Loading ${activeEnv} history...`} />
          ) : history.length === 0 ? (
            <p className="text-xs text-slate-400">No snapshots saved for {activeEnv} yet.</p>
          ) : (
            <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-slate-950/60">
              {history.map((item) => {
                const isLatest = activeSnapshot?.version === item.version;
                return (
                  <div
                    key={item._id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-emerald-300">
                          v{item.version}
                        </span>
                        {isLatest && (
                          <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            Latest
                          </span>
                        )}
                        <span className="text-xs text-slate-300">
                          {item.changeSummary || 'No summary'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {item.variableCount} variables ({item.secretCount} secrets) ·{' '}
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>

                    {!isLatest && (
                      <button
                        type="button"
                        disabled={rollingBackVersion === item.version}
                        onClick={() => handleRollback(item.version)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 disabled:opacity-50 self-start sm:self-auto"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
                        {rollingBackVersion === item.version
                          ? 'Rolling back...'
                          : `Rollback to v${item.version}`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Latest Snapshot View */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Latest {activeEnv} Snapshot
          </h2>
          {activeSnapshot && (
            <span className="text-xs text-slate-400">
              v{activeSnapshot.version} · {activeSnapshot.changeSummary || 'No summary'} ·{' '}
              {new Date(activeSnapshot.createdAt).toLocaleString()}
            </span>
          )}
        </div>

        {activeSnapshot ? (
          <ConfigTable variables={activeSnapshot.variables} />
        ) : (
          <EmptyState
            title={`No ${activeEnv} snapshot yet`}
            description={`Use the form below to save v1 for ${activeEnv}.`}
          />
        )}
      </section>

      {/* New Snapshot Form */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-100">
            Save New <span className="uppercase text-emerald-400">{activeEnv}</span> Version
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Snapshots are immutable. Saving creates version{' '}
            <code className="text-slate-300">v{(activeSnapshot?.version || 0) + 1}</code>.
            Re-enter secret values when updating secret keys.
          </p>
        </div>

        <ErrorBanner error={saveError} />
        {saveSuccess && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
            {saveSuccess}
          </div>
        )}

        <form onSubmit={handleSaveSnapshot} className="space-y-4">
          <div className="space-y-2">
            {editorVars.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80"
              >
                <input
                  type="text"
                  placeholder="KEY_NAME"
                  value={row.key}
                  onChange={(e) => updateRow(idx, 'key', e.target.value)}
                  className="md:col-span-3 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-emerald-300 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type={row.isSecret ? 'password' : 'text'}
                  placeholder={row.isSecret ? 'Enter secret value' : 'Value'}
                  value={row.value}
                  onChange={(e) => updateRow(idx, 'value', e.target.value)}
                  className="md:col-span-4 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  placeholder="Note (optional)"
                  value={row.note}
                  onChange={(e) => updateRow(idx, 'note', e.target.value)}
                  className="md:col-span-3 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                />
                <div className="md:col-span-2 flex items-center justify-between gap-2 px-1">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={row.isSecret}
                      onChange={(e) => updateRow(idx, 'isSecret', e.target.checked)}
                      className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                    />
                    Secret
                  </label>
                  <button
                    type="button"
                    onClick={() => removeRow(idx)}
                    className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                    title="Remove row"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 self-start"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Variable
            </button>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 sm:max-w-lg justify-end">
              <input
                type="text"
                maxLength={200}
                placeholder="Change summary (e.g. Enable checkout flag)"
                value={changeSummary}
                onChange={(e) => setChangeSummary(e.target.value)}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-50 transition-colors"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : `Save ${activeEnv} v${(activeSnapshot?.version || 0) + 1}`}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
