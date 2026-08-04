// Layout utama aplikasi yang berisi brand, navigasi, tombol cepat, dan area halaman aktif.
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  LayoutDashboard,
  LockKeyhole,
  PiggyBank,
  Settings,
  Tags,
  WalletCards,
} from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { classNames } from '../lib/classNames.js';

const navigationItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transaksi', icon: ArrowLeftRight },
  { id: 'categories', label: 'Jenis transaksi', icon: Tags },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

// Logo dan nama aplikasi yang dipakai pada sidebar maupun header mobile.
function Brand({ compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <img
        src="/brand-logo.png"
        alt="Logo RizamFinance"
        className="size-10 shrink-0 object-contain lg:size-11"
      />
      {!compact ? (
        <span className="text-copy text-base font-semibold whitespace-nowrap lg:text-lg">
          Rizam<span className="text-primary">Finance</span>
        </span>
      ) : null}
    </div>
  );
}

// Tombol menu yang menandai halaman aktif dan memanggil perpindahan halaman.
function NavigationButton({ item, active, onSelect }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      className={classNames(
        'flex min-h-12 w-full items-center rounded-xl border text-sm font-medium transition-colors',
        'justify-center px-2 lg:justify-start lg:gap-3 lg:px-3.5',
        active
          ? 'border-primary/35 bg-primary/10 text-primary'
          : 'text-muted hover:bg-surface hover:text-copy border-transparent',
      )}
      aria-current={active ? 'page' : undefined}
      aria-label={item.label}
      title={item.label}
      onClick={() => onSelect(item.id)}
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <span className="hidden lg:inline">{item.label}</span>
    </button>
  );
}

export function AppShell({ activeView, onViewChange, onAddTransaction, onSetBalance, children }) {
  return (
    <div className="bg-app text-copy min-h-svh md:flex">
      <aside className="border-line bg-sidebar sticky top-0 hidden h-svh w-20 shrink-0 flex-col border-r px-3 py-5 md:flex lg:w-64 lg:px-5 2xl:w-72 2xl:px-6">
        <div className="flex justify-center lg:justify-start">
          <span className="lg:hidden">
            <Brand compact />
          </span>
          <span className="hidden lg:block">
            <Brand />
          </span>
        </div>

        <nav className="mt-8 grid gap-2" aria-label="Navigasi utama">
          {navigationItems.map((item) => (
            <NavigationButton
              key={item.id}
              item={item}
              active={activeView === item.id}
              onSelect={onViewChange}
            />
          ))}
        </nav>

        <div className="border-line bg-surface-muted mt-auto hidden rounded-2xl border p-4 lg:block">
          <div className="text-copy flex items-center gap-2 text-xs font-semibold">
            <LockKeyhole className="text-primary size-4" aria-hidden="true" />
            Privat & lokal
          </div>
          <p className="text-muted mt-2 text-[11px] leading-5">
            Seluruh catatan tersimpan hanya di perangkat ini.
          </p>
        </div>
        <div className="mt-auto flex justify-center lg:hidden">
          <LockKeyhole className="text-primary size-5" aria-label="Data tersimpan lokal" />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="border-line bg-app sticky top-0 z-40 flex h-16 items-center border-b md:h-[var(--header-height)]">
          <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
            <div className="md:hidden">
              <Brand />
            </div>
            <div className="text-muted hidden items-center gap-2 text-sm md:flex">
              <WalletCards className="text-primary size-4" aria-hidden="true" />
              <span>Ruang keuangan pribadi</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden sm:block">
                <Button onClick={onSetBalance} size="sm" variant="outline">
                  <PiggyBank className="size-4" aria-hidden="true" />
                  Ubah saldo
                </Button>
              </span>
              <Button
                aria-label="Tambah pengeluaran"
                onClick={() => onAddTransaction('expense')}
                size="sm"
                variant="danger"
              >
                <ArrowUpRight className="size-4" aria-hidden="true" />
                <span className="hidden xl:inline">Pengeluaran</span>
              </Button>
              <Button
                aria-label="Tambah pemasukan"
                onClick={() => onAddTransaction('income')}
                size="sm"
                variant="success"
              >
                <ArrowDownLeft className="size-4" aria-hidden="true" />
                <span className="hidden xl:inline">Pemasukan</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="pb-24 md:pb-0">{children}</main>
      </div>

      <nav
        className="border-line bg-sidebar fixed inset-x-0 bottom-0 z-50 grid h-[4.5rem] grid-cols-4 border-t px-2 md:hidden"
        aria-label="Navigasi seluler"
      >
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={classNames(
                'flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium',
                active ? 'text-primary' : 'text-muted',
              )}
              aria-current={active ? 'page' : undefined}
              onClick={() => onViewChange(item.id)}
            >
              <Icon className="size-5" aria-hidden="true" />
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
