// Wrapper field form untuk menampilkan label, petunjuk, tanda wajib, dan pesan error.
import { classNames } from '../lib/classNames.js';

export const controlClassName =
  'min-h-11 w-full rounded-xl border border-line bg-surface-muted px-3.5 text-sm text-copy placeholder:text-subtle transition-colors hover:border-subtle focus:border-primary focus:outline-none';

export function Field({ label, hint, error, required, children, className }) {
  return (
    <label className={classNames('grid gap-2', className)}>
      <span className="text-copy flex items-center justify-between gap-3 text-xs font-semibold">
        <span>
          {label}
          {required ? <span className="text-danger ml-1">*</span> : null}
        </span>
        {hint ? <span className="text-muted font-normal">{hint}</span> : null}
      </span>
      {children}
      {error ? <span className="text-xs text-[#ff8a8a]">{error}</span> : null}
    </label>
  );
}
