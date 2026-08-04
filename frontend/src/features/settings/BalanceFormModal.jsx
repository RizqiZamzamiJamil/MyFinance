// Modal untuk mengubah saldo saat ini dan mencatat alasan perubahannya.
import { useEffect, useState } from 'react';
import { History, Save, WalletCards } from 'lucide-react';
import { financeApi } from '../../shared/api/financeApi.js';
import { formatCurrency } from '../../shared/lib/formatters.js';
import { Button } from '../../shared/ui/Button.jsx';
import { Field, controlClassName } from '../../shared/ui/Field.jsx';
import { Modal } from '../../shared/ui/Modal.jsx';

export function BalanceFormModal({ onClose, onSaved }) {
  const [currentBalance, setCurrentBalance] = useState(0);
  const [balance, setBalance] = useState('');
  const [description, setDescription] = useState('Penyesuaian saldo saat ini');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Muat saldo saat ini sebagai nilai awal sebelum pengguna melakukan penyesuaian.
  useEffect(() => {
    const controller = new AbortController();
    financeApi
      .getFinancialSettings(controller.signal)
      .then((settings) => {
        setCurrentBalance(settings.currentBalance);
        setBalance(String(settings.currentBalance));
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
  }, []);

  // Kirim saldo akhir yang diinginkan; backend akan menghitung dan mencatat selisihnya.
  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await financeApi.setBalance({ balance: Number(balance), description });
      onSaved('Saldo berhasil disesuaikan dan tercatat di riwayat.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Isi atau ubah saldo"
      description="Saldo baru dibuat sebagai penyesuaian ledger agar perubahan tetap dapat dilacak."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        <div className="grid gap-5 p-5 sm:p-6">
          <div className="border-line bg-surface-muted flex items-center gap-3 rounded-xl border p-4">
            <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
              <WalletCards className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-muted text-[11px] font-medium tracking-wide uppercase">
                Saldo saat ini
              </p>
              <p className="text-copy mt-1 text-lg font-semibold">
                {loading ? 'Memuat...' : formatCurrency(currentBalance)}
              </p>
            </div>
          </div>

          <Field label="Saldo baru" hint="Boleh negatif" required>
            <input
              className={controlClassName}
              type="number"
              inputMode="decimal"
              step="0.01"
              value={balance}
              onChange={(event) => setBalance(event.target.value)}
              disabled={loading}
              required
            />
          </Field>
          <Field label="Keterangan penyesuaian" hint={`${description.length}/240`} required>
            <textarea
              className={`${controlClassName} min-h-24 resize-y py-3`}
              maxLength={240}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              required
            />
          </Field>

          <div className="border-secondary/35 bg-secondary/10 flex items-start gap-3 rounded-xl border p-4">
            <History className="text-secondary mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <p className="text-muted text-xs leading-5">
              Selisih dari saldo lama akan muncul sebagai badge Penyesuaian saldo. Nilai ini tidak
              dihitung sebagai pemasukan atau pengeluaran pada grafik.
            </p>
          </div>
          {error ? (
            <p className="border-danger/40 bg-danger/10 rounded-xl border p-3 text-xs text-[#ff8a8a]">
              {error}
            </p>
          ) : null}
        </div>
        <footer className="border-line bg-surface-muted flex justify-end gap-2 border-t px-5 py-4 sm:px-6">
          <Button disabled={busy} onClick={onClose} variant="ghost">
            Batal
          </Button>
          <Button disabled={busy || loading} type="submit">
            <Save className="size-4" aria-hidden="true" />
            {busy ? 'Menyimpan...' : 'Simpan saldo'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
