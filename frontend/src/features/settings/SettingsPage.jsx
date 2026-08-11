// Halaman pengaturan untuk mengubah saldo, target minimum, dan melihat lokasi penyimpanan data.
import { useEffect, useState } from 'react';
import {
  BellRing,
  HardDrive,
  Info,
  LockKeyhole,
  Pencil,
  PiggyBank,
  ShieldCheck,
  Target,
  WalletCards,
} from 'lucide-react';
import { financeApi } from '../../shared/api/financeApi.js';
import { formatCurrency } from '../../shared/lib/formatters.js';
import { Button } from '../../shared/ui/Button.jsx';
import { Card } from '../../shared/ui/Card.jsx';
import { ErrorState, LoadingState } from '../../shared/ui/Feedback.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { AppLockSettings } from '../security/AppLockSettings.jsx';

// Baris informasi reusable yang dapat menampilkan ikon, penjelasan, dan tombol aksi.
function SettingRow({ icon: Icon, title, description, action }) {
  return (
    <div className="border-line flex flex-col gap-4 border-b py-5 first:pt-0 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="border-line bg-surface-muted text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-copy text-sm font-semibold">{title}</h3>
          <p className="text-muted mt-1 max-w-xl text-xs leading-5">{description}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

export function SettingsPage({ revision, onSetBalance, onSetTarget }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  // Muat saldo dan target terbaru saat halaman dibuka atau data keuangan berubah.
  useEffect(() => {
    const controller = new AbortController();
    financeApi
      .getFinancialSettings(controller.signal)
      .then((data) => {
        setSettings(data);
        setError('');
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message);
        }
      })
      .finally(() => {
        // Jangan ubah state jika request ini sudah digantikan oleh request baru.
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [retryKey, revision]);

  if (loading && !settings) {
    return <LoadingState label="Memuat pengaturan keuangan..." />;
  }

  if (error && !settings) {
    return (
      <ErrorState
        message={error}
        onRetry={() => {
          setLoading(true);
          setRetryKey((value) => value + 1);
        }}
      />
    );
  }

  const targetEnabled = settings.minimumBalance > 0;

  return (
    <section className="min-h-[calc(100svh-var(--header-height))]">
      <div className="mx-auto grid w-full max-w-[1600px] grid-cols-[minmax(0,1fr)] gap-5 px-4 py-5 sm:gap-6 sm:px-6 sm:py-7 md:px-8 lg:px-12 lg:py-8 xl:px-16 2xl:px-20 2xl:py-10">
        <PageHeader
          eyebrow="Preferensi aplikasi"
          title="Pengaturan keuangan"
          description="Kelola saldo aktual, target minimal, dan pahami bagaimana data pribadi disimpan di perangkat."
        />

        <div className="grid gap-4 md:grid-cols-2 2xl:gap-6">
          <Card className="border-primary/25 bg-surface-raised p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-muted text-xs">Saldo aktual</p>
                <p className="text-copy mt-2 text-2xl font-semibold break-words lg:text-3xl">
                  {formatCurrency(settings.currentBalance)}
                </p>
              </div>
              <span className="border-primary/30 bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl border">
                <WalletCards className="size-5" aria-hidden="true" />
              </span>
            </div>
            <p className="text-muted mt-4 text-xs leading-5">
              Mengubah saldo membuat catatan penyesuaian sebesar selisih nilai baru dan nilai saat
              ini.
            </p>
            <Button className="mt-5" onClick={onSetBalance} variant="outline">
              <Pencil className="size-4" aria-hidden="true" /> Isi atau ubah saldo
            </Button>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-muted text-xs">Target saldo minimal</p>
                <p className="text-copy mt-2 text-2xl font-semibold lg:text-3xl">
                  {targetEnabled ? formatCurrency(settings.minimumBalance) : 'Nonaktif'}
                </p>
              </div>
              <span className="border-line bg-surface-muted text-primary flex size-11 items-center justify-center rounded-xl border">
                <Target className="size-5" aria-hidden="true" />
              </span>
            </div>
            <p className="text-muted mt-4 text-xs leading-5">
              {targetEnabled
                ? `Peringatan mulai aktif di sekitar ${formatCurrency(settings.approachThreshold)}.`
                : 'Tetapkan target agar aplikasi dapat memberikan peringatan berhemat.'}
            </p>
            <Button className="mt-5" onClick={onSetTarget} variant="outline">
              <Pencil className="size-4" aria-hidden="true" />{' '}
              {targetEnabled ? 'Ubah target' : 'Atur target'}
            </Button>
          </Card>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)] 2xl:gap-6">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 2xl:gap-6">
            <Card className="p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <span className="border-line bg-surface-muted text-primary flex size-10 items-center justify-center rounded-xl border">
                  <BellRing className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-copy text-base font-semibold">Logika peringatan saldo</h2>
                  <p className="text-muted mt-1 text-xs">
                    Dirancang untuk menghindari notifikasi yang muncul-hilang terlalu cepat.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="border-line bg-surface-muted rounded-xl border p-4">
                  <p className="text-muted text-[11px] font-semibold tracking-wide uppercase">
                    Target
                  </p>
                  <p className="text-copy mt-2 text-sm font-semibold">
                    {formatCurrency(settings.minimumBalance)}
                  </p>
                  <p className="text-muted mt-2 text-[11px] leading-5">
                    Batas minimum yang Anda tetapkan.
                  </p>
                </div>
                <div className="border-warning/35 bg-warning/10 rounded-xl border p-4">
                  <p className="text-[11px] font-semibold tracking-wide text-[#f8c65c] uppercase">
                    Mendekati
                  </p>
                  <p className="text-copy mt-2 text-sm font-semibold">
                    {formatCurrency(settings.approachThreshold)}
                  </p>
                  <p className="text-muted mt-2 text-[11px] leading-5">
                    10% di atas target, peringatan mulai aktif.
                  </p>
                </div>
                <div className="border-success/35 bg-success/10 rounded-xl border p-4">
                  <p className="text-[11px] font-semibold tracking-wide text-[#64d9ad] uppercase">
                    Aman kembali
                  </p>
                  <p className="text-copy mt-2 text-sm font-semibold">
                    {formatCurrency(settings.recoveryThreshold)}
                  </p>
                  <p className="text-muted mt-2 text-[11px] leading-5">
                    20% di atas target, peringatan dinonaktifkan.
                  </p>
                </div>
              </div>

              <div
                className={`mt-4 flex items-start gap-3 rounded-xl border p-4 ${
                  settings.alertActive
                    ? 'border-warning/40 bg-warning/10'
                    : 'border-success/35 bg-success/10'
                }`}
              >
                {settings.alertActive ? (
                  <BellRing className="text-warning mt-0.5 size-5 shrink-0" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="text-success mt-0.5 size-5 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <p className="text-copy text-sm font-semibold">
                    {settings.alertActive ? 'Peringatan sedang aktif' : 'Kondisi saldo aman'}
                  </p>
                  <p className="text-muted mt-1 text-xs leading-5">
                    {settings.alertActive
                      ? 'Tambahkan pemasukan atau kurangi pengeluaran hingga saldo melewati ambang pemulihan.'
                      : 'Saldo saat ini berada di luar area peringatan yang aktif.'}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="border-line flex items-center gap-3 border-b pb-4">
                <Info className="text-primary size-5" aria-hidden="true" />
                <div>
                  <h2 className="text-copy text-base font-semibold">Tentang RizamFinance</h2>
                  <p className="text-muted mt-1 text-xs">
                    Aplikasi desktop untuk mencatat pemasukan, pengeluaran, saldo, dan target
                    keuangan pribadi.
                  </p>
                </div>
              </div>
              <div className="pt-4">
                <div className="flex items-start gap-3">
                  <span className="border-line bg-surface-muted text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
                    <PiggyBank className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-copy text-sm font-semibold">Pembaruan versi 1.1.0</h3>
                    <ol className="text-muted mt-2 grid gap-1.5 text-xs leading-5">
                      <li>1. PIN 6 digit yang dapat diaktifkan untuk menjaga privasi aplikasi.</li>
                      <li>2. Saldo dan target saldo disembunyikan secara default.</li>
                    </ol>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 2xl:gap-6">
            <AppLockSettings />
            <Card className="p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <span className="border-line bg-surface-muted text-primary flex size-10 items-center justify-center rounded-xl border">
                  <LockKeyhole className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-copy text-base font-semibold">Privasi data</h2>
                  <p className="text-muted mt-1 text-xs">
                    Data tersimpan secara lokal dan offline di desktop Anda.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <HardDrive className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p className="text-muted text-xs leading-5">
                  Lokasi data:{' '}
                  <span className="text-copy break-all">
                    %LOCALAPPDATA%\RizamFinance\finance.db
                  </span>
                </p>
              </div>
            </Card>
          </div>
        </div>

        {error ? <p className="text-center text-xs text-[#ff8a8a]">{error}</p> : null}
      </div>
    </section>
  );
}
