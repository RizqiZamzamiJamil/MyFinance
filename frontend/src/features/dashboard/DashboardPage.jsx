// Beranda: saldo, ringkasan periode, grafik, dan aktivitas terbaru.
import { Eye, EyeOff, Pencil, TriangleAlert, Wallet } from '../../shared/ui/PixelIcons.jsx';
import { useEffect, useState } from 'react';
import { financeApi } from '../../shared/api/financeApi.js';
import { formatCurrency } from '../../shared/lib/formatters.js';
import { categoryColor } from '../../shared/lib/categoryColor.js';
import { CategoryBadge } from '../../shared/ui/Badge.jsx';
import { IconButton } from '../../shared/ui/Button.jsx';
import { Card } from '../../shared/ui/Card.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../shared/ui/Feedback.jsx';
import { Segmented } from '../../shared/ui/Segmented.jsx';
import { TransactionRow } from '../../shared/ui/TransactionRow.jsx';
import { FinanceChart } from './FinanceChart.jsx';

const chartOptions = [
  { id: 'daily', label: 'Harian' },
  { id: 'weekly', label: 'Mingguan' },
  { id: 'monthly', label: 'Bulanan' },
];

const overviewOptions = [
  { id: 'today', label: 'Hari ini' },
  { id: 'week', label: 'Minggu' },
  { id: 'month', label: 'Bulan' },
  { id: 'year', label: 'Tahun' },
];

function Stat({ label, value, tone }) {
  return (
    <div>
      <p className="text-muted text-xs font-semibold">{label}</p>
      <p className={`font-display mt-0.5 text-xl font-semibold ${tone}`}>{value}</p>
    </div>
  );
}

