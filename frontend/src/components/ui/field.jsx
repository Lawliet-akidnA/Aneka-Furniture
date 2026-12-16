import { cloneElement, useId } from 'react';
import { cn } from '@/lib/utils.js';

// text-base di ponsel mencegah iOS memperbesar layar saat input difokuskan.
const control = 'w-full min-w-0 rounded-[10px] border border-border bg-surface px-3 text-base sm:text-sm text-foreground disabled:bg-surface-muted disabled:text-muted aria-[invalid=true]:border-danger-text';

export function Field({ label, error, hint, required, className, children }) {
  const id = useId();
  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}{required && <span className="text-danger-text"> *</span>}
      </label>
      {cloneElement(children, {
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error || hint ? `${id}-help` : undefined,
      })}
      {(error || hint) && (
        <p id={`${id}-help`} className={cn('mt-1 text-xs', error ? 'text-danger-text' : 'text-muted')}>{error || hint}</p>
      )}
    </div>
  );
}

export function Input({ className, ...props }) {
  return <input className={cn(control, 'h-11', className)} {...props} />;
}

export function Textarea({ className, ...props }) {
  return <textarea rows={3} className={cn(control, 'py-2', className)} {...props} />;
}

export function Select({ className, ...props }) {
  return <select className={cn(control, 'h-11', className)} {...props} />;
}
