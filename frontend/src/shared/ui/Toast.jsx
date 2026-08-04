// Notifikasi singkat setelah proses simpan, ubah, atau hapus selesai.
import { CheckCircle2, CircleAlert, X } from 'lucide-react';
import { Button } from './Button.jsx';

export function Toast({ toast, onClose }) {
  if (!toast) {
    return null;
  }

  const isError = toast.type === 'error';
  const Icon = isError ? CircleAlert : CheckCircle2;
  return (
    <div
      className="border-line bg-surface-raised text-copy fixed right-4 bottom-20 z-[120] flex max-w-[calc(100%-2rem)] items-start gap-3 rounded-xl border p-4 text-sm md:right-6 md:bottom-6"
      role="status"
      aria-live="polite"
    >
      <Icon className={`mt-0.5 size-5 shrink-0 ${isError ? 'text-danger' : 'text-success'}`} />
      <p className="min-w-0 flex-1 leading-5">{toast.message}</p>
      <Button aria-label="Tutup notifikasi" onClick={onClose} size="icon" variant="ghost">
        <X className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
