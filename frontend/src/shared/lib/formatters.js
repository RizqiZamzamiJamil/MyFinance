// Fungsi format Rupiah, tanggal, dan label transaksi yang dipakai di seluruh halaman.
const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const compactCurrencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatCurrency(value, compact = false) {
  const numericValue = Number(value ?? 0);
  return (compact ? compactCurrencyFormatter : currencyFormatter).format(numericValue);
}

export function formatDate(value) {
  return dateFormatter.format(new Date(value));
}

export function formatDateTime(value) {
  return dateTimeFormatter.format(new Date(value));
}

export function formatTransactionDate(value, hasExplicitTime) {
  return hasExplicitTime ? formatDateTime(value) : formatDate(value);
}

export function toDateInput(value = new Date()) {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toTimeInput(value) {
  if (!value) {
    return '';
  }

  const date = new Date(value);
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${hour}:${minute}`;
}

export function transactionTypeLabel(type) {
  return (
    {
      income: 'Pemasukan',
      expense: 'Pengeluaran',
      adjustment: 'Penyesuaian saldo',
    }[type] ?? type
  );
}
