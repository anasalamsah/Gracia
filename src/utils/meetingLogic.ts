import type {
  ActionItem,
  MeetingAnalysisResult,
  SavedMeeting,
  TaskStatus,
} from '../types/gracia';

const EXISTING_CODE_REGEX = /^\s*(\[[A-Za-z0-9_-]+\]|[A-Za-z]{1,4}\d{1,4}[\.\):\-]|\d{1,3}[\.\)])\s+/;

export function preprocessSourceNotes(rawText: string): {
  codedText: string;
  paragraphMap: Array<{ code: string; text: string }>;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { codedText: '', paragraphMap: [] };
  }

  const blocks = trimmed
    .split(/\n\s*\n+/)
    .map((block) => block.trim())
    .filter(Boolean);

  // If user pasted single-newline lines with no blank lines and multiple lines > 1
  const paragraphs =
    blocks.length === 1 && trimmed.includes('\n')
      ? trimmed
          .split(/\n+/)
          .map((line) => line.trim())
          .filter(Boolean)
      : blocks;

  let autoCounter = 1;
  const paragraphMap: Array<{ code: string; text: string }> = [];

  const formatted = paragraphs.map((para) => {
    const match = para.match(EXISTING_CODE_REGEX);
    if (match) {
      const code = match[1].replace(/[\.\):\-]+$/, '').replace(/^\[|\]$/g, '');
      paragraphMap.push({ code, text: para });
      return para;
    }
    const code = `P${autoCounter++}`;
    const prefixed = `${code}. ${para}`;
    paragraphMap.push({ code, text: prefixed });
    return prefixed;
  });

  return {
    codedText: formatted.join('\n\n'),
    paragraphMap,
  };
}

export function countWordsAndChars(text: string): {
  words: number;
  chars: number;
} {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  return {
    words,
    chars: text.length,
  };
}

const INDONESIAN_MONTHS: Record<string, number> = {
  januari: 0,
  jan: 0,
  februari: 1,
  feb: 1,
  pebruari: 1,
  maret: 2,
  mar: 2,
  april: 3,
  apr: 3,
  mei: 4,
  juni: 5,
  jun: 5,
  juli: 6,
  jul: 6,
  agustus: 7,
  agu: 7,
  agt: 7,
  september: 8,
  sep: 8,
  sept: 8,
  oktober: 9,
  okt: 9,
  november: 10,
  nov: 10,
  desember: 11,
  des: 11,
};

export function parseDeadlineDate(
  deadline: string | undefined | null,
  fallbackYear?: number
): Date | null {
  if (!deadline) return null;
  const clean = deadline.trim();
  if (!clean) return null;

  const lower = clean.toLowerCase();
  if (
    lower.includes('perlu konfirmasi') ||
    lower.includes('belum') ||
    lower === '-' ||
    lower === 'tbd' ||
    lower === 'n/a'
  ) {
    return null;
  }

  // ISO format YYYY-MM-DD
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime()) && d.getMonth() === month && d.getDate() === day) {
      return d;
    }
    return null;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = clean.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]) - 1;
    const year = Number(dmyMatch[3]);
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime()) && d.getMonth() === month && d.getDate() === day) {
      return d;
    }
    return null;
  }

  // Indonesian date: "16 Desember 2026" or "9 Desember"
  const idMatch = lower.match(/(\d{1,2})\s+([a-z]+)(?:\s+(\d{4}))?/);
  if (idMatch) {
    const day = Number(idMatch[1]);
    const monthName = idMatch[2];
    const month = INDONESIAN_MONTHS[monthName];
    if (month !== undefined) {
      const year = idMatch[3] ? Number(idMatch[3]) : (fallbackYear ?? new Date().getFullYear());
      const d = new Date(year, month, day);
      if (!Number.isNaN(d.getTime()) && d.getMonth() === month && d.getDate() === day) {
        return d;
      }
    }
  }

  return null;
}

export type DeadlineState = 'completed' | 'none' | 'overdue' | 'approaching' | 'ontime';

export function getDeadlineState(
  deadline: string,
  status: TaskStatus,
  referenceDate: Date = new Date()
): { state: DeadlineState; daysDiff: number | null; parsedDate: Date | null } {
  if (status === 'Selesai') {
    return {
      state: 'completed',
      daysDiff: null,
      parsedDate: parseDeadlineDate(deadline, referenceDate.getFullYear()),
    };
  }

  const parsed = parseDeadlineDate(deadline, referenceDate.getFullYear());
  if (!parsed) {
    // Tasks without a valid deadline MUST NOT be considered overdue
    return { state: 'none', daysDiff: null, parsedDate: null };
  }

  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const targetStart = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate()
  );

  const diffMs = targetStart.getTime() - todayStart.getTime();
  const daysDiff = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (daysDiff < 0) {
    return { state: 'overdue', daysDiff, parsedDate: parsed };
  }
  if (daysDiff <= 3) {
    return { state: 'approaching', daysDiff, parsedDate: parsed };
  }
  return { state: 'ontime', daysDiff, parsedDate: parsed };
}

export function computeSummaryCounts(analysis: MeetingAnalysisResult): {
  decisionCount: number;
  proposalCount: number;
  actionCount: number;
  confirmationCount: number;
} {
  const confirmationItemsFromActions = analysis.actionItems.filter(
    (item) =>
      item.status === 'Perlu konfirmasi' ||
      item.pic.toLowerCase().includes('perlu konfirmasi') ||
      item.deadline.toLowerCase().includes('perlu konfirmasi')
  ).length;

  return {
    decisionCount: analysis.decisions.length,
    proposalCount: analysis.proposals.length,
    actionCount: analysis.actionItems.length,
    confirmationCount: Math.max(analysis.clarifications.length, confirmationItemsFromActions),
  };
}

