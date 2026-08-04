// Modal konfirmasi yang digunakan sebelum transaksi, kategori, atau subkategori dihapus.
import { AlertTriangle } from 'lucide-react';
import { Button } from './Button.jsx';
import { Modal } from './Modal.jsx';

export function ConfirmDialog({
  title,
  description,
  confirmLabel = 'Hapus',
  busy,
  onConfirm,
  onClose,
}) {
  return (
    <Modal title={title} description={description} onClose={onClose}>
      <div className="p-5 sm:p-6">
        <div className="border-danger/35 bg-danger/10 flex items-start gap-3 rounded-xl border p-4">
          <AlertTriangle className="text-danger mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p className="text-muted text-xs leading-5">
            Tindakan ini tidak dapat dibatalkan. Data yang sudah dipakai transaksi mungkin
            dilindungi agar riwayat tetap konsisten.
          </p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button disabled={busy} onClick={onClose} variant="ghost">
            Batal
          </Button>
          <Button disabled={busy} onClick={onConfirm} variant="danger">
            {busy ? 'Memproses...' : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
