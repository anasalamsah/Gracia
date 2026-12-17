import { useMemo, useState } from 'react';
import {
  Search,
  FolderOpen,
  Trash2,
  Download,
  ExternalLink,
  HardDrive,
  Cloud,
} from 'lucide-react';
import type { SavedMeeting } from '../types/gracia';
import { DIVISIONS } from '../types/gracia';
import { exportAsDocx, exportAsPdf } from '../utils/exporters';
import { ConfirmDialog } from './ConfirmDialog';

interface HistoryViewProps {
  meetings: SavedMeeting[];
  isCloudSynced?: boolean;
  onOpenMeeting: (meeting: SavedMeeting) => void;
  onDeleteMeeting: (meetingId: string) => void;
  onClearAllData: () => void;
  onCreateNew: () => void;
}

export function HistoryView({
  meetings,
  isCloudSynced = false,
  onOpenMeeting,
  onDeleteMeeting,
  onClearAllData,
  onCreateNew,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [meetingToDelete, setMeetingToDelete] = useState<string | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const filteredMeetings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...meetings]
      .filter((m) => {
        if (divisionFilter !== 'all' && m.metadata.division !== divisionFilter) {
          return false;
        }
        if (q) {
          const hay = `${m.metadata.title} ${m.metadata.division} ${m.metadata.participants} ${m.analysis.executiveSummary}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [meetings, search, divisionFilter]);

  return (
    <div className="space-y-4 sm:space-y-6">
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="text-lg sm:text-2xl font-bold text-[#10213B] dark:text-white">
              Riwayat Rapat Tersimpan
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 flex items-start sm:items-center gap-1.5">
              {isCloudSynced ? (
                <Cloud className="w-4 h-4 text-[#0077B6] dark:text-[#00B4D8] shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <HardDrive className="w-4 h-4 text-[#0077B6] dark:text-[#00B4D8] shrink-0 mt-0.5 sm:mt-0" />
              )}
              <span>
                {isCloudSynced
                  ? 'Riwayat rapat tersinkronisasi aman pada akun Cloud Firebase Anda lintas perangkat.'
                  : 'Data tersimpan secara lokal pada perangkat ini. Masuk dengan Google untuk sinkronisasi Cloud.'}
              </span>
            </p>
          </div>

          {meetings.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmResetAll(true)}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-800/60 transition-colors self-stretch sm:self-start whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Seluruh Data
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Cari riwayat rapat"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul rapat, peserta, atau ringkasan..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
            />
          </div>

          <select
            aria-label="Filter divisi riwayat rapat"
            value={divisionFilter}
            onChange={(e) => setDivisionFilter(e.target.value)}
            className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-base sm:text-sm text-slate-700 dark:text-slate-200"
          >
            <option value="all">Semua Divisi</option>
            {DIVISIONS.map((div) => (
              <option key={div} value={div}>
                {div}
              </option>
            ))}
          </select>
        </div>
      </section>

      {meetings.length === 0 ? (
        <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-10 text-center shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#0077B6]/10 text-[#0077B6] dark:text-[#00B4D8] flex items-center justify-center mx-auto">
            <FolderOpen className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#10213B] dark:text-white">
            Belum Ada Riwayat Rapat
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Notulen hanya disimpan setelah Anda menekan tombol Simpan Riwayat pada tahap Review & Export.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] transition-colors"
          >
            Buat Notulen Baru
          </button>
        </section>
      ) : filteredMeetings.length === 0 ? (
        <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Tidak ditemukan rapat yang sesuai dengan kata kunci pencarian.
        </section>
      ) : (
        <div className="space-y-4">
          {filteredMeetings.map((mtg) => (
            <article
              key={mtg.id}
              className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>{mtg.metadata.date || 'Tanggal belum diisi'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{mtg.metadata.division || 'Lintas Divisi'}</span>
                  {mtg.isSimulation && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#0077B6] dark:text-[#00B4D8] font-medium">
                        Data Simulasi
                      </span>
                    </>
                  )}
                </div>
                <h2 className="text-base sm:text-lg font-bold text-[#10213B] dark:text-white truncate">
                  {mtg.metadata.title || 'Rapat Koordinasi'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                  {mtg.analysis.executiveSummary}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
                  {mtg.analysis.decisions.length} keputusan · {mtg.analysis.proposals.length} usulan · {mtg.analysis.actionItems.length} tindak lanjut
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenMeeting(mtg)}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka & Edit
                </button>
                <div className="grid grid-cols-3 sm:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exportAsPdf(mtg)}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-[#10213B] dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportAsDocx(mtg)}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-[#10213B] dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Word
                  </button>
                  <button
                    type="button"
                    onClick={() => setMeetingToDelete(mtg.id)}
                    aria-label={`Hapus riwayat ${mtg.metadata.title}`}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={meetingToDelete !== null}
        title="Hapus Riwayat Rapat"
        description="Menghapus riwayat ini juga akan menghapus daftar tindak lanjut yang terkait dari Action Tracker. Lanjutkan?"
        confirmLabel="Ya, Hapus Rapat"
        onConfirm={() => {
          if (meetingToDelete) onDeleteMeeting(meetingToDelete);
          setMeetingToDelete(null);
        }}
        onCancel={() => setMeetingToDelete(null)}
      />

      <ConfirmDialog
        open={confirmResetAll}
        title={isCloudSynced ? 'Hapus Seluruh Data Cloud' : 'Hapus Seluruh Data Lokal'}
        description={
          isCloudSynced
            ? 'Seluruh riwayat rapat dan seluruh tugas pada Action Tracker di akun Cloud Firebase Anda akan dihapus permanen. Lanjutkan?'
            : 'Seluruh riwayat rapat dan seluruh tugas pada Action Tracker yang tersimpan di browser ini akan dihapus permanen. Lanjutkan?'
        }
        confirmLabel="Ya, Hapus Semua Data"
        onConfirm={() => {
          onClearAllData();
          setConfirmResetAll(false);
        }}
        onCancel={() => setConfirmResetAll(false)}
      />
    </div>
  );
}
