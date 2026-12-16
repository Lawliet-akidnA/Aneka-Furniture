import { Link } from 'react-router';
import { usePageTitle } from '@/lib/use-page-title.js';
import { useNoIndex } from '@/lib/use-no-index.js';

export default function NotFoundPage() {
  useNoIndex();
  usePageTitle('Halaman tidak ditemukan');
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="max-w-md text-center">
        <p className="text-sm font-bold tracking-[0.16em] text-wood">404 · HALAMAN TIDAK DITEMUKAN</p>
        <h1 className="mt-3 font-display text-3xl font-bold text-foreground">Halaman tidak tersedia</h1>
        <p className="mt-3 text-sm leading-6 text-muted">Alamat yang dibuka tidak terdaftar pada aplikasi Aneka Furniture.</p>
        <Link to="/" className="mt-6 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
          Kembali ke beranda
        </Link>
      </section>
    </main>
  );
}
