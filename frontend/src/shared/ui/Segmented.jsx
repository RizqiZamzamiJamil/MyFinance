// Pilihan bergaya tab kecil (satu pilihan aktif).
import { classNames } from '../lib/classNames.js';

export function Segmented({ options, value, onChange, label }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="border-line bg-surface-muted inline-flex rounded-xl border p-0.5"
    >
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          className={classNames(
            'min-h-8 px-3 text-sm font-semibold',
            value === option.id ? 'bg-primary text-white' : 'text-muted hover:text-copy',
          )}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
