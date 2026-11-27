// Layar pembuka yang meminta PIN sebelum halaman dan data keuangan dapat diakses.
import { useEffect, useRef, useState } from 'react';
import { ShieldCheck } from '../../shared/ui/PixelIcons.jsx';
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
      setError('PIN-nya harus 6 angka ya.');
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
    <main className="bg-app flex min-h-screen items-center justify-center px-4 py-8">
      <section className="border-line bg-surface w-full max-w-sm rounded-2xl border p-6 text-center">
        <img className="mx-auto size-16 object-contain" src="/brand-logo.png" alt="MyFinance" />
        <h1 className="text-copy mt-4 text-2xl font-semibold">MyFinance dikunci</h1>

        <form className="mt-5 grid gap-3" onSubmit={handleSubmit}>
          <label className="grid gap-1.5">
            <span className="sr-only">PIN 6 digit</span>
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
              placeholder="PIN 6 digit"
              type="password"
              value={pin}
            />
            {error ? (
              <span id="unlock-pin-error" className="text-expense text-sm" role="alert">
                {error}
              </span>
            ) : null}
          </label>
          <Button className="w-full" disabled={submitting} size="lg" type="submit">
            <ShieldCheck className="size-5" aria-hidden="true" />
            {submitting ? 'Ngecek...' : 'Buka'}
          </Button>
        </form>
      </section>
    </main>
  );
}
