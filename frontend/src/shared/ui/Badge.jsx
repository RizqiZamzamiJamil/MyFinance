// Badge kecil untuk menampilkan warna kategori.
import { classNames } from '../lib/classNames.js';
import { categoryColor } from '../lib/categoryColor.js';

export function CategoryBadge({ name, color, className }) {
  const resolved = categoryColor(color);
  return (
    <span
      className={classNames(
        'inline-flex min-h-6 items-center rounded-full border px-2 py-0.5 text-xs font-bold',
        className,
      )}
      style={{
        borderColor: `${resolved}88`,
        backgroundColor: `${resolved}22`,
        color: resolved,
      }}
    >
      {name}
    </span>
  );
}
