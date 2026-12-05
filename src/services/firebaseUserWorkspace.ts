import { type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  type CypModulatorMode,
  type PatientPhysiologyProfile,
  type PkRegimenMode,
  type SavedSimulation,
  type StudyNote,
  type StudyTag,
  type UserFavorite,
} from '../types/clinical';
import { ensureUserProfile } from './firebaseUserDrugs';

const GUEST_SCOPE = 'guest';

function scopeKey(user: User | null): string {
  return user?.uid ? user.uid : GUEST_SCOPE;
}

function favStorageKey(scope: string): string {
  return `pharmasim_favorites_v1_${scope}`;
}

function noteStorageKey(scope: string): string {
  return `pharmasim_study_notes_v1_${scope}`;
}

function simStorageKey(scope: string): string {
  return `pharmasim_simulations_v1_${scope}`;
}

function sanitizeId(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || fallback;
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val : String(val ?? fallback);
  return s.slice(0, maxLen);
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function readLocalList<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocalList<T>(key: string, items: T[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (items.length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function loadLocalFavorites(user: User | null): UserFavorite[] {
  return readLocalList<UserFavorite>(favStorageKey(scopeKey(user)));
}

export function loadLocalStudyNotes(user: User | null): StudyNote[] {
  return readLocalList<StudyNote>(noteStorageKey(scopeKey(user)));
}

export function loadLocalSimulations(user: User | null): SavedSimulation[] {
  return readLocalList<SavedSimulation>(simStorageKey(scopeKey(user)));
}

function extractUpdatedMillis(raw: Record<string, unknown>): number {
  const updated = raw.updatedAt as { toMillis?: () => number } | undefined;
  if (updated && typeof updated.toMillis === 'function') {
    return updated.toMillis();
  }
  return Date.now();
}

export async function setFavoriteInWorkspace(
  user: User | null,
  drugId: string,
  drugName: string,
  favorite: boolean
): Promise<{ savedToCloud: boolean; items?: UserFavorite[] }> {
  const safeId = sanitizeId(drugId, 'drug');
  const safeName = clampStr(drugName.trim() || 'Fármaco', 160);

  if (!user || !user.emailVerified) {
    const scope = scopeKey(user);
    const current = loadLocalFavorites(user);
    const next = favorite
      ? [
          { id: safeId, drugName: safeName, updatedAtMillis: Date.now() },
          ...current.filter((f) => f.id !== safeId),
        ]
      : current.filter((f) => f.id !== safeId);
    writeLocalList(favStorageKey(scope), next);
    return { savedToCloud: false, items: next };
  }

  await ensureUserProfile(user);
  const path = `users/${user.uid}/favorites/${safeId}`;
  const ref = doc(db, 'users', user.uid, 'favorites', safeId);

  try {
    if (!favorite) {
      await deleteDoc(ref);
      return { savedToCloud: true };
    }
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        drugName: safeName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        ownerId: sanitizeId(user.uid, user.uid),
        drugName: safeName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { savedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, favorite ? OperationType.WRITE : OperationType.DELETE, path);
  }
}

export async function saveStudyNoteInWorkspace(
  user: User | null,
  note: { drugId: string; drugName: string; studyTag: StudyTag; content: string }
): Promise<{ savedToCloud: boolean; items?: StudyNote[] }> {
  const safeId = sanitizeId(note.drugId, 'drug');
  const safeName = clampStr(note.drugName.trim() || 'Fármaco', 160);
  const safeTag: StudyTag = ['GERAL', 'PROVA', 'PLANTAO', 'REVISAR'].includes(note.studyTag)
    ? note.studyTag
    : 'GERAL';
  const safeContent = clampStr(note.content, 4000);

  if (!user || !user.emailVerified) {
    const scope = scopeKey(user);
    const current = loadLocalStudyNotes(user);
    const next: StudyNote[] = safeContent.trim()
      ? [
          {
            id: safeId,
            drugName: safeName,
            studyTag: safeTag,
            content: safeContent,
            updatedAtMillis: Date.now(),
          },
          ...current.filter((n) => n.id !== safeId),
        ]
      : current.filter((n) => n.id !== safeId);
    writeLocalList(noteStorageKey(scope), next);
    return { savedToCloud: false, items: next };
  }

  await ensureUserProfile(user);
  const path = `users/${user.uid}/studyNotes/${safeId}`;
  const ref = doc(db, 'users', user.uid, 'studyNotes', safeId);

  try {
    if (!safeContent.trim()) {
      const snap = await getDoc(ref);
      if (snap.exists()) await deleteDoc(ref);
      return { savedToCloud: true };
    }

    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        drugName: safeName,
        studyTag: safeTag,
        content: safeContent,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        ownerId: sanitizeId(user.uid, user.uid),
        drugName: safeName,
        studyTag: safeTag,
        content: safeContent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { savedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSimulationInWorkspace(
  user: User | null,
  sim: {
    id?: string;
    title: string;
    primaryDrugId: string;
    primaryDrugName: string;
    secondaryDrugId?: string;
    secondaryDrugName?: string;
    doseFactor: number;
    regimenMode: PkRegimenMode;
    patientProfile: PatientPhysiologyProfile;
    cypModulator: CypModulatorMode;
    notes?: string;
  }
): Promise<{ savedToCloud: boolean; items?: SavedSimulation[] }> {
  const safeId = sanitizeId(sim.id ?? `sim_${Date.now()}`, `sim_${Date.now()}`);
  const safePrimaryId = sanitizeId(sim.primaryDrugId, 'pretomanid');
  const safeSecondaryId = sim.secondaryDrugId
    ? sanitizeId(sim.secondaryDrugId, '')
    : '';

  const payload = {
    id: safeId,
    title: clampStr(sim.title.trim() || `${sim.primaryDrugName} · Simulação`, 120),
    primaryDrugId: safePrimaryId,
    primaryDrugName: clampStr(sim.primaryDrugName.trim() || 'Fármaco', 160),
    secondaryDrugId: safeSecondaryId,
    secondaryDrugName: clampStr((sim.secondaryDrugName ?? '').trim(), 160),
    doseFactor: clampNum(sim.doseFactor, 0.25, 4.0, 1.0),
    regimenMode: (['SINGLE', 'MULTI_12H', 'MULTI_24H'].includes(sim.regimenMode)
      ? sim.regimenMode
      : 'SINGLE') as PkRegimenMode,
    patientProfile: (['NORMAL', 'RENAL_MOD', 'HEPATIC_MOD', 'ELDERLY'].includes(sim.patientProfile)
      ? sim.patientProfile
      : 'NORMAL') as PatientPhysiologyProfile,
    cypModulator: (['NORMAL', 'INHIBITOR', 'INDUCER'].includes(sim.cypModulator)
      ? sim.cypModulator
      : 'NORMAL') as CypModulatorMode,
    notes: clampStr((sim.notes ?? '').trim(), 500),
  };

  if (!user || !user.emailVerified) {
    const scope = scopeKey(user);
    const current = loadLocalSimulations(user);
    const next: SavedSimulation[] = [
      { ...payload, updatedAtMillis: Date.now() },
      ...current.filter((s) => s.id !== safeId),
    ];
    writeLocalList(simStorageKey(scope), next);
    return { savedToCloud: false, items: next };
  }

  await ensureUserProfile(user);
  const path = `users/${user.uid}/simulations/${safeId}`;
  const ref = doc(db, 'users', user.uid, 'simulations', safeId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        ownerId: sanitizeId(user.uid, user.uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { savedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSimulationInWorkspace(
  user: User | null,
  simulationId: string
): Promise<{ items?: SavedSimulation[] }> {
  const safeId = sanitizeId(simulationId, simulationId);
  const scope = scopeKey(user);
  const local = loadLocalSimulations(user);
  const nextLocal = local.filter((s) => s.id !== safeId && s.id !== simulationId);
  if (local.length !== nextLocal.length) {
    writeLocalList(simStorageKey(scope), nextLocal);
  }

  if (!user || !user.emailVerified) {
    return { items: nextLocal };
  }

  const path = `users/${user.uid}/simulations/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'simulations', safeId));
    return {};
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncPendingWorkspaceToCloud(user: User): Promise<number> {
  if (!user.emailVerified) return 0;

  let synced = 0;
  const scopesToMigrate = [user.uid, GUEST_SCOPE];

  const favs: UserFavorite[] = [];
  const notes: StudyNote[] = [];
  const sims: SavedSimulation[] = [];

  for (const sc of scopesToMigrate) {
    favs.push(...readLocalList<UserFavorite>(favStorageKey(sc)));
    notes.push(...readLocalList<StudyNote>(noteStorageKey(sc)));
    sims.push(...readLocalList<SavedSimulation>(simStorageKey(sc)));
  }

  if (favs.length === 0 && notes.length === 0 && sims.length === 0) {
    return 0;
  }

  await ensureUserProfile(user);

  for (const fav of favs) {
    await setFavoriteInWorkspace(user, fav.id, fav.drugName, true);
    synced += 1;
  }
  for (const note of notes) {
    if (note.content.trim()) {
      await saveStudyNoteInWorkspace(user, {
        drugId: note.id,
        drugName: note.drugName,
        studyTag: note.studyTag,
        content: note.content,
      });
      synced += 1;
    }
  }
  for (const sim of sims) {
    await saveSimulationInWorkspace(user, sim);
    synced += 1;
  }

  for (const sc of scopesToMigrate) {
    writeLocalList(favStorageKey(sc), []);
    writeLocalList(noteStorageKey(sc), []);
    writeLocalList(simStorageKey(sc), []);
  }

  return synced;
}

export function subscribeUserFavorites(
  user: User,
  onItems: (items: UserFavorite[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${user.uid}/favorites`;
  const q = query(
    collection(db, 'users', user.uid, 'favorites'),
    where('ownerId', '==', user.uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: UserFavorite[] = snapshot.docs
        .map((d) => {
          const raw = d.data();
          return {
            id: String(raw.id ?? d.id),
            drugName: String(raw.drugName ?? ''),
            updatedAtMillis: extractUpdatedMillis(raw),
          };
        })
        .sort((a, b) => b.updatedAtMillis - a.updatedAtMillis);
      onItems(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeUserStudyNotes(
  user: User,
  onItems: (items: StudyNote[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${user.uid}/studyNotes`;
  const q = query(
    collection(db, 'users', user.uid, 'studyNotes'),
    where('ownerId', '==', user.uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: StudyNote[] = snapshot.docs
        .map((d) => {
          const raw = d.data();
          const tag = String(raw.studyTag ?? 'GERAL');
          return {
            id: String(raw.id ?? d.id),
            drugName: String(raw.drugName ?? ''),
            studyTag: (['GERAL', 'PROVA', 'PLANTAO', 'REVISAR'].includes(tag)
              ? tag
              : 'GERAL') as StudyTag,
            content: String(raw.content ?? ''),
            updatedAtMillis: extractUpdatedMillis(raw),
          };
        })
        .sort((a, b) => b.updatedAtMillis - a.updatedAtMillis);
      onItems(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeUserSimulations(
  user: User,
  onItems: (items: SavedSimulation[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${user.uid}/simulations`;
  const q = query(
    collection(db, 'users', user.uid, 'simulations'),
    where('ownerId', '==', user.uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: SavedSimulation[] = snapshot.docs
        .map((d) => {
          const raw = d.data();
          const reg = String(raw.regimenMode ?? 'SINGLE');
          const prof = String(raw.patientProfile ?? 'NORMAL');
          const mod = String(raw.cypModulator ?? 'NORMAL');
          return {
            id: String(raw.id ?? d.id),
            title: String(raw.title ?? 'Simulação PK'),
            primaryDrugId: String(raw.primaryDrugId ?? ''),
            primaryDrugName: String(raw.primaryDrugName ?? ''),
            secondaryDrugId: String(raw.secondaryDrugId ?? ''),
            secondaryDrugName: String(raw.secondaryDrugName ?? ''),
            doseFactor: Number(raw.doseFactor ?? 1.0),
            regimenMode: (['SINGLE', 'MULTI_12H', 'MULTI_24H'].includes(reg)
              ? reg
              : 'SINGLE') as PkRegimenMode,
            patientProfile: (['NORMAL', 'RENAL_MOD', 'HEPATIC_MOD', 'ELDERLY'].includes(prof)
              ? prof
              : 'NORMAL') as PatientPhysiologyProfile,
            cypModulator: (['NORMAL', 'INHIBITOR', 'INDUCER'].includes(mod)
              ? mod
              : 'NORMAL') as CypModulatorMode,
            notes: String(raw.notes ?? ''),
            updatedAtMillis: extractUpdatedMillis(raw),
          };
        })
        .sort((a, b) => b.updatedAtMillis - a.updatedAtMillis);
      onItems(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}
