export type NavPage =
  | 'dashboard'
  | 'create'
  | 'history'
  | 'tracker'
  | 'guide'
  | 'settings';

export type TaskStatus =
  | 'Belum dimulai'
  | 'Dalam proses'
  | 'Selesai'
  | 'Perlu konfirmasi';

export type CommunicationFormat =
  | 'Email formal'
  | 'Pesan WhatsApp'
  | 'Memo internal';

export type CommunicationTone =
  | 'Formal'
  | 'Profesional'
  | 'Semi formal'
  | 'Ringkas';

export const DIVISIONS = [
  'SDM',
  'Keuangan',
  'Logistik',
  'CSR',
  'Humas',
  'K3',
  'Lingkungan',
  'Pemeliharaan',
  'Kimia',
  'Sistem Informasi',
  'Manajemen',
  'Lintas Divisi',
] as const;

export interface MeetingMetadata {
  title: string;
  date: string;
  time: string;
  location: string;
  division: string;
  leader: string;
  notetaker: string;
  participants: string;
  agenda: string;
}

export interface ActionItem {
  id: string;
  meetingId: string;
  meetingTitle: string;
  task: string;
  pic: string;
  division: string;
  deadline: string;
  status: TaskStatus;
  sourceRef: string;
  notes: string;
  isUserClarified?: boolean;
  updatedAt: string;
}

export interface DecisionProposalItem {
  id: string;
  category: 'fakta' | 'keputusan' | 'usulan';
  text: string;
  sourceRef: string;
  sourceQuote: string;
  isUserClarified?: boolean;
}

export interface ClarificationItem {
  id: string;
  issueType:
    | 'PIC belum ditentukan'
    | 'Deadline belum tersedia'
    | 'Keputusan belum final'
    | 'Data tidak konsisten'
    | 'Informasi ambigu';
  question: string;
  contextRef: string;
  userAnswer: string;
}

export interface MinutesSections {
  identitasRapat: string;
  agendaRapat: string;
  daftarPeserta: string;
  pokokPembahasan: string;
  permasalahan: string;
  keputusanRapat: string;
  usulanMenunggu: string;
  tindakLanjut: string;
  penutup: string;
}

export interface SmartCommunicationItem {
  subject: string;
  body: string;
}

export interface SmartCommunicationSet {
  atasan: SmartCommunicationItem;
  rekanKerja: SmartCommunicationItem;
  anggotaTim: SmartCommunicationItem;
}

export interface MeetingAnalysisResult {
  executiveSummary: string;
  meetingObjective: string;
  keyDiscussionPoints: string[];
  minutes: MinutesSections;
  actionItems: ActionItem[];
  facts: DecisionProposalItem[];
  decisions: DecisionProposalItem[];
  proposals: DecisionProposalItem[];
  clarifications: ClarificationItem[];
  communications: SmartCommunicationSet;
}

export interface SavedMeeting {
  id: string;
  metadata: MeetingMetadata;
  rawSource: string;
  codedSource: string;
  analysis: MeetingAnalysisResult;
  createdAt: string;
  updatedAt: string;
  isSimulation?: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  defaultDivision: string;
  defaultLocation: string;
  defaultCommFormat: CommunicationFormat;
  defaultCommTone: CommunicationTone;
}
