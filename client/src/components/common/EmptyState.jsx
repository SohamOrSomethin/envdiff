import { FolderOpen } from 'lucide-react';

export function EmptyState({ title, description, action }) {
  return (
    <div className="border border-dashed border-slate-800 rounded-xl bg-slate-900/30 p-10 text-center">
      <div className="mx-auto h-11 w-11 rounded-lg bg-slate-800/80 flex items-center justify-center text-slate-400 mb-4">
        <FolderOpen className="h-5 w-5" />
      </div>
      <h3 className="text-base font-medium text-slate-200">{title}</h3>
      {description && <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
