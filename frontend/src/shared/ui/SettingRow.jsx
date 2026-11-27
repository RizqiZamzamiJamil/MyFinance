// Baris setelan reusable.
// Satu baris setelan: judul + nilai di kiri, aksi di kanan.
export function SettingRow({ title, value, hint, action }) {
  return (
    <div className="border-line/25 flex items-center justify-between gap-3 border-b py-4 first:pt-0 last:border-b-0 last:pb-0">
      <div className="min-w-0">
        <h2 className="text-muted text-sm font-semibold">{title}</h2>
        <div className="text-copy font-display mt-0.5 text-xl font-semibold break-words">
          {value}
        </div>
        {hint ? <p className="text-muted mt-1 text-xs break-words">{hint}</p> : null}
      </div>
      <div className="flex shrink-0">{action}</div>
    </div>
  );
}
