import { useState } from 'react';
import { Sun, Moon, Trash2, CheckCircle2, HardDrive } from 'lucide-react';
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
  onUpdateSettings: (next: AppSettings) => void;
  onClearAllData: () => void;
}

export function SettingsView({
  settings,
  meetingsCount,
  tasksCount,
  onUpdateSettings,
  onClearAllData,
}: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const applyUpdate = (patch: Partial<AppSettings>) => {
    onUpdateSettings({ ...settings, ...patch });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-6 shadow-xs space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold text-[#10213B] dark:text-white">
          Pengaturan Aplikasi
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Sesuaikan tampilan, preferensi default notulen, serta pengelolaan data lokal pada browser Anda.
        </p>
      </section>

      {savedNotice && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Pengaturan berhasil diperbarui.</span>
        </div>
      )}

      {/* Theme */}
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#10213B] dark:text-white">
          Tema Tampilan
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => applyUpdate({ theme: 'light' })}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition-colors ${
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
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition-colors ${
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
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-6 shadow-xs space-y-4">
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
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#10213B] dark:text-slate-100"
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
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#10213B] dark:text-slate-100"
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
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#10213B] dark:text-slate-100"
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
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#10213B] dark:text-slate-100"
            >
              <option value="Formal">Formal</option>
              <option value="Profesional">Profesional</option>
              <option value="Semi formal">Semi formal</option>
              <option value="Ringkas">Ringkas</option>
            </select>
          </div>
        </div>
      </section>

      {/* Local Storage Info */}
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <HardDrive className="w-5 h-5 text-[#0077B6] dark:text-[#00B4D8] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#10213B] dark:text-white">
              Penyimpanan Lokal Perangkat & Browser
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Untuk prototipe pelatihan ini, seluruh data riwayat rapat dan Action Tracker hanya disimpan di penyimpanan lokal browser pada perangkat Anda. Saat ini terdapat{' '}
              <span className="font-mono font-semibold tabular-nums">{meetingsCount}</span> rapat dan{' '}
              <span className="font-mono font-semibold tabular-nums">{tasksCount}</span> tindak lanjut tersimpan.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          disabled={meetingsCount === 0 && tasksCount === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-800/60 disabled:opacity-40 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          Hapus Seluruh Data Lokal
        </button>
      </section>

      <ConfirmDialog
        open={confirmClear}
        title="Hapus Seluruh Data Lokal"
        description="Seluruh riwayat rapat dan tindak lanjut pada Action Tracker di browser ini akan dihapus secara permanen. Lanjutkan?"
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
