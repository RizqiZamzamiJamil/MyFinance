// Modal untuk menambah transaksi baru atau mengubah transaksi yang sudah ada.
import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Save } from 'lucide-react';
import { financeApi } from '../../shared/api/financeApi.js';
import { toDateInput, toTimeInput } from '../../shared/lib/formatters.js';
import { Button } from '../../shared/ui/Button.jsx';
import { Field, controlClassName } from '../../shared/ui/Field.jsx';
import { Modal } from '../../shared/ui/Modal.jsx';
import { classNames } from '../../shared/lib/classNames.js';

// Siapkan nilai awal form dari transaksi lama atau tipe transaksi yang dipilih.
function createInitialForm(type, transaction) {
  return {
    type: transaction?.type ?? type,
    amount: transaction ? String(transaction.amount) : '',
    categoryId: transaction?.category?.id ?? '',
    subcategoryId: transaction?.subcategory?.id ?? '',
    description: transaction?.description ?? '',
    occurredDate: toDateInput(transaction?.occurredAt),
    occurredTime: transaction?.hasExplicitTime ? toTimeInput(transaction.occurredAt) : '',
  };
}

export function TransactionFormModal({ initialType, transaction, onClose, onSaved }) {
  const [form, setForm] = useState(() => createInitialForm(initialType, transaction));
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Muat kategori lalu pilih kategori dan subkategori yang sesuai dengan transaksi.
  useEffect(() => {
    const controller = new AbortController();
    financeApi
      .getCategories(undefined, controller.signal)
      .then((data) => {
        setCategories(data);
        setForm((current) => {
          const matchingCategories = data.filter((category) => category.type === current.type);
          const category =
            matchingCategories.find((item) => item.id === current.categoryId) ??
            matchingCategories[0];
          const subcategory =
            category?.subcategories.find((item) => item.id === current.subcategoryId) ??
            category?.subcategories[0];
          return {
            ...current,
            categoryId: category?.id ?? '',
            subcategoryId: subcategory?.id ?? '',
          };
        });
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message);
        }
      })
      .finally(() => {
        // Jangan ubah state jika request ini sudah digantikan oleh request baru.
        if (!controller.signal.aborted) {
          setLoadingCategories(false);
        }
      });
    return () => controller.abort();
  }, []);

  // Isi pilihan kategori berdasarkan tipe pemasukan atau pengeluaran pada form.
  const availableCategories = useMemo(
    () => categories.filter((category) => category.type === form.type),
    [categories, form.type],
  );
  const selectedCategory = availableCategories.find((category) => category.id === form.categoryId);
  const availableSubcategories = selectedCategory?.subcategories ?? [];

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  // Saat tipe berubah, kategori dan subkategori kembali ke pilihan pertama yang sesuai.
  function changeType(type) {
    const firstCategory = categories.find((category) => category.type === type);
    setForm((current) => ({
      ...current,
      type,
      categoryId: firstCategory?.id ?? '',
      subcategoryId: firstCategory?.subcategories[0]?.id ?? '',
    }));
  }

  // Jika transaksi tersedia, perbarui data tersebut. Jika tidak, buat transaksi baru.
  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      // Baca nilai akhir dari form agar kontrol waktu native tetap konsisten saat disubmit.
      const submittedTime = new FormData(event.currentTarget).get('occurredTime')?.toString() ?? '';
      // Pukul 12:00 hanya dipakai internal agar tanggal tanpa waktu tidak bergeser zona waktu.
      const occurredTime = submittedTime || '12:00';
      const payload = {
        type: form.type,
        amount: Number(form.amount),
        categoryId: form.categoryId,
        subcategoryId: form.subcategoryId,
        description: form.description,
        occurredAt: new Date(`${form.occurredDate}T${occurredTime}:00`).toISOString(),
        hasExplicitTime: Boolean(submittedTime),
      };
      if (transaction) {
        await financeApi.updateTransaction(transaction.id, payload);
      } else {
        await financeApi.createTransaction(payload);
      }
      onSaved(transaction ? 'Transaksi berhasil diperbarui.' : 'Transaksi berhasil ditambahkan.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const isIncome = form.type === 'income';
  return (
    <Modal
      title={transaction ? 'Ubah transaksi' : 'Tambah transaksi'}
      description="Isi nominal, jenis, subjenis, tanggal, dan keterangan. Waktu transaksi bersifat opsional."
      onClose={onClose}
      size="lg"
    >
      <form onSubmit={handleSubmit}>
        <div className="grid gap-5 p-5 sm:p-6">
          <div className="border-line bg-surface-muted grid grid-cols-2 gap-2 rounded-xl border p-1.5">
            <button
              type="button"
              className={classNames(
                'flex min-h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition-colors',
                isIncome
                  ? 'border-success/40 bg-success/15 text-[#64d9ad]'
                  : 'text-muted hover:text-copy border-transparent',
              )}
              onClick={() => changeType('income')}
            >
              <ArrowDownLeft className="size-4" aria-hidden="true" />
              Pemasukan
            </button>
            <button
              type="button"
              className={classNames(
                'flex min-h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition-colors',
                !isIncome
                  ? 'border-danger/40 bg-danger/15 text-[#ff8a8a]'
                  : 'text-muted hover:text-copy border-transparent',
              )}
              onClick={() => changeType('expense')}
            >
              <ArrowUpRight className="size-4" aria-hidden="true" />
              Pengeluaran
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Nominal" hint="Rupiah" required>
              <input
                className={controlClassName}
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                placeholder="Contoh: 150000"
                value={form.amount}
                onChange={(event) => updateField('amount', event.target.value)}
                required
              />
            </Field>
            <Field label="Tanggal transaksi" required>
              <input
                className={controlClassName}
                type="date"
                value={form.occurredDate}
                onChange={(event) => updateField('occurredDate', event.target.value)}
                required
              />
            </Field>
            <Field label="Waktu" hint="Opsional">
              <input
                className={controlClassName}
                name="occurredTime"
                type="time"
                value={form.occurredTime}
                onChange={(event) => updateField('occurredTime', event.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Jenis transaksi" required>
              <select
                className={controlClassName}
                value={form.categoryId}
                onChange={(event) => {
                  const category = availableCategories.find(
                    (item) => item.id === event.target.value,
                  );
                  setForm((current) => ({
                    ...current,
                    categoryId: event.target.value,
                    subcategoryId: category?.subcategories[0]?.id ?? '',
                  }));
                }}
                disabled={loadingCategories || availableCategories.length === 0}
                required
              >
                {availableCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Subjenis / bentuk" required>
              <select
                className={controlClassName}
                value={form.subcategoryId}
                onChange={(event) => updateField('subcategoryId', event.target.value)}
                disabled={loadingCategories || availableSubcategories.length === 0}
                required
              >
                {availableSubcategories.map((subcategory) => (
                  <option key={subcategory.id} value={subcategory.id}>
                    {subcategory.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Keterangan" hint={`${form.description.length}/240`} required>
            <textarea
              className={`${controlClassName} min-h-28 resize-y py-3`}
              maxLength={240}
              placeholder="Contoh: Isi bensin untuk perjalanan kantor"
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              required
            />
          </Field>

          {availableCategories.length === 0 && !loadingCategories ? (
            <p className="border-warning/40 bg-warning/10 rounded-xl border p-3 text-xs leading-5 text-[#f8c65c]">
              Belum ada jenis transaksi untuk pilihan ini. Tambahkan dari menu Jenis transaksi
              terlebih dahulu.
            </p>
          ) : null}
          {error ? (
            <p className="border-danger/40 bg-danger/10 rounded-xl border p-3 text-xs leading-5 text-[#ff8a8a]">
              {error}
            </p>
          ) : null}
        </div>

        <footer className="border-line bg-surface-muted flex justify-end gap-2 border-t px-5 py-4 sm:px-6">
          <Button disabled={busy} onClick={onClose} variant="ghost">
            Batal
          </Button>
          <Button
            disabled={busy || loadingCategories || availableSubcategories.length === 0}
            type="submit"
            variant={isIncome ? 'success' : 'danger'}
          >
            <Save className="size-4" aria-hidden="true" />
            {busy ? 'Menyimpan...' : 'Simpan transaksi'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
