import {
  Plus,
  PlayCircle,
  FileText,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  CalendarClock,
  FolderOpen,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from 'recharts';
import type { ActionItem, SavedMeeting } from '../types/gracia';
import { computeDashboardMetrics } from '../utils/meetingLogic';

interface DashboardViewProps {
  meetings: SavedMeeting[];
  tasks: ActionItem[];
  isCloudSynced?: boolean;
  onCreateNew: () => void;
  onTrySimulation: () => void;
  onOpenMeeting: (meeting: SavedMeeting) => void;
  onOpenTracker: () => void;
}

export function DashboardView({
  meetings,
  tasks,
  isCloudSynced = false,
  onCreateNew,
  onTrySimulation,
  onOpenMeeting,
  onOpenTracker,
}: DashboardViewProps) {
  const metrics = computeDashboardMetrics(meetings, tasks);

  const statCards = [
    {
      label: 'Total Rapat',
      value: metrics.totalMeetings,
      sub: isCloudSynced ? 'Tersinkron di Cloud Firebase' : 'Tersimpan di perangkat ini',
      icon: FileText,
      accentClass: 'text-[#0077B6] dark:text-[#00B4D8]',
      bgClass: 'bg-[#0077B6]/10 dark:bg-[#00B4D8]/15',
    },
    {
      label: 'Total Tindak Lanjut',
      value: metrics.totalActions,
      sub: 'Seluruh tugas lintas divisi',
      icon: FolderOpen,
      accentClass: 'text-[#10213B] dark:text-slate-200',
      bgClass: 'bg-slate-100 dark:bg-slate-800',
    },
    {
      label: 'Tugas Selesai',
      value: metrics.completedActions,
      sub:
        metrics.totalActions > 0
          ? `${Math.round((metrics.completedActions / metrics.totalActions) * 100)}% penyelesaian`
          : 'Belum ada tugas selesai',
      icon: CheckCircle2,
      accentClass: 'text-[#16A34A] dark:text-emerald-400',
      bgClass: 'bg-emerald-50 dark:bg-emerald-950/40',
    },
    {
      label: 'Perlu Konfirmasi',
      value: metrics.needsConfirmation,
      sub: 'PIC atau deadline belum pasti',
      icon: AlertCircle,
      accentClass: 'text-[#F59E0B] dark:text-amber-400',
      bgClass: 'bg-amber-50 dark:bg-amber-950/40',
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Hero / Greeting Banner */}
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-[#0077B6] dark:text-[#00B4D8]">
              From Meeting Notes to Actionable Insights · PLN IP UBP Grati
            </p>
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-[#10213B] dark:text-white">
              Selamat datang di GRACIA!
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Ubah catatan rapat menjadi keputusan dan tindak lanjut yang lebih terstruktur.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onTrySimulation}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#10213B] dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 transition-colors whitespace-nowrap"
            >
              <PlayCircle className="w-4 h-4 text-[#0077B6] dark:text-[#00B4D8]" />
              Coba Data Simulasi
            </button>
            <button
              type="button"
              onClick={onCreateNew}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] transition-colors shadow-xs whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Buat Notulen Baru
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Stat Cards (2x2 on mobile, 4-col on desktop) */}
      <section aria-label="Ringkasan Statistik" className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-5 shadow-xs flex items-start justify-between gap-2.5 sm:gap-4"
            >
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 leading-snug">
                  {card.label}
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-[#10213B] dark:text-white mt-1 sm:mt-1.5 tabular-nums font-mono">
                  {card.value}
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 sm:mt-1.5 leading-snug">
                  {card.sub}
                </p>
              </div>
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 ${card.bgClass}`}>
                <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${card.accentClass}`} />
              </div>
            </div>
          );
        })}
      </section>

      {/* Empty State or Populated Analytics */}
      {meetings.length === 0 && tasks.length === 0 ? (
        <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-6 sm:p-10 text-center shadow-xs">
          <div className="max-w-lg mx-auto space-y-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#0077B6]/10 dark:bg-[#00B4D8]/15 text-[#0077B6] dark:text-[#00B4D8] flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-[#10213B] dark:text-white">
              Belum Ada Data Rapat Tersimpan
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Seluruh statistik di atas dihitung dari data rapat aktual Anda. Mulai dengan menempelkan catatan rapat, mengunggah file PDF/DOCX/TXT, atau mencoba tiga kasus simulasi pelatihan UBP Grati.
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={onCreateNew}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Buat Notulen Pertama
              </button>
              <button
                type="button"
                onClick={onTrySimulation}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#10213B] dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <PlayCircle className="w-4 h-4 text-[#0077B6] dark:text-[#00B4D8]" />
                Muat Data Simulasi
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Status Chart */}
          <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-[#10213B] dark:text-white">
                  Grafik Status Tindak Lanjut
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Distribusi aktual seluruh tugas tersimpan
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenTracker}
                className="min-h-[44px] sm:min-h-0 px-2 -mr-2 text-xs font-semibold text-[#0077B6] dark:text-[#00B4D8] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                Buka Tracker
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {tasks.length === 0 ? (
              <div className="flex-1 flex items-center justify-center py-12 text-sm text-slate-500 dark:text-slate-400">
                Belum ada tindak lanjut tercatat.
              </div>
            ) : (
              <div className="h-[220px] sm:h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={metrics.statusBreakdown}
                    margin={{ top: 10, right: 10, left: -18, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94A3B8" opacity={0.2} />
                    <XAxis
                      dataKey="status"
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(0, 119, 182, 0.08)' }}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Jumlah Tugas" radius={[8, 8, 0, 0]}>
                      {metrics.statusBreakdown.map((entry) => (
                        <Cell key={entry.status} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Recent Meetings */}
          <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
              <div>
                <h2 className="text-base font-semibold text-[#10213B] dark:text-white">
                  Daftar Rapat Terbaru
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Ketuk rapat untuk meninjau notulen atau mengekspor dokumen
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {metrics.recentMeetings.map((mtg) => (
                <button
                  key={mtg.id}
                  type="button"
                  onClick={() => onOpenMeeting(mtg)}
                  className="w-full min-h-[56px] py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 rounded-xl px-2.5 -mx-2.5 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#10213B] dark:text-white truncate">
                      {mtg.metadata.title || 'Rapat Koordinasi'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                      <span>{mtg.metadata.date || 'Tanggal belum diisi'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{mtg.metadata.division || 'Lintas Divisi'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{mtg.analysis.actionItems.length} tindak lanjut</span>
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </section>

          {/* Tasks Approaching Deadline */}
          <section className="lg:col-span-12 rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-[#10213B] dark:text-white">
                  Tugas Mendekati Deadline
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tugas tanpa tanggal deadline tidak ditandai terlambat
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenTracker}
                className="min-h-[44px] sm:min-h-0 px-2 -mr-2 text-xs font-semibold text-[#0077B6] dark:text-[#00B4D8] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                Semua Tugas
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {metrics.urgentTasks.length === 0 ? (
              <div className="py-5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#16A34A] shrink-0" />
                <span>Tidak ada tugas yang terlambat atau mendekati batas waktu dalam 3 hari ke depan.</span>
              </div>
            ) : (
              <>
                {/* Mobile Stacked Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {metrics.urgentTasks.map((task) => (
                    <div key={task.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                      <p className="text-sm font-semibold text-[#10213B] dark:text-slate-100 leading-snug">
                        {task.task}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        PIC: <span className="font-medium text-slate-700 dark:text-slate-300">{task.pic}</span> · {task.meetingTitle}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                          {task.deadline}
                        </span>
                        {task.deadlineState === 'overdue' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Terlambat ({Math.abs(task.daysDiff ?? 0)} hr)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                            <Clock className="w-3.5 h-3.5" />
                            {task.daysDiff === 0 ? 'Hari ini' : `${task.daysDiff} hr lagi`}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[640px]">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 pr-4">Tindak Lanjut</th>
                        <th className="py-2.5 px-3">PIC</th>
                        <th className="py-2.5 px-3">Rapat</th>
                        <th className="py-2.5 px-3">Deadline</th>
                        <th className="py-2.5 pl-3">Keterangan Waktu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                      {metrics.urgentTasks.map((task) => (
                        <tr key={task.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <td className="py-3 pr-4 font-medium text-[#10213B] dark:text-slate-100">
                            {task.task}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{task.pic}</td>
                          <td className="py-3 px-3 text-slate-500 dark:text-slate-400 text-xs">
                            {task.meetingTitle}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                            {task.deadline}
                          </td>
                          <td className="py-3 pl-3">
                            {task.deadlineState === 'overdue' ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
                                <AlertCircle className="w-3.5 h-3.5" />
                                Terlambat ({Math.abs(task.daysDiff ?? 0)} hari)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                                <Clock className="w-3.5 h-3.5" />
                                {task.daysDiff === 0
                                  ? 'Jatuh tempo hari ini'
                                  : `${task.daysDiff} hari lagi`}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
