import type {
  ActionItem,
  AppSettings,
  CommunicationFormat,
  CommunicationTone,
  MeetingAnalysisResult,
  SavedMeeting,
  TaskStatus,
} from '../types/gracia';

export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

export const ALLOWED_STATUSES: TaskStatus[] = [
  'Belum dimulai',
  'Dalam proses',
  'Selesai',
  'Perlu konfirmasi',
];

export const ALLOWED_THEMES: Array<'light' | 'dark'> = ['light', 'dark'];

export const ALLOWED_COMM_FORMATS: CommunicationFormat[] = [
  'Email formal',
  'Pesan WhatsApp',
  'Memo internal',
];

export const ALLOWED_COMM_TONES: CommunicationTone[] = [
  'Formal',
  'Profesional',
  'Semi formal',
  'Ringkas',
];

export const BLUEPRINT_LIMITS = {
  idMax: 128,
  displayNameMax: 120,
  photoURLMax: 500,
  emailMax: 254,
  divisionMax: 60,
  locationMax: 200,
  rawSourceMax: 150000,
  codedSourceMax: 160000,
  execSummaryMax: 10000,
  objectiveMax: 3000,
  keyPointsMaxItems: 50,
  keyPointMax: 1000,
  minutesShortMax: 10000,
  minutesLongMax: 20000,
  listMaxItems: 100,
  clarificationsMaxItems: 50,
  commSubjectMax: 1000,
  commBodyMax: 20000,
  meetingTitleMax: 300,
  taskMax: 1000,
  picMax: 200,
  taskDivisionMax: 100,
  deadlineMax: 100,
  sourceRefMax: 100,
  notesMax: 2000,
} as const;

