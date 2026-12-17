import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { useProjects } from '../hooks/useProjects.js';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { CreateProjectModal } from '../components/projects/CreateProjectModal.jsx';

export function DashboardPage() {
  const { projects, loading, error, reload, addProject, removeProject } = useProjects();
  const [modalOpen, setModalOpen] = useState(false);
  const [actionError, setActionError] = useState(null);

  async function handleDelete(projectId, name) {
    if (!window.confirm(`Delete project "${name}" and all its snapshots?`)) return;
    setActionError(null);
    try {
      await removeProject(projectId);
    } catch (err) {
      setActionError(err?.response?.data?.error || { message: 'Failed to delete project' });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Projects</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage immutable environment snapshots across <code className="text-slate-300">dev</code>,{' '}
            <code className="text-slate-300">staging</code>, and <code className="text-slate-300">prod</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      <ErrorBanner error={error || actionError} onRetry={error ? reload : undefined} />

      {loading ? (
        <LoadingState message="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Create your first project or run `npm run seed` on the server to load the sample payments-api project."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Create First Project
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((project) => (
            <div
              key={project._id}
              className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 flex flex-col justify-between hover:border-slate-700 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      to={`/projects/${project._id}`}
                      className="text-base font-semibold text-slate-100 hover:text-emerald-400 transition-colors"
                    >
                      {project.name}
                    </Link>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">{project.slug}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(project._id, project.name)}
                    title="Delete project"
                    className="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-sm text-slate-400 mt-3 line-clamp-2">
                  {project.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-mono">
                  {['dev', 'staging', 'prod'].map((env) => {
                    const ver = project.latestVersions?.[env] || 0;
                    return (
                      <span
                        key={env}
                        className={`px-2 py-0.5 rounded border ${
                          ver > 0
                            ? 'bg-slate-800 text-slate-200 border-slate-700'
                            : 'bg-slate-900 text-slate-500 border-slate-800'
                        }`}
                      >
                        {env}: {ver > 0 ? `v${ver}` : '—'}
                      </span>
                    );
                  })}
                </div>

                <Link
                  to={`/projects/${project._id}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateProjectModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={addProject}
      />
    </div>
  );
}
