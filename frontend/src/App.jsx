// Komponen utama yang memilih halaman aktif serta mengatur modal dan notifikasi global.
import { lazy, Suspense, useEffect, useState } from 'react';
import { AppLockScreen } from './features/security/AppLockScreen.jsx';
import { financeApi } from './shared/api/financeApi.js';
import { AppShell } from './shared/layout/AppShell.jsx';
import { ErrorState, LoadingState } from './shared/ui/Feedback.jsx';
import { Toast } from './shared/ui/Toast.jsx';

// Setiap halaman baru diunduh ketika dibuka agar waktu startup aplikasi lebih singkat.
const CategoriesPage = lazy(() =>
  import('./features/categories/CategoriesPage.jsx').then((module) => ({
    default: module.CategoriesPage,
  })),
);
const DashboardPage = lazy(() =>
  import('./features/dashboard/DashboardPage.jsx').then((module) => ({
    default: module.DashboardPage,
  })),
);
const SettingsPage = lazy(() =>
  import('./features/settings/SettingsPage.jsx').then((module) => ({
    default: module.SettingsPage,
  })),
);
const TransactionsPage = lazy(() =>
  import('./features/transactions/TransactionsPage.jsx').then((module) => ({
    default: module.TransactionsPage,
  })),
);
const BalanceFormModal = lazy(() =>
  import('./features/settings/BalanceFormModal.jsx').then((module) => ({
    default: module.BalanceFormModal,
  })),
);
const TargetFormModal = lazy(() =>
  import('./features/settings/TargetFormModal.jsx').then((module) => ({
    default: module.TargetFormModal,
  })),
);
const TransactionFormModal = lazy(() =>
  import('./features/transactions/TransactionFormModal.jsx').then((module) => ({
    default: module.TransactionFormModal,
  })),
);

// Daftar halaman yang boleh dipulihkan dari localStorage.
const validViews = new Set(['dashboard', 'transactions', 'categories', 'settings']);

function getInitialView() {
  const savedView = window.localStorage.getItem('rizam-finance-active-view');
  return validViews.has(savedView) ? savedView : 'dashboard';
}

export default function App() {
  const [activeView, setActiveView] = useState(getInitialView);
  const [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [lockState, setLockState] = useState({ checking: true, locked: false, error: '' });
  const [securityRetryKey, setSecurityRetryKey] = useState(0);

  // Periksa status PIN sebelum komponen halaman memulai request data keuangan.
  useEffect(() => {
    const controller = new AbortController();
    financeApi
      .getAppLockStatus(controller.signal)
      .then((status) => {
        setLockState({ checking: false, locked: status.isEnabled, error: '' });
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setLockState({ checking: false, locked: false, error: requestError.message });
        }
      });
    return () => controller.abort();
  }, [securityRetryKey]);

  // Simpan halaman aktif agar aplikasi kembali ke halaman tersebut saat dibuka lagi.
  useEffect(() => {
    window.localStorage.setItem('rizam-finance-active-view', activeView);
  }, [activeView]);

  // Tutup notifikasi otomatis setelah 4,5 detik.
  useEffect(() => {
    if (!toast) {
      return undefined;
    }
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Setelah data berubah, naikkan revision agar halaman aktif mengambil data terbaru dari API.
  function handleDataChanged(message) {
    setRevision((value) => value + 1);
    setToast({ type: 'success', message });
  }

  function handleDialogSaved(message) {
    setDialog(null);
    handleDataChanged(message);
  }

  function openTransaction(type, transaction = null) {
    setDialog({ kind: 'transaction', type, transaction });
  }

  if (lockState.checking) {
    return (
      <main className="bg-app flex min-h-screen items-center justify-center px-4">
        <LoadingState label="Memeriksa keamanan aplikasi..." />
      </main>
    );
  }

  if (lockState.error) {
    return (
      <main className="bg-app flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-xl">
          <ErrorState
            message={lockState.error}
            onRetry={() => {
              setLockState({ checking: true, locked: false, error: '' });
              setSecurityRetryKey((value) => value + 1);
            }}
          />
        </div>
      </main>
    );
  }

  if (lockState.locked) {
    return (
      <AppLockScreen
        onUnlocked={() => setLockState({ checking: false, locked: false, error: '' })}
      />
    );
  }

  // Pilih komponen halaman yang ditampilkan berdasarkan menu yang sedang aktif.
  let page;
  if (activeView === 'transactions') {
    page = (
      <TransactionsPage
        revision={revision}
        onAddTransaction={(type) => openTransaction(type)}
        onEditTransaction={(transaction) => openTransaction(transaction.type, transaction)}
        onChanged={handleDataChanged}
      />
    );
  } else if (activeView === 'categories') {
    page = <CategoriesPage revision={revision} onChanged={handleDataChanged} />;
  } else if (activeView === 'settings') {
    page = (
      <SettingsPage
        revision={revision}
        onSetBalance={() => setDialog({ kind: 'balance' })}
        onSetTarget={() => setDialog({ kind: 'target' })}
      />
    );
  } else {
    page = (
      <DashboardPage
        revision={revision}
        onAddTransaction={(type) => openTransaction(type)}
        onEditTransaction={(transaction) => openTransaction(transaction.type, transaction)}
        onSetBalance={() => setDialog({ kind: 'balance' })}
        onSetTarget={() => setDialog({ kind: 'target' })}
      />
    );
  }

  return (
    <>
      <AppShell
        activeView={activeView}
        onViewChange={setActiveView}
        onAddTransaction={(type) => openTransaction(type)}
        onSetBalance={() => setDialog({ kind: 'balance' })}
      >
        <Suspense fallback={<LoadingState label="Menyiapkan halaman..." />}>{page}</Suspense>
      </AppShell>

      <Suspense fallback={null}>
        {dialog?.kind === 'transaction' ? (
          <TransactionFormModal
            initialType={dialog.type}
            transaction={dialog.transaction}
            onClose={() => setDialog(null)}
            onSaved={handleDialogSaved}
          />
        ) : null}
        {dialog?.kind === 'balance' ? (
          <BalanceFormModal onClose={() => setDialog(null)} onSaved={handleDialogSaved} />
        ) : null}
        {dialog?.kind === 'target' ? (
          <TargetFormModal onClose={() => setDialog(null)} onSaved={handleDialogSaved} />
        ) : null}
      </Suspense>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
