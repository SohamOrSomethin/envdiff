import { Lock } from 'lucide-react';

/**
 * Renders a table of environment variables with masked secret display.
 */
export function ConfigTable({ variables = [] }) {
  if (variables.length === 0) {
    return (
      <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-6 text-center text-sm text-slate-400">
        No variables recorded in this snapshot.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-800 bg-slate-900/80 text-xs uppercase tracking-wider text-slate-400">
          <tr>
            <th className="px-4 py-3 font-medium">Key</th>
            <th className="px-4 py-3 font-medium">Value</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Note</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {variables.map((item) => (
            <tr key={item.key} className="hover:bg-slate-800/30 transition-colors">
              <td className="px-4 py-3 font-mono text-xs text-emerald-300 font-medium">
                {item.key}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-slate-200 break-all">
                {item.isSecret ? (
                  <span className="inline-flex items-center gap-1.5 text-amber-300/90">
                    <Lock className="h-3 w-3" />
                    {item.value}
                  </span>
                ) : (
                  item.value || <span className="text-slate-500 italic">empty</span>
                )}
              </td>
              <td className="px-4 py-3">
                {item.isSecret ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/25">
                    Secret
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                    Plain
                  </span>
                )}
              </td>
              <td className="px-4 py-3 text-xs text-slate-400">{item.note || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
