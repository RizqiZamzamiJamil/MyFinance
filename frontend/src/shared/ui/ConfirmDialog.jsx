// Konfirmasi singkat sebelum menghapus sesuatu.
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
    <Modal title={title} onClose={onClose}>
      <div className="p-5">
        <p className="text-muted text-sm">{description}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button disabled={busy} onClick={onClose} variant="outline">
            Batal
          </Button>
          <Button disabled={busy} onClick={onConfirm} variant="danger">
            {busy ? 'Bentar...' : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
