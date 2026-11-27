// Berisi modal untuk menambah dan mengubah jenis maupun subjenis transaksi.
import { useState } from 'react';
import { Save } from '../../shared/ui/PixelIcons.jsx';
import { financeApi } from '../../shared/api/financeApi.js';
import { Button } from '../../shared/ui/Button.jsx';
import { Field, controlClassName } from '../../shared/ui/Field.jsx';
import { Modal } from '../../shared/ui/Modal.jsx';
import { classNames } from '../../shared/lib/classNames.js';

const badgeColors = ['#148a47', '#d62839', '#b8860b', '#0e8f7e', '#d6336c', '#6b8e23'];

export function CategoryFormModal({ initialType, category, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: category?.name ?? '',
    type: category?.type ?? initialType,
    badgeColor: category?.badgeColor ?? '#148a47',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Tipe pemasukan/pengeluaran tidak bisa diubah jika kategori sudah dipakai transaksi.
  const typeLocked = Boolean(category?.transactionCount);

  // Jika data kategori tersedia, perbarui kategori tersebut. Jika tidak, buat kategori baru.
  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (category) {
        await financeApi.updateCategory(category.id, form);
      } else {
        await financeApi.createCategory(form);
      }
      onSaved(
        category ? 'Jenis transaksi berhasil diperbarui.' : 'Jenis transaksi berhasil ditambahkan.',
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={category ? 'Ubah kategori' : 'Kategori baru'} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="grid gap-5 p-5 sm:p-6">
          <div className="border-line bg-surface-muted grid grid-cols-2 gap-2 rounded-xl border p-1.5">
            {[
              { id: 'income', label: 'Masuk' },
              { id: 'expense', label: 'Keluar' },
            ].map((type) => (
              <button
                key={type.id}
                type="button"
                className={classNames(
                  'min-h-10 rounded-lg border text-xs font-semibold transition-colors',
                  form.type === type.id
                    ? type.id === 'income'
                      ? 'border-success/40 bg-success/15 text-income'
                      : 'border-danger/40 bg-danger/15 text-expense'
                    : 'text-muted hover:text-copy border-transparent',
                )}
                disabled={typeLocked}
                onClick={() => setForm((current) => ({ ...current, type: type.id }))}
              >
                {type.label}
              </button>
            ))}
          </div>
          {typeLocked ? (
            <p className="text-muted text-xs leading-5">
              Jenisnya dikunci karena udah dipakai {category.transactionCount} transaksi.
            </p>
          ) : null}

          <Field label="Nama" hint={`${form.name.length}/60`} required>
            <input
              className={controlClassName}
              type="text"
              maxLength={60}
              placeholder="Misal: Transportasi"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              required
            />
          </Field>

          <Field label="Warna">
            <div className="flex flex-wrap gap-2">
              {badgeColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={classNames(
                    'flex size-10 items-center justify-center rounded-xl border-2 transition-colors',
                    form.badgeColor === color ? 'border-copy' : 'border-transparent',
                  )}
                  style={{ backgroundColor: color }}
                  aria-label={`Pilih warna ${color}`}
                  aria-pressed={form.badgeColor === color}
                  onClick={() => setForm((current) => ({ ...current, badgeColor: color }))}
                >
                  <span className="sr-only">{color}</span>
                </button>
              ))}
            </div>
          </Field>

          {error ? (
            <p className="border-danger/40 bg-danger/10 text-expense rounded-xl border p-3 text-xs leading-5">
              {error}
            </p>
          ) : null}
        </div>
        <footer className="border-line bg-surface-muted flex justify-end gap-2 border-t px-5 py-4 sm:px-6">
          <Button disabled={busy} type="submit">
            <Save className="size-4" aria-hidden="true" />
            {busy ? 'Bentar...' : 'Simpan'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}

// Digunakan untuk menambah atau mengubah subjenis transaksi yang berada di bawah kategori transaksi tertentu (parent).
export function SubcategoryFormModal({ category, subcategory, onClose, onSaved }) {
  const [name, setName] = useState(subcategory?.name ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Jika data subkategori tersedia, form akan memperbarui data tersebut. Jika tidak, form akan membuat subkategori baru.
  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (subcategory) {
        await financeApi.updateSubcategory(subcategory.id, { name });
      } else {
        await financeApi.createSubcategory(category.id, { name });
      }
      onSaved(subcategory ? 'Sub-kategori udah diubah.' : 'Sub-kategori udah disimpan.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={subcategory ? 'Ubah sub-kategori' : 'Sub-kategori baru'} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="grid gap-5 p-5 sm:p-6">
          <Field label="Nama" hint={`${name.length}/60`} required>
            <input
              className={controlClassName}
              type="text"
              maxLength={60}
              placeholder="Misal: Bensin"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              autoFocus
            />
          </Field>
          {error ? (
            <p className="border-danger/40 bg-danger/10 text-expense rounded-xl border p-3 text-xs leading-5">
              {error}
            </p>
          ) : null}
        </div>
        <footer className="border-line bg-surface-muted flex justify-end gap-2 border-t px-5 py-4 sm:px-6">
          <Button disabled={busy} type="submit">
            <Save className="size-4" aria-hidden="true" />
            {busy ? 'Bentar...' : 'Simpan'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
