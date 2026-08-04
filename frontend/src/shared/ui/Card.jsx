// Container card reusable untuk membungkus dan memisahkan kelompok informasi pada halaman.
import { classNames } from '../lib/classNames.js';

export function Card({ children, className, as: Component = 'div', ...props }) {
  return (
    <Component
      className={classNames('border-line bg-surface rounded-2xl border', className)}
      {...props}
    >
      {children}
    </Component>
  );
}
