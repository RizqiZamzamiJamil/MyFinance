// Halaman dashboard untuk melihat saldo, arus uang, insight transaksi, target, dan grafik.
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CircleDollarSign,
  Eye,
  EyeOff,
  Pencil,
  PiggyBank,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Tags,
  Target,
  WalletCards,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { financeApi } from '../../shared/api/financeApi.js';
import { formatCurrency, formatDate } from '../../shared/lib/formatters.js';
import { CategoryBadge } from '../../shared/ui/Badge.jsx';
import { Button } from '../../shared/ui/Button.jsx';
import { Card } from '../../shared/ui/Card.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../shared/ui/Feedback.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { FinanceChart } from './FinanceChart.jsx';

// Pilihan periode yang dapat digunakan untuk mengelompokkan data grafik.
const periodOptions = [
  { id: 'daily', label: 'Harian' },
  { id: 'weekly', label: 'Mingguan' },
  { id: 'monthly', label: 'Bulanan' },
];

const overviewDefinitions = [
  { key: 'today', label: 'Hari ini', icon: CalendarDays },
  { key: 'week', label: 'Minggu ini', icon: Repeat2 },
  { key: 'month', label: 'Bulan ini', icon: CircleDollarSign },
  { key: 'year', label: 'Tahun ini', icon: Sparkles },
];

// Card ringkasan pemasukan, pengeluaran, dan nilai bersih untuk satu periode.
function OverviewCard({ definition, totals }) {
  const Icon = definition.icon;
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-muted text-[11px] font-medium tracking-wide uppercase">Periode</p>
          <h2 className="text-copy mt-1 text-sm font-semibold sm:text-base">{definition.label}</h2>
        </div>
        <span className="border-line bg-surface-muted text-primary flex size-9 items-center justify-center rounded-xl border">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-5 grid gap-2.5 text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted flex items-center gap-1.5">
            <ArrowDownLeft className="text-success size-3.5" aria-hidden="true" /> Masuk
          </span>
          <strong className="font-semibold text-[#64d9ad]">{formatCurrency(totals.income)}</strong>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted flex items-center gap-1.5">
            <ArrowUpRight className="text-danger size-3.5" aria-hidden="true" /> Keluar
          </span>
          <strong className="font-semibold text-[#ff8a8a]">{formatCurrency(totals.expense)}</strong>
        </div>
        <div className="border-line mt-1 flex items-center justify-between gap-3 border-t pt-3">
          <span className="text-muted">Bersih</span>
          <strong className={totals.net >= 0 ? 'text-copy' : 'text-[#ff8a8a]'}>
            {formatCurrency(totals.net)}
          </strong>
        </div>
      </div>
    </Card>
  );
}

// Card untuk menampilkan transaksi pemasukan atau pengeluaran dengan nominal terbesar.
function HighlightCard({ title, type, transaction }) {
  const isIncome = type === 'income';
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted text-xs font-semibold">{title}</p>
        {isIncome ? (
          <ArrowDownLeft className="text-success size-5" aria-hidden="true" />
        ) : (
          <ArrowUpRight className="text-danger size-5" aria-hidden="true" />
        )}
      </div>
      {transaction ? (
        <div className="mt-4">
          <p className={`text-lg font-semibold ${isIncome ? 'text-[#64d9ad]' : 'text-[#ff8a8a]'}`}>
            {formatCurrency(transaction.amount)}
          </p>
          <p className="text-copy mt-1 line-clamp-2 text-sm font-medium">
            {transaction.description}
          </p>
          <p className="text-muted mt-2 text-xs">
            {transaction.category} · {transaction.subcategory}
          </p>
        </div>
      ) : (
        <p className="text-muted mt-4 text-sm leading-6">Belum ada transaksi untuk dianalisis.</p>
      )}
    </Card>
  );
}

// Card untuk menampilkan kategori yang paling sering dipakai pada transaksi.
function FrequentCategoryCard({ title, type, insight }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted text-xs font-semibold">{title}</p>
        <Tags className="text-primary size-5" aria-hidden="true" />
      </div>
      {insight ? (
        <div className="mt-4">
          <CategoryBadge name={insight.name} color={insight.badgeColor} />
          <p className="text-copy mt-3 text-lg font-semibold">{insight.count} transaksi</p>
          <p className="text-muted mt-1 text-xs">
            Total {type === 'income' ? 'masuk' : 'keluar'} {formatCurrency(insight.total)}
          </p>
        </div>
      ) : (
        <p className="text-muted mt-4 text-sm leading-6">Belum ada pola kategori yang terbentuk.</p>
      )}
    </Card>
  );
}

