// Card pengaturan untuk melihat status kunci serta membuka aksi PIN yang tersedia.
import { useEffect, useState } from 'react';
import { KeyRound, LockKeyhole, ShieldCheck, ShieldOff } from 'lucide-react';
import { financeApi } from '../../shared/api/financeApi.js';
import { Button } from '../../shared/ui/Button.jsx';
import { Card } from '../../shared/ui/Card.jsx';
import { PinSettingsModal } from './PinSettingsModal.jsx';

export function AppLockSettings() {
  const [enabled, setEnabled] = useState(null);
  const [mode, setMode] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    financeApi
      .getAppLockStatus(controller.signal)
      .then((status) => {
        setEnabled(status.isEnabled);
        setError('');
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message);
        }
      });
    return () => controller.abort();
  }, []);

  function handleSaved(result, savedMode) {
    setEnabled(result.isEnabled);
    setMode(null);
    setNotice(
      savedMode === 'enable'
        ? 'Kunci PIN berhasil diaktifkan.'
        : savedMode === 'change'
          ? 'PIN aplikasi berhasil diubah.'
          : 'Kunci PIN berhasil dinonaktifkan.',
    );
  }

  return (
    <>
      <Card className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="border-primary/30 bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
              <LockKeyhole className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-copy text-base font-semibold">Kunci aplikasi</h2>
              <p className="text-muted mt-1 text-xs leading-5">
                Minta PIN 6 digit setiap kali RizamFinance dibuka.
              </p>
            </div>
          </div>
          <span
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              enabled
                ? 'border-success/35 bg-success/10 text-[#64d9ad]'
                : 'border-line bg-surface-muted text-muted'
            }`}
          >
            {enabled === null ? 'Memuat' : enabled ? 'Aktif' : 'Nonaktif'}
          </span>
        </div>

        <p className="text-muted mt-4 text-xs leading-5">
          PIN hanya digunakan untuk mengunci aplikasi di desktop Anda.
        </p>

        {notice ? (
          <p
            className="border-success/35 bg-success/10 mt-4 rounded-xl border p-3 text-xs text-[#64d9ad]"
            role="status"
          >
            {notice}
          </p>
        ) : null}
        {error ? (
          <p
            className="border-danger/35 bg-danger/10 mt-4 rounded-xl border p-3 text-xs text-[#ff8a8a]"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {enabled ? (
            <>
              <Button onClick={() => setMode('change')} variant="outline">
                <KeyRound className="size-4" aria-hidden="true" /> Ubah PIN
              </Button>
              <Button onClick={() => setMode('disable')} variant="danger">
                <ShieldOff className="size-4" aria-hidden="true" /> Nonaktifkan
              </Button>
            </>
          ) : (
            <Button disabled={enabled === null} onClick={() => setMode('enable')}>
              <ShieldCheck className="size-4" aria-hidden="true" /> Aktifkan kunci PIN
            </Button>
          )}
        </div>
      </Card>

      {mode ? (
        <PinSettingsModal mode={mode} onClose={() => setMode(null)} onSaved={handleSaved} />
      ) : null}
    </>
  );
}
