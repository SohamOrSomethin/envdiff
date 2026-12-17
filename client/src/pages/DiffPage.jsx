import { Link } from 'react-router-dom';
import { ArrowLeft, GitCompare, Sparkles } from 'lucide-react';

export function DiffPage() {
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
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
            <Sparkles className="h-3 w-3" />
            Coming next (TODO: CodeZero)
          </span>
        </div>
        <p className="text-sm text-slate-400 mt-1">
          Side-by-side drift detection between <code className="text-slate-300">dev</code>,{' '}
          <code className="text-slate-300">staging</code>, and <code className="text-slate-300">prod</code>.
        </p>
      </div>

      <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-8 space-y-4">
        <div className="h-11 w-11 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
          <GitCompare className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-medium text-slate-100">
          Diff Comparison Engine Placeholder
        </h2>
        <p className="text-sm text-slate-400 max-w-2xl">
          The backend route{' '}
          <code className="text-emerald-300">GET /api/projects/:projectId/diff?from=staging&amp;to=prod</code>{' '}
          is currently stubbed with <code className="text-slate-300">501 Not Implemented</code>. Once
          implemented in <code className="text-slate-300">config.service.js</code>, this view will
          display:
        </p>
        <ul className="text-sm text-slate-300 list-disc list-inside space-y-1.5">
          <li>Keys present in source environment but missing in target</li>
          <li>Keys added in target environment</li>
          <li>Keys with differing values (with secret values safely masked)</li>
        </ul>
      </div>
    </div>
  );
}
