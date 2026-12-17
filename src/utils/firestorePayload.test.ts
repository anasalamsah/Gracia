import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUEPRINT_LIMITS,
  ID_PATTERN,
  sanitizeActionItemFields,
  sanitizeId,
  sanitizeMeetingFields,
  sanitizeSettingsPayload,
} from './firestorePayload';
import type { ActionItem, SavedMeeting } from '../types/gracia';

test('sanitizeId strips invalid characters and preserves valid Firestore IDs', () => {
  assert.equal(sanitizeId('mtg-1734393600000'), 'mtg-1734393600000');
  const cleaned = sanitizeId('../bad$id with spaces');
  assert.equal(ID_PATTERN.test(cleaned), true);
  assert.ok(cleaned.length >= 1 && cleaned.length <= BLUEPRINT_LIMITS.idMax);
});

test('sanitizeActionItemFields enforces non-empty task/pic, valid status, and length caps', () => {
  const dirtyTask: ActionItem = {
    id: 'task/invalid id!',
    meetingId: 'mtg-123',
    meetingTitle: 'A'.repeat(400),
    task: '   ',
    pic: '',
    division: 'CSR',
    deadline: '2026-12-20',
    status: 'InvalidStatus' as ActionItem['status'],
    sourceRef: 'N1',
    notes: 'B'.repeat(2500),
    isUserClarified: true,
    updatedAt: new Date().toISOString(),
  };

  const sanitized = sanitizeActionItemFields(dirtyTask, 'user_1', 'mtg-123', 'Rapat Uji');
  assert.equal(ID_PATTERN.test(sanitized.id), true);
  assert.equal(sanitized.task, 'Tindak lanjut rapat');
  assert.equal(sanitized.pic, 'Perlu konfirmasi');
  assert.equal(sanitized.status, 'Perlu konfirmasi');
  assert.equal(sanitized.notes.length, BLUEPRINT_LIMITS.notesMax);
});

test('sanitizeMeetingFields bounds arrays, strings, and nested maps to blueprint limits', () => {
  const oversizedMeeting: SavedMeeting = {
    id: 'mtg-999',
    metadata: {
      title: 'T'.repeat(500),
      date: '2026-12-16',
      time: '09:00',
      location: 'UBP Grati',
      division: 'K3',
      leader: 'Budi',
      notetaker: 'Sari',
      participants: 'Tim K3',
      agenda: 'Evaluasi',
    },
    rawSource: 'X'.repeat(160000),
    codedSource: 'Y'.repeat(170000),
    analysis: {
      executiveSummary: 'Ringkasan',
      meetingObjective: 'Tujuan',
      keyDiscussionPoints: Array.from({ length: 65 }, (_, i) => `Poin ${i}`),
      minutes: {
        identitasRapat: 'ID',
        agendaRapat: 'Agenda',
        daftarPeserta: 'Peserta',
        pokokPembahasan: 'Pokok',
        permasalahan: 'Masalah',
        keputusanRapat: 'Keputusan',
        usulanMenunggu: 'Usulan',
        tindakLanjut: 'Tindak lanjut',
        penutup: 'Penutup',
      },
      actionItems: [],
      facts: [],
      decisions: [],
      proposals: [],
      clarifications: [],
      communications: {
        atasan: { subject: 'S1', body: 'B1' },
        rekanKerja: { subject: 'S2', body: 'B2' },
        anggotaTim: { subject: 'S3', body: 'B3' },
      },
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const sanitized = sanitizeMeetingFields(oversizedMeeting, 'uid_abc');
  assert.equal(sanitized.metadata.title.length, BLUEPRINT_LIMITS.meetingTitleMax);
  assert.equal(sanitized.rawSource.length, BLUEPRINT_LIMITS.rawSourceMax);
  assert.equal(sanitized.codedSource.length, BLUEPRINT_LIMITS.codedSourceMax);
  assert.equal(sanitized.analysis.keyDiscussionPoints.length, BLUEPRINT_LIMITS.keyPointsMaxItems);
  assert.equal(sanitized.isSimulation, false);
});

test('sanitizeSettingsPayload coerces invalid enum values safely', () => {
  const res = sanitizeSettingsPayload(
    {
      theme: 'purple' as 'light',
      defaultDivision: 'SDM',
      defaultLocation: 'Grati',
      defaultCommFormat: 'Fax' as 'Email formal',
      defaultCommTone: 'Casual' as 'Profesional',
    },
    'user-123'
  );
  assert.equal(res.theme, 'light');
  assert.equal(res.defaultCommFormat, 'Email formal');
  assert.equal(res.defaultCommTone, 'Profesional');
});
