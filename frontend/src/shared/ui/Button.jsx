// Tombol reusable. Untuk tombol ikon saja, selalu isi title dan aria-label supaya fungsinya jelas.
import { classNames } from '../lib/classNames.js';

const variantClasses = {
  primary: 'border-line bg-primary text-white hover:bg-primary/90',
  secondary: 'border-line bg-secondary text-ink hover:bg-secondary/90',
  success: 'border-line bg-success text-white hover:bg-success/90',
  danger: 'border-line bg-danger text-white hover:bg-danger/90',
  outline: 'border-line bg-surface text-copy hover:bg-surface-raised',
  ghost:
    'border-transparent bg-transparent text-muted hover:border-line hover:bg-surface-raised hover:text-copy',
};

const sizeClasses = {
  sm: 'min-h-9 px-3 text-sm',
  md: 'min-h-10 px-4 text-sm',
  lg: 'min-h-12 px-5 text-base',
  icon: 'size-10 p-0',
  iconSm: 'size-9 p-0',
};

export function Button({
  children,
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={classNames(
        'pixel-btn inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border font-semibold',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

// Tombol ikon kecil dengan tooltip; label wajib supaya bisa dipahami semua pengguna.
export function IconButton({ label, children, size = 'iconSm', variant = 'ghost', ...props }) {
  return (
    <Button aria-label={label} title={label} size={size} variant={variant} {...props}>
      {children}
    </Button>
  );
}
