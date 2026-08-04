// Komponen reusable untuk kondisi memuat data, gagal mengambil data, dan data kosong.
import { AlertCircle, LoaderCircle, SearchX } from 'lucide-react';
import { Button } from './Button.jsx';
import { Card } from './Card.jsx';

export function LoadingState({ label = 'Memuat data...' }) {
  return (
    <div className="text-muted flex min-h-64 flex-col items-center justify-center gap-3">
      <LoaderCircle className="text-primary size-7 animate-spin" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <Card className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
      <AlertCircle className="text-danger size-8" aria-hidden="true" />
      <div>
        <h2 className="text-copy font-semibold">Data belum dapat ditampilkan</h2>
        <p className="text-muted mt-1 max-w-md text-sm">{message}</p>
      </div>
      {onRetry ? (
        <Button onClick={onRetry} variant="outline">
          Coba lagi
        </Button>
      ) : null}
    </Card>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center gap-3 px-5 py-10 text-center">
      <span className="border-line bg-surface-muted text-muted flex size-12 items-center justify-center rounded-2xl border">
        <SearchX className="size-6" aria-hidden="true" />
      </span>
      <div>
        <h3 className="text-copy font-semibold">{title}</h3>
        <p className="text-muted mt-1 max-w-md text-sm leading-6">{description}</p>
      </div>
      {action}
    </div>
  );
}
