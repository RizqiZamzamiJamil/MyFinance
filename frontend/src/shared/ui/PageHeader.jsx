// Judul halaman dengan satu aksi utama di kanan (opsional).
export function PageHeader({ title, actions }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-copy text-2xl leading-tight font-semibold sm:text-3xl">{title}</h1>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}
