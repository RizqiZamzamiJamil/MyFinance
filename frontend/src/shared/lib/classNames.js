// Menggabungkan class CSS dan mengabaikan nilai kosong atau kondisi yang bernilai false.
export function classNames(...values) {
  return values.filter(Boolean).join(' ');
}
