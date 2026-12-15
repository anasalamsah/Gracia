import test from 'node:test';
import assert from 'node:assert/strict';
import {
  preprocessSourceNotes,
  countWordsAndChars,
  parseDeadlineDate,
  getDeadlineState,
  computeSummaryCounts,
  computeDashboardMetrics,
  upsertMeetingAndTasks,
  sortTasksByDeadline,
} from './meetingLogic';
import type { MeetingAnalysisResult, SavedMeeting, ActionItem } from '../types/gracia';

test('preprocessSourceNotes preserves existing N1/N2 codes and assigns P1/P2 when missing', () => {
  const withCodes = `N1. Rapat dimulai.\n\nN2. Rani ditugaskan.`;
  const res1 = preprocessSourceNotes(withCodes);
  assert.equal(res1.paragraphMap.length, 2);
  assert.equal(res1.paragraphMap[0].code, 'N1');
  assert.match(res1.codedText, /^N1\. Rapat dimulai\./);

  const withoutCodes = `Rapat dimulai pukul 09.00.\n\nAnggaran masih diusulkan.`;
  const res2 = preprocessSourceNotes(withoutCodes);
  assert.equal(res2.paragraphMap.length, 2);
  assert.equal(res2.paragraphMap[0].code, 'P1');
  assert.equal(res2.paragraphMap[1].code, 'P2');
  assert.match(res2.codedText, /^P1\. Rapat dimulai/);
});

test('countWordsAndChars returns accurate counts and handles empty text', () => {
  assert.deepEqual(countWordsAndChars(''), { words: 0, chars: 0 });
  assert.deepEqual(countWordsAndChars('   '), { words: 0, chars: 3 });
  assert.deepEqual(countWordsAndChars('Laporan bulanan selesai 80%'), {
    words: 4,
    chars: 27,
  });
});

test('tasks without a deadline (e.g. Perlu konfirmasi) are never marked overdue', () => {
  const refDate = new Date(2026, 11, 15); // 2026-12-15
  const raniTask = getDeadlineState('Perlu konfirmasi', 'Perlu konfirmasi', refDate);
  assert.equal(raniTask.state, 'none');
  assert.equal(raniTask.parsedDate, null);

  const emptyTask = getDeadlineState('', 'Belum dimulai', refDate);
  assert.equal(emptyTask.state, 'none');

  const pastTask = getDeadlineState('2026-12-10', 'Dalam proses', refDate);
  assert.equal(pastTask.state, 'overdue');

  const soonTask = getDeadlineState('16 Desember 2026', 'Belum dimulai', refDate);
  assert.equal(soonTask.state, 'approaching');
  assert.equal(soonTask.daysDiff, 1);

  const completedPast = getDeadlineState('2026-12-10', 'Selesai', refDate);
  assert.equal(completedPast.state, 'completed');
});

test('parseDeadlineDate handles ISO and Indonesian date strings safely', () => {
  assert.equal(parseDeadlineDate('Perlu konfirmasi'), null);
  const d1 = parseDeadlineDate('2026-12-18');
  assert.ok(d1);
  assert.equal(d1.getFullYear(), 2026);
  assert.equal(d1.getMonth(), 11);
  assert.equal(d1.getDate(), 18);

  const d2 = parseDeadlineDate('16 Desember 2026');
  assert.ok(d2);
  assert.equal(d2.getDate(), 16);
});

