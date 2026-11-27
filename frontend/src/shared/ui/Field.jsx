// Pembungkus field form: label, petunjuk singkat, dan pesan error.
import { classNames } from '../lib/classNames.js';

export const controlClassName =
  'min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-copy placeholder:text-subtle hover:bg-surface-raised/50 focus:border-primary focus:outline-none';

export function Field({ label, hint, error, children, className }) {
  return (
    <label className={classNames('grid gap-1.5', className)}>
      <span className="text-copy flex items-center justify-between gap-3 text-sm font-bold">
        <span>{label}</span>
        {hint ? <span className="text-muted text-xs font-normal">{hint}</span> : null}
      </span>
      {children}
      {error ? <span className="text-expense text-xs">{error}</span> : null}
    </label>
  );
}
