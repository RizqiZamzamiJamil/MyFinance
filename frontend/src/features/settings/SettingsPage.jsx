// Halaman setelan: saldo, target, kunci PIN, dan info data.
import { useEffect, useState } from 'react';
import { Pencil } from '../../shared/ui/PixelIcons.jsx';
import { financeApi } from '../../shared/api/financeApi.js';
import { formatCurrency } from '../../shared/lib/formatters.js';
import { IconButton } from '../../shared/ui/Button.jsx';
import { Card } from '../../shared/ui/Card.jsx';
import { ErrorState, LoadingState } from '../../shared/ui/Feedback.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { SettingRow } from '../../shared/ui/SettingRow.jsx';
import { AppLockSettings } from '../security/AppLockSettings.jsx';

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
    return <LoadingState label="Ngambil setelan..." />;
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
    <section className="grid w-full gap-4 px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <PageHeader title="Setelan" />

      <div className="grid items-start gap-4 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-7">
          <SettingRow
            title="Saldo"
            value={formatCurrency(settings.currentBalance)}
            action={
              <IconButton label="Ubah saldo" onClick={onSetBalance}>
                <Pencil className="size-5" aria-hidden="true" />
              </IconButton>
            }
          />
          <SettingRow
            title="Target saldo aman"
            value={targetEnabled ? formatCurrency(settings.minimumBalance) : 'Mati'}
            hint={
              targetEnabled
                ? `${settings.alertActive ? 'Lagi mepet! ' : 'Aman. '}Peringatan muncul di bawah ${formatCurrency(settings.approachThreshold)}, hilang di atas ${formatCurrency(settings.recoveryThreshold)}.`
                : 'Atur target biar diingetin kalau saldo mepet.'
            }
            action={
              <IconButton
                label={targetEnabled ? 'Ubah target' : 'Atur target'}
                onClick={onSetTarget}
              >
                <Pencil className="size-5" aria-hidden="true" />
              </IconButton>
            }
          />
        </Card>

        <Card className="p-5 lg:col-span-5">
          <AppLockSettings />
          <SettingRow
            title="Data lokal"
            value="MyFinance v2.0.0"
            hint="Disimpan offline di %LOCALAPPDATA%\MyFinance\finance.db"
          />
        </Card>
      </div>
      {error ? <p className="text-expense text-center text-sm">{error}</p> : null}
    </section>
  );
}