export function clampString(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value : value == null ? '' : String(value);
  const trimmed = str.slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, BLUEPRINT_LIMITS.idMax);
  if (cleaned && ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

export function sanitizeSettingsPayload(
  settings: AppSettings,
  ownerId: string
): Omit<AppSettings, never> & { ownerId: string } {
  const safeOwnerId = sanitizeId(ownerId, 'user');
  const theme = ALLOWED_THEMES.includes(settings.theme) ? settings.theme : 'light';
  const defaultCommFormat = ALLOWED_COMM_FORMATS.includes(settings.defaultCommFormat)
    ? settings.defaultCommFormat
    : 'Email formal';
  const defaultCommTone = ALLOWED_COMM_TONES.includes(settings.defaultCommTone)
    ? settings.defaultCommTone
    : 'Profesional';

  return {
    ownerId: safeOwnerId,
    theme,
    defaultDivision: clampString(settings.defaultDivision, BLUEPRINT_LIMITS.divisionMax, 'Lintas Divisi'),
    defaultLocation: clampString(
      settings.defaultLocation,
      BLUEPRINT_LIMITS.locationMax,
      'PLN Indonesia Power UBP Grati'
    ),
    defaultCommFormat,
    defaultCommTone,
  };
}

export function sanitizeActionItemFields(
  item: ActionItem,
  ownerId: string,
  meetingId: string,
  meetingTitle: string
) {
  const safeTaskId = sanitizeId(item.id, `${meetingId}-act`);
  const safeOwnerId = sanitizeId(ownerId, 'user');
  const safeMeetingId = sanitizeId(meetingId, 'mtg');
  const safeStatus: TaskStatus = ALLOWED_STATUSES.includes(item.status)
    ? item.status
    : 'Perlu konfirmasi';

  return {
    id: safeTaskId,
    ownerId: safeOwnerId,
    meetingId: safeMeetingId,
    meetingTitle: clampString(meetingTitle || item.meetingTitle, BLUEPRINT_LIMITS.meetingTitleMax, 'Rapat Koordinasi'),
    task: clampString(item.task?.trim(), BLUEPRINT_LIMITS.taskMax, 'Tindak lanjut rapat'),
    pic: clampString(item.pic?.trim(), BLUEPRINT_LIMITS.picMax, 'Perlu konfirmasi'),
    division: clampString(item.division, BLUEPRINT_LIMITS.taskDivisionMax, 'Lintas Divisi'),
    deadline: clampString(item.deadline, BLUEPRINT_LIMITS.deadlineMax, 'Perlu konfirmasi'),
    status: safeStatus,
    sourceRef: clampString(item.sourceRef, BLUEPRINT_LIMITS.sourceRefMax, '-'),
    notes: clampString(item.notes, BLUEPRINT_LIMITS.notesMax, ''),
    isUserClarified: Boolean(item.isUserClarified),
  };
}

export function sanitizeMeetingFields(meeting: SavedMeeting, ownerId: string) {
  const safeOwnerId = sanitizeId(ownerId, 'user');
  const safeMeetingId = sanitizeId(meeting.id, 'mtg');
  const safeTitle = clampString(
    meeting.metadata?.title?.trim(),
    BLUEPRINT_LIMITS.meetingTitleMax,
    'Rapat Koordinasi Tanpa Judul'
  );

  const metadata = {
    title: safeTitle,
    date: clampString(meeting.metadata?.date, 60, ''),
    time: clampString(meeting.metadata?.time, 100, ''),
    location: clampString(meeting.metadata?.location, BLUEPRINT_LIMITS.locationMax, ''),
    division: clampString(meeting.metadata?.division, 100, 'Lintas Divisi'),
    leader: clampString(meeting.metadata?.leader, 200, ''),
    notetaker: clampString(meeting.metadata?.notetaker, 200, ''),
    participants: clampString(meeting.metadata?.participants, 1000, ''),
    agenda: clampString(meeting.metadata?.agenda, 1000, ''),
  };

  const minutes = {
    identitasRapat: clampString(meeting.analysis?.minutes?.identitasRapat, BLUEPRINT_LIMITS.minutesShortMax, ''),
    agendaRapat: clampString(meeting.analysis?.minutes?.agendaRapat, BLUEPRINT_LIMITS.minutesShortMax, ''),
    daftarPeserta: clampString(meeting.analysis?.minutes?.daftarPeserta, BLUEPRINT_LIMITS.minutesShortMax, ''),
    pokokPembahasan: clampString(meeting.analysis?.minutes?.pokokPembahasan, BLUEPRINT_LIMITS.minutesLongMax, ''),
    permasalahan: clampString(meeting.analysis?.minutes?.permasalahan, BLUEPRINT_LIMITS.minutesLongMax, ''),
    keputusanRapat: clampString(meeting.analysis?.minutes?.keputusanRapat, BLUEPRINT_LIMITS.minutesLongMax, ''),
    usulanMenunggu: clampString(meeting.analysis?.minutes?.usulanMenunggu, BLUEPRINT_LIMITS.minutesLongMax, ''),
    tindakLanjut: clampString(meeting.analysis?.minutes?.tindakLanjut, BLUEPRINT_LIMITS.minutesLongMax, ''),
    penutup: clampString(meeting.analysis?.minutes?.penutup, BLUEPRINT_LIMITS.minutesShortMax, ''),
  };

  const safeActionItems = (meeting.analysis?.actionItems || [])
    .slice(0, BLUEPRINT_LIMITS.listMaxItems)
    .map((item) => ({
      id: sanitizeId(item.id, `${safeMeetingId}-act`),
      meetingId: safeMeetingId,
      meetingTitle: safeTitle,
      task: clampString(item.task?.trim(), BLUEPRINT_LIMITS.taskMax, 'Tindak lanjut rapat'),
      pic: clampString(item.pic?.trim(), BLUEPRINT_LIMITS.picMax, 'Perlu konfirmasi'),
      division: clampString(item.division, BLUEPRINT_LIMITS.taskDivisionMax, 'Lintas Divisi'),
      deadline: clampString(item.deadline, BLUEPRINT_LIMITS.deadlineMax, 'Perlu konfirmasi'),
      status: ALLOWED_STATUSES.includes(item.status) ? item.status : 'Perlu konfirmasi',
      sourceRef: clampString(item.sourceRef, BLUEPRINT_LIMITS.sourceRefMax, '-'),
      notes: clampString(item.notes, BLUEPRINT_LIMITS.notesMax, ''),
      isUserClarified: Boolean(item.isUserClarified),
      updatedAt: item.updatedAt || new Date().toISOString(),
    }));

  const clampDecisionList = (
    list: MeetingAnalysisResult['facts'] | undefined,
    cat: 'fakta' | 'keputusan' | 'usulan'
  ) =>
    (list || []).slice(0, BLUEPRINT_LIMITS.listMaxItems).map((entry, idx) => ({
      id: sanitizeId(entry.id || `${safeMeetingId}-${cat}-${idx + 1}`, cat),
      category: entry.category || cat,
      text: clampString(entry.text, 2000, ''),
      sourceRef: clampString(entry.sourceRef, 100, '-'),
      sourceQuote: clampString(entry.sourceQuote, 2000, ''),
      isUserClarified: Boolean(entry.isUserClarified),
    }));

  const communications = {
    atasan: {
      subject: clampString(meeting.analysis?.communications?.atasan?.subject, BLUEPRINT_LIMITS.commSubjectMax, ''),
      body: clampString(meeting.analysis?.communications?.atasan?.body, BLUEPRINT_LIMITS.commBodyMax, ''),
    },
    rekanKerja: {
      subject: clampString(meeting.analysis?.communications?.rekanKerja?.subject, BLUEPRINT_LIMITS.commSubjectMax, ''),
      body: clampString(meeting.analysis?.communications?.rekanKerja?.body, BLUEPRINT_LIMITS.commBodyMax, ''),
    },
    anggotaTim: {
      subject: clampString(meeting.analysis?.communications?.anggotaTim?.subject, BLUEPRINT_LIMITS.commSubjectMax, ''),
      body: clampString(meeting.analysis?.communications?.anggotaTim?.body, BLUEPRINT_LIMITS.commBodyMax, ''),
    },
  };

  const analysis: MeetingAnalysisResult = {
    executiveSummary: clampString(meeting.analysis?.executiveSummary, BLUEPRINT_LIMITS.execSummaryMax, ''),
    meetingObjective: clampString(meeting.analysis?.meetingObjective, BLUEPRINT_LIMITS.objectiveMax, ''),
    keyDiscussionPoints: (meeting.analysis?.keyDiscussionPoints || [])
      .slice(0, BLUEPRINT_LIMITS.keyPointsMaxItems)
      .map((pt) => clampString(pt, BLUEPRINT_LIMITS.keyPointMax, '')),
    minutes,
    actionItems: safeActionItems,
    facts: clampDecisionList(meeting.analysis?.facts, 'fakta'),
    decisions: clampDecisionList(meeting.analysis?.decisions, 'keputusan'),
    proposals: clampDecisionList(meeting.analysis?.proposals, 'usulan'),
    clarifications: (meeting.analysis?.clarifications || [])
      .slice(0, BLUEPRINT_LIMITS.clarificationsMaxItems)
      .map((c, idx) => ({
        id: sanitizeId(c.id || `${safeMeetingId}-clar-${idx + 1}`, 'clar'),
        issueType: c.issueType || 'Informasi ambigu',
        question: clampString(c.question, 1000, ''),
        contextRef: clampString(c.contextRef, 100, '-'),
        userAnswer: clampString(c.userAnswer, 1000, ''),
      })),
    communications,
  };

  return {
    id: safeMeetingId,
    ownerId: safeOwnerId,
    metadata,
    rawSource: clampString(meeting.rawSource, BLUEPRINT_LIMITS.rawSourceMax, ''),
    codedSource: clampString(meeting.codedSource, BLUEPRINT_LIMITS.codedSourceMax, ''),
    analysis,
    isSimulation: Boolean(meeting.isSimulation),
  };
}
