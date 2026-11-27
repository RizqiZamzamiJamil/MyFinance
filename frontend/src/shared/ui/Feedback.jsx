// Tampilan saat memuat, gagal, atau datanya kosong.
import { CircleAlert, LoaderCircle, Inbox, RotateCw } from './PixelIcons.jsx';
import { Button } from './Button.jsx';

export function LoadingState({ label = 'Sebentar ya...' }) {
  return (
    <div className="text-muted flex min-h-64 flex-col items-center justify-center gap-3">
      <LoaderCircle className="text-primary size-7 animate-spin" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
      <CircleAlert className="text-danger size-8" aria-hidden="true" />
      <div>
        <h2 className="text-copy text-lg font-semibold">Waduh, gagal dimuat</h2>
        <p className="text-muted mt-1 max-w-md text-sm">{message}</p>
      </div>
      {onRetry ? (
        <Button onClick={onRetry} variant="outline">
          <RotateCw className="size-4" aria-hidden="true" /> Coba lagi
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, description }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-5 py-10 text-center">
      <Inbox className="text-subtle size-9" aria-hidden="true" />
      <h3 className="text-copy text-lg font-semibold">{title}</h3>
      {description ? <p className="text-muted max-w-sm text-sm">{description}</p> : null}
    </div>
  );
}
