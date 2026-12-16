import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from './button.jsx';

// Memakai <dialog> bawaan browser: fokus terkunci dan Esc menutup dialog.
export function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-5 text-foreground shadow-xl backdrop:bg-black/40"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 id={titleId} className="font-display text-lg font-bold">{title}</h2>
        <Button type="button" variant="ghost" size="icon" aria-label="Tutup" onClick={onClose}><X size={20} /></Button>
      </div>
      {children}
    </dialog>
  );
}

export function FormActions({ onCancel, pending, label = 'Simpan', pendingLabel = 'Menyimpan…' }) {
  return (
    <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
      <Button type="button" variant="secondary" onClick={onCancel}>Batal</Button>
      <Button type="submit" disabled={pending}>{pending ? pendingLabel : label}</Button>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel, destructive, onConfirm, onClose }) {
  const [pending, setPending] = useState(false);
  const run = async () => {
    setPending(true);
    await onConfirm();
    onClose();
  };
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="text-sm text-muted">{message}</p>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>Batal</Button>
        <Button variant={destructive ? 'destructive' : 'primary'} disabled={pending} onClick={run}>
          {pending ? 'Memproses…' : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
