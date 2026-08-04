// Halaman untuk melihat dan mengelola jenis serta subjenis transaksi.
import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { financeApi } from '../../shared/api/financeApi.js';
import { CategoryBadge } from '../../shared/ui/Badge.jsx';
import { Button } from '../../shared/ui/Button.jsx';
import { Card } from '../../shared/ui/Card.jsx';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../shared/ui/Feedback.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { classNames } from '../../shared/lib/classNames.js';
import { CategoryFormModal, SubcategoryFormModal } from './CategoryFormModal.jsx';

// Card untuk menampilkan satu jenis transaksi beserta subjenis dan tombol pengelolaannya.
function CategoryCard({
  category,
  onEdit,
  onDelete,
  onAddSubcategory,
  onEditSubcategory,
  onDeleteSubcategory,
}) {
  const isIncome = category.type === 'income';
  return (
    <Card className="flex min-h-full flex-col p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge name={category.name} color={category.badgeColor} />
            <span
              className={classNames(
                'inline-flex items-center gap-1 text-[11px] font-medium',
                isIncome ? 'text-[#64d9ad]' : 'text-[#ff8a8a]',
              )}
            >
              {isIncome ? (
                <ArrowDownLeft className="size-3" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="size-3" aria-hidden="true" />
              )}
              {isIncome ? 'Pemasukan' : 'Pengeluaran'}
            </span>
          </div>
          <p className="text-muted mt-2 text-xs">
            Dipakai pada {category.transactionCount} transaksi
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            aria-label={`Ubah ${category.name}`}
            onClick={() => onEdit(category)}
            size="icon"
            variant="ghost"
          >
            <Pencil className="size-4" aria-hidden="true" />
          </Button>
          <Button
            aria-label={`Hapus ${category.name}`}
            disabled={category.transactionCount > 0}
            onClick={() => onDelete(category)}
            size="icon"
            title={
              category.transactionCount > 0
                ? 'Jenis yang sudah dipakai tidak dapat dihapus'
                : 'Hapus jenis'
            }
            variant="ghost"
          >
            <Trash2 className="text-danger size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="border-line mt-5 flex items-center justify-between gap-3 border-t pt-4">
        <div>
          <p className="text-copy text-xs font-semibold">Subjenis / bentuk</p>
          <p className="text-muted mt-0.5 text-[11px]">{category.subcategories.length} pilihan</p>
        </div>
        <Button onClick={() => onAddSubcategory(category)} size="sm" variant="outline">
          <Plus className="size-3.5" aria-hidden="true" /> Tambah
        </Button>
      </div>

      {category.subcategories.length ? (
        <div className="mt-3 grid gap-2">
          {category.subcategories.map((subcategory) => (
            <div
              key={subcategory.id}
              className="border-line bg-surface-muted flex min-h-10 items-center justify-between gap-2 rounded-xl border px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-copy truncate text-xs font-medium">{subcategory.name}</p>
                <p className="text-muted mt-0.5 text-[10px]">
                  {subcategory.transactionCount} transaksi
                </p>
              </div>
              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  className="text-muted hover:bg-surface-raised hover:text-primary flex size-8 items-center justify-center rounded-lg"
                  aria-label={`Ubah ${subcategory.name}`}
                  onClick={() => onEditSubcategory(category, subcategory)}
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="text-muted hover:bg-surface-raised hover:text-danger flex size-8 items-center justify-center rounded-lg disabled:opacity-40"
                  aria-label={`Hapus ${subcategory.name}`}
                  disabled={subcategory.transactionCount > 0}
                  title={
                    subcategory.transactionCount > 0
                      ? 'Subjenis yang sudah dipakai tidak dapat dihapus'
                      : 'Hapus subjenis'
                  }
                  onClick={() => onDeleteSubcategory(category, subcategory)}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="border-warning/30 bg-warning/10 mt-3 rounded-xl border p-3 text-xs leading-5 text-[#f8c65c]">
          Belum ada subjenis. Tambahkan minimal satu agar jenis ini bisa dipakai saat mencatat
          transaksi.
        </p>
      )}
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

  // Hapus jenis atau subjenis sesuai item yang dipilih pada dialog konfirmasi.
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
        confirming.kind === 'category'
          ? 'Jenis transaksi berhasil dihapus.'
          : 'Subjenis transaksi berhasil dihapus.',
      );
    } catch (requestError) {
      setError(requestError.message);
      setConfirming(null);
    } finally {
      setDeleting(false);
    }
  }

  // Setelah tersimpan, tutup modal dan minta halaman lain mengambil data kategori terbaru.
  function handleSaved(message) {
    setCategoryDialog(null);
    setSubcategoryDialog(null);
    onChanged(message);
  }

  const visibleCategories = categories?.filter((category) => category.type === activeType) ?? [];

  return (
    <section className="min-h-[calc(100svh-var(--header-height))]">
      <div className="mx-auto grid w-full max-w-[1600px] gap-5 px-4 py-5 sm:gap-6 sm:px-6 sm:py-7 md:px-8 lg:px-12 lg:py-8 xl:px-16 2xl:px-20 2xl:py-10">
        <PageHeader
          eyebrow="Klasifikasi transaksi"
          title="Jenis & subjenis transaksi"
          description="Kelola kategori utama beserta bentuk transaksinya, seperti Transportasi → Bensin, Service, atau Tiket."
          actions={
            <Button onClick={() => setCategoryDialog({ category: null })} size="sm">
              <Plus className="size-4" aria-hidden="true" /> Tambah jenis
            </Button>
          }
        />

        <Card className="p-2 sm:w-fit">
          <div className="grid grid-cols-2 gap-1">
            {[
              { id: 'expense', label: 'Pengeluaran', icon: ArrowUpRight },
              { id: 'income', label: 'Pemasukan', icon: ArrowDownLeft },
            ].map((type) => {
              const Icon = type.icon;
              return (
                <button
                  key={type.id}
                  type="button"
                  className={classNames(
                    'flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors sm:min-w-40',
                    activeType === type.id
                      ? type.id === 'income'
                        ? 'bg-success/15 text-[#64d9ad]'
                        : 'bg-danger/15 text-[#ff8a8a]'
                      : 'text-muted hover:bg-surface-raised hover:text-copy',
                  )}
                  onClick={() => setActiveType(type.id)}
                >
                  <Icon className="size-4" aria-hidden="true" /> {type.label}
                </button>
              );
            })}
          </div>
        </Card>

        {loading && !categories ? <LoadingState label="Memuat jenis transaksi..." /> : null}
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
            <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:gap-5">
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
              <EmptyState
                title={`Belum ada jenis ${activeType === 'income' ? 'pemasukan' : 'pengeluaran'}`}
                description="Tambahkan jenis utama, lalu lengkapi dengan minimal satu subjenis agar dapat dipakai."
                action={
                  <Button onClick={() => setCategoryDialog({ category: null })} size="sm">
                    <Plus className="size-4" aria-hidden="true" /> Tambah jenis
                  </Button>
                }
              />
            </Card>
          )
        ) : null}

        <Card className="flex items-start gap-3 p-4 sm:p-5">
          <Tags className="text-primary mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-copy text-sm font-semibold">Struktur yang disarankan</h2>
            <p className="text-muted mt-1 text-xs leading-5">
              Gunakan jenis untuk kelompok besar dan subjenis untuk bentuk spesifik. Hindari nama
              ganda agar laporan kategori tetap mudah dibaca.
            </p>
          </div>
        </Card>
        {error && categories ? <p className="text-center text-xs text-[#ff8a8a]">{error}</p> : null}
      </div>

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
          title={
            confirming.kind === 'category' ? 'Hapus jenis transaksi?' : 'Hapus subjenis transaksi?'
          }
          description={
            confirming.kind === 'category'
              ? `Jenis “${confirming.item.name}” beserta seluruh subjenis yang belum dipakai akan dihapus.`
              : `Subjenis “${confirming.item.name}” dari ${confirming.category.name} akan dihapus.`
          }
          busy={deleting}
          onClose={() => setConfirming(null)}
          onConfirm={handleDelete}
        />
      ) : null}
    </section>
  );
}