// Item transaksi terbaru yang menampilkan nominal, kategori, tanggal, dan tombol edit.
function RecentTransaction({ transaction, onEdit }) {
  // Penyesuaian saldo tidak dapat diedit karena digunakan sebagai riwayat perubahan saldo.
  const isEditable = transaction.type !== 'adjustment';
  const amountClass =
    transaction.signedAmount > 0
      ? 'text-[#64d9ad]'
      : transaction.signedAmount < 0
        ? 'text-[#ff8a8a]'
        : 'text-copy';

  return (
    <div className="border-line flex items-center gap-3 border-b py-3.5 last:border-b-0">
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${
          transaction.type === 'income'
            ? 'border-success/35 bg-success/10 text-success'
            : transaction.type === 'expense'
              ? 'border-danger/35 bg-danger/10 text-danger'
              : 'border-line bg-surface-muted text-muted'
        }`}
      >
        {transaction.type === 'income' ? (
          <ArrowDownLeft className="size-4" aria-hidden="true" />
        ) : transaction.type === 'expense' ? (
          <ArrowUpRight className="size-4" aria-hidden="true" />
        ) : (
          <WalletCards className="size-4" aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-copy truncate text-sm font-medium">{transaction.description}</p>
        <div className="text-muted mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span>{formatDate(transaction.occurredAt)}</span>
          {transaction.category ? <span>· {transaction.category.name}</span> : null}
          {transaction.subcategory ? <span>· {transaction.subcategory.name}</span> : null}
        </div>
      </div>
      <div className="text-right">
        <p className={`text-xs font-semibold sm:text-sm ${amountClass}`}>
          {transaction.signedAmount > 0 ? '+' : ''}
          {formatCurrency(transaction.signedAmount)}
        </p>
        {isEditable ? (
          <button
            type="button"
            className="text-muted hover:text-primary mt-1 inline-flex items-center gap-1 text-[11px]"
            onClick={() => onEdit(transaction)}
          >
            <Pencil className="size-3" aria-hidden="true" /> Ubah
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function DashboardPage({
  revision,
  onAddTransaction,
  onEditTransaction,
  onSetBalance,
  onSetTarget,
}) {
  const [chartPeriod, setChartPeriod] = useState('daily');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  // Nilai sensitif selalu kembali tersembunyi ketika dashboard dibuka ulang.
  const [balanceVisible, setBalanceVisible] = useState(false);
  const [targetVisible, setTargetVisible] = useState(false);

  // Ambil kembali data dashboard saat periode grafik atau isi transaksi berubah.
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
        // Jangan ubah state jika request ini sudah digantikan oleh request baru.
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [chartPeriod, retryKey, revision]);

  if (loading && !dashboard) {
    return <LoadingState label="Menyiapkan dashboard keuangan..." />;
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
  // Ubah jarak saldo menuju batas aman menjadi persentase untuk progress bar.
  const targetProgress = targetEnabled
    ? Math.max(0, Math.min(100, (dashboard.currentBalance / alert.recoveryThreshold) * 100))
    : 0;

  return (
    <section className="min-h-[calc(100svh-var(--header-height))]">
      <div className="mx-auto grid w-full max-w-[1600px] grid-cols-[minmax(0,1fr)] gap-5 px-4 py-5 sm:gap-6 sm:px-6 sm:py-7 md:px-8 lg:px-12 lg:py-8 xl:px-16 2xl:gap-7 2xl:px-20 2xl:py-10">
        <PageHeader
          eyebrow="Ringkasan keuangan"
          title="Selamat datang di RizamFinance"
          description="Pantau arus keuangan, pola transaksi, dan jarak saldo dari batas aman dalam satu tampilan."
          actions={
            <Button onClick={onSetTarget} size="sm" variant="outline">
              <Target className="size-4" aria-hidden="true" /> Atur target
            </Button>
          }
        />

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.75fr)] 2xl:gap-6">
          <Card className="border-primary/25 bg-surface-raised p-5 sm:p-6 lg:p-7 2xl:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="text-muted flex items-center gap-2 text-xs font-medium">
                  <WalletCards className="text-primary size-4" aria-hidden="true" />
                  <span>Saldo tersedia</span>
                  <button
                    type="button"
                    aria-label={
                      balanceVisible ? 'Sembunyikan saldo tersedia' : 'Tampilkan saldo tersedia'
                    }
                    className="border-line bg-surface-muted text-muted hover:border-primary/60 hover:text-primary flex size-8 items-center justify-center rounded-lg border transition-colors"
                    onClick={() => setBalanceVisible((value) => !value)}
                    title={balanceVisible ? 'Sembunyikan saldo' : 'Tampilkan saldo'}
                  >
                    {balanceVisible ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <p className="text-copy mt-3 text-2xl font-semibold tracking-tight break-words sm:text-3xl lg:text-4xl 2xl:text-5xl">
                  {balanceVisible ? formatCurrency(dashboard.currentBalance) : 'Rp ••••••••'}
                </p>
                <p className="text-muted mt-2 text-xs sm:text-sm">
                  Saldo berasal dari seluruh pemasukan, pengeluaran, dan penyesuaian yang tercatat.
                </p>
              </div>
              <Button onClick={onSetBalance} variant="outline">
                <PiggyBank className="size-4" aria-hidden="true" /> Ubah saldo
              </Button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-xl">
              <button
                type="button"
                className="border-success/35 bg-success/10 hover:bg-success/15 flex min-h-14 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold text-[#64d9ad] transition-colors sm:text-sm"
                onClick={() => onAddTransaction('income')}
              >
                <ArrowDownLeft className="size-4" aria-hidden="true" /> Tambah pemasukan
              </button>
              <button
                type="button"
                className="border-danger/35 bg-danger/10 hover:bg-danger/15 flex min-h-14 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold text-[#ff8a8a] transition-colors sm:text-sm"
                onClick={() => onAddTransaction('expense')}
              >
                <ArrowUpRight className="size-4" aria-hidden="true" /> Tambah pengeluaran
              </button>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-muted text-xs font-medium">Target saldo aman</p>
                <p className="text-copy mt-2 text-xl font-semibold">
                  {targetEnabled
                    ? targetVisible
                      ? formatCurrency(alert.minimumBalance)
                      : 'Rp ••••••••'
                    : 'Belum diatur'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {targetEnabled ? (
                  <button
                    type="button"
                    aria-label={
                      targetVisible
                        ? 'Sembunyikan target saldo aman'
                        : 'Tampilkan target saldo aman'
                    }
                    className="border-line bg-surface-muted text-muted hover:border-primary/60 hover:text-primary flex size-10 items-center justify-center rounded-xl border transition-colors"
                    onClick={() => setTargetVisible((value) => !value)}
                    title={targetVisible ? 'Sembunyikan target' : 'Tampilkan target'}
                  >
                    {targetVisible ? (
                      <EyeOff className="size-5" aria-hidden="true" />
                    ) : (
                      <Eye className="size-5" aria-hidden="true" />
                    )}
                  </button>
                ) : null}
                <span className="border-primary/30 bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl border">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </span>
              </div>
            </div>
            {targetEnabled ? (
              <>
                <div className="bg-surface-muted mt-6 h-2 overflow-hidden rounded-full">
                  <div
                    className={`h-full rounded-full ${alert.active ? 'bg-warning' : 'bg-success'}`}
                    style={{ width: `${targetProgress}%` }}
                  />
                </div>
                <div className="text-muted mt-3 flex justify-between gap-3 text-[11px]">
                  <span>
                    Batas {targetVisible ? formatCurrency(alert.minimumBalance, true) : 'Rp ••••'}
                  </span>
                  <span>
                    Pulih{' '}
                    {targetVisible ? formatCurrency(alert.recoveryThreshold, true) : 'Rp ••••'}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-muted mt-4 text-xs leading-5">
                Tetapkan batas minimal agar aplikasi dapat mengingatkan sebelum saldo terlalu
                rendah.
              </p>
            )}
            <Button className="mt-5 w-full" onClick={onSetTarget} variant="outline">
              {targetEnabled ? 'Ubah target' : 'Tetapkan target'}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </Card>
        </div>

        {alert.active ? (
          <div
            className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
              alert.severity === 'critical'
                ? 'border-danger/45 bg-danger/10'
                : 'border-warning/45 bg-warning/10'
            }`}
            role="alert"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className={`mt-0.5 size-5 shrink-0 ${alert.severity === 'critical' ? 'text-danger' : 'text-warning'}`}
                aria-hidden="true"
              />
              <div>
                <p className="text-copy text-sm font-semibold">Perhatian untuk saldo Anda</p>
                <p className="text-muted mt-1 text-xs leading-5 sm:text-sm">{alert.message}</p>
              </div>
            </div>
            <Button onClick={onSetTarget} size="sm" variant="outline">
              Lihat target
            </Button>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4 2xl:gap-5">
          {overviewDefinitions.map((definition) => (
            <OverviewCard
              key={definition.key}
              definition={definition}
              totals={dashboard.overview[definition.key]}
            />
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(280px,0.8fr)] 2xl:gap-6">
          <Card className="min-w-0 p-4 sm:p-5 lg:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-copy text-base font-semibold sm:text-lg">
                  Arus pemasukan & pengeluaran
                </h2>
                <p className="text-muted mt-1 text-xs">
                  Perbandingan nominal berdasarkan waktu transaksi.
                </p>
              </div>
              <div className="border-line bg-surface-muted flex rounded-xl border p-1">
                {periodOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`min-h-8 rounded-lg px-2.5 text-[11px] font-semibold transition-colors sm:px-3 ${
                      chartPeriod === option.id
                        ? 'bg-primary text-[#031116]'
                        : 'text-muted hover:text-copy'
                    }`}
                    onClick={() => setChartPeriod(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-5">
              <FinanceChart data={dashboard.chart} />
            </div>
          </Card>

          <Card className="p-4 sm:p-5 lg:p-6">
            <div>
              <h2 className="text-copy text-base font-semibold">Pengeluaran bulan ini</h2>
              <p className="text-muted mt-1 text-xs">Komposisi jenis pengeluaran terbesar.</p>
            </div>
            {dashboard.spendingBreakdown.length ? (
              <div className="mt-6 grid gap-4">
                {dashboard.spendingBreakdown.map((slice) => (
                  <div key={slice.id}>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-copy truncate font-medium">{slice.name}</span>
                      <span className="text-muted shrink-0">{slice.percentage}%</span>
                    </div>
                    <div className="bg-surface-muted mt-2 h-2 overflow-hidden rounded-full">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${slice.percentage}%`, backgroundColor: slice.color }}
                      />
                    </div>
                    <p className="text-muted mt-1.5 text-[11px]">{formatCurrency(slice.total)}</p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="Belum ada pengeluaran"
                description="Komposisi akan muncul setelah pengeluaran bulan ini dicatat."
              />
            )}
          </Card>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-copy text-base font-semibold sm:text-lg">Sorotan transaksi</h2>
              <p className="text-muted mt-1 text-xs">
                Nominal terbesar dan jenis yang paling sering digunakan.
              </p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4 2xl:gap-5">
            <HighlightCard
              title="Pemasukan terbesar"
              type="income"
              transaction={dashboard.largestIncome}
            />
            <HighlightCard
              title="Pengeluaran terbesar"
              type="expense"
              transaction={dashboard.largestExpense}
            />
            <FrequentCategoryCard
              title="Jenis pemasukan teraktif"
              type="income"
              insight={dashboard.frequentIncomeCategory}
            />
            <FrequentCategoryCard
              title="Jenis pengeluaran teraktif"
              type="expense"
              insight={dashboard.frequentExpenseCategory}
            />
          </div>
        </div>

        <Card className="p-4 sm:p-5 lg:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-copy text-base font-semibold sm:text-lg">Aktivitas terbaru</h2>
              <p className="text-muted mt-1 text-xs">Delapan aksi keuangan terakhir.</p>
            </div>
            <WalletCards className="text-primary size-5" aria-hidden="true" />
          </div>
          {dashboard.recentTransactions.length ? (
            <div className="mt-3">
              {dashboard.recentTransactions.map((transaction) => (
                <RecentTransaction
                  key={transaction.id}
                  transaction={transaction}
                  onEdit={onEditTransaction}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="Belum ada aktivitas"
              description="Tambahkan pemasukan, pengeluaran, atau isi saldo untuk memulai ledger."
              action={
                <Button onClick={() => onAddTransaction('income')} size="sm" variant="success">
                  Tambah pemasukan
                </Button>
              }
            />
          )}
        </Card>
        {error ? (
          <p className="text-center text-xs text-[#ff8a8a]">Pembaruan terakhir gagal: {error}</p>
        ) : null}
      </div>
    </section>
  );
}
