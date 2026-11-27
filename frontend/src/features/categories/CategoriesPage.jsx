// Halaman kategori dan sub-kategori transaksi.
import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from '../../shared/ui/PixelIcons.jsx';
import { financeApi } from '../../shared/api/financeApi.js';
import { CategoryBadge } from '../../shared/ui/Badge.jsx';
import { Button, IconButton } from '../../shared/ui/Button.jsx';
import { Card } from '../../shared/ui/Card.jsx';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../shared/ui/Feedback.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { Segmented } from '../../shared/ui/Segmented.jsx';
import { CategoryFormModal, SubcategoryFormModal } from './CategoryFormModal.jsx';

const typeOptions = [
  { id: 'expense', label: 'Keluar' },
  { id: 'income', label: 'Masuk' },
];

// Satu kategori: nama, aksi ubah/hapus, dan daftar sub-kategori sebagai chip.
function CategoryCard({
  category,
  onEdit,
  onDelete,
  onAddSubcategory,
  onEditSubcategory,
  onDeleteSubcategory,
}) {
  const used = category.transactionCount > 0;
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <CategoryBadge name={category.name} color={category.badgeColor} />
          <p className="text-muted mt-1 text-xs">{category.transactionCount} transaksi</p>
        </div>
        <div className="flex shrink-0">
          <IconButton label={`Ubah ${category.name}`} onClick={() => onEdit(category)}>
            <Pencil className="size-4" aria-hidden="true" />
          </IconButton>
          <IconButton
            label={used ? 'Sudah dipakai, nggak bisa dihapus' : `Hapus ${category.name}`}
            disabled={used}
            onClick={() => onDelete(category)}
          >
            <Trash2 className="text-danger size-4" aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {category.subcategories.map((subcategory) => {
          const subUsed = subcategory.transactionCount > 0;
          return (
            <span
              key={subcategory.id}
              className="border-line bg-surface-muted inline-flex min-h-8 items-center rounded-xl border pl-2.5 text-sm font-semibold"
            >
              {subcategory.name}
              <button
                type="button"
                className="text-muted hover:text-copy flex size-8 items-center justify-center"
                aria-label={`Ubah ${subcategory.name}`}
                title="Ubah"
                onClick={() => onEditSubcategory(category, subcategory)}
              >
                <Pencil className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="text-muted hover:text-danger flex size-8 items-center justify-center disabled:opacity-40"
                aria-label={`Hapus ${subcategory.name}`}
                title={subUsed ? 'Sudah dipakai, nggak bisa dihapus' : 'Hapus'}
                disabled={subUsed}
                onClick={() => onDeleteSubcategory(category, subcategory)}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </button>
            </span>
          );
        })}
        <IconButton
          label={`Tambah sub-kategori ${category.name}`}
          variant="outline"
          onClick={() => onAddSubcategory(category)}
        >
          <Plus className="size-4" aria-hidden="true" />
        </IconButton>
      </div>
      {category.subcategories.length === 0 ? (
        <p className="text-warn mt-2 text-xs font-semibold">
          Tambah minimal satu sub dulu biar bisa dipakai.
        </p>
      ) : null}
    </Card>
  );
}
export function CategoriesPage({ revision, onChanged }) {
  const [activeType, setActiveType] = useState('expense');
  const [categories, setCategories] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [categoryDialog, setCategoryDialog] = useState(null);
  const [subcategoryDialog, setSubcategoryDialog] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Muat ulang daftar jenis dan subjenis setelah retry atau perubahan data.
  useEffect(() => {
    const controller = new AbortController();
    financeApi
      .getCategories(undefined, controller.signal)
      .then((data) => {
        setCategories(data);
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

  // Hapus kategori atau sub-kategori yang sudah dikonfirmasi.
  async function handleDelete() {
    setDeleting(true);
    try {
      if (confirming.kind === 'category') {
        await financeApi.deleteCategory(confirming.item.id);
      } else {
        await financeApi.deleteSubcategory(confirming.item.id);
      }
      setConfirming(null);
      onChanged(
        confirming.kind === 'category' ? 'Kategori udah dihapus.' : 'Sub-kategori udah dihapus.',
      );
    } catch (requestError) {
      setError(requestError.message);
      setConfirming(null);
    } finally {
      setDeleting(false);
    }
  }

  // Setelah tersimpan, tutup modal dan minta halaman lain ambil data terbaru.
  function handleSaved(message) {
    setCategoryDialog(null);
    setSubcategoryDialog(null);
    onChanged(message);
  }

  const visibleCategories = categories?.filter((category) => category.type === activeType) ?? [];

  return (
    <section className="grid w-full gap-4 px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <PageHeader
        title="Kategori"
        actions={
          <Button onClick={() => setCategoryDialog({ category: null })} size="sm">
            <Plus className="size-4" aria-hidden="true" /> Baru
          </Button>
        }
      />

      <div>
        <Segmented
          label="Jenis kategori"
          options={typeOptions}
          value={activeType}
          onChange={setActiveType}
        />
      </div>

      {loading && !categories ? <LoadingState label="Ngambil kategori..." /> : null}
      {error && !categories ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true);
            setRetryKey((value) => value + 1);
          }}
        />
      ) : null}

      {categories ? (
        visibleCategories.length ? (
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleCategories.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                onEdit={(item) => setCategoryDialog({ category: item })}
                onDelete={(item) => setConfirming({ kind: 'category', item })}
                onAddSubcategory={(item) =>
                  setSubcategoryDialog({ category: item, subcategory: null })
                }
                onEditSubcategory={(item, subcategory) =>
                  setSubcategoryDialog({ category: item, subcategory })
                }
                onDeleteSubcategory={(item, subcategory) =>
                  setConfirming({ kind: 'subcategory', category: item, item: subcategory })
                }
              />
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState title="Belum ada kategori" description="Tekan Baru buat bikin satu." />
          </Card>
        )
      ) : null}
      {error && categories ? <p className="text-expense text-center text-sm">{error}</p> : null}

      {categoryDialog ? (
        <CategoryFormModal
          initialType={activeType}
          category={categoryDialog.category}
          onClose={() => setCategoryDialog(null)}
          onSaved={handleSaved}
        />
      ) : null}
      {subcategoryDialog ? (
        <SubcategoryFormModal
          category={subcategoryDialog.category}
          subcategory={subcategoryDialog.subcategory}
          onClose={() => setSubcategoryDialog(null)}
          onSaved={handleSaved}
        />
      ) : null}
      {confirming ? (
        <ConfirmDialog
          title={confirming.kind === 'category' ? 'Hapus kategori ini?' : 'Hapus sub-kategori ini?'}
          description={
            confirming.kind === 'category'
              ? `“${confirming.item.name}” dan semua sub yang belum dipakai bakal dihapus.`
              : `“${confirming.item.name}” dari ${confirming.category.name} bakal dihapus.`
          }
          busy={deleting}
          onClose={() => setConfirming(null)}
          onConfirm={handleDelete}
        />
      ) : null}
    </section>
  );
}
