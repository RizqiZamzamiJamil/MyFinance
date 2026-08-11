// Layar pembuka yang meminta PIN sebelum halaman dan data keuangan dapat diakses.
import { useEffect, useRef, useState } from 'react';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { financeApi } from '../../shared/api/financeApi.js';
import { Button } from '../../shared/ui/Button.jsx';
import { controlClassName } from '../../shared/ui/Field.jsx';

export function AppLockScreen({ onUnlocked }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const pinRef = useRef(null);

  useEffect(() => {
    pinRef.current?.focus();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setError('Masukkan tepat 6 digit PIN.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await financeApi.unlockApp(pin);
      onUnlocked();
    } catch (requestError) {
      setPin('');
      setError(requestError.message);
      window.setTimeout(() => pinRef.current?.focus(), 0);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="bg-app flex min-h-screen items-center justify-center px-4 py-8 sm:px-6">
      <section className="border-line bg-surface w-full max-w-md rounded-2xl border p-5 sm:p-7">
        <div className="flex justify-center">
          <img
            className="h-14 w-auto object-contain"
            src="/brand-logo.png"
            alt="Logo RizamFinance"
          />
        </div>
        <div className="mt-6 text-center">
          <span className="border-primary/30 bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-xl border">
            <LockKeyhole className="size-6" aria-hidden="true" />
          </span>
          <h1 className="text-copy mt-4 text-xl font-semibold sm:text-2xl">
            RizamFinance terkunci
          </h1>
          <p className="text-muted mt-2 text-xs leading-5 sm:text-sm">
            Masukkan PIN 6 digit untuk membuka catatan keuangan di perangkat ini.
          </p>
        </div>

        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-2">
            <span className="text-copy text-xs font-semibold">PIN aplikasi</span>
            <input
              ref={pinRef}
              aria-describedby={error ? 'unlock-pin-error' : undefined}
              autoComplete="current-password"
              className={`${controlClassName} text-center text-xl tracking-[0.45em]`}
              inputMode="numeric"
              maxLength={6}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, '').slice(0, 6));
                setError('');
              }}
              placeholder="••••••"
              type="password"
              value={pin}
            />
            {error ? (
              <span id="unlock-pin-error" className="text-xs text-[#ff8a8a]" role="alert">
                {error}
              </span>
            ) : null}
          </label>
          <Button className="w-full" disabled={submitting} size="lg" type="submit">
            <ShieldCheck className="size-4" aria-hidden="true" />
            {submitting ? 'Memeriksa PIN...' : 'Buka aplikasi'}
          </Button>
        </form>
        <p className="text-subtle mt-5 text-center text-[11px] leading-5">
          Setelah 5 percobaan gagal, input PIN akan ditunda selama 30 detik.
        </p>
      </section>
    </main>
  );
}
