// Kerangka aplikasi: menu samping (desktop), menu bawah ikon (mobile), dan tombol tambah transaksi.
import { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  LayoutDashboard,
  Plus,
  Settings,
  Tags,
  X,
} from '../ui/PixelIcons.jsx';
import { ArrowLeftRight } from '../ui/PixelIcons.jsx';
import { classNames } from '../lib/classNames.js';

const navigationItems = [
  { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transaksi', icon: ArrowLeftRight },
  { id: 'categories', label: 'Kategori', icon: Tags },
  { id: 'settings', label: 'Setelan', icon: Settings },
];

function Brand({ showName = true }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/brand-logo.png" alt="" className="size-9 shrink-0 object-contain" />
      {showName ? (
        <span className="font-display text-copy text-xl font-semibold whitespace-nowrap">
          My<span className="text-primary">Finance</span>
        </span>
      ) : null}
    </div>
  );
}

// Tombol tambah: klik untuk memilih catatan uang masuk atau keluar.
function AddMenu({ onAddTransaction }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  function choose(type) {
    setOpen(false);
    onAddTransaction(type);
  }

  return (
    <>
      {open ? (
        <div className="fixed inset-0 z-30" aria-hidden="true" onClick={() => setOpen(false)} />
      ) : null}
      <div className="fixed right-4 bottom-20 z-40 flex flex-col items-end gap-2 md:right-8 md:bottom-8">
        {open ? (
          <>
            <button
              type="button"
              className="pixel-btn border-line bg-danger flex min-h-11 items-center gap-2 rounded-xl border px-4 text-base font-semibold text-white"
              onClick={() => choose('expense')}
            >
              <ArrowUpRight className="size-5" aria-hidden="true" /> Keluar
            </button>
            <button
              type="button"
              className="pixel-btn border-line bg-success flex min-h-11 items-center gap-2 rounded-xl border px-4 text-base font-semibold text-white"
              onClick={() => choose('income')}
            >
              <ArrowDownLeft className="size-5" aria-hidden="true" /> Masuk
            </button>
          </>
        ) : null}
        <button
          type="button"
          aria-label={open ? 'Tutup menu tambah' : 'Tambah transaksi'}
          title={open ? 'Tutup' : 'Tambah transaksi'}
          aria-expanded={open}
          className="pixel-btn border-line bg-secondary text-ink flex size-14 items-center justify-center rounded-xl border"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? (
            <X className="size-7" aria-hidden="true" />
          ) : (
            <Plus className="size-7" aria-hidden="true" />
          )}
        </button>
      </div>
    </>
  );
}

export function AppShell({ activeView, onViewChange, onAddTransaction, children }) {
  return (
    <div className="bg-app text-copy min-h-svh md:flex">
      <aside className="border-line bg-sidebar sticky top-0 hidden h-svh w-[4.5rem] shrink-0 flex-col items-center border-r px-3 py-5 md:flex lg:w-56 lg:items-stretch lg:px-4">
        <div className="flex justify-center lg:justify-start lg:px-1">
          <span className="lg:hidden">
            <Brand showName={false} />
          </span>
          <span className="hidden lg:block">
            <Brand />
          </span>
        </div>
        <nav className="mt-8 grid gap-2" aria-label="Menu utama">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={classNames(
                  'flex min-h-11 w-full items-center justify-center gap-3 rounded-xl border text-base font-semibold lg:justify-start lg:px-3',
                  active
                    ? 'border-line bg-primary text-white'
                    : 'text-copy hover:border-line hover:bg-surface border-transparent',
                )}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
                title={item.label}
                onClick={() => onViewChange(item.id)}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="flex h-12 items-center px-4 md:hidden">
          <Brand />
        </div>
        <main className="pb-36 md:pb-28">{children}</main>
      </div>

      <AddMenu onAddTransaction={onAddTransaction} />

      <nav
        className="border-line bg-sidebar fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-4 border-t md:hidden"
        aria-label="Menu utama"
      >
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              title={item.label}
              className={classNames(
                'flex items-center justify-center',
                active ? 'bg-primary text-white' : 'text-copy',
              )}
              aria-current={active ? 'page' : undefined}
              onClick={() => onViewChange(item.id)}
            >
              <Icon className="size-6" aria-hidden="true" />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
