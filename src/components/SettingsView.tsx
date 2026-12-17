import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Sun,
  Moon,
  Trash2,
  CheckCircle2,
  HardDrive,
  Cloud,
  LogIn,
  LogOut,
  UploadCloud,
} from 'lucide-react';
import type {
  AppSettings,
  CommunicationFormat,
  CommunicationTone,
} from '../types/gracia';
import { DIVISIONS } from '../types/gracia';
import { ConfirmDialog } from './ConfirmDialog';

interface SettingsViewProps {
  settings: AppSettings;
  meetingsCount: number;
  tasksCount: number;
  user: User | null;
  authLoading: boolean;
  localUnsyncedCount: number;
  isSyncingLocal: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncLocalToCloud: () => Promise<number>;
  onUpdateSettings: (next: AppSettings) => void;
  onClearAllData: () => void;
}

export function SettingsView({
  settings,
  meetingsCount,
  tasksCount,
  user,
  authLoading,
  localUnsyncedCount,
  isSyncingLocal,
  onSignIn,
  onSignOut,
  onSyncLocalToCloud,
  onUpdateSettings,
  onClearAllData,
}: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const applyUpdate = (patch: Partial<AppSettings>) => {
    onUpdateSettings({ ...settings, ...patch });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleSyncLocalClick = async () => {
    setSyncNotice(null);
    const uploaded = await onSyncLocalToCloud();
    if (uploaded > 0) {
      setSyncNotice(`${uploaded} rapat lokal berhasil disinkronkan ke Cloud Firebase.`);
    } else {
      setSyncNotice('Semua data rapat lokal sudah tersinkron di Cloud.');
    }
    setTimeout(() => setSyncNotice(null), 4000);
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-3xl">
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-1">
        <h1 className="text-lg sm:text-2xl font-bold text-[#10213B] dark:text-white">
          Pengaturan Aplikasi
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          Sesuaikan akun sinkronisasi cloud, tema tampilan, preferensi default notulen, serta pengelolaan data.
        </p>
      </section>

      {savedNotice && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Pengaturan berhasil diperbarui.</span>
        </div>
      )}

      {syncNotice && (
        <div
          role="status"
          className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 px-4 py-2.5 text-xs font-medium text-[#0077B6] dark:text-[#00B4D8] flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{syncNotice}</span>
        </div>
      )}

      {/* Cloud Account & Sync */}
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <Cloud className="w-5 h-5 text-[#0077B6] dark:text-[#00B4D8] shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1 min-w-0">
            <h2 className="text-base font-bold text-[#10213B] dark:text-white">
              Akun Google & Sinkronisasi Cloud Firebase
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {user
                ? 'Akun Anda terhubung ke Cloud Firestore. Riwayat rapat, Action Tracker, dan pengaturan tersimpan aman lintas perangkat.'
                : 'Masuk dengan akun Google untuk menyimpan dan menyinkronkan notulen rapat serta Action Tracker ke Cloud Firestore.'}
            </p>
          </div>
        </div>

        {user ? (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 p-3.5">
              <div className="flex items-center gap-3 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Foto profil'}
                    className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#0077B6] text-white text-sm font-bold flex items-center justify-center shrink-0">
                    {(user.displayName || user.email || 'G').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#10213B] dark:text-white truncate">
                    {user.displayName || 'Pengguna GRACIA'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {user.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                disabled={authLoading}
                className="min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>

            {localUnsyncedCount > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 p-3.5">
                <p className="text-xs text-slate-700 dark:text-slate-200">
                  Ditemukan{' '}
                  <span className="font-mono font-bold tabular-nums">{localUnsyncedCount}</span>{' '}
                  rapat lokal yang belum ada di akun Cloud Anda.
                </p>
                <button
                  type="button"
                  onClick={handleSyncLocalClick}
                  disabled={isSyncingLocal}
                  className="min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] disabled:opacity-60 transition-colors shrink-0"
                >
                  <UploadCloud className="w-4 h-4" />
                  {isSyncingLocal ? 'Menyinkronkan...' : 'Unggah ke Cloud'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            disabled={authLoading}
            className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] disabled:opacity-60 transition-colors shadow-xs"
          >
            <LogIn className="w-4 h-4" />
            {authLoading ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}
          </button>
        )}
      </section>

      {/* Theme */}
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#10213B] dark:text-white">
          Tema Tampilan
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => applyUpdate({ theme: 'light' })}
            className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition-colors ${
              settings.theme === 'light'
                ? 'bg-[#0077B6]/10 border-[#0077B6] text-[#0077B6]'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Sun className="w-4 h-4" />
            Mode Terang
          </button>
          <button
            type="button"
            onClick={() => applyUpdate({ theme: 'dark' })}
            className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition-colors ${
              settings.theme === 'dark'
                ? 'bg-[#00B4D8]/15 border-[#00B4D8] text-[#00B4D8]'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Moon className="w-4 h-4" />
            Mode Gelap
          </button>
        </div>
      </section>

      {/* Defaults */}
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#10213B] dark:text-white">
          Preferensi Default Rapat & Komunikasi
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-div" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Divisi Default
            </label>
            <select
              id="set-div"
              value={settings.defaultDivision}
              onChange={(e) => applyUpdate({ defaultDivision: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100"
            >
              {DIVISIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="set-loc" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Lokasi Rapat Default
            </label>
            <input
              id="set-loc"
              type="text"
              value={settings.defaultLocation}
              onChange={(e) => applyUpdate({ defaultLocation: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="set-fmt" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Format Komunikasi Default
            </label>
            <select
              id="set-fmt"
              value={settings.defaultCommFormat}
              onChange={(e) =>
                applyUpdate({ defaultCommFormat: e.target.value as CommunicationFormat })
              }
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100"
            >
              <option value="Email formal">Email formal</option>
              <option value="Pesan WhatsApp">Pesan WhatsApp</option>
              <option value="Memo internal">Memo internal</option>
            </select>
          </div>

          <div>
            <label htmlFor="set-tone" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Gaya Bahasa Default
            </label>
            <select
              id="set-tone"
              value={settings.defaultCommTone}
              onChange={(e) =>
                applyUpdate({ defaultCommTone: e.target.value as CommunicationTone })
              }
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100"
            >
              <option value="Formal">Formal</option>
              <option value="Profesional">Profesional</option>
              <option value="Semi formal">Semi formal</option>
              <option value="Ringkas">Ringkas</option>
            </select>
          </div>
        </div>
      </section>

      {/* Storage Info */}
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          {user ? (
            <Cloud className="w-5 h-5 text-[#0077B6] dark:text-[#00B4D8] shrink-0 mt-0.5" />
          ) : (
            <HardDrive className="w-5 h-5 text-[#0077B6] dark:text-[#00B4D8] shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#10213B] dark:text-white">
              {user ? 'Penyimpanan Cloud Firebase' : 'Penyimpanan Lokal Perangkat & Browser'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {user
                ? 'Seluruh data riwayat rapat dan Action Tracker saat ini tersimpan pada akun Cloud Firebase Anda.'
                : 'Saat Anda belum masuk, seluruh data riwayat rapat dan Action Tracker disimpan di penyimpanan lokal browser pada perangkat ini.'}{' '}
              Saat ini terdapat{' '}
              <span className="font-mono font-semibold tabular-nums">{meetingsCount}</span> rapat dan{' '}
              <span className="font-mono font-semibold tabular-nums">{tasksCount}</span> tindak lanjut tersimpan.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          disabled={meetingsCount === 0 && tasksCount === 0}
          className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-800/60 disabled:opacity-40 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          {user ? 'Hapus Seluruh Data Cloud' : 'Hapus Seluruh Data Lokal'}
        </button>
      </section>

      <ConfirmDialog
        open={confirmClear}
        title={user ? 'Hapus Seluruh Data Cloud' : 'Hapus Seluruh Data Lokal'}
        description={
          user
            ? 'Seluruh riwayat rapat dan tindak lanjut pada Action Tracker di akun Cloud Firebase Anda akan dihapus secara permanen. Lanjutkan?'
            : 'Seluruh riwayat rapat dan tindak lanjut pada Action Tracker di browser ini akan dihapus secara permanen. Lanjutkan?'
        }
        confirmLabel="Ya, Hapus Semua"
        onConfirm={() => {
          onClearAllData();
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
