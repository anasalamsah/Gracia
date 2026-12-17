import { useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  FileText,
  Upload,
  PlayCircle,
  Eraser,
  Sparkles,
  AlertCircle,
  RefreshCw,
  ShieldAlert,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type {
  AppSettings,
  CommunicationFormat,
  CommunicationTone,
  MeetingMetadata,
  SavedMeeting,
} from '../types/gracia';
import { DIVISIONS } from '../types/gracia';
import { SIMULATION_CASES } from '../data/simulations';
import { countWordsAndChars, preprocessSourceNotes } from '../utils/meetingLogic';
import { useFirebaseAuth } from '../contexts/FirebaseContext';
import { AnalysisResultTabs } from './AnalysisResultTabs';

interface CreateMinutesViewProps {
  settings: AppSettings;
  initialMeeting?: SavedMeeting | null;
  initialMode?: 'blank' | 'simulation';
  isSavedInHistory: (id: string) => boolean;
  isCloudSynced?: boolean;
  onSaveMeeting: (meeting: SavedMeeting) => Promise<{ isUpdate: boolean }> | { isUpdate: boolean };
}

type InputMethod = 'paste' | 'upload' | 'simulation';
type WizardStep = 1 | 2 | 3;

export function CreateMinutesView({
  settings,
  initialMeeting = null,
  initialMode = 'blank',
  isSavedInHistory,
  isCloudSynced = false,
  onSaveMeeting,
}: CreateMinutesViewProps) {
  const { getIdToken } = useFirebaseAuth();
  const [step, setStep] = useState<WizardStep>(initialMeeting ? 3 : 1);
  const [inputMethod, setInputMethod] = useState<InputMethod>(
    initialMode === 'simulation' ? 'simulation' : 'paste'
  );

  const [metadata, setMetadata] = useState<MeetingMetadata>(
    initialMeeting?.metadata ?? {
      title: '',
      date: '',
      time: '',
      location: settings.defaultLocation || 'PLN Indonesia Power UBP Grati',
      division: settings.defaultDivision || 'Lintas Divisi',
      leader: '',
      notetaker: '',
      participants: '',
      agenda: '',
    }
  );

  const [rawNotes, setRawNotes] = useState<string>(initialMeeting?.rawSource ?? '');
  const [selectedSimId, setSelectedSimId] = useState<string>(SIMULATION_CASES[0].id);
  const [isSimulationActive, setIsSimulationActive] = useState<boolean>(
    initialMeeting?.isSimulation ?? false
  );

  // Upload states
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isExtractingFile, setIsExtractingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  // Validation & API states
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isUpdatingClarification, setIsUpdatingClarification] = useState(false);
  const [clarificationError, setClarificationError] = useState<string | null>(null);

  const [activeMeeting, setActiveMeeting] = useState<SavedMeeting | null>(initialMeeting);
  const [showMetaMobile, setShowMetaMobile] = useState<boolean>(false);

  const { words, chars } = countWordsAndChars(rawNotes);

  const handleLoadSimulation = (simId: string) => {
    const found = SIMULATION_CASES.find((s) => s.id === simId);
    if (!found) return;
    setSelectedSimId(simId);
    setMetadata({ ...found.metadata });
    setRawNotes(found.notes);
    setIsSimulationActive(true);
    setValidationError(null);
    setFileError(null);
    setUploadedFileName(null);
  };

  const handleClear = () => {
    setMetadata({
      title: '',
      date: '',
      time: '',
      location: settings.defaultLocation || 'PLN Indonesia Power UBP Grati',
      division: settings.defaultDivision || 'Lintas Divisi',
      leader: '',
      notetaker: '',
      participants: '',
      agenda: '',
    });
    setRawNotes('');
    setIsSimulationActive(false);
    setUploadedFileName(null);
    setFileError(null);
    setValidationError(null);
    setApiError(null);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileError(null);
    setValidationError(null);
    setIsExtractingFile(true);
    setUploadedFileName(file.name);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      const base64Data = btoa(binary);

      const token = await getIdToken();
      const res = await fetch('/api/extract-document', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          fileName: file.name,
          base64Data,
        }),
      });

      const data = await readGraciaResponse(res);
      if (!res.ok) {
        setFileError(data.error || 'Dokumen gagal dibaca.');
        setRawNotes('');
        return;
      }

      setRawNotes(data.text || '');
      setIsSimulationActive(false);
      if (!metadata.title) {
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        setMetadata((prev) => ({ ...prev, title: cleanTitle }));
      }
    } catch {
      setFileError('Terjadi kesalahan jaringan saat membaca dokumen. Silakan coba lagi.');
    } finally {
      setIsExtractingFile(false);
      e.target.value = '';
    }
  };

  const runAnalysis = async () => {
    // TEST 1: Empty input check — never call API when empty
    if (!rawNotes.trim()) {
      setValidationError(
        'Catatan rapat masih kosong. Silakan tempel catatan rapat, unggah dokumen PDF/DOCX/TXT, atau muat Data Simulasi terlebih dahulu.'
      );
      return;
    }

    setValidationError(null);
    setApiError(null);
    setStep(2);
    setIsAnalyzing(true);

    const { codedText } = preprocessSourceNotes(rawNotes);
    const meetingId = activeMeeting?.id || `mtg-${Date.now()}`;

    try {
      const token = await getIdToken();
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          meetingId,
          metadata,
          codedSource: codedText,
        }),
      });

      const data = await readGraciaResponse(response);
      if (!response.ok || !data.analysis) {
        throw new Error(
          data.error ||
            'Gagal memproses analisis rapat. Input Anda tetap tersimpan—silakan tekan Coba Lagi.'
        );
      }

      const nowIso = new Date().toISOString();
      const resultMeeting: SavedMeeting = {
        id: meetingId,
        metadata: {
          ...metadata,
          title: metadata.title.trim() || 'Rapat Koordinasi Tanpa Judul',
        },
        rawSource: rawNotes,
        codedSource: codedText,
        analysis: data.analysis,
        createdAt: activeMeeting?.createdAt || nowIso,
        updatedAt: nowIso,
        isSimulation: isSimulationActive,
      };

      setActiveMeeting(resultMeeting);
      setStep(3);
    } catch (err) {
      // TEST 6: Keep user input & provide Retry button without generating fake analysis
      setApiError(
        err instanceof Error
          ? err.message
          : 'Koneksi ke layanan AI gagal. Silakan tekan Coba Lagi.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReanalyzeWithClarifications = async (currentMeeting: SavedMeeting) => {
    setIsUpdatingClarification(true);
    setClarificationError(null);
    try {
      const token = await getIdToken();
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          meetingId: currentMeeting.id,
          metadata: currentMeeting.metadata,
          codedSource: currentMeeting.codedSource,
          clarificationAnswers: currentMeeting.analysis.clarifications,
        }),
      });
      const data = await readGraciaResponse(response);
      if (!response.ok || !data.analysis) {
        throw new Error(data.error || 'Gagal memperbarui hasil analisis.');
      }

      setActiveMeeting({
        ...currentMeeting,
        updatedAt: new Date().toISOString(),
        analysis: data.analysis,
      });
    } catch (err) {
      setClarificationError(
        err instanceof Error
          ? err.message
          : 'Gagal memperbarui hasil analisis dari klarifikasi.'
      );
    } finally {
      setIsUpdatingClarification(false);
    }
  };

  const handleRestyleCommunications = async (
    currentMeeting: SavedMeeting,
    format: CommunicationFormat,
    tone: CommunicationTone
  ) => {
    const token = await getIdToken();
    const response = await fetch('/api/restyle-communication', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        metadata: currentMeeting.metadata,
        executiveSummary: currentMeeting.analysis.executiveSummary,
        decisions: currentMeeting.analysis.decisions,
        proposals: currentMeeting.analysis.proposals,
        actionItems: currentMeeting.analysis.actionItems,
        format,
        tone,
      }),
    });
    const data = await readGraciaResponse(response);
    if (!response.ok || !data.communications) {
      throw new Error(data.error || 'Gagal menyesuaikan gaya komunikasi.');
    }

    setActiveMeeting({
      ...currentMeeting,
      updatedAt: new Date().toISOString(),
      analysis: {
        ...currentMeeting.analysis,
        communications: data.communications,
      },
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 3-Step Indicator */}
      <div className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-3 sm:px-6 sm:py-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-6">
            {[
              { num: 1 as WizardStep, shortLabel: '01. Data', label: '01. Masukkan Data' },
              { num: 2 as WizardStep, shortLabel: '02. AI', label: '02. Analisis AI' },
              { num: 3 as WizardStep, shortLabel: '03. Review', label: '03. Review dan Export' },
            ].map((item) => {
              const isCurrent = step === item.num;
              const isCompleted = step > item.num;
              return (
                <button
                  key={item.num}
                  type="button"
                  disabled={item.num === 2 || (item.num === 3 && !activeMeeting)}
                  onClick={() => {
                    if (item.num === 1) setStep(1);
                    if (item.num === 3 && activeMeeting) setStep(3);
                  }}
                  className={`min-h-[40px] flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap rounded-xl px-1.5 sm:px-0 ${
                    isCurrent
                      ? 'text-[#0077B6] dark:text-[#00B4D8] bg-[#0077B6]/8 sm:bg-transparent'
                      : isCompleted
                      ? 'text-[#16A34A] dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <span
                    className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-mono tabular-nums shrink-0 ${
                      isCurrent
                        ? 'bg-[#0077B6] text-white'
                        : isCompleted
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : item.num}
                  </span>
                  <span className="sm:hidden truncate">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </div>

          {step === 3 && (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-[#0077B6] dark:text-[#00B4D8] hover:underline whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Ubah Catatan Sumber
            </button>
          )}
        </div>
      </div>

      {/* STEP 1: INPUT DATA */}
      {step === 1 && (
        <div className="space-y-4 sm:space-y-6">
          {/* Tahap 1 — Informasi Rapat */}
          <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#10213B] dark:text-white">
                  Tahap 1 — Informasi Rapat
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Semua kolom informasi rapat bersifat opsional kecuali isi catatan rapat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMetaMobile((v) => !v)}
                aria-expanded={showMetaMobile}
                className="sm:hidden min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[#0077B6] dark:text-[#00B4D8] bg-[#0077B6]/10 dark:bg-[#00B4D8]/15 inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                {showMetaMobile ? (
                  <>
                    Tutup
                    <ChevronUp className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    Isi Detail
                    <ChevronDown className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            <div className={`${showMetaMobile ? 'grid' : 'hidden sm:grid'} grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4`}>
              <div className="sm:col-span-2 lg:col-span-1">
                <label htmlFor="mtg-title" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Judul Rapat
                </label>
                <input
                  id="mtg-title"
                  type="text"
                  value={metadata.title}
                  onChange={(e) => setMetadata({ ...metadata, title: e.target.value })}
                  placeholder="Contoh: Rapat Koordinasi Bulanan"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                />
              </div>

              <div>
                <label htmlFor="mtg-date" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Tanggal Rapat
                </label>
                <input
                  id="mtg-date"
                  type="date"
                  value={metadata.date}
                  onChange={(e) => setMetadata({ ...metadata, date: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                />
              </div>

              <div>
                <label htmlFor="mtg-time" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Waktu Rapat
                </label>
                <input
                  id="mtg-time"
                  type="text"
                  value={metadata.time}
                  onChange={(e) => setMetadata({ ...metadata, time: e.target.value })}
                  placeholder="Contoh: 09:00 - 11:00 WIB"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                />
              </div>

              <div>
                <label htmlFor="mtg-location" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Lokasi Rapat
                </label>
                <input
                  id="mtg-location"
                  type="text"
                  value={metadata.location}
                  onChange={(e) => setMetadata({ ...metadata, location: e.target.value })}
                  placeholder="Contoh: Ruang Rapat UBP Grati"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                />
              </div>

              <div>
                <label htmlFor="mtg-division" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Divisi
                </label>
                <select
                  id="mtg-division"
                  value={metadata.division}
                  onChange={(e) => setMetadata({ ...metadata, division: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                >
                  {DIVISIONS.map((div) => (
                    <option key={div} value={div}>
                      {div}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="mtg-leader" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Pemimpin Rapat
                </label>
                <input
                  id="mtg-leader"
                  type="text"
                  value={metadata.leader}
                  onChange={(e) => setMetadata({ ...metadata, leader: e.target.value })}
                  placeholder="Nama pemimpin rapat"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                />
              </div>

              <div>
                <label htmlFor="mtg-notetaker" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Notulis
                </label>
                <input
                  id="mtg-notetaker"
                  type="text"
                  value={metadata.notetaker}
                  onChange={(e) => setMetadata({ ...metadata, notetaker: e.target.value })}
                  placeholder="Nama pencatat notulen"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                />
              </div>

              <div>
                <label htmlFor="mtg-participants" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Daftar Peserta
                </label>
                <input
                  id="mtg-participants"
                  type="text"
                  value={metadata.participants}
                  onChange={(e) => setMetadata({ ...metadata, participants: e.target.value })}
                  placeholder="Contoh: Rani, Bima, Tim K3"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                />
              </div>

              <div>
                <label htmlFor="mtg-agenda" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Agenda Rapat
                </label>
                <input
                  id="mtg-agenda"
                  type="text"
                  value={metadata.agenda}
                  onChange={(e) => setMetadata({ ...metadata, agenda: e.target.value })}
                  placeholder="Topik utama pembahasan"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 text-base sm:text-sm text-[#10213B] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                />
              </div>
            </div>
          </section>

          {/* Tahap 2 — Sumber Data */}
          <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#10213B] dark:text-white">
                  Tahap 2 — Sumber Data Catatan Rapat
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pilih metode pemasukan catatan rapat: tempel teks, unggah dokumen, atau data simulasi.
                </p>
              </div>

              <div className="grid grid-cols-3 sm:inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 w-full sm:w-auto">
                {(
                  [
                    { id: 'paste' as InputMethod, short: 'Teks', label: 'Paste Text', icon: FileText },
                    { id: 'upload' as InputMethod, short: 'Unggah', label: 'Upload Document', icon: Upload },
                    { id: 'simulation' as InputMethod, short: 'Simulasi', label: 'Data Simulasi', icon: PlayCircle },
                  ]
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = inputMethod === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setInputMethod(tab.id)}
                      className={`min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-[#10213B] text-[#10213B] dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-[#10213B] dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="sm:hidden">{tab.short}</span>
                      <span className="hidden sm:inline">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Method B: Upload Document */}
            {inputMethod === 'upload' && (
              <div className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-6 text-center space-y-3">
                <Upload className="w-8 h-8 mx-auto text-[#0077B6] dark:text-[#00B4D8]" />
                <div>
                  <label
                    htmlFor="document-upload-input"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] cursor-pointer transition-colors"
                  >
                    {isExtractingFile ? 'Mengekstrak Dokumen...' : 'Pilih File PDF, DOCX, atau TXT'}
                  </label>
                  <input
                    id="document-upload-input"
                    type="file"
                    accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    Teks akan diekstrak secara nyata dan ditampilkan di area pratinjau sebelum dianalisis.
                  </p>
                  {uploadedFileName && !fileError && !isExtractingFile && (
                    <p className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400 mt-1">
                      File dimuat: {uploadedFileName}
                    </p>
                  )}
                </div>

                {fileError && (
                  <div
                    role="alert"
                    className="max-w-xl mx-auto rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300 text-left flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{fileError}</span>
                  </div>
                )}
              </div>
            )}

            {/* Method C: Simulation Cases */}
            {inputMethod === 'simulation' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Pilih salah satu contoh kasus fiktif pelatihan IHT AI PLN IP UBP Grati:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {SIMULATION_CASES.map((sim) => {
                    const selected = selectedSimId === sim.id && isSimulationActive;
                    return (
                      <button
                        key={sim.id}
                        type="button"
                        onClick={() => handleLoadSimulation(sim.id)}
                        className={`text-left rounded-xl p-4 border transition-colors space-y-1.5 ${
                          selected
                            ? 'bg-[#0077B6]/10 border-[#0077B6] dark:bg-[#00B4D8]/15 dark:border-[#00B4D8]'
                            : 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-[#0077B6]/60'
                        }`}
                      >
                        <p className="text-xs font-bold text-[#10213B] dark:text-white">
                          {sim.label}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {sim.shortDesc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Shared Textarea & Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="raw-notes-textarea"
                  className="text-xs font-semibold text-[#10213B] dark:text-white"
                >
                  {inputMethod === 'upload'
                    ? 'Pratinjau Teks Hasil Ekstraksi (Dapat Disunting)'
                    : 'Catatan / Transkrip Rapat Mentah'}
                </label>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {words} kata · {chars} karakter
                </span>
              </div>

              <textarea
                id="raw-notes-textarea"
                rows={8}
                value={rawNotes}
                onChange={(e) => {
                  setRawNotes(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Tempel catatan rapat mentah, poin diskusi, atau transkrip percakapan kerja di sini..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 sm:px-4 py-3 text-base sm:text-sm text-[#10213B] dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
              />
            </div>

            {validationError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-3 text-xs sm:text-sm font-medium text-red-700 dark:text-red-300 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Privacy Notice */}
            <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 px-3.5 sm:px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
              <span>
                Gunakan data simulasi atau data yang telah diizinkan perusahaan. Hindari memasukkan informasi rahasia dan data pribadi sensitif.
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3 pt-1">
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleClear}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  <Eraser className="w-4 h-4" />
                  Bersihkan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputMethod('simulation');
                    handleLoadSimulation(SIMULATION_CASES[0].id);
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-[#10213B] dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <PlayCircle className="w-4 h-4 text-[#0077B6] dark:text-[#00B4D8]" />
                  Muat Contoh
                </button>
              </div>

              <button
                type="button"
                onClick={runAnalysis}
                disabled={isExtractingFile}
                className="min-h-[48px] sm:min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] disabled:opacity-50 transition-colors shadow-xs whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                Analisis dengan GRACIA
              </button>
            </div>
          </section>
        </div>
      )}

      {/* STEP 2: AI PROCESSING / ERROR */}
      {step === 2 && (
        <div className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-10 text-center shadow-xs">
          {isAnalyzing ? (
            <div className="max-w-md mx-auto space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#0077B6]/10 dark:bg-[#00B4D8]/15 text-[#0077B6] dark:text-[#00B4D8] flex items-center justify-center mx-auto">
                <Loader2 className="w-7 h-7 animate-spin" />
              </div>
              <h2 className="text-lg font-bold text-[#10213B] dark:text-white">
                GRACIA Sedang Menganalisis Catatan Rapat
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Memetakan fakta, memisahkan keputusan dan usulan, mengidentifikasi PIC, deadline, referensi sumber, serta menyusun notulen dan draf komunikasi...
              </p>
            </div>
          ) : apiError ? (
            <div className="max-w-lg mx-auto space-y-4" role="alert">
              <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-[#10213B] dark:text-white">
                Analisis Tidak Dapat Diselesaikan
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {apiError}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali ke Input
                </button>
                <button
                  type="button"
                  onClick={runAnalysis}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Coba Lagi
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* STEP 3: REVIEW & EXPORT */}
      {step === 3 && activeMeeting && (
        <AnalysisResultTabs
          meeting={activeMeeting}
          defaultFormat={settings.defaultCommFormat}
          defaultTone={settings.defaultCommTone}
          isUpdatingAnalysis={isUpdatingClarification}
          updateError={clarificationError}
          isSavedInHistory={isSavedInHistory(activeMeeting.id)}
          isCloudSynced={isCloudSynced}
          onChangeMeeting={(updated) => setActiveMeeting(updated)}
          onSaveMeeting={onSaveMeeting}
          onReanalyzeWithClarifications={handleReanalyzeWithClarifications}
          onRestyleCommunications={handleRestyleCommunications}
        />
      )}
    </div>
  );
}


async function readGraciaResponse(response: Response) {
  const body = await response.text();
  const status = response.status;
  if (status === 413) throw new Error('Dokumen terlalu besar. Coba gunakan teks yang lebih pendek.');
  if (status === 504) throw new Error('Waktu pemrosesan habis. Coba lagi dengan catatan yang lebih singkat.');
  try {
    const result = JSON.parse(body);
    if (result && typeof result === 'object' && !Array.isArray(result)) return result;
  } catch {
    // The hosting layer may send a text or HTML error instead of API JSON.
  }
  throw new Error(status === 404
    ? 'Layanan GRACIA tidak ditemukan (404). Hubungi pengelola aplikasi.'
    : 'Respons layanan GRACIA tidak dapat dibaca (HTTP ' + status + '). Silakan coba lagi.');
}
