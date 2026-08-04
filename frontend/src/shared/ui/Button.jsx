// Tombol reusable dengan pilihan warna, ukuran, dan state disabled yang konsisten.
import { classNames } from '../lib/classNames.js';

const variantClasses = {
  primary: 'border-primary bg-primary text-[#031116] hover:bg-[#45e1f5]',
  secondary: 'border-secondary bg-secondary text-white hover:bg-[#268ffd]',
  success: 'border-success bg-success text-white hover:bg-[#078f68]',
  danger: 'border-danger bg-danger text-white hover:bg-[#dc3e3e]',
  outline: 'border-line bg-surface text-copy hover:border-primary/60 hover:bg-surface-raised',
  ghost: 'border-transparent bg-transparent text-muted hover:bg-surface-raised hover:text-copy',
};

const sizeClasses = {
  sm: 'min-h-9 px-3 text-xs',
  md: 'min-h-10 px-4 text-sm',
  lg: 'min-h-12 px-5 text-sm',
  icon: 'size-10 p-0',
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
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border font-semibold transition-colors',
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
