// Modal untuk melihat dan mengubah target saldo minimum.
import { useEffect, useState } from 'react';
import { Save, ShieldCheck } from 'lucide-react';
import { financeApi } from '../../shared/api/financeApi.js';
import { formatCurrency } from '../../shared/lib/formatters.js';
import { Button } from '../../shared/ui/Button.jsx';
import { Field, controlClassName } from '../../shared/ui/Field.jsx';
import { Modal } from '../../shared/ui/Modal.jsx';

export function TargetFormModal({ onClose, onSaved }) {
  const [settings, setSettings] = useState(null);
  const [minimumBalance, setMinimumBalance] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Muat saldo dan target saat ini sebagai pembanding di dalam form.
  useEffect(() => {
    const controller = new AbortController();
    financeApi
      .getFinancialSettings(controller.signal)
      .then((data) => {
        setSettings(data);
        setMinimumBalance(String(data.minimumBalance));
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

  // Simpan target baru; angka 0 berarti fitur peringatan saldo dinonaktifkan.
  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await financeApi.updateFinancialTarget({ minimumBalance: Number(minimumBalance) });
      onSaved('Target saldo minimal berhasil diperbarui.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Atur target saldo minimal"
      description="Gunakan target sebagai batas pengaman, bukan sebagai pengganti anggaran bulanan."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        <div className="grid gap-5 p-5 sm:p-6">
          {settings ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="border-line bg-surface-muted rounded-xl border p-3.5">
                <p className="text-muted text-[11px]">Saldo saat ini</p>
                <p className="text-copy mt-1 text-sm font-semibold">
                  {formatCurrency(settings.currentBalance)}
                </p>
              </div>
              <div className="border-line bg-surface-muted rounded-xl border p-3.5">
                <p className="text-muted text-[11px]">Target sebelumnya</p>
                <p className="text-copy mt-1 text-sm font-semibold">
                  {formatCurrency(settings.minimumBalance)}
                </p>
              </div>
            </div>
          ) : null}
          <Field label="Target saldo minimal" hint="Isi 0 untuk menonaktifkan" required>
            <input
              className={controlClassName}
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={minimumBalance}
              onChange={(event) => setMinimumBalance(event.target.value)}
              disabled={loading}
              required
            />
          </Field>

          <div className="border-primary/35 bg-primary/10 flex items-start gap-3 rounded-xl border p-4">
            <ShieldCheck className="text-primary mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <p className="text-muted text-xs leading-5">
              Peringatan muncul saat saldo berada maksimal 10% di atas target. Setelah aktif,
              peringatan baru hilang ketika saldo mencapai 20% di atas target agar tidak berkedip
              saat saldo naik-turun tipis.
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
            {busy ? 'Menyimpan...' : 'Simpan target'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
