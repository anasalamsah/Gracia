import { useMemo, useState } from 'react';
import {
  FileText,
  ListChecks,
  Scale,
  HelpCircle,
  Mail,
  Sparkles,
  Copy,
  Check,
  Download,
  Save,
  Plus,
  Trash2,
  ArrowUpDown,
  Quote,
  RefreshCw,
  Info,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import type {
  ActionItem,
  CommunicationFormat,
  CommunicationTone,
  MeetingAnalysisResult,
  MinutesSections,
  SavedMeeting,
  TaskStatus,
} from '../types/gracia';
import { DIVISIONS } from '../types/gracia';
import {
  computeSummaryCounts,
  findSourceQuote,
  sortTasksByDeadline,
} from '../utils/meetingLogic';
import {
  buildExecutiveSummaryPlainText,
  buildMinutesPlainText,
  exportAsDocx,
  exportAsExcel,
  exportAsPdf,
  exportAsTxt,
} from '../utils/exporters';
import { ConfirmDialog } from './ConfirmDialog';

interface AnalysisResultTabsProps {
  meeting: SavedMeeting;
  defaultFormat: CommunicationFormat;
  defaultTone: CommunicationTone;
  isUpdatingAnalysis: boolean;
  updateError: string | null;
  isSavedInHistory: boolean;
  isCloudSynced?: boolean;
  onChangeMeeting: (updated: SavedMeeting) => void;
  onSaveMeeting: (meeting: SavedMeeting) => Promise<{ isUpdate: boolean }> | { isUpdate: boolean };
  onReanalyzeWithClarifications: (meeting: SavedMeeting) => Promise<void>;
  onRestyleCommunications: (
    meeting: SavedMeeting,
    format: CommunicationFormat,
    tone: CommunicationTone
  ) => Promise<void>;
}

type ResultTabId =
  | 'summary'
  | 'minutes'
  | 'action'
  | 'decision'
  | 'clarification'
  | 'communication';

const STATUS_OPTIONS: TaskStatus[] = [
  'Belum dimulai',
  'Dalam proses',
  'Selesai',
  'Perlu konfirmasi',
];

function getStatusBadgeClasses(status: TaskStatus): string {
  switch (status) {
    case 'Selesai':
      return 'text-[#16A34A] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70';
    case 'Dalam proses':
      return 'text-[#0077B6] dark:text-[#00B4D8] bg-[#00B4D8]/10 dark:bg-[#00B4D8]/15 border-[#00B4D8]/30';
    case 'Perlu konfirmasi':
      return 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70';
    default:
      return 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
  }
}

export function AnalysisResultTabs({
  meeting,
  defaultFormat,
  defaultTone,
  isUpdatingAnalysis,
  updateError,
  isSavedInHistory,
  isCloudSynced = false,
  onChangeMeeting,
  onSaveMeeting,
  onReanalyzeWithClarifications,
  onRestyleCommunications,
}: AnalysisResultTabsProps) {
  const [activeTab, setActiveTab] = useState<ResultTabId>('summary');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Action Plan filter & sort states
  const [picFilter, setPicFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortByDeadlineAsc, setSortByDeadlineAsc] = useState<boolean>(false);
  const [deleteTaskId, setDeleteTaskId] = useState<string | null>(null);

  // Decision & Proposal quote modal/expanded map
  const [openQuoteIds, setOpenQuoteIds] = useState<Record<string, boolean>>({});

  // Smart Communication controls
  const [commFormat, setCommFormat] = useState<CommunicationFormat>(defaultFormat);
  const [commTone, setCommTone] = useState<CommunicationTone>(defaultTone);
  const [isRestyling, setIsRestyling] = useState(false);
  const [restyleError, setRestyleError] = useState<string | null>(null);

  const { analysis } = meeting;
  const counts = computeSummaryCounts(analysis);

  const updateAnalysis = (patch: Partial<MeetingAnalysisResult>) => {
    onChangeMeeting({
      ...meeting,
      updatedAt: new Date().toISOString(),
      analysis: {
        ...meeting.analysis,
        ...patch,
      },
    });
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback ignored silently if clipboard denied
    }
  };

  const handleSaveClick = async () => {
    setIsSaving(true);
    setSaveError(null);
    setSaveFeedback(null);
    try {
      const res = await onSaveMeeting(meeting);
      const storageLabel = isCloudSynced
        ? 'tersinkron di Cloud Firebase'
        : 'tersimpan di perangkat ini';
      setSaveFeedback(
        res.isUpdate
          ? `Perubahan rapat dan tindak lanjut berhasil diperbarui tanpa duplikasi (${storageLabel}).`
          : `Notulen dan Action Plan berhasil disimpan ke Riwayat Rapat & Action Tracker (${storageLabel}).`
      );
      setTimeout(() => setSaveFeedback(null), 5000);
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan notulen. Silakan coba lagi.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const uniquePics = useMemo(() => {
    const set = new Set<string>();
    for (const item of analysis.actionItems) {
      if (item.pic) set.add(item.pic);
    }
    return Array.from(set);
  }, [analysis.actionItems]);

  const filteredActionItems = useMemo(() => {
    let items = analysis.actionItems.filter((item) => {
      if (picFilter !== 'all' && item.pic !== picFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      return true;
    });
    if (sortByDeadlineAsc) {
      items = sortTasksByDeadline(items);
    }
    return items;
  }, [analysis.actionItems, picFilter, statusFilter, sortByDeadlineAsc]);

  const handleActionFieldChange = (
    id: string,
    field: keyof ActionItem,
    value: string
  ) => {
    const next = analysis.actionItems.map((item) =>
      item.id === id
        ? { ...item, [field]: value, updatedAt: new Date().toISOString() }
        : item
    );
    updateAnalysis({ actionItems: next });
  };

  const handleAddActionItem = () => {
    const newItem: ActionItem = {
      id: `${meeting.id}-act-${Date.now()}`,
      meetingId: meeting.id,
      meetingTitle: meeting.metadata.title || 'Rapat Koordinasi',
      task: 'Tugas baru (silakan ubah)',
      pic: 'Perlu konfirmasi',
      division: meeting.metadata.division || 'Lintas Divisi',
      deadline: 'Perlu konfirmasi',
      status: 'Belum dimulai',
      sourceRef: 'Input Manual',
      notes: '',
      updatedAt: new Date().toISOString(),
    };
    updateAnalysis({ actionItems: [...analysis.actionItems, newItem] });
  };

  const confirmDeleteActionItem = () => {
    if (!deleteTaskId) return;
    updateAnalysis({
      actionItems: analysis.actionItems.filter((item) => item.id !== deleteTaskId),
    });
    setDeleteTaskId(null);
  };

  const handleMinuteChange = (field: keyof MinutesSections, value: string) => {
    updateAnalysis({
      minutes: {
        ...analysis.minutes,
        [field]: value,
      },
    });
  };

  const handleClarificationAnswerChange = (id: string, value: string) => {
    const next = analysis.clarifications.map((c) =>
      c.id === id ? { ...c, userAnswer: value } : c
    );
    updateAnalysis({ clarifications: next });
  };

  const handleApplyRestyle = async () => {
    setIsRestyling(true);
    setRestyleError(null);
    try {
      await onRestyleCommunications(meeting, commFormat, commTone);
    } catch (err) {
      setRestyleError(
        err instanceof Error ? err.message : 'Gagal menyesuaikan gaya komunikasi.'
      );
    } finally {
      setIsRestyling(false);
    }
  };

  const tabs: Array<{ id: ResultTabId; label: string; icon: typeof FileText }> = [
    { id: 'summary', label: 'Executive Summary', icon: Sparkles },
    { id: 'minutes', label: 'Smart Minutes', icon: FileText },
    { id: 'action', label: 'Action Plan', icon: ListChecks },
    { id: 'decision', label: 'Decision & Proposal', icon: Scale },
    { id: 'clarification', label: 'AI Clarification', icon: HelpCircle },
    { id: 'communication', label: 'Smart Communication', icon: Mail },
  ];

  return (
    <div className="space-y-5">
      {/* Verification Warning & Save / Export Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-1">
            <div className="flex items-start sm:items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400">
              <Info className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
              <span>Draf hasil pengolahan AI — memerlukan verifikasi manusia sebelum didistribusikan.</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#10213B] dark:text-white">
              {meeting.metadata.title || 'Hasil Analisis Rapat'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isCloudSynced
                ? 'Data tersinkronisasi aman ke akun Cloud Firebase Anda setelah tombol Simpan ditekan.'
                : 'Data disimpan secara lokal pada perangkat ini setelah tombol Simpan ditekan.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleSaveClick}
              disabled={isSaving}
              className="min-h-[44px] w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#16A34A] hover:bg-emerald-700 disabled:opacity-60 transition-colors shadow-xs whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              {isSaving
                ? 'Menyimpan...'
                : isSavedInHistory
                ? 'Perbarui Riwayat'
                : 'Simpan Riwayat'}
            </button>
          </div>
        </div>

        {saveFeedback && (
          <div
            role="status"
            className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{saveFeedback}</span>
          </div>
        )}

        {saveError && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 px-4 py-2.5 text-xs font-medium text-red-700 dark:text-red-300 flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Export Buttons Row */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 sm:space-y-0 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
          <span className="block sm:inline text-xs font-semibold text-slate-500 dark:text-slate-400 sm:mr-1">
            Salin & Unduh:
          </span>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleCopy('exec', buildExecutiveSummaryPlainText(meeting))
              }
              className="min-h-[40px] sm:min-h-0 col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              {copiedKey === 'exec' ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
              Copy Executive Summary
            </button>
            <button
              type="button"
              onClick={() => handleCopy('minutes', buildMinutesPlainText(meeting))}
              className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              {copiedKey === 'minutes' ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
              Copy Notulen
            </button>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  'email',
                  `Subjek: ${analysis.communications.atasan.subject}\n\n${analysis.communications.atasan.body}`
                )
              }
              className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              {copiedKey === 'email' ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
              Copy Email
            </button>
            <button
              type="button"
              onClick={() => exportAsPdf(meeting)}
              className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#10213B] text-white hover:bg-[#1B3358] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="sm:hidden">PDF</span>
              <span className="hidden sm:inline">Download PDF</span>
            </button>
            <button
              type="button"
              onClick={() => exportAsDocx(meeting)}
              className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0077B6] text-white hover:bg-[#005F94] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="sm:hidden">Word (.docx)</span>
              <span className="hidden sm:inline">Download Word (.docx)</span>
            </button>
            <button
              type="button"
              onClick={() => exportAsExcel(meeting)}
              className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="sm:hidden">Excel (.xlsx)</span>
              <span className="hidden sm:inline">Download Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => exportAsTxt(meeting)}
              className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="sm:hidden">TXT</span>
              <span className="hidden sm:inline">Download TXT</span>
            </button>
          </div>
        </div>
      </div>

      {/* 6 Interactive Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Hasil Analisis Rapat"
        className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 overflow-x-auto no-scrollbar snap-x"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] sm:min-h-0 snap-start inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isSelected
                  ? 'bg-[#10213B] text-white dark:bg-[#0077B6]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.id === 'clarification' && analysis.clarifications.length > 0 && (
                <span className="font-mono text-[11px] tabular-nums opacity-85">
                  ({analysis.clarifications.length})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: EXECUTIVE SUMMARY */}
      {activeTab === 'summary' && (
        <div role="tabpanel" className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Jumlah Keputusan
              </p>
              <p className="text-2xl font-bold text-[#16A34A] dark:text-emerald-400 font-mono tabular-nums mt-1">
                {counts.decisionCount}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Jumlah Usulan
              </p>
              <p className="text-2xl font-bold text-[#F59E0B] dark:text-amber-400 font-mono tabular-nums mt-1">
                {counts.proposalCount}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Jumlah Tindak Lanjut
              </p>
              <p className="text-2xl font-bold text-[#0077B6] dark:text-[#00B4D8] font-mono tabular-nums mt-1">
                {counts.actionCount}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Perlu Dikonfirmasi
              </p>
              <p className="text-2xl font-bold text-[#10213B] dark:text-white font-mono tabular-nums mt-1">
                {counts.confirmationCount}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-6 space-y-5">
            <div>
              <label
                htmlFor="exec-summary-input"
                className="block text-sm font-semibold text-[#10213B] dark:text-white mb-1.5"
              >
                Ringkasan Rapat (Maksimal 80 Kata · Dapat Diedit)
              </label>
              <textarea
                id="exec-summary-input"
                rows={4}
                value={analysis.executiveSummary}
                onChange={(e) => updateAnalysis({ executiveSummary: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-4 py-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
              />
            </div>

            <div>
              <label
                htmlFor="exec-objective-input"
                className="block text-sm font-semibold text-[#10213B] dark:text-white mb-1.5"
              >
                Tujuan Rapat
              </label>
              <input
                id="exec-objective-input"
                type="text"
                value={analysis.meetingObjective}
                onChange={(e) => updateAnalysis({ meetingObjective: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
              />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#10213B] dark:text-white mb-2">
                Poin Pembahasan Utama
              </h3>
              <div className="space-y-2">
                {analysis.keyDiscussionPoints.map((point, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400 w-5 shrink-0 tabular-nums">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={point}
                      onChange={(e) => {
                        const copy = [...analysis.keyDiscussionPoints];
                        copy[idx] = e.target.value;
                        updateAnalysis({ keyDiscussionPoints: copy });
                      }}
                      className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SMART MINUTES OF MEETING */}
      {activeTab === 'minutes' && (
        <div role="tabpanel" className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-semibold text-[#10213B] dark:text-white">
                Draf Notulen Formal (Dapat Diedit Langsung)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Seluruh revisi Anda akan langsung terbawa ke hasil salin dan file export PDF / Word / TXT.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {(
              [
                ['identitasRapat', 'A. Identitas Rapat'],
                ['agendaRapat', 'B. Agenda Rapat'],
                ['daftarPeserta', 'C. Daftar Peserta'],
                ['pokokPembahasan', 'D. Pokok Pembahasan'],
                ['permasalahan', 'E. Permasalahan'],
                ['keputusanRapat', 'F. Keputusan Rapat'],
                ['usulanMenunggu', 'G. Usulan yang Menunggu Persetujuan'],
                ['tindakLanjut', 'H. Tindak Lanjut'],
                ['penutup', 'I. Penutup'],
              ] as Array<[keyof MinutesSections, string]>
            ).map(([field, label]) => (
              <div key={field}>
                <label
                  htmlFor={`minute-${field}`}
                  className="block text-xs font-semibold text-[#0077B6] dark:text-[#00B4D8] mb-1.5"
                >
                  {label}
                </label>
                <textarea
                  id={`minute-${field}`}
                  rows={field === 'pokokPembahasan' || field === 'tindakLanjut' ? 4 : 2}
                  value={analysis.minutes[field]}
                  onChange={(e) => handleMinuteChange(field, e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ACTION PLAN */}
      {activeTab === 'action' && (
        <div role="tabpanel" className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
              <select
                aria-label="Filter berdasarkan PIC"
                value={picFilter}
                onChange={(e) => setPicFilter(e.target.value)}
                className="min-h-[42px] sm:min-h-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <option value="all">Semua PIC</option>
                {uniquePics.map((pic) => (
                  <option key={pic} value={pic}>
                    PIC: {pic}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter berdasarkan Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[42px] sm:min-h-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <option value="all">Semua Status</option>
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setSortByDeadlineAsc((v) => !v)}
                className={`col-span-2 sm:col-span-1 min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                  sortByDeadlineAsc
                    ? 'bg-[#0077B6]/10 border-[#0077B6] text-[#0077B6] dark:text-[#00B4D8]'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                Urutkan Deadline
              </button>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleAddActionItem}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-[#10213B] dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Tugas
              </button>
              <button
                type="button"
                onClick={handleSaveClick}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#0077B6] text-white hover:bg-[#005F94] transition-colors whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span className="sm:hidden">Simpan Tugas</span>
                <span className="hidden sm:inline">Simpan ke Action Tracker</span>
              </button>
            </div>
          </div>

          {/* Mobile Editable Action Plan Cards */}
          <div className="md:hidden space-y-3">
            {filteredActionItems.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-xl">
                Tidak ada tugas tindak lanjut yang cocok dengan filter saat ini.
              </div>
            ) : (
              filteredActionItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      Tugas #{idx + 1} · Sumber: {item.sourceRef}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeleteTaskId(item.id)}
                      aria-label={`Hapus tugas ${item.task}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center -mr-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Tindak Lanjut
                    </label>
                    <textarea
                      rows={2}
                      aria-label={`Tindak lanjut ${idx + 1}`}
                      value={item.task}
                      onChange={(e) =>
                        handleActionFieldChange(item.id, 'task', e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111E33] px-3 py-2 text-sm font-medium text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                    />
                    {item.isUserClarified && (
                      <span className="inline-block mt-1 text-[11px] font-medium text-[#0077B6] dark:text-[#00B4D8]">
                        Hasil klarifikasi pengguna
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        PIC
                      </label>
                      <input
                        type="text"
                        aria-label={`PIC tugas ${idx + 1}`}
                        value={item.pic}
                        onChange={(e) =>
                          handleActionFieldChange(item.id, 'pic', e.target.value)
                        }
                        className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111E33] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Divisi
                      </label>
                      <select
                        aria-label={`Divisi tugas ${idx + 1}`}
                        value={item.division}
                        onChange={(e) =>
                          handleActionFieldChange(item.id, 'division', e.target.value)
                        }
                        className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111E33] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
                      >
                        {!DIVISIONS.includes(item.division as (typeof DIVISIONS)[number]) && (
                          <option value={item.division}>{item.division}</option>
                        )}
                        {DIVISIONS.map((div) => (
                          <option key={div} value={div}>
                            {div}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Deadline
                      </label>
                      <input
                        type="text"
                        aria-label={`Deadline tugas ${idx + 1}`}
                        value={item.deadline}
                        onChange={(e) =>
                          handleActionFieldChange(item.id, 'deadline', e.target.value)
                        }
                        className="w-full min-h-[40px] font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111E33] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Status
                      </label>
                      <select
                        aria-label={`Status tugas ${idx + 1}`}
                        value={item.status}
                        onChange={(e) =>
                          handleActionFieldChange(
                            item.id,
                            'status',
                            e.target.value as TaskStatus
                          )
                        }
                        className={`w-full min-h-[40px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${getStatusBadgeClasses(
                          item.status
                        )}`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Catatan
                    </label>
                    <textarea
                      rows={2}
                      aria-label={`Catatan tugas ${idx + 1}`}
                      value={item.notes}
                      placeholder="-"
                      onChange={(e) =>
                        handleActionFieldChange(item.id, 'notes', e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111E33] px-3 py-2 text-xs text-slate-600 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Action Plan Table */}
          <div className="hidden md:block overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left border-collapse min-w-[1220px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-3 w-12">No</th>
                  <th className="py-3 px-3 min-w-[240px]">Tindak Lanjut</th>
                  <th className="py-3 px-3 min-w-[160px]">PIC</th>
                  <th className="py-3 px-3 min-w-[165px]">Divisi</th>
                  <th className="py-3 px-3 min-w-[170px]">Deadline</th>
                  <th className="py-3 px-3 min-w-[175px]">Status</th>
                  <th className="py-3 px-3 min-w-[80px]">Sumber</th>
                  <th className="py-3 px-3 min-w-[200px]">Catatan</th>
                  <th className="py-3 px-3 w-14 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filteredActionItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      Tidak ada tugas tindak lanjut yang cocok dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  filteredActionItems.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 align-top">
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-2">
                        <textarea
                          rows={2}
                          aria-label={`Tindak lanjut ${idx + 1}`}
                          value={item.task}
                          onChange={(e) =>
                            handleActionFieldChange(item.id, 'task', e.target.value)
                          }
                          className="w-full resize-y rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-[#0077B6] bg-transparent px-2 py-1 text-xs font-medium text-[#10213B] dark:text-slate-100 leading-relaxed focus:outline-none"
                        />
                        {item.isUserClarified && (
                          <span className="inline-block mt-1 px-2 text-[11px] font-medium text-[#0077B6] dark:text-[#00B4D8]">
                            Hasil klarifikasi pengguna
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          aria-label={`PIC tugas ${idx + 1}`}
                          value={item.pic}
                          onChange={(e) =>
                            handleActionFieldChange(item.id, 'pic', e.target.value)
                          }
                          className="w-full rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-[#0077B6] bg-transparent px-2 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <select
                          aria-label={`Divisi tugas ${idx + 1}`}
                          value={item.division}
                          onChange={(e) =>
                            handleActionFieldChange(item.id, 'division', e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs text-slate-700 dark:text-slate-200"
                        >
                          {!DIVISIONS.includes(item.division as (typeof DIVISIONS)[number]) && (
                            <option value={item.division}>{item.division}</option>
                          )}
                          {DIVISIONS.map((div) => (
                            <option key={div} value={div}>
                              {div}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          aria-label={`Deadline tugas ${idx + 1}`}
                          value={item.deadline}
                          onChange={(e) =>
                            handleActionFieldChange(item.id, 'deadline', e.target.value)
                          }
                          className="w-full font-mono tabular-nums rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-[#0077B6] bg-transparent px-2 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <select
                          aria-label={`Status tugas ${idx + 1}`}
                          value={item.status}
                          onChange={(e) =>
                            handleActionFieldChange(
                              item.id,
                              'status',
                              e.target.value as TaskStatus
                            )
                          }
                          className={`w-full rounded-lg border px-2 py-1.5 text-xs font-semibold ${getStatusBadgeClasses(
                            item.status
                          )}`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {item.sourceRef}
                      </td>
                      <td className="py-2 px-2">
                        <textarea
                          rows={2}
                          aria-label={`Catatan tugas ${idx + 1}`}
                          value={item.notes}
                          placeholder="-"
                          onChange={(e) =>
                            handleActionFieldChange(item.id, 'notes', e.target.value)
                          }
                          className="w-full resize-y rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-[#0077B6] bg-transparent px-2 py-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed focus:outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => setDeleteTaskId(item.id)}
                          aria-label={`Hapus tugas ${item.task}`}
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
        </div>
      )}

      {/* TAB 4: DECISION & PROPOSAL */}
      {activeTab === 'decision' && (
        <div role="tabpanel" className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Fakta dan Informasi */}
          <section className="rounded-2xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-200/90 dark:border-sky-800/60 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-sky-200/70 dark:border-sky-800/50">
              <div className="flex items-center gap-2">
                <Info className="w-4.5 h-4.5 text-[#0077B6] dark:text-[#00B4D8]" />
                <h3 className="text-sm font-bold text-[#10213B] dark:text-white">
                  Fakta dan Informasi
                </h3>
              </div>
              <span className="font-mono text-xs font-semibold text-[#0077B6] dark:text-[#00B4D8] tabular-nums">
                {analysis.facts.length} poin
              </span>
            </div>

            {analysis.facts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Belum ada fakta yang teridentifikasi.
              </p>
            ) : (
              <div className="space-y-3">
                {analysis.facts.map((item) => {
                  const isOpen = !!openQuoteIds[item.id];
                  const quote =
                    item.sourceQuote ||
                    findSourceQuote(meeting.codedSource, item.sourceRef);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-white dark:bg-[#111E33] border border-sky-200/70 dark:border-slate-800 p-3.5 space-y-2"
                    >
                      <p className="text-sm text-[#10213B] dark:text-slate-100 leading-relaxed">
                        {item.text}
                      </p>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">
                          Sumber: {item.sourceRef}
                          {item.isUserClarified ? ' · Hasil klarifikasi pengguna' : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenQuoteIds((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 font-semibold text-[#0077B6] dark:text-[#00B4D8] hover:underline whitespace-nowrap"
                        >
                          <Quote className="w-3 h-3" />
                          {isOpen ? 'Tutup Sumber' : 'Lihat Sumber'}
                        </button>
                      </div>
                      {isOpen && (
                        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 font-mono bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-lg">
                          “{quote}”
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Card 2: Keputusan yang Disepakati */}
          <section className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/90 dark:border-emerald-800/60 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-emerald-200/70 dark:border-emerald-800/50">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4.5 h-4.5 text-[#16A34A] dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-[#10213B] dark:text-white">
                  Keputusan yang Disepakati
                </h3>
              </div>
              <span className="font-mono text-xs font-semibold text-[#16A34A] dark:text-emerald-400 tabular-nums">
                {analysis.decisions.length} poin
              </span>
            </div>

            {analysis.decisions.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Belum terdapat keputusan final yang disepakati secara eksplisit dalam catatan rapat.
              </p>
            ) : (
              <div className="space-y-3">
                {analysis.decisions.map((item) => {
                  const isOpen = !!openQuoteIds[item.id];
                  const quote =
                    item.sourceQuote ||
                    findSourceQuote(meeting.codedSource, item.sourceRef);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-white dark:bg-[#111E33] border border-emerald-200/70 dark:border-slate-800 p-3.5 space-y-2"
                    >
                      <p className="text-sm text-[#10213B] dark:text-slate-100 leading-relaxed">
                        {item.text}
                      </p>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">
                          Sumber: {item.sourceRef}
                          {item.isUserClarified ? ' · Hasil klarifikasi pengguna' : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenQuoteIds((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 font-semibold text-[#16A34A] dark:text-emerald-400 hover:underline whitespace-nowrap"
                        >
                          <Quote className="w-3 h-3" />
                          {isOpen ? 'Tutup Sumber' : 'Lihat Sumber'}
                        </button>
                      </div>
                      {isOpen && (
                        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 font-mono bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-lg">
                          “{quote}”
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Card 3: Usulan Menunggu Persetujuan */}
          <section className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/90 dark:border-amber-800/60 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-amber-200/70 dark:border-amber-800/50">
              <div className="flex items-center gap-2">
                <Clock className="w-4.5 h-4.5 text-[#F59E0B] dark:text-amber-400" />
                <h3 className="text-sm font-bold text-[#10213B] dark:text-white">
                  Usulan Menunggu Persetujuan
                </h3>
              </div>
              <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                {analysis.proposals.length} poin
              </span>
            </div>

            {analysis.proposals.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Tidak ada usulan terbuka yang menunggu persetujuan.
              </p>
            ) : (
              <div className="space-y-3">
                {analysis.proposals.map((item) => {
                  const isOpen = !!openQuoteIds[item.id];
                  const quote =
                    item.sourceQuote ||
                    findSourceQuote(meeting.codedSource, item.sourceRef);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-white dark:bg-[#111E33] border border-amber-200/70 dark:border-slate-800 p-3.5 space-y-2"
                    >
                      <p className="text-sm text-[#10213B] dark:text-slate-100 leading-relaxed">
                        {item.text}
                      </p>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">
                          Sumber: {item.sourceRef}
                          {item.isUserClarified ? ' · Hasil klarifikasi pengguna' : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenQuoteIds((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
                        >
                          <Quote className="w-3 h-3" />
                          {isOpen ? 'Tutup Sumber' : 'Lihat Sumber'}
                        </button>
                      </div>
                      {isOpen && (
                        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 font-mono bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-lg">
                          “{quote}”
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: AI CLARIFICATION */}
      {activeTab === 'clarification' && (
        <div role="tabpanel" className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-semibold text-[#10213B] dark:text-white">
                Klarifikasi Informasi Belum Lengkap
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Isi jawaban klarifikasi di bawah ini, lalu tekan tombol perbarui agar GRACIA memasukkan informasi Anda sebagai sumber tambahan resmi.
              </p>
            </div>
            <button
              type="button"
              disabled={isUpdatingAnalysis || analysis.clarifications.length === 0}
              onClick={() => onReanalyzeWithClarifications(meeting)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isUpdatingAnalysis ? 'animate-spin' : ''}`} />
              {isUpdatingAnalysis ? 'Memperbarui...' : 'Perbarui Hasil Analisis'}
            </button>
          </div>

          {updateError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{updateError}</span>
            </div>
          )}

          {analysis.clarifications.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Tidak ditemukan informasi ambigu atau komponen wajib yang belum lengkap.
            </div>
          ) : (
            <div className="space-y-4">
              {analysis.clarifications.map((c, idx) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      {idx + 1}. {c.issueType}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      Referensi: {c.contextRef}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#10213B] dark:text-slate-100">
                    {c.question}
                  </p>
                  <input
                    type="text"
                    aria-label={`Jawaban klarifikasi ${idx + 1}`}
                    value={c.userAnswer}
                    onChange={(e) => handleClarificationAnswerChange(c.id, e.target.value)}
                    placeholder="Tulis klarifikasi (mis. nama PIC, tanggal deadline pasti, atau keputusan pimpinan)..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111E33] px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: SMART COMMUNICATION */}
      {activeTab === 'communication' && (
        <div role="tabpanel" className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label
                  htmlFor="comm-format"
                  className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1"
                >
                  Format Komunikasi
                </label>
                <select
                  id="comm-format"
                  value={commFormat}
                  onChange={(e) => setCommFormat(e.target.value as CommunicationFormat)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-[#10213B] dark:text-slate-100"
                >
                  <option value="Email formal">Email formal</option>
                  <option value="Pesan WhatsApp">Pesan WhatsApp</option>
                  <option value="Memo internal">Memo internal</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="comm-tone"
                  className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1"
                >
                  Gaya Bahasa
                </label>
                <select
                  id="comm-tone"
                  value={commTone}
                  onChange={(e) => setCommTone(e.target.value as CommunicationTone)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-[#10213B] dark:text-slate-100"
                >
                  <option value="Formal">Formal</option>
                  <option value="Profesional">Profesional</option>
                  <option value="Semi formal">Semi formal</option>
                  <option value="Ringkas">Ringkas</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Pesan tidak dikirim otomatis — salin untuk ditinjau terlebih dahulu.
              </span>
              <button
                type="button"
                disabled={isRestyling}
                onClick={handleApplyRestyle}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${isRestyling ? 'animate-spin' : ''}`} />
                {isRestyling ? 'Menyesuaikan...' : 'Terapkan Format & Gaya'}
              </button>
            </div>
          </div>

          {restyleError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300"
            >
              {restyleError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {(
              [
                {
                  key: 'atasan',
                  title: 'A. Komunikasi kepada Atasan',
                  subtitle: 'Ringkas, strategis, fokus hasil, risiko & keputusan yang dibutuhkan.',
                  data: analysis.communications.atasan,
                },
                {
                  key: 'rekanKerja',
                  title: 'B. Komunikasi kepada Rekan Kerja',
                  subtitle: 'Kolaboratif, jelas, fokus koordinasi & pembagian tugas.',
                  data: analysis.communications.rekanKerja,
                },
                {
                  key: 'anggotaTim',
                  title: 'C. Komunikasi kepada Anggota Tim',
                  subtitle: 'Instruktif, sopan, spesifik & mudah dipahami.',
                  data: analysis.communications.anggotaTim,
                },
              ] as const
            ).map((card) => {
              const fullText = `Subjek: ${card.data.subject}\n\n${card.data.body}`;
              return (
                <section
                  key={card.key}
                  className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <h3 className="text-sm font-bold text-[#10213B] dark:text-white">
                          {card.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {card.subtitle}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(`comm-${card.key}`, fullText)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-[#10213B] dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                      >
                        {copiedKey === `comm-${card.key}` ? (
                          <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        Salin
                      </button>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Subjek / Perihal
                      </p>
                      <p className="text-sm font-semibold text-[#10213B] dark:text-white mt-0.5">
                        {card.data.subject}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Isi Pesan ({commFormat} · {commTone})
                      </p>
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 p-3.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                        {card.data.body}
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteTaskId !== null}
        title="Hapus Tindak Lanjut"
        description="Apakah Anda yakin ingin menghapus tugas tindak lanjut ini dari draf Action Plan?"
        confirmLabel="Ya, Hapus Tugas"
        onConfirm={confirmDeleteActionItem}
        onCancel={() => setDeleteTaskId(null)}
      />
    </div>
  );
}