export interface DashboardMetrics {
  totalMeetings: number;
  totalActions: number;
  completedActions: number;
  needsConfirmation: number;
  statusBreakdown: Array<{ status: TaskStatus; count: number; color: string }>;
  recentMeetings: SavedMeeting[];
  urgentTasks: Array<ActionItem & { deadlineState: DeadlineState; daysDiff: number | null }>;
}

export function computeDashboardMetrics(
  meetings: SavedMeeting[],
  tasks: ActionItem[],
  referenceDate: Date = new Date()
): DashboardMetrics {
  const statusCounts: Record<TaskStatus, number> = {
    'Belum dimulai': 0,
    'Dalam proses': 0,
    Selesai: 0,
    'Perlu konfirmasi': 0,
  };

  let needsConfirmation = 0;

  for (const task of tasks) {
    if (statusCounts[task.status] !== undefined) {
      statusCounts[task.status] += 1;
    }
    if (
      task.status === 'Perlu konfirmasi' ||
      task.pic.toLowerCase().includes('perlu konfirmasi') ||
      task.deadline.toLowerCase().includes('perlu konfirmasi')
    ) {
      needsConfirmation += 1;
    }
  }

  const statusBreakdown: Array<{ status: TaskStatus; count: number; color: string }> = [
    { status: 'Belum dimulai', count: statusCounts['Belum dimulai'], color: '#0077B6' },
    { status: 'Dalam proses', count: statusCounts['Dalam proses'], color: '#00B4D8' },
    { status: 'Selesai', count: statusCounts['Selesai'], color: '#16A34A' },
    { status: 'Perlu konfirmasi', count: statusCounts['Perlu konfirmasi'], color: '#F59E0B' },
  ];

  const recentMeetings = [...meetings]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const urgentTasks = tasks
    .filter((t) => t.status !== 'Selesai')
    .map((t) => {
      const info = getDeadlineState(t.deadline, t.status, referenceDate);
      return {
        ...t,
        deadlineState: info.state,
        daysDiff: info.daysDiff,
      };
    })
    .filter((t) => t.deadlineState === 'overdue' || t.deadlineState === 'approaching')
    .sort((a, b) => (a.daysDiff ?? 999) - (b.daysDiff ?? 999))
    .slice(0, 6);

  return {
    totalMeetings: meetings.length,
    totalActions: tasks.length,
    completedActions: statusCounts['Selesai'],
    needsConfirmation,
    statusBreakdown,
    recentMeetings,
    urgentTasks,
  };
}

export function upsertMeetingAndTasks(
  existingMeetings: SavedMeeting[],
  existingTasks: ActionItem[],
  meetingToSave: SavedMeeting
): {
  meetings: SavedMeeting[];
  tasks: ActionItem[];
  isUpdate: boolean;
} {
  const existingIndex = existingMeetings.findIndex((m) => m.id === meetingToSave.id);
  const isUpdate = existingIndex !== -1;

  const updatedMeetings = isUpdate
    ? existingMeetings.map((m, idx) => (idx === existingIndex ? meetingToSave : m))
    : [meetingToSave, ...existingMeetings];

  // Replace all tasks belonging to this meetingId to avoid duplicates,
  // while preserving tasks from other meetings.
  const otherTasks = existingTasks.filter((t) => t.meetingId !== meetingToSave.id);
  const incomingTasks = meetingToSave.analysis.actionItems.map((item) => ({
    ...item,
    meetingId: meetingToSave.id,
    meetingTitle: meetingToSave.metadata.title || 'Rapat Tanpa Judul',
  }));

  // Deduplicate incoming tasks by id just in case
  const seenIds = new Set<string>();
  const uniqueIncoming: ActionItem[] = [];
  for (const t of incomingTasks) {
    if (!seenIds.has(t.id)) {
      seenIds.add(t.id);
      uniqueIncoming.push(t);
    }
  }

  return {
    meetings: updatedMeetings,
    tasks: [...uniqueIncoming, ...otherTasks],
    isUpdate,
  };
}

export function sortTasksByDeadline(tasks: ActionItem[]): ActionItem[] {
  return [...tasks].sort((a, b) => {
    const dateA = parseDeadlineDate(a.deadline);
    const dateB = parseDeadlineDate(b.deadline);
    if (!dateA && !dateB) return 0;
    if (!dateA) return 1;
    if (!dateB) return -1;
    return dateA.getTime() - dateB.getTime();
  });
}

export function findSourceQuote(codedSource: string, sourceRef: string): string {
  if (!codedSource.trim()) return 'Sumber teks tidak tersedia.';
  const cleanRef = sourceRef.replace(/[\[\]\.\s]/g, '').toLowerCase();
  const blocks = codedSource
    .split(/\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  for (const block of blocks) {
    const match = block.match(/^\s*(\[[A-Za-z0-9_-]+\]|[A-Za-z]{1,4}\d{1,4}[\.\):\-]?|\d{1,3}[\.\)])/);
    if (match) {
      const code = match[1].replace(/[\[\]\.\):\-]/g, '').toLowerCase();
      if (code === cleanRef) {
        return block;
      }
    }
  }

  return `Referensi ${sourceRef || '-'}: Lihat catatan sumber lengkap pada Tahap 1.`;
}
