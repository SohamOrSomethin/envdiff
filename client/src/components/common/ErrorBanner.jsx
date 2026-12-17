import { AlertCircle } from 'lucide-react';

export function ErrorBanner({ error, onRetry }) {
  if (!error) return null;

  const message = typeof error === 'string' ? error : error.message;
  const details = typeof error === 'object' ? error.details : [];

  return (
    <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-rose-200">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
        <div className="flex-1 text-sm">
          <p className="font-medium text-rose-100">{message}</p>
          {Array.isArray(details) && details.length > 0 && (
            <ul className="mt-2 list-disc list-inside space-y-0.5 text-xs text-rose-200/90">
              {details.map((item, idx) => (
                <li key={idx}>
                  {item.path ? <span className="font-mono">{item.path}: </span> : null}
                  {item.message}
                </li>
              ))}
            </ul>
          )}
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-xs font-medium px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 transition-colors"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
