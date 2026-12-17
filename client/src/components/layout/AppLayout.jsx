import { Link, NavLink, Outlet } from 'react-router-dom';
import { GitCompare, Layers, ShieldCheck } from 'lucide-react';

export function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-800/80 bg-slate-900/50 hidden md:flex flex-col">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-800/80">
          <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <Link to="/" className="font-semibold tracking-tight text-slate-100 text-lg">
            Env<span className="text-emerald-400">Diff</span>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`
            }
          >
            <Layers className="h-4 w-4" />
            Projects
          </NavLink>

          <NavLink
            to="/diff"
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`
            }
          >
            <GitCompare className="h-4 w-4" />
            Compare Environments
            <span className="ml-auto text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25">
              Soon
            </span>
          </NavLink>
        </nav>

        <div className="p-4 border-t border-slate-800/80 text-xs text-slate-500">
          <p className="font-medium text-slate-400">Base Foundation v0.1</p>
          <p className="mt-0.5">dev · staging · prod</p>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/30 px-4 sm:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3 md:hidden">
            <Link to="/" className="font-semibold text-slate-100 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              EnvDiff
            </Link>
          </div>
          <div className="hidden md:flex items-center text-xs text-slate-400 gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
            Immutable Snapshot Config Manager
          </div>
          <div className="flex items-center gap-4 text-xs">
            <Link to="/" className="text-slate-400 hover:text-slate-200 md:hidden">
              Projects
            </Link>
            <Link to="/diff" className="text-slate-400 hover:text-slate-200 md:hidden">
              Diff
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
