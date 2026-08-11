// Modal untuk mengaktifkan, mengganti, atau menonaktifkan PIN aplikasi.
import { useState } from 'react';
import { LockKeyhole, Save, ShieldOff } from 'lucide-react';
import { financeApi } from '../../shared/api/financeApi.js';
import { Button } from '../../shared/ui/Button.jsx';
import { controlClassName, Field } from '../../shared/ui/Field.jsx';
import { Modal } from '../../shared/ui/Modal.jsx';

const modeContent = {
  enable: {
    title: 'Aktifkan kunci PIN',
    description: 'PIN akan diminta setiap kali aplikasi RizamFinance dibuka.',
  },
  change: {
    title: 'Ubah PIN aplikasi',
    description: 'Masukkan PIN lama sebagai konfirmasi, lalu tentukan PIN baru.',
  },
  disable: {
    title: 'Nonaktifkan kunci PIN',
    description:
      'Konfirmasi PIN saat ini untuk membuka aplikasi tanpa PIN pada startup berikutnya.',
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
        placeholder="6 digit angka"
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
      setError('Setiap PIN harus terdiri dari tepat 6 digit angka.');
      return;
    }

    if (mode !== 'disable' && newPin !== confirmPin) {
      setError('Konfirmasi PIN baru belum sama.');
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
    <Modal title={content.title} description={content.description} onClose={onClose}>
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
            <PinField label="Ulangi PIN baru" value={confirmPin} onChange={setConfirmPin} />
          </>
        ) : null}

        {error ? (
          <p
            className="border-danger/35 bg-danger/10 rounded-xl border p-3 text-xs text-[#ff8a8a]"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <div className="border-line mt-1 flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
          <Button disabled={submitting} onClick={onClose} variant="ghost">
            Batal
          </Button>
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
              ? 'Menyimpan...'
              : mode === 'enable'
                ? 'Aktifkan PIN'
                : mode === 'change'
                  ? 'Simpan PIN baru'
                  : 'Nonaktifkan PIN'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
