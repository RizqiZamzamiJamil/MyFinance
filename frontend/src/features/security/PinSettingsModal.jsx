// Modal untuk mengaktifkan, mengganti, atau menonaktifkan PIN aplikasi.
import { useState } from 'react';
import { LockKeyhole, Save, ShieldOff } from '../../shared/ui/PixelIcons.jsx';
import { financeApi } from '../../shared/api/financeApi.js';
import { Button } from '../../shared/ui/Button.jsx';
import { controlClassName, Field } from '../../shared/ui/Field.jsx';
import { Modal } from '../../shared/ui/Modal.jsx';

const modeContent = {
  enable: {
    title: 'Aktifkan',
  },
  change: {
    title: 'Ganti PIN',
  },
  disable: {
    title: 'Matikan PIN',
  },
};

function PinField({ label, value, onChange, autoComplete = 'off' }) {
  return (
    <Field label={label} required>
      <input
        autoComplete={autoComplete}
        className={`${controlClassName} tracking-[0.35em]`}
        inputMode="numeric"
        maxLength={6}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
        placeholder="6 angka"
        type="password"
        value={value}
      />
    </Field>
  );
}

export function PinSettingsModal({ mode, onClose, onSaved }) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const content = modeContent[mode];

  async function handleSubmit(event) {
    event.preventDefault();
    const pinToValidate = mode === 'enable' ? newPin : currentPin;
    if (!/^\d{6}$/.test(pinToValidate) || (mode === 'change' && !/^\d{6}$/.test(newPin))) {
      setError('PIN harus 6 angka ya.');
      return;
    }

    if (mode !== 'disable' && newPin !== confirmPin) {
      setError('PIN barunya belum sama.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      let result;
      if (mode === 'enable') {
        result = await financeApi.enableAppLock(newPin);
      } else if (mode === 'change') {
        result = await financeApi.changeAppPin(currentPin, newPin);
      } else {
        result = await financeApi.disableAppLock(currentPin);
      }
      onSaved(result, mode);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={content.title} onClose={onClose}>
      <form className="grid gap-4 p-5 sm:p-6" onSubmit={handleSubmit}>
        {mode !== 'enable' ? (
          <PinField
            label="PIN saat ini"
            value={currentPin}
            onChange={setCurrentPin}
            autoComplete="current-password"
          />
        ) : null}
        {mode !== 'disable' ? (
          <>
            <PinField label="PIN baru" value={newPin} onChange={setNewPin} />
            <PinField label="Ulangi PIN" value={confirmPin} onChange={setConfirmPin} />
          </>
        ) : null}

        {error ? (
          <p
            className="border-danger/35 bg-danger/10 text-expense rounded-xl border p-3 text-xs"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <div className="border-line mt-1 flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
          <Button
            disabled={submitting}
            type="submit"
            variant={mode === 'disable' ? 'danger' : 'primary'}
          >
            {mode === 'disable' ? (
              <ShieldOff className="size-4" aria-hidden="true" />
            ) : mode === 'enable' ? (
              <LockKeyhole className="size-4" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            {submitting
              ? 'Bentar...'
              : mode === 'enable'
                ? 'Aktifkan'
                : mode === 'change'
                  ? 'Simpan'
                  : 'Matikan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
