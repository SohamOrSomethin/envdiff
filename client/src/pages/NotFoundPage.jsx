import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="py-20 text-center space-y-4">
      <p className="text-sm font-mono text-emerald-400">404</p>
      <h1 className="text-2xl font-semibold text-slate-100">Page not found</h1>
      <p className="text-sm text-slate-400">The page you are looking for does not exist.</p>
      <Link
        to="/"
        className="inline-block px-4 py-2 rounded-lg text-sm font-medium bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors"
      >
        Return to Dashboard
      </Link>
    </div>
  );
}
