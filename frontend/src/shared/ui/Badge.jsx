// Badge untuk membedakan tipe transaksi dan menampilkan warna kategori.
import { classNames } from '../lib/classNames.js';
import { transactionTypeLabel } from '../lib/formatters.js';

const typeClasses = {
  income: 'border-success/40 bg-success/10 text-[#64d9ad]',
  expense: 'border-danger/40 bg-danger/10 text-[#ff8a8a]',
  adjustment: 'border-subtle/50 bg-subtle/15 text-[#cbd5e1]',
};

export function TypeBadge({ type }) {
  return (
    <span
      className={classNames(
        'inline-flex min-h-6 items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold',
        typeClasses[type] ?? typeClasses.adjustment,
      )}
    >
      {transactionTypeLabel(type)}
    </span>
  );
}

export function CategoryBadge({ name, color = '#64748b', className }) {
  return (
    <span
      className={classNames(
        'inline-flex min-h-6 items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold',
        className,
      )}
      style={{
        borderColor: `${color}66`,
        backgroundColor: `${color}1f`,
        color,
      }}
    >
      {name}
    </span>
  );
}
