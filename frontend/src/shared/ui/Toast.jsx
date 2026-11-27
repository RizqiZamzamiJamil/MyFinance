// Notifikasi singkat setelah simpan, ubah, atau hapus.
import { CircleAlert, CircleCheck, X } from './PixelIcons.jsx';
import { IconButton } from './Button.jsx';

export function Toast({ toast, onClose }) {
  if (!toast) {
    return null;
  }

  const isError = toast.type === 'error';
  const Icon = isError ? CircleAlert : CircleCheck;
  return (
    <div
      className="border-line bg-surface text-copy fixed top-4 left-1/2 z-[120] flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border py-2 pr-2 pl-4 text-sm"
      role="status"
      aria-live="polite"
    >
      <Icon className={`size-5 shrink-0 ${isError ? 'text-danger' : 'text-success'}`} />
      <p className="min-w-0 flex-1 font-semibold">{toast.message}</p>
      <IconButton label="Tutup" onClick={onClose}>
        <X className="size-4" aria-hidden="true" />
      </IconButton>
    </div>
  );
}