function SpotlightRow({ label, children }) {
  return (
    <div className="border-line/25 flex items-center justify-between gap-3 border-b py-2.5 first:pt-0 last:border-b-0 last:pb-0">
      <span className="text-muted text-sm">{label}</span>
      <span className="text-right text-sm font-semibold">{children}</span>
    </div>
  );
}
export function DashboardPage({ revision, onEditTransaction, onSetBalance, onSetTarget }) {
  const [chartPeriod, setChartPeriod] = useState('daily');
  const [overviewPeriod, setOverviewPeriod] = useState('month');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  // Nilai sensitif selalu kembali tersembunyi ketika dashboard dibuka ulang.
  const [balanceVisible, setBalanceVisible] = useState(false);
  const [targetVisible, setTargetVisible] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    financeApi
      .getDashboard(chartPeriod, controller.signal)
      .then((data) => {
        setDashboard(data);
        setError('');
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [chartPeriod, retryKey, revision]);

  if (loading && !dashboard) {
    return <LoadingState label="Nyiapin beranda..." />;
  }

  if (error && !dashboard) {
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

  const alert = dashboard.alert;
  const targetEnabled = alert.minimumBalance > 0;
  const targetProgress = targetEnabled
    ? Math.max(0, Math.min(100, (dashboard.currentBalance / alert.recoveryThreshold) * 100))
    : 0;
  const totals = dashboard.overview[overviewPeriod];
  const hidden = 'Rp ••••••••';

  return (
    <section className="grid w-full gap-4 px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="bg-surface-raised flex flex-col justify-between p-5 xl:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="text-muted flex items-center gap-2 text-sm font-semibold">
                <Wallet className="text-primary size-5" aria-hidden="true" />
                Saldo kamu
              </div>
              <div className="flex">
                <IconButton
                  label={balanceVisible ? 'Sembunyikan saldo' : 'Lihat saldo'}
                  onClick={() => setBalanceVisible((value) => !value)}
                >
                  {balanceVisible ? (
                    <EyeOff className="size-5" aria-hidden="true" />
                  ) : (
                    <Eye className="size-5" aria-hidden="true" />
                  )}
                </IconButton>
                <IconButton label="Ubah saldo" onClick={onSetBalance}>
                  <Pencil className="size-5" aria-hidden="true" />
                </IconButton>
              </div>
            </div>
            <p className="font-display text-copy mt-1 text-4xl font-semibold break-words sm:text-5xl">
              {balanceVisible ? formatCurrency(dashboard.currentBalance) : hidden}
            </p>
          </div>

          <div className="border-line/25 mt-5 border-t pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-muted text-sm">
                Target aman{' '}
                <strong className="text-copy font-bold">
                  {targetEnabled
                    ? targetVisible
                      ? formatCurrency(alert.minimumBalance)
                      : hidden
                    : 'belum diatur'}
                </strong>
              </p>
              <div className="flex">
                {targetEnabled ? (
                  <IconButton
                    label={targetVisible ? 'Sembunyikan target' : 'Lihat target'}
                    onClick={() => setTargetVisible((value) => !value)}
                  >
                    {targetVisible ? (
                      <EyeOff className="size-5" aria-hidden="true" />
                    ) : (
                      <Eye className="size-5" aria-hidden="true" />
                    )}
                  </IconButton>
                ) : null}
                <IconButton
                  label={targetEnabled ? 'Ubah target' : 'Atur target'}
                  onClick={onSetTarget}
                >
                  <Pencil className="size-5" aria-hidden="true" />
                </IconButton>
              </div>
            </div>
            {targetEnabled ? (
              <div className="border-line bg-surface mt-2 h-3 overflow-hidden border-2">
                <div
                  className={`h-full ${alert.active ? 'bg-warning' : 'bg-success'}`}
                  style={{ width: `${targetProgress}%` }}
                />
              </div>
            ) : null}
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-copy text-xl font-semibold">Ringkasan</h2>
            <Segmented
              label="Periode ringkasan"
              options={overviewOptions}
              value={overviewPeriod}
              onChange={setOverviewPeriod}
            />
          </div>
          <div className="mt-5 grid grid-cols-3 gap-4">
            <div className="border-line/25 bg-surface-muted/60 rounded-xl border p-3.5">
              <Stat label="Masuk" value={formatCurrency(totals.income, true)} tone="text-income" />
            </div>
            <div className="border-line/25 bg-surface-muted/60 rounded-xl border p-3.5">
              <Stat
                label="Keluar"
                value={formatCurrency(totals.expense, true)}
                tone="text-expense"
              />
            </div>
            <div className="border-line/25 bg-surface-muted/60 rounded-xl border p-3.5">
              <Stat
                label="Bersih"
                value={formatCurrency(totals.net, true)}
                tone={totals.net >= 0 ? 'text-copy' : 'text-expense'}
              />
            </div>
          </div>
        </Card>
      </div>

      {alert.active ? (
        <div
          className={`border-line flex items-start gap-3 rounded-xl border p-3 ${
            alert.severity === 'critical' ? 'bg-danger/15' : 'bg-warning/20'
          }`}
          role="alert"
        >
          <TriangleAlert
            className={`mt-0.5 size-5 shrink-0 ${alert.severity === 'critical' ? 'text-danger' : 'text-warn'}`}
            aria-hidden="true"
          />
          <p className="text-copy text-sm font-semibold">{alert.message}</p>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="min-w-0 p-5 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-copy text-xl font-semibold">Arus uang</h2>
            <Segmented
              label="Periode grafik"
              options={chartOptions}
              value={chartPeriod}
              onChange={setChartPeriod}
            />
          </div>
          <div className="mt-4">
            <FinanceChart data={dashboard.chart} />
          </div>
        </Card>

        <Card className="p-5 xl:col-span-4">
          <h2 className="text-copy text-xl font-semibold">Jajan bulan ini</h2>
          {dashboard.spendingBreakdown.length ? (
            <div className="mt-4 grid gap-3">
              {dashboard.spendingBreakdown.map((slice) => (
                <div key={slice.id}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-copy font-semibold">{slice.name}</span>
                    <span className="text-muted shrink-0">{slice.percentage}%</span>
                  </div>
                  <div className="border-line bg-surface mt-1 h-3 overflow-hidden border-2">
                    <div
                      className="h-full"
                      style={{
                        width: `${slice.percentage}%`,
                        backgroundColor: categoryColor(slice.color),
                      }}
                    />
                  </div>
                  <p className="text-muted mt-1 text-xs">{formatCurrency(slice.total)}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="Belum ada pengeluaran" />
          )}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="p-5 xl:col-span-8">
          <h2 className="text-copy text-xl font-semibold">Terbaru</h2>
          {dashboard.recentTransactions.length ? (
            <div className="mt-4">
              {dashboard.recentTransactions.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  onEdit={onEditTransaction}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="Belum ada catatan"
              description="Tekan tombol + buat nambah yang pertama."
            />
          )}
        </Card>

        <Card className="p-5 xl:col-span-4">
          <h2 className="text-copy text-xl font-semibold">Sorotan</h2>
          <div className="mt-4">
            <SpotlightRow label="Masuk terbesar">
              {dashboard.largestIncome ? (
                <span className="text-income">
                  {formatCurrency(dashboard.largestIncome.amount)}
                </span>
              ) : (
                '-'
              )}
            </SpotlightRow>
            <SpotlightRow label="Keluar terbesar">
              {dashboard.largestExpense ? (
                <span className="text-expense">
                  {formatCurrency(dashboard.largestExpense.amount)}
                </span>
              ) : (
                '-'
              )}
            </SpotlightRow>
            <SpotlightRow label="Sering masuk dari">
              {dashboard.frequentIncomeCategory ? (
                <CategoryBadge
                  name={dashboard.frequentIncomeCategory.name}
                  color={dashboard.frequentIncomeCategory.badgeColor}
                />
              ) : (
                '-'
              )}
            </SpotlightRow>
            <SpotlightRow label="Sering keluar buat">
              {dashboard.frequentExpenseCategory ? (
                <CategoryBadge
                  name={dashboard.frequentExpenseCategory.name}
                  color={dashboard.frequentExpenseCategory.badgeColor}
                />
              ) : (
                '-'
              )}
            </SpotlightRow>
          </div>
        </Card>
      </div>
      {error ? <p className="text-expense text-center text-sm">Gagal update: {error}</p> : null}
    </section>
  );
}
