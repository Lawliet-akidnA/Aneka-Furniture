import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { Armchair } from 'lucide-react';
import { STORE_PROFILE } from '@/config/store-profile.js';
import { cn } from '@/lib/utils.js';

const PUBLIC_LINKS = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/progres', label: 'Progres Pesanan', end: false },
];

function PublicNavLink({ to, label, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'inline-flex min-h-11 items-center rounded-[10px] px-3 text-sm font-semibold',
          isActive ? 'bg-surface-muted text-primary' : 'text-foreground hover:bg-surface-muted',
        )
      }
    >
      {label}
    </NavLink>
  );
}

export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollRestoration />
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-display text-base font-extrabold text-primary">
            <Armchair aria-hidden="true" size={22} /> {STORE_PROFILE.name}
          </Link>
          <nav aria-label="Menu utama" className="flex gap-1">
            {PUBLIC_LINKS.map((link) => <PublicNavLink key={link.to} {...link} />)}
          </nav>
        </div>
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="border-t border-border bg-surface">
        <p className="mx-auto max-w-5xl px-4 py-5 text-center text-sm text-muted sm:px-6">
          © {new Date().getFullYear()} {STORE_PROFILE.name}
        </p>
      </footer>
    </div>
  );
}
