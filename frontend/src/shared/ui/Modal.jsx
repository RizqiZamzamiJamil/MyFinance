// Dialog reusable: judul, tombol tutup, dan isi yang bisa discroll.
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from './PixelIcons.jsx';
import { IconButton } from './Button.jsx';
import { classNames } from '../lib/classNames.js';

export function Modal({ title, description, children, onClose, size = 'md' }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={classNames(
        'border-line bg-surface text-copy m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] overflow-hidden rounded-2xl border p-0',
        size === 'lg' ? 'max-w-2xl' : 'max-w-md',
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
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
        <header className="border-line/25 flex items-center justify-between gap-4 border-b px-5 py-3">
          <div>
            <h2 id={titleId} className="text-copy text-xl font-semibold">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="text-muted mt-0.5 text-sm">
                {description}
              </p>
            ) : null}
          </div>
          <IconButton label="Tutup" onClick={onClose}>
            <X className="size-5" aria-hidden="true" />
          </IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}
