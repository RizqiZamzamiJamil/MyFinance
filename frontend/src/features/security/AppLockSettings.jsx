// Baris setelan kunci PIN: status dan aksi aktifkan, ubah, atau matikan.
import { useEffect, useState } from 'react';
import { KeyRound, ShieldCheck, ShieldOff } from '../../shared/ui/PixelIcons.jsx';
import { financeApi } from '../../shared/api/financeApi.js';
import { IconButton } from '../../shared/ui/Button.jsx';
import { SettingRow } from '../../shared/ui/SettingRow.jsx';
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
        ? 'PIN udah aktif.'
        : savedMode === 'change'
          ? 'PIN udah diganti.'
          : 'PIN udah dimatikan.',
    );
  }

  return (
    <>
      <SettingRow
        title="Kunci PIN"
        value={enabled === null ? '...' : enabled ? 'Aktif' : 'Mati'}
        hint={error || notice || undefined}
        action={
          enabled ? (
            <>
              <IconButton label="Ganti PIN" onClick={() => setMode('change')}>
                <KeyRound className="size-5" aria-hidden="true" />
              </IconButton>
              <IconButton label="Matikan PIN" onClick={() => setMode('disable')}>
                <ShieldOff className="text-danger size-5" aria-hidden="true" />
              </IconButton>
            </>
          ) : (
            <IconButton
              label="Aktifkan PIN"
              disabled={enabled === null}
              onClick={() => setMode('enable')}
            >
              <ShieldCheck className="size-5" aria-hidden="true" />
            </IconButton>
          )
        }
      />
      {mode ? (
        <PinSettingsModal mode={mode} onClose={() => setMode(null)} onSaved={handleSaved} />
      ) : null}
    </>
  );
}
