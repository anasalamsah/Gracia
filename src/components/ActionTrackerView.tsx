import { useMemo, useState } from 'react';
import {
  Search,
  LayoutList,
  Columns3,
  AlertCircle,
  Clock,
  CheckCircle2,
  Calendar,
  Trash2,
  CheckSquare,
  SlidersHorizontal,
} from 'lucide-react';
import type { ActionItem, TaskStatus } from '../types/gracia';
import { DIVISIONS } from '../types/gracia';
import { getDeadlineState, sortTasksByDeadline } from '../utils/meetingLogic';
import { ConfirmDialog } from './ConfirmDialog';

interface ActionTrackerViewProps {
  tasks: ActionItem[];
  onUpdateTaskStatus: (taskId: string, status: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
  onCreateNewMeeting: () => void;
}

const KANBAN_COLUMNS: Array<{
  status: TaskStatus;
  title: string;
  headerBg: string;
}> = [
  {
    status: 'Belum dimulai',
    title: 'Belum dimulai',
    headerBg: 'bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100',
  },
  {
    status: 'Dalam proses',
    title: 'Dalam proses',
    headerBg: 'bg-sky-50 dark:bg-sky-950/50 text-[#0077B6] dark:text-[#00B4D8]',
  },
  {
    status: 'Selesai',
    title: 'Selesai',
    headerBg: 'bg-emerald-50 dark:bg-emerald-950/50 text-[#16A34A] dark:text-emerald-400',
  },
  {
    status: 'Perlu konfirmasi',
    title: 'Perlu konfirmasi',
    headerBg: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400',
  },
];

type DeadlineFilter = 'all' | 'approaching' | 'overdue' | 'none';

export function ActionTrackerView({
  tasks,
  onUpdateTaskStatus,
  onDeleteTask,
  onCreateNewMeeting,
}: ActionTrackerViewProps) {
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [picFilter, setPicFilter] = useState('all');
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [deadlineFilter, setDeadlineFilter] = useState<DeadlineFilter>('all');
  const [dateExactFilter, setDateExactFilter] = useState('');
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const activeFilterCount =
    (picFilter !== 'all' ? 1 : 0) +
    (divisionFilter !== 'all' ? 1 : 0) +
    (deadlineFilter !== 'all' ? 1 : 0) +
    (dateExactFilter ? 1 : 0);

  const uniquePics = useMemo(() => {
    const s = new Set<string>();
    tasks.forEach((t) => {
      if (t.pic) s.add(t.pic);
    });
    return Array.from(s);
  }, [tasks]);

  const uniqueDivisions = useMemo(() => {
    const s = new Set<string>(DIVISIONS);
    tasks.forEach((t) => {
      if (t.division) s.add(t.division);
    });
    return Array.from(s);
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tasks.filter((task) => {
      if (q) {
        const hay = `${task.task} ${task.pic} ${task.meetingTitle} ${task.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (picFilter !== 'all' && task.pic !== picFilter) return false;
      if (divisionFilter !== 'all' && task.division !== divisionFilter) return false;

      const dInfo = getDeadlineState(task.deadline, task.status);
      if (deadlineFilter === 'approaching' && dInfo.state !== 'approaching') return false;
      if (deadlineFilter === 'overdue' && dInfo.state !== 'overdue') return false;
      if (deadlineFilter === 'none' && dInfo.parsedDate !== null) return false;

      if (dateExactFilter) {
        if (!dInfo.parsedDate) return false;
        const yyyy = dInfo.parsedDate.getFullYear();
        const mm = String(dInfo.parsedDate.getMonth() + 1).padStart(2, '0');
        const dd = String(dInfo.parsedDate.getDate()).padStart(2, '0');
        if (`${yyyy}-${mm}-${dd}` !== dateExactFilter) return false;
      }

      return true;
    });

    return sortTasksByDeadline(list);
  }, [tasks, searchQuery, picFilter, divisionFilter, deadlineFilter, dateExactFilter]);

  const completedCount = tasks.filter((t) => t.status === 'Selesai').length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const renderDeadlineBadge = (task: ActionItem) => {
    const info = getDeadlineState(task.deadline, task.status);
    if (info.state === 'completed') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A] dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Selesai
        </span>
      );
    }
    if (info.state === 'overdue') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          Terlambat ({Math.abs(info.daysDiff ?? 0)} hr)
        </span>
      );
    }
    if (info.state === 'approaching') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          {info.daysDiff === 0 ? 'Hari ini' : `${info.daysDiff} hr lagi`}
        </span>
      );
    }
    if (info.state === 'none') {
      return (
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Menunggu konfirmasi jadwal
        </span>
      );
    }
    return (
      <span className="text-xs text-slate-600 dark:text-slate-300">
        Terjadwal
      </span>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header + Progress Bar */}
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="text-lg sm:text-2xl font-bold text-[#10213B] dark:text-white">
              Action Tracker Lintas Divisi
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              Pantau seluruh tindak lanjut yang disimpan dari rapat. Perubahan status otomatis memperbarui Dashboard.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-[#10213B] text-[#10213B] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span className="sm:hidden">Daftar</span>
              <span className="hidden sm:inline">Table View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-[#10213B] text-[#10213B] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              Kanban Board
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-600 dark:text-slate-300">
              Progres Penyelesaian Keseluruhan
            </span>
            <span className="font-mono tabular-nums text-[#10213B] dark:text-white">
              {completedCount}/{tasks.length} selesai ({progressPercent}%)
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs space-y-3 sm:space-y-0">
        <div className="flex items-center gap-2 sm:hidden">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Cari tindak lanjut atau PIC"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari tugas, PIC, atau rapat..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-base text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            aria-expanded={showMobileFilters}
            className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
              showMobileFilters || activeFilterCount > 0
                ? 'bg-[#0077B6]/10 border-[#0077B6] text-[#0077B6] dark:text-[#00B4D8]'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="font-mono tabular-nums">({activeFilterCount})</span>
            )}
          </button>
        </div>

        <div className={`${showMobileFilters ? 'grid' : 'hidden sm:grid'} grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3`}>
          <div className="relative hidden sm:block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Cari tindak lanjut atau PIC"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari tugas, PIC, atau rapat..."
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
            />
          </div>

          <select
            aria-label="Filter PIC"
            value={picFilter}
            onChange={(e) => setPicFilter(e.target.value)}
            className="min-h-[44px] sm:min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm sm:text-xs text-slate-700 dark:text-slate-200"
          >
            <option value="all">Semua PIC</option>
            {uniquePics.map((p) => (
              <option key={p} value={p}>
                PIC: {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter Divisi"
            value={divisionFilter}
            onChange={(e) => setDivisionFilter(e.target.value)}
            className="min-h-[44px] sm:min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm sm:text-xs text-slate-700 dark:text-slate-200"
          >
            <option value="all">Semua Divisi</option>
            {uniqueDivisions.map((d) => (
              <option key={d} value={d}>
                Divisi: {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter Status Deadline"
            value={deadlineFilter}
            onChange={(e) => setDeadlineFilter(e.target.value as DeadlineFilter)}
            className="min-h-[44px] sm:min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm sm:text-xs text-slate-700 dark:text-slate-200"
          >
            <option value="all">Semua Tenggat Waktu</option>
            <option value="overdue">Terlambat (Overdue)</option>
            <option value="approaching">Mendekati Deadline (≤ 3 hari)</option>
            <option value="none">Tanpa Deadline Pasti</option>
          </select>

          <div className="relative flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="date"
              aria-label="Filter tanggal deadline tertentu"
              value={dateExactFilter}
              onChange={(e) => setDateExactFilter(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-2 py-2 text-sm sm:text-xs text-slate-700 dark:text-slate-200"
            />
            {dateExactFilter && (
              <button
                type="button"
                onClick={() => setDateExactFilter('')}
                className="min-h-[44px] px-2 text-xs text-[#0077B6] hover:underline shrink-0"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Empty state or Views */}
      {tasks.length === 0 ? (
        <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-10 text-center shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#0077B6]/10 text-[#0077B6] dark:text-[#00B4D8] flex items-center justify-center mx-auto">
            <CheckSquare className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#10213B] dark:text-white">
            Action Tracker Masih Kosong
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Simpan hasil analisis rapat melalui menu Buat Notulen untuk mulai melacak tugas tindak lanjut di sini.
          </p>
          <button
            type="button"
            onClick={onCreateNewMeeting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] transition-colors"
          >
            Buat Notulen Baru
          </button>
        </section>
      ) : viewMode === 'table' ? (
        <>
          {/* Mobile Card List */}
          <section className="md:hidden space-y-3">
            {filteredTasks.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Tidak ada tugas yang sesuai dengan filter.
              </div>
            ) : (
              filteredTasks.map((task) => (
                <article
                  key={task.id}
                  className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-[#10213B] dark:text-slate-100 leading-snug">
                        {task.task}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {task.meetingTitle} · Sumber: {task.sourceRef}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTaskToDelete(task.id)}
                      aria-label={`Hapus tugas ${task.task}`}
                      className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <div>
                      <span className="text-slate-400 block text-[11px]">PIC & Divisi</span>
                      <span className="font-medium text-[#10213B] dark:text-slate-200">
                        {task.pic}
                      </span>{' '}
                      · {task.division}
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Deadline</span>
                      <span className="font-mono tabular-nums font-medium text-[#10213B] dark:text-slate-200">
                        {task.deadline}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="shrink-0">{renderDeadlineBadge(task)}</div>
                    <select
                      aria-label={`Ubah status ${task.task}`}
                      value={task.status}
                      onChange={(e) =>
                        onUpdateTaskStatus(task.id, e.target.value as TaskStatus)
                      }
                      className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-[#10213B] dark:text-slate-100"
                    >
                      {KANBAN_COLUMNS.map((c) => (
                        <option key={c.status} value={c.status}>
                          {c.status}
                        </option>
                      ))}
                    </select>
                  </div>
                </article>
              ))
            )}
          </section>

          {/* Desktop Table */}
          <section className="hidden md:block rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[880px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3 pr-4">Tindak Lanjut & Rapat</th>
                    <th className="py-3 px-3">PIC</th>
                    <th className="py-3 px-3">Divisi</th>
                    <th className="py-3 px-3">Deadline</th>
                    <th className="py-3 px-3">Indikator Waktu</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 text-center">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500 dark:text-slate-400">
                        Tidak ada tugas yang sesuai dengan filter.
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((task) => (
                      <tr key={task.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="py-3.5 pr-4">
                          <p className="text-sm font-semibold text-[#10213B] dark:text-slate-100">
                            {task.task}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {task.meetingTitle} · Sumber: {task.sourceRef}
                          </p>
                        </td>
                        <td className="py-3.5 px-3 text-slate-700 dark:text-slate-200 font-medium">
                          {task.pic}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 dark:text-slate-300">
                          {task.division}
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {task.deadline}
                        </td>
                        <td className="py-3.5 px-3">{renderDeadlineBadge(task)}</td>
                        <td className="py-3.5 px-3">
                          <select
                            aria-label={`Ubah status ${task.task}`}
                            value={task.status}
                            onChange={(e) =>
                              onUpdateTaskStatus(task.id, e.target.value as TaskStatus)
                            }
                            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-[#10213B] dark:text-slate-100"
                          >
                            {KANBAN_COLUMNS.map((c) => (
                              <option key={c.status} value={c.status}>
                                {c.status}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 pl-3 text-center">
                          <button
                            type="button"
                            onClick={() => setTaskToDelete(task.id)}
                            aria-label={`Hapus tugas ${task.task}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        /* KANBAN BOARD */
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {KANBAN_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 flex flex-col gap-3 min-h-[280px]"
              >
                <div
                  className={`rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs font-bold ${col.headerBg}`}
                >
                  <span>{col.title}</span>
                  <span className="font-mono tabular-nums">{colTasks.length}</span>
                </div>

                {colTasks.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-8">
                    Belum ada tugas
                  </p>
                ) : (
                  <div className="space-y-3">
                    {colTasks.map((task) => (
                      <article
                        key={task.id}
                        className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-xs sm:text-sm font-semibold text-[#10213B] dark:text-slate-100 leading-snug">
                            {task.task}
                          </h3>
                          <button
                            type="button"
                            onClick={() => setTaskToDelete(task.id)}
                            aria-label={`Hapus ${task.task}`}
                            className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                          <p>
                            <span className="text-slate-400">PIC:</span>{' '}
                            <span className="font-medium">{task.pic}</span> · {task.division}
                          </p>
                          <p className="font-mono tabular-nums">
                            <span className="text-slate-400 font-sans">Deadline:</span>{' '}
                            {task.deadline}
                          </p>
                          <div>{renderDeadlineBadge(task)}</div>
                        </div>

                        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800">
                          <select
                            aria-label={`Pindahkan status ${task.task}`}
                            value={task.status}
                            onChange={(e) =>
                              onUpdateTaskStatus(task.id, e.target.value as TaskStatus)
                            }
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111E33] px-2.5 py-1.5 text-xs font-medium text-[#10213B] dark:text-slate-200"
                          >
                            {KANBAN_COLUMNS.map((c) => (
                              <option key={c.status} value={c.status}>
                                Status: {c.status}
                              </option>
                            ))}
                          </select>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      <ConfirmDialog
        open={taskToDelete !== null}
        title="Hapus Tindak Lanjut"
        description="Tugas ini akan dihapus dari Action Tracker. Anda yakin ingin melanjutkan?"
        confirmLabel="Ya, Hapus"
        onConfirm={() => {
          if (taskToDelete) onDeleteTask(taskToDelete);
          setTaskToDelete(null);
        }}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}
