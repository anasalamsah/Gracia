import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { ActionItem, AppSettings, SavedMeeting, TaskStatus } from '../types/gracia';
import { OperationType, handleFirestoreError } from './firestoreErrors';
import {
  BLUEPRINT_LIMITS,
  clampString,
  sanitizeActionItemFields,
  sanitizeId,
  sanitizeMeetingFields,
  sanitizeSettingsPayload,
} from './firestorePayload';

function timestampToIso(value: unknown, fallbackIso: string): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return fallbackIso;
}

export async function ensureUserWorkspace(
  user: User,
  fallbackSettings: AppSettings
): Promise<void> {
  const uid = sanitizeId(user.uid, 'user');
  const userPath = `users/${uid}`;

  let existingSnap;
  try {
    existingSnap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const displayName = clampString(user.displayName || 'Pengguna GRACIA', BLUEPRINT_LIMITS.displayNameMax, '');
  const photoURL = clampString(user.photoURL || '', BLUEPRINT_LIMITS.photoURLMax, '');
  const email = clampString(user.email || `${uid}@users.gracia`, BLUEPRINT_LIMITS.emailMax, '');

  if (!existingSnap.exists()) {
    const batch = writeBatch(db);
    const sanitizedSettings = sanitizeSettingsPayload(fallbackSettings, uid);

    batch.set(doc(db, 'users', uid), {
      uid,
      displayName,
      photoURL,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'private', 'profile'), {
      uid,
      email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'preferences', 'settings'), {
      ...sanitizedSettings,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
    return;
  }

  const existingData = existingSnap.data();
  if (existingData.displayName !== displayName || existingData.photoURL !== photoURL) {
    try {
      await updateDoc(doc(db, 'users', uid), {
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }
}

export async function loadUserSettingsDoc(uid: string): Promise<AppSettings | null> {
  const safeUid = sanitizeId(uid, 'user');
  const settingsPath = `users/${safeUid}/preferences/settings`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid, 'preferences', 'settings'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const sanitized = sanitizeSettingsPayload(
      {
        theme: data.theme,
        defaultDivision: data.defaultDivision,
        defaultLocation: data.defaultLocation,
        defaultCommFormat: data.defaultCommFormat,
        defaultCommTone: data.defaultCommTone,
      },
      safeUid
    );
    return {
      theme: sanitized.theme,
      defaultDivision: sanitized.defaultDivision,
      defaultLocation: sanitized.defaultLocation,
      defaultCommFormat: sanitized.defaultCommFormat,
      defaultCommTone: sanitized.defaultCommTone,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, settingsPath);
  }
}

export async function saveUserSettingsDoc(uid: string, nextSettings: AppSettings): Promise<void> {
  const safeUid = sanitizeId(uid, 'user');
  const settingsPath = `users/${safeUid}/preferences/settings`;
  const sanitized = sanitizeSettingsPayload(nextSettings, safeUid);
  try {
    await updateDoc(doc(db, 'users', safeUid, 'preferences', 'settings'), {
      theme: sanitized.theme,
      defaultDivision: sanitized.defaultDivision,
      defaultLocation: sanitized.defaultLocation,
      defaultCommFormat: sanitized.defaultCommFormat,
      defaultCommTone: sanitized.defaultCommTone,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, settingsPath);
  }
}

export function subscribeUserMeetings(
  uid: string,
  onData: (meetings: SavedMeeting[]) => void,
  onError: (err: unknown) => void
): () => void {
  const safeUid = sanitizeId(uid, 'user');
  const path = `users/${safeUid}/meetings`;
  const q = query(
    collection(db, 'users', safeUid, 'meetings'),
    where('ownerId', '==', safeUid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const nowIso = new Date().toISOString();
      const items: SavedMeeting[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          metadata: d.metadata,
          rawSource: String(d.rawSource || ''),
          codedSource: String(d.codedSource || ''),
          analysis: d.analysis,
          createdAt: timestampToIso(d.createdAt, nowIso),
          updatedAt: timestampToIso(d.updatedAt, nowIso),
          isSimulation: Boolean(d.isSimulation),
        };
      });
      items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function subscribeUserActionItems(
  uid: string,
  onData: (tasks: ActionItem[]) => void,
  onError: (err: unknown) => void
): () => void {
  const safeUid = sanitizeId(uid, 'user');
  const path = `users/${safeUid}/actionItems`;
  const q = query(
    collection(db, 'users', safeUid, 'actionItems'),
    where('ownerId', '==', safeUid),
    limit(250)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const nowIso = new Date().toISOString();
      const items: ActionItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          meetingId: String(d.meetingId || ''),
          meetingTitle: String(d.meetingTitle || 'Rapat Koordinasi'),
          task: String(d.task || ''),
          pic: String(d.pic || 'Perlu konfirmasi'),
          division: String(d.division || 'Lintas Divisi'),
          deadline: String(d.deadline || 'Perlu konfirmasi'),
          status: d.status as TaskStatus,
          sourceRef: String(d.sourceRef || '-'),
          notes: String(d.notes || ''),
          isUserClarified: Boolean(d.isUserClarified),
          updatedAt: timestampToIso(d.updatedAt, nowIso),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function saveMeetingAndTasksToFirestore(
  uid: string,
  meetingToSave: SavedMeeting,
  existingMeetings: SavedMeeting[],
  existingTasks: ActionItem[]
): Promise<{ isUpdate: boolean }> {
  const safeUid = sanitizeId(uid, 'user');
  const payload = sanitizeMeetingFields(meetingToSave, safeUid);
  const meetingPath = `users/${safeUid}/meetings/${payload.id}`;
  const isUpdate = existingMeetings.some((m) => m.id === payload.id);

  const batch = writeBatch(db);
  const meetingRef = doc(db, 'users', safeUid, 'meetings', payload.id);

  if (isUpdate) {
    batch.update(meetingRef, {
      metadata: payload.metadata,
      rawSource: payload.rawSource,
      codedSource: payload.codedSource,
      analysis: payload.analysis,
      isSimulation: payload.isSimulation,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(meetingRef, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const existingTaskIdsForMeeting = new Set(
    existingTasks.filter((t) => t.meetingId === payload.id).map((t) => t.id)
  );
  const incomingTaskIds = new Set<string>();

  for (const item of payload.analysis.actionItems) {
    const taskFields = sanitizeActionItemFields(
      item,
      safeUid,
      payload.id,
      payload.metadata.title
    );
    if (incomingTaskIds.has(taskFields.id)) continue;
    incomingTaskIds.add(taskFields.id);

    const taskRef = doc(db, 'users', safeUid, 'actionItems', taskFields.id);
    if (existingTaskIdsForMeeting.has(taskFields.id)) {
      batch.update(taskRef, {
        meetingTitle: taskFields.meetingTitle,
        task: taskFields.task,
        pic: taskFields.pic,
        division: taskFields.division,
        deadline: taskFields.deadline,
        status: taskFields.status,
        sourceRef: taskFields.sourceRef,
        notes: taskFields.notes,
        isUserClarified: taskFields.isUserClarified,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(taskRef, {
        ...taskFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  for (const oldTaskId of existingTaskIdsForMeeting) {
    if (!incomingTaskIds.has(oldTaskId)) {
      batch.delete(doc(db, 'users', safeUid, 'actionItems', oldTaskId));
    }
  }

  try {
    await batch.commit();
    return { isUpdate };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, meetingPath);
  }
}

export async function updateTaskStatusInFirestore(
  uid: string,
  taskId: string,
  newStatus: TaskStatus,
  relatedMeeting?: SavedMeeting
): Promise<void> {
  const safeUid = sanitizeId(uid, 'user');
  const safeTaskId = sanitizeId(taskId, 'act');
  const taskPath = `users/${safeUid}/actionItems/${safeTaskId}`;

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', safeUid, 'actionItems', safeTaskId), {
    status: newStatus,
    updatedAt: serverTimestamp(),
  });

  if (relatedMeeting) {
    const sanitized = sanitizeMeetingFields(
      {
        ...relatedMeeting,
        analysis: {
          ...relatedMeeting.analysis,
          actionItems: relatedMeeting.analysis.actionItems.map((a) =>
            a.id === safeTaskId ? { ...a, status: newStatus } : a
          ),
        },
      },
      safeUid
    );
    batch.update(doc(db, 'users', safeUid, 'meetings', sanitized.id), {
      analysis: sanitized.analysis,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, taskPath);
  }
}

export async function deleteMeetingInFirestore(
  uid: string,
  meetingId: string,
  linkedTaskIds: string[]
): Promise<void> {
  const safeUid = sanitizeId(uid, 'user');
  const safeMeetingId = sanitizeId(meetingId, 'mtg');
  const meetingPath = `users/${safeUid}/meetings/${safeMeetingId}`;

  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', safeUid, 'meetings', safeMeetingId));
  for (const tid of linkedTaskIds) {
    batch.delete(doc(db, 'users', safeUid, 'actionItems', sanitizeId(tid, 'act')));
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, meetingPath);
  }
}

export async function deleteTaskInFirestore(
  uid: string,
  taskId: string,
  relatedMeeting?: SavedMeeting
): Promise<void> {
  const safeUid = sanitizeId(uid, 'user');
  const safeTaskId = sanitizeId(taskId, 'act');
  const taskPath = `users/${safeUid}/actionItems/${safeTaskId}`;

  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', safeUid, 'actionItems', safeTaskId));

  if (relatedMeeting) {
    const sanitized = sanitizeMeetingFields(
      {
        ...relatedMeeting,
        analysis: {
          ...relatedMeeting.analysis,
          actionItems: relatedMeeting.analysis.actionItems.filter((a) => a.id !== safeTaskId),
        },
      },
      safeUid
    );
    batch.update(doc(db, 'users', safeUid, 'meetings', sanitized.id), {
      analysis: sanitized.analysis,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, taskPath);
  }
}

export async function clearAllUserCloudData(
  uid: string,
  meetingIds: string[],
  taskIds: string[]
): Promise<void> {
  const safeUid = sanitizeId(uid, 'user');
  const basePath = `users/${safeUid}`;
  const refs = [
    ...taskIds.map((tid) => doc(db, 'users', safeUid, 'actionItems', sanitizeId(tid, 'act'))),
    ...meetingIds.map((mid) => doc(db, 'users', safeUid, 'meetings', sanitizeId(mid, 'mtg'))),
  ];

  // Chunk into batches of <= 400 operations
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(i, i + 400)) {
      batch.delete(ref);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, basePath);
    }
  }
}

export async function syncLocalMeetingsToCloud(
  uid: string,
  localMeetings: SavedMeeting[],
  existingCloudMeetings: SavedMeeting[],
  existingCloudTasks: ActionItem[]
): Promise<number> {
  const cloudIds = new Set(existingCloudMeetings.map((m) => m.id));
  const toUpload = localMeetings.filter((m) => !cloudIds.has(m.id)).slice(0, 20);
  if (toUpload.length === 0) return 0;

  let uploaded = 0;
  for (const mtg of toUpload) {
    await saveMeetingAndTasksToFirestore(
      uid,
      mtg,
      existingCloudMeetings,
      existingCloudTasks
    );
    uploaded += 1;
  }
  return uploaded;
}
