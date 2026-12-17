import { Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-400">
      <Loader2 className="h-7 w-7 animate-spin text-emerald-400 mb-3" />
      <p className="text-sm">{message}</p>
    </div>
  );
}
