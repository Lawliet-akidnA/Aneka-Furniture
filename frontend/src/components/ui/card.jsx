import { cn } from '@/lib/utils.js';

export function Card({ className, ...props }) {
  return <section className={cn('min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5', className)} {...props} />;
}

export function CardTitle({ children, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-display text-lg font-bold">{children}</h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, description, action }) {
  return (
    <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="break-words font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </header>
  );
}

export function Details({ items }) {
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="mt-0.5 whitespace-pre-line break-words font-medium">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
