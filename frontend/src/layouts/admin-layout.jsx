import { useEffect, useRef } from 'react';
import { Link, Navigate, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router';
import { Armchair, ClipboardList, Globe, Hammer, LayoutDashboard, LogOut, Menu, Truck, Users, X } from 'lucide-react';
import { useAuth } from '@/features/auth/auth-context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { ErrorState, LoadingState } from '@/components/feedback/states.jsx';
import { useToast } from '@/components/feedback/toast.jsx';
import { cn } from '@/lib/utils.js';
import { usePageTitle } from '@/lib/use-page-title.js';
import { useNoIndex } from '@/lib/use-no-index.js';

const menu = [
  ['/admin', 'Dashboard', LayoutDashboard],
  ['/admin/customers', 'Pelanggan', Users],
  ['/admin/orders', 'Pesanan', ClipboardList],
  ['/admin/production', 'Produksi', Hammer],
  ['/admin/deliveries', 'Pengiriman', Truck],
];

function Navigation({ onNavigate }) {
  return (
    <nav aria-label="Menu utama" className="space-y-1">
      {menu.map(([to, label, Icon]) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/admin'}
          onClick={onNavigate}
          className={({ isActive }) => cn('flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-semibold', isActive ? 'bg-primary text-white' : 'text-foreground hover:bg-surface-muted')}
        >
          <Icon aria-hidden="true" size={19} /> {label}
        </NavLink>
      ))}
    </nav>
  );
}

const Brand = () => (
  <Link to="/admin" className="flex items-center gap-2 font-display text-base font-extrabold text-primary">
    <Armchair aria-hidden="true" size={22} /> Aneka Furniture
  </Link>
);

export function AdminLayout() {
  useNoIndex();
  usePageTitle('Admin');
  const { status, admin, error, retry, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const notify = useToast();
  const drawer = useRef(null);
  const closeDrawer = () => drawer.current?.close();

  useEffect(closeDrawer, [location.pathname]);

  if (status === 'loading') return <LoadingState label="Memeriksa sesi…" />;
  if (status === 'error') return <main className="mx-auto max-w-lg p-4 pt-16"><ErrorState error={error} onRetry={retry} /></main>;
  // Tamu dikembalikan ke beranda agar alamat login tidak terlihat dari redirect.
  if (!admin) return <Navigate to="/" replace />;

  const signOut = () => logout()
    .then(() => navigate('/', { replace: true }))
    .catch((failure) => notify(failure.message, 'error'));

  return (
    <div className="min-h-dvh lg:pl-62">
      <ScrollRestoration />
      <aside className="fixed inset-y-0 left-0 hidden w-62 overflow-y-auto border-r border-border bg-surface p-4 lg:block">
        <div className="mb-6 px-2 py-2"><Brand /></div>
        <Navigation />
      </aside>

      <dialog
        ref={drawer}
        aria-label="Menu navigasi"
        onClick={(event) => { if (event.target === drawer.current) closeDrawer(); }}
        className="m-0 h-dvh max-h-dvh w-72 max-w-[85vw] border-r border-border bg-surface p-0 text-foreground backdrop:bg-black/40"
      >
        <div className="h-full overflow-y-auto p-4">
          <div className="mb-5 flex items-center justify-between">
            <Brand />
            <Button variant="ghost" size="icon" aria-label="Tutup menu" onClick={closeDrawer}><X size={20} /></Button>
          </div>
          <Navigation onNavigate={closeDrawer} />
        </div>
      </dialog>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6 lg:h-18 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 lg:hidden">
          <Button variant="ghost" size="icon" aria-label="Buka menu" onClick={() => drawer.current.showModal()}><Menu size={22} /></Button>
          <Brand />
        </div>
        <p className="hidden truncate text-sm text-muted lg:block">Masuk sebagai <strong className="text-foreground">{admin.full_name}</strong></p>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link to="/" aria-label="Lihat halaman pelanggan"><Globe aria-hidden="true" size={16} /> <span className="hidden sm:inline">Halaman Pelanggan</span></Link>
          </Button>
          <Button variant="secondary" size="sm" onClick={signOut} aria-label="Keluar">
            <LogOut aria-hidden="true" size={16} /> <span className="hidden sm:inline">Keluar</span>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-360 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-7">
        <Outlet />
      </main>
    </div>
  );
}
