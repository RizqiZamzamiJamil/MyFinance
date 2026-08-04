// Template modal reusable yang menangani dialog, backdrop, fokus, dan tombol tutup.
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button } from './Button.jsx';
import { classNames } from '../lib/classNames.js';

export function Modal({ title, description, children, onClose, size = 'md' }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  // Buka dialog saat modal dirender dan tutup kembali saat modal dilepas dari halaman.
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // Render modal langsung di body agar tidak terpotong oleh container halaman.
  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={classNames(
        'border-line bg-surface text-copy m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-hidden rounded-2xl border p-0 shadow-none',
        size === 'lg' ? 'max-w-2xl' : 'max-w-lg',
      )}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <header className="border-line flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-6">
          <div>
            <h2 id={titleId} className="text-copy text-base font-semibold sm:text-lg">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="text-muted mt-1 text-xs leading-5 sm:text-sm">
                {description}
              </p>
            ) : null}
          </div>
          <Button aria-label="Tutup dialog" onClick={onClose} size="icon" variant="ghost">
            <X className="size-5" aria-hidden="true" />
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}
