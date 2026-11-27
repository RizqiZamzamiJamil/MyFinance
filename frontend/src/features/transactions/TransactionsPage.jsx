// Halaman daftar transaksi: cari, filter, ubah, dan hapus.
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Search, X } from '../../shared/ui/PixelIcons.jsx';
import { financeApi } from '../../shared/api/financeApi.js';
import { Card } from '../../shared/ui/Card.jsx';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog.jsx';
import { IconButton } from '../../shared/ui/Button.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../shared/ui/Feedback.jsx';
import { controlClassName } from '../../shared/ui/Field.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { Segmented } from '../../shared/ui/Segmented.jsx';
import { TransactionRow } from '../../shared/ui/TransactionRow.jsx';

const typeOptions = [
  { id: '', label: 'Semua' },
  { id: 'income', label: 'Masuk' },
  { id: 'expense', label: 'Keluar' },
];
export function TransactionsPage({ revision, onEditTransaction, onChanged }) {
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
      onChanged('Transaksi udah dihapus.');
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
    <section className="grid w-full gap-4 px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <PageHeader title="Transaksi" />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Cari transaksi</span>
          <Search
            className="text-muted pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            className={`${controlClassName} pr-3 pl-11`}
            type="search"
            placeholder="Cari catatan..."
            value={filters.search}
            onChange={(event) => updateFilter('search', event.target.value)}
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Arah transaksi"
            options={typeOptions}
            value={filters.type}
            onChange={(value) => updateFilter('type', value)}
          />
          <label className="w-full sm:w-52">
            <span className="sr-only">Kategori</span>
            <select
              className={`${controlClassName} min-h-10 py-1`}
              value={filters.categoryId}
              onChange={(event) => updateFilter('categoryId', event.target.value)}
            >
              <option value="">Semua kategori</option>
              {availableCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          {hasFilters ? (
            <IconButton
              label="Hapus filter"
              variant="outline"
              size="icon"
              onClick={() => setFilters({ type: '', categoryId: '', search: '' })}
            >
              <X className="size-5" aria-hidden="true" />
            </IconButton>
          ) : null}
        </div>
      </div>

      {loading && !transactions ? <LoadingState label="Ngambil transaksi..." /> : null}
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
        <Card className="p-5">
          {items.length ? (
            <>
              <p className="text-muted mb-3 text-xs font-semibold">
                {items.length === transactions.total
                  ? `${transactions.total} transaksi`
                  : `${items.length} dari ${transactions.total} transaksi`}
              </p>
              {items.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  onEdit={onEditTransaction}
                  onDelete={setConfirming}
                />
              ))}
            </>
          ) : (
            <EmptyState
              title={hasFilters ? 'Nggak ketemu' : 'Masih kosong'}
              description={
                hasFilters
                  ? 'Coba kata lain atau hapus filter.'
                  : 'Tekan tombol + buat nambah catatan.'
              }
            />
          )}
        </Card>
      ) : null}

      {error && transactions ? <p className="text-expense text-center text-sm">{error}</p> : null}

      {confirming ? (
        <ConfirmDialog
          title="Hapus transaksi ini?"
          description={`“${confirming.description}” bakal dihapus dan saldo dihitung ulang.`}
          busy={deleting}
          onClose={() => setConfirming(null)}
          onConfirm={handleDelete}
        />
      ) : null}
    </section>
  );
}
