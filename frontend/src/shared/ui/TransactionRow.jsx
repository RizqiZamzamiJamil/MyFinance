// Baris transaksi yang dipakai di dashboard dan halaman transaksi.
import { ArrowDownLeft, ArrowUpRight, Lock, Pencil, Trash2, WalletCards } from './PixelIcons.jsx';
import { formatCurrency, formatTransactionDate } from '../lib/formatters.js';
import { IconButton } from './Button.jsx';
import { categoryColor } from '../lib/categoryColor.js';

const typeStyles = {
  income: 'border-success/50 bg-success/15 text-success',
  expense: 'border-danger/50 bg-danger/15 text-danger',
  adjustment: 'border-line/40 bg-surface-muted text-muted',
};

function TypeIcon({ type }) {
  const Icon = type === 'income' ? ArrowDownLeft : type === 'expense' ? ArrowUpRight : WalletCards;
  return (
    <span
      className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${typeStyles[type] ?? typeStyles.adjustment}`}
    >
      <Icon className="size-5" aria-hidden="true" />
    </span>
  );
}

export function TransactionRow({ transaction, onEdit, onDelete }) {
  const locked = transaction.type === 'adjustment';
  const amountClass =
    transaction.signedAmount > 0
      ? 'text-income'
      : transaction.signedAmount < 0
        ? 'text-expense'
        : 'text-copy';
  const meta = [
    formatTransactionDate(transaction.occurredAt, transaction.hasExplicitTime),
    transaction.category?.name,
    transaction.subcategory?.name,
  ].filter(Boolean);

  return (
    <div className="border-line/25 flex items-center gap-3 border-b py-3 first:pt-0 last:border-b-0 last:pb-0">
      <TypeIcon type={transaction.type} />
      <div className="min-w-0 flex-1">
        <p className="text-copy text-base leading-snug font-semibold break-words">
          {transaction.description}
        </p>
        <p className="text-muted mt-0.5 text-xs leading-relaxed">
          {transaction.category ? (
            <span
              className="mr-1.5 inline-block size-2.5 align-middle"
              style={{ backgroundColor: categoryColor(transaction.badgeColor) }}
              aria-hidden="true"
            />
          ) : null}
          {meta.join(' · ')}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className={`font-display text-base font-semibold ${amountClass}`}>
          {transaction.signedAmount > 0 ? '+' : ''}
          {formatCurrency(transaction.signedAmount)}
        </span>
        {locked ? (
          <Lock className="text-subtle size-4" aria-label="Penyesuaian saldo, tidak bisa diubah" />
        ) : (
          <span className="flex">
            {onEdit ? (
              <IconButton label="Ubah" onClick={() => onEdit(transaction)} size="iconSm">
                <Pencil className="size-4" aria-hidden="true" />
              </IconButton>
            ) : null}
            {onDelete ? (
              <IconButton label="Hapus" onClick={() => onDelete(transaction)} size="iconSm">
                <Trash2 className="text-danger size-4" aria-hidden="true" />
              </IconButton>
            ) : null}
          </span>
        )}
      </div>
    </div>
  );
}
