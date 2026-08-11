// Header reusable untuk judul, deskripsi, dan tombol aksi utama pada setiap halaman.
export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl min-w-0 flex-1">
        {eyebrow ? (
          <p className="text-primary mb-1 text-[11px] font-semibold tracking-[0.16em] uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-copy text-xl leading-tight font-semibold sm:text-2xl lg:text-3xl 2xl:text-[2rem]">
          {title}
        </h1>
        {description ? (
          <p className="text-muted mt-2 text-xs leading-5 sm:text-sm sm:leading-6">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">{actions}</div>
      ) : null}
    </div>
  );
}
