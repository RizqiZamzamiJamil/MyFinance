// Halaman riwayat transaksi untuk mencari, memfilter, mengubah, dan menghapus transaksi.
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  WalletCards,
} from 'lucide-react';
import { financeApi } from '../../shared/api/financeApi.js';
import { formatCurrency, formatTransactionDate } from '../../shared/lib/formatters.js';
import { CategoryBadge, TypeBadge } from '../../shared/ui/Badge.jsx';
import { Button } from '../../shared/ui/Button.jsx';
import { Card } from '../../shared/ui/Card.jsx';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../shared/ui/Feedback.jsx';
import { controlClassName } from '../../shared/ui/Field.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';

// Nominal transaksi dengan tanda dan warna yang mengikuti jenis transaksinya.
function Amount({ transaction }) {
  const className =
    transaction.signedAmount > 0
      ? 'text-[#64d9ad]'
      : transaction.signedAmount < 0
        ? 'text-[#ff8a8a]'
        : 'text-copy';
  return (
    <span className={`font-semibold ${className}`}>
      {transaction.signedAmount > 0 ? '+' : ''}
      {formatCurrency(transaction.signedAmount)}
    </span>
  );
}

// Tombol edit dan hapus untuk transaksi biasa; penyesuaian saldo tidak memiliki aksi ini.
function TransactionActions({ transaction, onEdit, onDelete }) {
  if (transaction.type === 'adjustment') {
    return <span className="text-muted text-[11px]">Terkunci</span>;
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        aria-label={`Ubah ${transaction.description}`}
        onClick={() => onEdit(transaction)}
        size="icon"
        variant="ghost"
      >
        <Pencil className="size-4" aria-hidden="true" />
      </Button>
      <Button
        aria-label={`Hapus ${transaction.description}`}
        onClick={() => onDelete(transaction)}
        size="icon"
        variant="ghost"
      >
        <Trash2 className="text-danger size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

// Card transaksi yang digunakan pada layout mobile dan tablet.
function TransactionCard({ transaction, onEdit, onDelete }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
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
          <div className="min-w-0">
            <p className="text-copy line-clamp-2 text-sm font-semibold">
              {transaction.description}
            </p>
            <p className="text-muted mt-1 text-[11px]">
              {formatTransactionDate(transaction.occurredAt, transaction.hasExplicitTime)}
            </p>
          </div>
        </div>
        <TransactionActions transaction={transaction} onEdit={onEdit} onDelete={onDelete} />
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        <TypeBadge type={transaction.type} />
        {transaction.category ? (
          <CategoryBadge name={transaction.category.name} color={transaction.badgeColor} />
        ) : null}
        {transaction.subcategory ? (
          <span className="border-line bg-surface-muted text-muted inline-flex items-center rounded-full border px-2.5 py-1 text-[11px]">
            {transaction.subcategory.name}
          </span>
        ) : null}
      </div>
      <div className="border-line mt-4 flex items-center justify-between border-t pt-3 text-sm">
        <span className="text-muted text-xs">Nominal</span>
        <Amount transaction={transaction} />
      </div>
    </Card>
  );
}

export function TransactionsPage({ revision, onAddTransaction, onEditTransaction, onChanged }) {
  const [filters, setFilters] = useState({ type: '', categoryId: '', search: '' });
  // Tunda nilai pencarian agar API tidak dipanggil pada setiap karakter yang diketik.
  const deferredSearch = useDeferredValue(filters.search);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  // Ambil daftar kategori yang akan digunakan sebagai pilihan filter.
  useEffect(() => {
    const controller = new AbortController();
    financeApi
      .getCategories(undefined, controller.signal)
      .then(setCategories)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message);
        }
      });
    return () => controller.abort();
  }, [revision]);

  // Ambil riwayat saat filter berubah dan batalkan request sebelumnya jika masih berjalan.
  useEffect(() => {
    const controller = new AbortController();
    financeApi
      .getTransactions(
        {
          type: filters.type,
          categoryId: filters.categoryId,
          search: deferredSearch.trim(),
          limit: 250,
        },
        controller.signal,
      )
      .then((data) => {
        setTransactions(data);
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
  }, [deferredSearch, filters.categoryId, filters.type, retryKey, revision]);

  // Tampilkan hanya kategori yang sesuai dengan tipe transaksi pada filter.
  const availableCategories = useMemo(
    () => categories.filter((category) => !filters.type || category.type === filters.type),
    [categories, filters.type],
  );

  function updateFilter(field, value) {
    setFilters((current) => ({
      ...current,
      [field]: value,
      ...(field === 'type' ? { categoryId: '' } : {}),
    }));
  }

  // Hapus transaksi yang sudah disetujui pengguna pada dialog konfirmasi.
  async function handleDelete() {
    setDeleting(true);
    try {
      await financeApi.deleteTransaction(confirming.id);
      setConfirming(null);
      onChanged('Transaksi berhasil dihapus.');
    } catch (requestError) {
      setError(requestError.message);
      setConfirming(null);
    } finally {
      setDeleting(false);
    }
  }

  const hasFilters = Boolean(filters.type || filters.categoryId || filters.search);
  const items = transactions?.items ?? [];

  return (
    <section className="min-h-[calc(100svh-var(--header-height))]">
      <div className="mx-auto grid w-full max-w-[1600px] gap-5 px-4 py-5 sm:gap-6 sm:px-6 sm:py-7 md:px-8 lg:px-12 lg:py-8 xl:px-16 2xl:px-20 2xl:py-10">
        <PageHeader
          eyebrow="Ledger pribadi"
          title="Semua transaksi"
          description="Tinjau, cari, ubah, atau hapus pemasukan dan pengeluaran. Penyesuaian saldo tetap terkunci sebagai jejak audit."
          actions={
            <>
              <Button onClick={() => onAddTransaction('expense')} size="sm" variant="danger">
                <ArrowUpRight className="size-4" aria-hidden="true" /> Pengeluaran
              </Button>
              <Button onClick={() => onAddTransaction('income')} size="sm" variant="success">
                <ArrowDownLeft className="size-4" aria-hidden="true" /> Pemasukan
              </Button>
            </>
          }
        />

        <Card className="p-4 sm:p-5">
          <div className="text-copy mb-4 flex items-center gap-2 text-xs font-semibold">
            <SlidersHorizontal className="text-primary size-4" aria-hidden="true" /> Filter
            transaksi
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1.4fr)_minmax(150px,0.65fr)_minmax(190px,0.8fr)_auto]">
            <label className="relative block">
              <span className="sr-only">Cari transaksi</span>
              <Search
                className="text-muted pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                className={`${controlClassName} pl-10`}
                type="search"
                placeholder="Cari keterangan, jenis, atau subjenis..."
                value={filters.search}
                onChange={(event) => updateFilter('search', event.target.value)}
              />
            </label>
            <label>
              <span className="sr-only">Filter arah transaksi</span>
              <select
                className={controlClassName}
                value={filters.type}
                onChange={(event) => updateFilter('type', event.target.value)}
              >
                <option value="">Semua arah</option>
                <option value="income">Pemasukan</option>
                <option value="expense">Pengeluaran</option>
              </select>
            </label>
            <label>
              <span className="sr-only">Filter jenis transaksi</span>
              <select
                className={controlClassName}
                value={filters.categoryId}
                onChange={(event) => updateFilter('categoryId', event.target.value)}
              >
                <option value="">Semua jenis</option>
                {availableCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <Button
              className="w-full sm:w-auto"
              disabled={!hasFilters}
              onClick={() => setFilters({ type: '', categoryId: '', search: '' })}
              variant="outline"
            >
              Reset
            </Button>
          </div>
        </Card>

        {loading && !transactions ? <LoadingState label="Memuat ledger transaksi..." /> : null}
        {error && !transactions ? (
          <ErrorState
            message={error}
            onRetry={() => {
              setLoading(true);
              setRetryKey((value) => value + 1);
            }}
          />
        ) : null}

        {transactions ? (
          <Card className="overflow-hidden">
            <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-5">
              <div>
                <h2 className="text-copy text-sm font-semibold">Riwayat transaksi</h2>
                <p className="text-muted mt-1 text-xs">
                  Menampilkan {items.length} dari {transactions.total} transaksi
                </p>
              </div>
              <Button onClick={() => onAddTransaction('expense')} size="sm" variant="outline">
                <Plus className="size-4" aria-hidden="true" /> Transaksi baru
              </Button>
            </div>

            {items.length ? (
              <>
                <div className="grid gap-3 p-4 sm:p-5 md:grid-cols-2 lg:hidden">
                  {items.map((transaction) => (
                    <TransactionCard
                      key={transaction.id}
                      transaction={transaction}
                      onEdit={onEditTransaction}
                      onDelete={setConfirming}
                    />
                  ))}
                </div>

                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full min-w-[920px] border-collapse text-left">
                    <thead className="bg-surface-muted text-muted text-[11px] font-semibold tracking-wide uppercase">
                      <tr>
                        <th className="px-5 py-3.5">Transaksi</th>
                        <th className="px-4 py-3.5">Arah</th>
                        <th className="px-4 py-3.5">Jenis & bentuk</th>
                        <th className="px-4 py-3.5">Tanggal</th>
                        <th className="px-4 py-3.5 text-right">Nominal</th>
                        <th className="w-24 px-5 py-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((transaction) => (
                        <tr
                          key={transaction.id}
                          className="border-line hover:bg-surface-raised/50 border-t"
                        >
                          <td className="max-w-xs px-5 py-4">
                            <p className="text-copy line-clamp-2 text-sm font-medium">
                              {transaction.description}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <TypeBadge type={transaction.type} />
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-1.5">
                              {transaction.category ? (
                                <CategoryBadge
                                  name={transaction.category.name}
                                  color={transaction.badgeColor}
                                />
                              ) : (
                                <span className="text-muted text-xs">—</span>
                              )}
                              {transaction.subcategory ? (
                                <span className="border-line bg-surface-muted text-muted inline-flex items-center rounded-full border px-2.5 py-1 text-[11px]">
                                  {transaction.subcategory.name}
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className="text-muted px-4 py-4 text-xs whitespace-nowrap">
                            {formatTransactionDate(
                              transaction.occurredAt,
                              transaction.hasExplicitTime,
                            )}
                          </td>
                          <td className="px-4 py-4 text-right text-sm whitespace-nowrap">
                            <Amount transaction={transaction} />
                          </td>
                          <td className="px-5 py-4">
                            <TransactionActions
                              transaction={transaction}
                              onEdit={onEditTransaction}
                              onDelete={setConfirming}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <EmptyState
                title={hasFilters ? 'Transaksi tidak ditemukan' : 'Ledger masih kosong'}
                description={
                  hasFilters
                    ? 'Coba ubah kata kunci atau reset filter untuk melihat transaksi lain.'
                    : 'Tambahkan pemasukan atau pengeluaran pertama untuk mulai mencatat keuangan.'
                }
                action={
                  <Button onClick={() => onAddTransaction('income')} size="sm" variant="success">
                    <Plus className="size-4" aria-hidden="true" /> Tambah transaksi
                  </Button>
                }
              />
            )}
          </Card>
        ) : null}

        {error && transactions ? (
          <p className="text-center text-xs text-[#ff8a8a]">{error}</p>
        ) : null}
      </div>

      {confirming ? (
        <ConfirmDialog
          title="Hapus transaksi?"
          description={`Transaksi “${confirming.description}” akan dihapus dari ledger dan saldo akan dihitung ulang.`}
          busy={deleting}
          onClose={() => setConfirming(null)}
          onConfirm={handleDelete}
        />
      ) : null}
    </section>
  );
}
