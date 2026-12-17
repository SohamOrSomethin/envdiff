import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, GitCompare, Lock } from 'lucide-react';
import { fetchProjects } from '../api/projects.js';
import { compareEnvironments } from '../api/configs.js';
import { normalizeApiError } from '../api/client.js';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';

const ENVS = ['dev', 'staging', 'prod'];

const STATUS_BADGES = {
  added: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  removed: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  changed: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  unchanged: 'bg-slate-800 text-slate-400 border-slate-700',
};

export function DiffPage() {
  const [searchParams] = useSearchParams();
  const initialProjectId = searchParams.get('projectId') || '';

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(initialProjectId);
  const [fromEnv, setFromEnv] = useState('staging');
  const [toEnv, setToEnv] = useState('prod');

  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingDiff, setLoadingDiff] = useState(false);
  const [error, setError] = useState(null);
  const [diffResult, setDiffResult] = useState(null);

  useEffect(() => {
    async function loadProjects() {
      setLoadingProjects(true);
      try {
        const list = await fetchProjects();
        setProjects(list);
        if (!initialProjectId && list.length > 0) {
          setSelectedProjectId(list[0]._id);
        }
      } catch (err) {
        setError(normalizeApiError(err));
      } finally {
        setLoadingProjects(false);
      }
    }
    loadProjects();
  }, [initialProjectId]);

  const runDiff = useCallback(async () => {
    if (!selectedProjectId) return;
    if (fromEnv === toEnv) {
      setDiffResult(null);
      setError({ message: 'Source and target environments must be different.', details: [] });
      return;
    }

    setLoadingDiff(true);
    setError(null);
    try {
      const result = await compareEnvironments(selectedProjectId, fromEnv, toEnv);
      setDiffResult(result);
    } catch (err) {
      setError(normalizeApiError(err));
      setDiffResult(null);
    } finally {
      setLoadingDiff(false);
    }
  }, [selectedProjectId, fromEnv, toEnv]);

  useEffect(() => {
    if (selectedProjectId) {
      runDiff();
    }
  }, [selectedProjectId, runDiff]);

  const rows = diffResult
    ? [
        ...diffResult.added.map((item) => ({
          key: item.key,
          status: 'added',
          fromValue: null,
          toValue: item.value,
          fromSecret: false,
          toSecret: item.isSecret,
        })),
        ...diffResult.removed.map((item) => ({
          key: item.key,
          status: 'removed',
          fromValue: item.value,
          toValue: null,
          fromSecret: item.isSecret,
          toSecret: false,
        })),
        ...diffResult.changed.map((item) => ({
          key: item.key,
          status: 'changed',
          fromValue: item.fromValue,
          toValue: item.toValue,
          fromSecret: item.fromIsSecret,
          toSecret: item.toIsSecret,
        })),
        ...diffResult.unchanged.map((item) => ({
          key: item.key,
          status: 'unchanged',
          fromValue: item.value,
          toValue: item.value,
          fromSecret: item.isSecret,
          toSecret: item.isSecret,
        })),
      ].sort((a, b) => a.key.localeCompare(b.key))
    : [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold text-slate-100">Compare Environments</h1>
        </div>
        <p className="text-sm text-slate-400 mt-1">
          Side-by-side drift detection between <code className="text-slate-300">dev</code>,{' '}
          <code className="text-slate-300">staging</code>, and <code className="text-slate-300">prod</code>.
        </p>
      </div>

      {loadingProjects ? (
        <LoadingState message="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects available"
          description="Create a project first before comparing environments."
        />
      ) : (
        <>
          {/* Controls */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Project</label>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.slug})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">From</label>
              <select
                value={fromEnv}
                onChange={(e) => setFromEnv(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm uppercase font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                {ENVS.map((env) => (
                  <option key={env} value={env}>
                    {env}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">To</label>
              <select
                value={toEnv}
                onChange={(e) => setToEnv(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm uppercase font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                {ENVS.map((env) => (
                  <option key={env} value={env}>
                    {env}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ErrorBanner error={error} />

          {loadingDiff ? (
            <LoadingState message="Comparing snapshots..." />
          ) : diffResult ? (
            <div className="space-y-5">
              {/* Summary cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3.5">
                  <p className="text-xs text-emerald-300/80 uppercase tracking-wider">Added</p>
                  <p className="text-2xl font-semibold text-emerald-300 mt-1">
                    {diffResult.summary.added}
                  </p>
                </div>
                <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-3.5">
                  <p className="text-xs text-rose-300/80 uppercase tracking-wider">Removed</p>
                  <p className="text-2xl font-semibold text-rose-300 mt-1">
                    {diffResult.summary.removed}
                  </p>
                </div>
                <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3.5">
                  <p className="text-xs text-amber-300/80 uppercase tracking-wider">Changed</p>
                  <p className="text-2xl font-semibold text-amber-300 mt-1">
                    {diffResult.summary.changed}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3.5">
                  <p className="text-xs text-slate-400 uppercase tracking-wider">Unchanged</p>
                  <p className="text-2xl font-semibold text-slate-200 mt-1">
                    {diffResult.summary.unchanged}
                  </p>
                </div>
              </div>

              {/* Side-by-side table */}
              {rows.length === 0 ? (
                <EmptyState
                  title="No variables in either environment"
                  description={`Both ${fromEnv} and ${toEnv} have no recorded variables yet.`}
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 bg-slate-900/80 text-xs uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-4 py-3 font-medium">Key</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">
                          {fromEnv} ({diffResult.fromVersion ? `v${diffResult.fromVersion}` : 'empty'})
                        </th>
                        <th className="px-4 py-3 font-medium">
                          {toEnv} ({diffResult.toVersion ? `v${diffResult.toVersion}` : 'empty'})
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {rows.map((row) => (
                        <tr key={row.key} className="hover:bg-slate-800/30 transition-colors">
                          <td className="px-4 py-3 font-mono text-xs text-emerald-300 font-medium">
                            {row.key}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border capitalize ${STATUS_BADGES[row.status]}`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-300 break-all">
                            {row.fromValue === null ? (
                              <span className="text-slate-600 italic">missing</span>
                            ) : row.fromSecret ? (
                              <span className="inline-flex items-center gap-1 text-amber-300">
                                <Lock className="h-3 w-3" />
                                {row.fromValue}
                              </span>
                            ) : (
                              row.fromValue || <span className="text-slate-500 italic">empty</span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-300 break-all">
                            {row.toValue === null ? (
                              <span className="text-slate-600 italic">missing</span>
                            ) : row.toSecret ? (
                              <span className="inline-flex items-center gap-1 text-amber-300">
                                <Lock className="h-3 w-3" />
                                {row.toValue}
                              </span>
                            ) : (
                              row.toValue || <span className="text-slate-500 italic">empty</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-8 text-center text-sm text-slate-400 flex flex-col items-center gap-2">
              <GitCompare className="h-6 w-6 text-slate-500" />
              Select two different environments above to compare their latest snapshots.
            </div>
          )}
        </>
      )}
    </div>
  );
}
