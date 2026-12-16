import { Inbox, LoaderCircle, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';

export function LoadingState({ label = 'Memuat data…' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
      <LoaderCircle aria-hidden="true" size={20} className="animate-spin motion-reduce:animate-none" /> {label}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-10 text-center">
      <Inbox aria-hidden="true" size={28} className="mx-auto text-wood" />
      <p className="mt-3 font-semibold">{title}</p>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div role="alert" className="rounded-2xl bg-danger-bg px-5 py-8 text-center text-danger-text">
      <TriangleAlert aria-hidden="true" size={26} className="mx-auto" />
      <p className="mt-2 text-sm font-semibold">{error?.message ?? 'Data gagal dimuat.'}</p>
      {onRetry && <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>Coba lagi</Button>}
    </div>
  );
}

// Menampilkan loading/error sampai seluruh query memiliki data.
export function QueryState({ queries, children }) {
  const failed = queries.find((query) => query.isError && query.data === undefined);
  if (failed) return <ErrorState error={failed.error} onRetry={() => queries.forEach((query) => query.refetch())} />;
  if (queries.some((query) => query.data === undefined)) return <LoadingState />;
  return children();
}
