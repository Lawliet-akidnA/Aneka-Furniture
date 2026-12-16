import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Armchair } from 'lucide-react';
import { useAuth } from './auth-context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card } from '@/components/ui/card.jsx';
import { Field, Input } from '@/components/ui/field.jsx';
import { LoadingState } from '@/components/feedback/states.jsx';
import { usePageTitle } from '@/lib/use-page-title.js';
import { useNoIndex } from '@/lib/use-no-index.js';

const schema = z.object({
  email: z.string().trim().min(1, 'Email wajib diisi.').email('Format email tidak valid.'),
  password: z.string().min(1, 'Password wajib diisi.').max(128, 'Password maksimal 128 karakter.'),
});

export default function LoginPage() {
  useNoIndex();
  usePageTitle('Masuk');
  const { status, admin, login } = useAuth();
  const location = useLocation();
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  if (status === 'loading') return <LoadingState label="Memeriksa sesi…" />;
  if (admin) return <Navigate to={location.state?.from ?? '/admin'} replace />;

  const submit = handleSubmit(async (values) => {
    setServerError('');
    try {
      await login(values);
    } catch (error) {
      setServerError(error.message);
    }
  });

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <span className="inline-flex size-12 items-center justify-center rounded-xl bg-primary text-white">
          <Armchair aria-hidden="true" size={24} />
        </span>
        <p className="mt-5 text-xs font-bold tracking-[0.16em] text-wood">ANEKA FURNITURE</p>
        <h1 className="mt-1 font-display text-2xl font-bold">Login Admin</h1>
        <p className="mt-2 text-sm text-muted">Masuk untuk mengelola pesanan, produksi, dan pengiriman.</p>

        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          {serverError && (
            <p role="alert" className="rounded-[10px] bg-danger-bg px-3 py-2 text-sm text-danger-text">{serverError}</p>
          )}
          <Field label="Email" required error={errors.email?.message}>
            <Input type="email" autoComplete="username" {...register('email')} />
          </Field>
          <Field label="Password" required error={errors.password?.message}>
            <Input type="password" autoComplete="current-password" {...register('password')} />
          </Field>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Memproses…' : 'Masuk'}
          </Button>
        </form>

        <Link to="/" className="mt-5 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">← Kembali ke halaman utama</Link>
      </Card>
    </main>
  );
}