test('upsertMeetingAndTasks prevents duplicate meetings and tasks when saving twice', () => {
  const dummyAnalysis: MeetingAnalysisResult = {
    executiveSummary: 'Ringkasan rapat koordinasi.',
    meetingObjective: 'Koordinasi laporan.',
    keyDiscussionPoints: ['Progres 80%'],
    minutes: {
      identitasRapat: 'Rapat Koordinasi',
      agendaRapat: 'Evaluasi',
      daftarPeserta: 'Rani, Bima',
      pokokPembahasan: 'Progres laporan',
      permasalahan: 'Dua rekap belum masuk',
      keputusanRapat: 'Bima memeriksa bagian lengkap',
      usulanMenunggu: 'Tambahan 1 hari kerja',
      tindakLanjut: 'Rani menghubungi PIC',
      penutup: 'Rapat ditutup.',
    },
    actionItems: [
      {
        id: 'task-1',
        meetingId: 'mtg-1',
        meetingTitle: 'Rapat Koordinasi',
        task: 'Menghubungi PIC rekap',
        pic: 'Rani',
        division: 'Lintas Divisi',
        deadline: 'Perlu konfirmasi',
        status: 'Perlu konfirmasi',
        sourceRef: 'N2',
        notes: 'Tenggat belum ditetapkan',
        updatedAt: '2026-12-15T00:00:00.000Z',
      },
    ],
    facts: [
      {
        id: 'f1',
        category: 'fakta',
        text: 'Laporan 80% selesai',
        sourceRef: 'N1',
        sourceQuote: 'N1. Laporan bulanan sudah 80% selesai.',
      },
    ],
    decisions: [
      {
        id: 'd1',
        category: 'keputusan',
        text: 'Bima memeriksa bagian lengkap pada 9 Desember',
        sourceRef: 'N3',
        sourceQuote: 'N3. Bima memeriksa bagian yang sudah lengkap pada 9 Desember.',
      },
    ],
    proposals: [
      {
        id: 'p1',
        category: 'usulan',
        text: 'Tambahan satu hari kerja',
        sourceRef: 'N4',
        sourceQuote: 'N4. Tim mengusulkan tambahan satu hari kerja.',
      },
    ],
    clarifications: [
      {
        id: 'c1',
        issueType: 'Deadline belum tersedia',
        question: 'Kapan tenggat tugas Rani untuk menghubungi PIC?',
        contextRef: 'N2',
        userAnswer: '',
      },
    ],
    communications: {
      atasan: { subject: 'Ringkasan Rapat', body: 'Yth. Pimpinan...' },
      rekanKerja: { subject: 'Koordinasi Rapat', body: 'Rekan-rekan...' },
      anggotaTim: { subject: 'Tindak Lanjut Rapat', body: 'Tim...' },
    },
  };

  const meeting: SavedMeeting = {
    id: 'mtg-1',
    metadata: {
      title: 'Rapat Koordinasi',
      date: '2026-12-09',
      time: '09:00',
      location: 'UBP Grati',
      division: 'SDM',
      leader: 'Bima',
      notetaker: 'Rani',
      participants: 'Rani, Bima',
      agenda: 'Laporan',
    },
    rawSource: 'N1. ...',
    codedSource: 'N1. ...',
    analysis: dummyAnalysis,
    createdAt: '2026-12-15T00:00:00.000Z',
    updatedAt: '2026-12-15T00:00:00.000Z',
  };

  const firstSave = upsertMeetingAndTasks([], [], meeting);
  assert.equal(firstSave.meetings.length, 1);
  assert.equal(firstSave.tasks.length, 1);
  assert.equal(firstSave.isUpdate, false);

  const secondSave = upsertMeetingAndTasks(firstSave.meetings, firstSave.tasks, {
    ...meeting,
    updatedAt: '2026-12-15T01:00:00.000Z',
  });
  assert.equal(secondSave.meetings.length, 1);
  assert.equal(secondSave.tasks.length, 1);
  assert.equal(secondSave.isUpdate, true);

  const counts = computeSummaryCounts(dummyAnalysis);
  assert.deepEqual(counts, {
    decisionCount: 1,
    proposalCount: 1,
    actionCount: 1,
    confirmationCount: 1,
  });

  const metrics = computeDashboardMetrics(secondSave.meetings, secondSave.tasks);
  assert.equal(metrics.totalMeetings, 1);
  assert.equal(metrics.totalActions, 1);
  assert.equal(metrics.completedActions, 0);
  assert.equal(metrics.needsConfirmation, 1);
});

test('sortTasksByDeadline keeps tasks without deadline at the bottom', () => {
  const base: Omit<ActionItem, 'id' | 'deadline'> = {
    meetingId: 'm1',
    meetingTitle: 'M1',
    task: 'Task',
    pic: 'Andi',
    division: 'Logistik',
    status: 'Belum dimulai',
    sourceRef: 'N1',
    notes: '',
    updatedAt: '2026-12-15T00:00:00.000Z',
  };

  const sorted = sortTasksByDeadline([
    { ...base, id: '1', deadline: 'Perlu konfirmasi' },
    { ...base, id: '2', deadline: '2026-12-20' },
    { ...base, id: '3', deadline: '2026-12-16' },
  ]);

  assert.deepEqual(
    sorted.map((s) => s.id),
    ['3', '2', '1']
  );
});
