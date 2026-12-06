import {
  createUserWithEmailAndPassword,
  linkWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  FIREBASE_PROJECT_ID,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import type {
  DrugEntity,
  GenerativeCompartment,
  GenerativeFluxDirection,
  GenerativeInteractionMode,
  GenerativeLigandForm,
  GenerativeMechanismSpec,
} from '../types/pharma';

const profileSyncInFlight = new Map<string, Promise<void>>();
const GUEST_SCOPE = 'guest';

function pendingStorageKey(scope: string): string {
  return `pharmasim_pending_drugs_v1_${scope}`;
}

export function loadPendingDrugs(uid: string): DrugEntity[] {
  if (typeof window === 'undefined' || !uid) return [];
  try {
    const raw = window.localStorage.getItem(pendingStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (d): d is DrugEntity =>
        Boolean(d && typeof d === 'object' && typeof d.id === 'string' && typeof d.name === 'string')
    );
  } catch {
    return [];
  }
}

function savePendingDrugs(scope: string, drugs: DrugEntity[]): void {
  if (typeof window === 'undefined' || !scope) return;
  try {
    if (drugs.length === 0) {
      window.localStorage.removeItem(pendingStorageKey(scope));
    } else {
      window.localStorage.setItem(pendingStorageKey(scope), JSON.stringify(drugs));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeUniqueDrugs(...lists: DrugEntity[][]): DrugEntity[] {
  const seen = new Set<string>();
  const merged: DrugEntity[] = [];
  for (const list of lists) {
    for (const item of list) {
      if (!item || !item.id || seen.has(item.id)) continue;
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

export function loadLocalDrugs(user: User | null): DrugEntity[] {
  const userList = user?.uid ? loadPendingDrugs(user.uid) : [];
  const guestList = loadPendingDrugs(GUEST_SCOPE);
  return mergeUniqueDrugs(userList, guestList);
}

function upsertLocalDrug(scope: string, drug: DrugEntity): void {
  const current = loadPendingDrugs(scope);
  const next = [drug, ...current.filter((d) => d.id !== drug.id)];
  savePendingDrugs(scope, next);
}

function removeLocalDrug(scope: string, drugId: string): void {
  const safeId = sanitizeId(drugId, drugId);
  const current = loadPendingDrugs(scope);
  if (current.some((d) => d.id === safeId || d.id === drugId)) {
    savePendingDrugs(
      scope,
      current.filter((d) => d.id !== safeId && d.id !== drugId)
    );
  }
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

function isPermissionDeniedError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code === 'permission-denied' ||
    msg.includes('permission-denied') ||
    msg.includes('Missing or insufficient permissions')
  );
}

const VALID_INTERACTION_MODES: readonly GenerativeInteractionMode[] = [
  'ENZYME_INHIBITION',
  'COVALENT_LOCK',
  'RECEPTOR_AGONISM',
  'RECEPTOR_ANTAGONISM',
  'CHANNEL_BLOCKER',
  'CHANNEL_OPENER',
  'TRANSPORTER_INHIBITION',
  'NUCLEAR_TRANSCRIPTION',
  'RIBOSOME_ARREST',
  'DNA_RNA_DISRUPTION',
  'MEMBRANE_PORATION',
  'REDOX_ROS_BURST',
  'BIOLOGIC_NEUTRALIZATION',
];

const VALID_COMPARTMENTS: readonly GenerativeCompartment[] = [
  'EXTRACELLULAR',
  'MEMBRANE',
  'CYTOSOL',
  'MITOCHONDRIA',
  'RIBOSOME_ER',
  'NUCLEUS',
];

const VALID_LIGAND_FORMS: readonly GenerativeLigandForm[] = [
  'SMALL_MOLECULE',
  'PRODRUG_ACTIVATED',
  'BIOLOGIC_Y',
  'PEPTIDE_HELIX',
];

const VALID_FLUX_DIRECTIONS: readonly GenerativeFluxDirection[] = [
  'BLOCKED',
  'INFLUX',
  'EFFLUX',
  'CASCADE_UP',
  'CASCADE_DOWN',
];

function sanitizeHexColor(raw: unknown, fallback: string): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  return /^#[0-9A-Fa-f]{6}$/.test(s) ? s : fallback;
}

export function sanitizeGenerativeMechanism(
  raw: unknown
): GenerativeMechanismSpec | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const src = raw as Record<string, unknown>;
  const simTitle = clampStr(String(src.simTitle ?? '').trim(), 120);
  const targetShortLabel = clampStr(String(src.targetShortLabel ?? '').trim(), 48);
  if (!simTitle || !targetShortLabel) return undefined;

  const interactionMode = VALID_INTERACTION_MODES.includes(
    src.interactionMode as GenerativeInteractionMode
  )
    ? (src.interactionMode as GenerativeInteractionMode)
    : 'ENZYME_INHIBITION';

  const targetCompartment = VALID_COMPARTMENTS.includes(
    src.targetCompartment as GenerativeCompartment
  )
    ? (src.targetCompartment as GenerativeCompartment)
    : 'CYTOSOL';

  const ligandForm = VALID_LIGAND_FORMS.includes(src.ligandForm as GenerativeLigandForm)
    ? (src.ligandForm as GenerativeLigandForm)
    : 'SMALL_MOLECULE';

  const fluxDirection = VALID_FLUX_DIRECTIONS.includes(
    src.fluxDirection as GenerativeFluxDirection
  )
    ? (src.fluxDirection as GenerativeFluxDirection)
    : 'BLOCKED';

  return {
    simTitle,
    interactionMode,
    targetCompartment,
    ligandForm,
    fluxDirection,
    ligandShortTag: clampStr(String(src.ligandShortTag ?? '').trim() || 'DRUG', 24),
    targetShortLabel,
    cofactorOrPartner: clampStr(String(src.cofactorOrPartner ?? '').trim(), 60),
    fluxSpeciesLabel: clampStr(String(src.fluxSpeciesLabel ?? '').trim() || 'Sinal', 44),
    downstreamNodeLabel: clampStr(
      String(src.downstreamNodeLabel ?? '').trim() || 'Resposta Celular',
      60
    ),
    outcomeBanner: clampStr(
      String(src.outcomeBanner ?? '').trim() || 'DESFECHO FARMACOLÓGICO',
      80
    ),
    stage1Label: clampStr(String(src.stage1Label ?? '').trim() || '1. Captação', 48),
    stage2Label: clampStr(String(src.stage2Label ?? '').trim() || '2. Interação Alvo', 48),
    stage3Label: clampStr(String(src.stage3Label ?? '').trim() || '3. Desfecho ✓', 48),
    primaryColorHex: sanitizeHexColor(src.primaryColorHex, '#00E5FF'),
    secondaryColorHex: sanitizeHexColor(src.secondaryColorHex, '#10B981'),
  };
}

export function sanitizeDrugForFirestore(drug: DrugEntity, uid: string) {
  const safeId = sanitizeId(drug.id, `ai_drug_${Date.now()}`);
  const cleanGenMech = sanitizeGenerativeMechanism(drug.generativeMechanism);

  const base = {
    id: safeId,
    ownerId: uid,
    name: clampStr(String(drug.name ?? '').trim() || 'Fármaco Personalizado', 160),
    drugBankId: clampStr(String(drug.drugBankId ?? '').trim() || 'DrugBank', 40),
    isFeaturedDocDrug: false as const,
    isAiGenerated: true as const,
    therapeuticArea: clampStr(drug.therapeuticArea || 'OUTROS_CLINICOS', 60),
    antimicrobialSubtype: clampStr(drug.antimicrobialSubtype || 'NONE', 60),
    drugClass: clampStr(drug.drugClass, 180),
    primaryOrgan: clampStr(drug.primaryOrgan || 'FIGADO', 60),
    targetCellType: clampStr(drug.targetCellType || 'HEPATOCITO', 60),
    route: clampStr(drug.route || 'VO', 80),
    bioavailabilityPercent: clampNum(drug.bioavailabilityPercent, 0, 100, 75),
    tmaxHours: clampNum(drug.tmaxHours, 0, 1000, 2),
    halfLifeHours: clampNum(drug.halfLifeHours, 0, 10000, 8),
    vdLiters: clampNum(drug.vdLiters, 0, 100000, 60),
    proteinBindingPercent: clampNum(drug.proteinBindingPercent, 0, 100, 50),
    clearanceRoute: clampStr(drug.clearanceRoute, 240),
    molecularTarget: clampStr(drug.molecularTarget, 300),
    mechanismOfAction: clampStr(drug.mechanismOfAction, 2500),
    chemicalReaction: clampStr(drug.chemicalReaction, 1000),
    cellularEffect: clampStr(drug.cellularEffect, 1500),
    phase1Pathway: clampStr(drug.phase1Pathway, 400),
    phase1Reaction: clampStr(drug.phase1Reaction, 1000),
    phase2Pathway: clampStr(drug.phase2Pathway, 400),
    phase2Reaction: clampStr(drug.phase2Reaction, 1000),
    cypRole: clampStr(drug.cypRole, 500),
    activeMetabolites: clampStr(drug.activeMetabolites, 600),
    biliaryRenalSplit: clampStr(drug.biliaryRenalSplit, 300),
    clinicalIndications: clampStr(drug.clinicalIndications, 2000),
    interactionsAndToxicity: clampStr(drug.interactionsAndToxicity, 2000),
    createdAtMillis: clampNum(drug.createdAtMillis, 0, Number.MAX_SAFE_INTEGER, Date.now()),
    molecularFormula: clampStr(drug.molecularFormula, 120),
    cellBiochemSteps: clampStr(drug.cellBiochemSteps, 2000),
    drugBankSourceNote: clampStr(drug.drugBankSourceNote, 300),
  };

  return cleanGenMech ? { ...base, generativeMechanism: cleanGenMech } : base;
}

export function getGoogleProviderInfo(user: User | null): {
  googleLinked: boolean;
  googleEmail: string;
} {
  if (!user) return { googleLinked: false, googleEmail: '' };
  const googleEntry = user.providerData.find((p) => p.providerId === 'google.com');
  return {
    googleLinked: Boolean(googleEntry),
    googleEmail: clampStr(googleEntry?.email ?? '', 254),
  };
}

export function hasPasswordProvider(user: User | null): boolean {
  if (!user) return false;
  return user.providerData.some((p) => p.providerId === 'password');
}

export async function ensureUserProfile(
  user: User,
  displayNameOverride?: string,
  forceServerCheck = false
): Promise<void> {
  if (!user.emailVerified) return;

  const existingTask = profileSyncInFlight.get(user.uid);
  if (existingTask && !displayNameOverride && !forceServerCheck) {
    return existingTask;
  }

  const run = (async () => {
    const path = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    const { googleLinked, googleEmail } = getGoogleProviderInfo(user);
    const email = clampStr(user.email || googleEmail || `${user.uid}@pharmasim.local`, 254);
    const displayName = clampStr(
      (displayNameOverride ?? user.displayName ?? email.split('@')[0] ?? 'Pesquisador').trim(),
      120
    );

    try {
      const snap = forceServerCheck ? await getDocFromServer(userRef) : await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          displayName,
          email,
          googleLinked,
          googleEmail,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existing = snap.data();
        const sessionKey = `pharmasim_login_ping_${user.uid}`;
        let needsSessionPing = false;
        if (typeof window !== 'undefined') {
          try {
            needsSessionPing = !window.sessionStorage.getItem(sessionKey);
          } catch {
            needsSessionPing = false;
          }
        }
        const profileChanged =
          existing.displayName !== displayName ||
          existing.email !== email ||
          existing.googleLinked !== googleLinked ||
          existing.googleEmail !== googleEmail;

        if (profileChanged || needsSessionPing) {
          try {
            await updateDoc(userRef, {
              displayName,
              email,
              googleLinked,
              googleEmail,
              updatedAt: serverTimestamp(),
            });
            if (typeof window !== 'undefined') {
              try {
                window.sessionStorage.setItem(sessionKey, '1');
              } catch {
                // Ignore storage errors
              }
            }
          } catch (updateErr) {
            // If profile already exists in Firestore, do not block drug saves if non-critical sync fails
            if (!isPermissionDeniedError(updateErr)) {
              throw updateErr;
            }
            console.warn('User profile sync skipped due to permission check:', updateErr);
          }
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  })();

  profileSyncInFlight.set(user.uid, run);
  try {
    await run;
  } finally {
    if (profileSyncInFlight.get(user.uid) === run) {
      profileSyncInFlight.delete(user.uid);
    }
  }
}

async function writeCustomDrugDoc(
  user: User,
  safePayload: ReturnType<typeof sanitizeDrugForFirestore>
): Promise<void> {
  const ref = doc(db, 'users', user.uid, 'customDrugs', safePayload.id);
  const existing = await getDoc(ref);

  if (existing.exists()) {
    const {
      id: _id,
      ownerId: _ownerId,
      isFeaturedDocDrug: _ifdd,
      isAiGenerated: _iag,
      createdAtMillis: _cam,
      ...updatable
    } = safePayload;
    await updateDoc(ref, {
      ...updatable,
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(ref, {
      ...safePayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function saveUserCustomDrug(
  user: User | null,
  drug: DrugEntity
): Promise<{ savedToCloud: boolean; drug: DrugEntity }> {
  const scope = user?.uid ?? GUEST_SCOPE;
  const safePayload = sanitizeDrugForFirestore(drug, scope);
  const cleanDrug: DrugEntity = {
    ...safePayload,
  };

  if (!user || !user.emailVerified) {
    upsertLocalDrug(scope, cleanDrug);
    return { savedToCloud: false, drug: cleanDrug };
  }

  try {
    let tokenRes = await user.getIdTokenResult();
    if (!tokenRes.claims.email_verified) {
      await user.getIdToken(true);
      tokenRes = await user.getIdTokenResult();
    }
    if (!tokenRes.claims.email_verified) {
      upsertLocalDrug(user.uid, cleanDrug);
      return { savedToCloud: false, drug: cleanDrug };
    }
  } catch {
    // Continue and attempt Firestore sync; fall back to local storage if rejected
  }

  try {
    await ensureUserProfile(user);
    await writeCustomDrugDoc(user, safePayload);
    removeLocalDrug(user.uid, cleanDrug.id);
    removeLocalDrug(GUEST_SCOPE, cleanDrug.id);
    return { savedToCloud: true, drug: cleanDrug };
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      try {
        await user.getIdToken(true);
        await ensureUserProfile(user, undefined, true);
        await writeCustomDrugDoc(user, safePayload);
        removeLocalDrug(user.uid, cleanDrug.id);
        removeLocalDrug(GUEST_SCOPE, cleanDrug.id);
        return { savedToCloud: true, drug: cleanDrug };
      } catch (retryError) {
        console.warn('DrugBank extraction persisted locally (Firestore sync skipped):', retryError);
        upsertLocalDrug(user.uid, cleanDrug);
        return { savedToCloud: false, drug: cleanDrug };
      }
    }
    console.warn('DrugBank extraction persisted locally (Firestore sync unavailable):', error);
    upsertLocalDrug(user.uid, cleanDrug);
    return { savedToCloud: false, drug: cleanDrug };
  }
}

export async function syncPendingDrugsToCloud(user: User): Promise<number> {
  if (!user.emailVerified) return 0;
  const pending = mergeUniqueDrugs(loadPendingDrugs(user.uid), loadPendingDrugs(GUEST_SCOPE));
  if (pending.length === 0) return 0;

  try {
    await ensureUserProfile(user);
  } catch (err) {
    console.warn('Skipping background pending drugs sync:', err);
    return 0;
  }

  let synced = 0;
  for (const item of pending) {
    const safePayload = sanitizeDrugForFirestore(item, user.uid);
    try {
      await writeCustomDrugDoc(user, safePayload);
      removeLocalDrug(user.uid, safePayload.id);
      removeLocalDrug(GUEST_SCOPE, safePayload.id);
      synced += 1;
    } catch (error) {
      console.warn(`Keeping custom drug ${safePayload.id} locally (cloud sync skipped):`, error);
    }
  }
  return synced;
}

export async function deleteUserCustomDrug(user: User | null, drugId: string): Promise<void> {
  const safeId = sanitizeId(drugId, drugId);
  removeLocalDrug(GUEST_SCOPE, safeId);
  if (user?.uid) {
    removeLocalDrug(user.uid, safeId);
  }

  if (!user || !user.emailVerified) return;

  try {
    await deleteDoc(doc(db, 'users', user.uid, 'customDrugs', safeId));
  } catch (error) {
    console.warn(`Removed ${safeId} locally; cloud delete skipped:`, error);
  }
}

export function subscribeUserCustomDrugs(
  user: User,
  onDrugs: (drugs: DrugEntity[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `users/${user.uid}/customDrugs`;
  const q = query(
    collection(db, 'users', user.uid, 'customDrugs'),
    where('ownerId', '==', user.uid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: DrugEntity[] = snapshot.docs.map((d) => {
        const raw = d.data();
        const cleanGenMech = sanitizeGenerativeMechanism(raw.generativeMechanism);
        return {
          id: String(raw.id ?? d.id),
          name: String(raw.name ?? ''),
          drugBankId: String(raw.drugBankId ?? 'DrugBank'),
          isFeaturedDocDrug: Boolean(raw.isFeaturedDocDrug),
          isAiGenerated: true,
          therapeuticArea: String(raw.therapeuticArea ?? 'OUTROS_CLINICOS'),
          antimicrobialSubtype: String(raw.antimicrobialSubtype ?? 'NONE'),
          drugClass: String(raw.drugClass ?? ''),
          primaryOrgan: String(raw.primaryOrgan ?? 'FIGADO'),
          targetCellType: String(raw.targetCellType ?? 'HEPATOCITO'),
          route: String(raw.route ?? 'VO'),
          bioavailabilityPercent: Number(raw.bioavailabilityPercent ?? 75),
          tmaxHours: Number(raw.tmaxHours ?? 2),
          halfLifeHours: Number(raw.halfLifeHours ?? 8),
          vdLiters: Number(raw.vdLiters ?? 60),
          proteinBindingPercent: Number(raw.proteinBindingPercent ?? 50),
          clearanceRoute: String(raw.clearanceRoute ?? ''),
          molecularTarget: String(raw.molecularTarget ?? ''),
          mechanismOfAction: String(raw.mechanismOfAction ?? ''),
          chemicalReaction: String(raw.chemicalReaction ?? ''),
          cellularEffect: String(raw.cellularEffect ?? ''),
          phase1Pathway: String(raw.phase1Pathway ?? ''),
          phase1Reaction: String(raw.phase1Reaction ?? ''),
          phase2Pathway: String(raw.phase2Pathway ?? ''),
          phase2Reaction: String(raw.phase2Reaction ?? ''),
          cypRole: String(raw.cypRole ?? ''),
          activeMetabolites: String(raw.activeMetabolites ?? ''),
          biliaryRenalSplit: String(raw.biliaryRenalSplit ?? ''),
          clinicalIndications: String(raw.clinicalIndications ?? ''),
          interactionsAndToxicity: String(raw.interactionsAndToxicity ?? ''),
          createdAtMillis: Number(raw.createdAtMillis ?? Date.now()),
          molecularFormula: String(raw.molecularFormula ?? ''),
          cellBiochemSteps: String(raw.cellBiochemSteps ?? ''),
          drugBankSourceNote: String(raw.drugBankSourceNote ?? ''),
          ...(cleanGenMech ? { generativeMechanism: cleanGenMech } : {}),
        };
      });
      onDrugs(list);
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

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'O endereço de e-mail informado é inválido.';
    case 'auth/user-disabled':
      return 'Esta conta foi desativada.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou senha incorretos.';
    case 'auth/email-already-in-use':
      return 'Já existe uma conta cadastrada com este e-mail. Tente entrar ou usar o login com Google.';
    case 'auth/weak-password':
      return 'A senha deve ter pelo menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.';
    case 'auth/popup-closed-by-user':
      return 'A janela de login do Google foi fechada antes da conclusão.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou o pop-up do Google. Permita pop-ups para este site.';
    case 'auth/provider-already-linked':
      return 'Esta conta já está vinculada a um e-mail do Google.';
    case 'auth/credential-already-in-use':
      return 'Esse e-mail do Google já pertence a outra conta. Entre diretamente com o Google ou use outro e-mail Google.';
    case 'auth/operation-not-allowed':
      return `O provedor de E-mail/Senha ainda não foi ativado no Firebase Console do projeto ${FIREBASE_PROJECT_ID}. Ative "E-mail/senha" em Authentication > Sign-in method ou entre diretamente com o Google.`;
    case 'auth/requires-recent-login':
      return 'Por segurança, saia e entre novamente antes de alterar os vínculos da conta.';
    default:
      return error instanceof Error
        ? error.message
        : 'Não foi possível concluir a autenticação.';
  }
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  if (cred.user.emailVerified) {
    await cred.user.getIdToken(true);
    await ensureUserProfile(cred.user);
  }
  return cred.user;
}

export async function registerWithEmail(
  name: string,
  email: string,
  password: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name.trim()) {
    await updateProfile(cred.user, { displayName: name.trim().slice(0, 120) });
  }
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // User can still link Google account or resend verification later
  }
  return cred.user;
}

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  await cred.user.getIdToken(true);
  await ensureUserProfile(cred.user);
  return cred.user;
}

export async function linkGoogleToCurrentAccount(): Promise<User> {
  const current = auth.currentUser;
  if (!current) {
    throw new Error('Faça login antes de vincular uma conta Google.');
  }
  const cred = await linkWithPopup(current, googleProvider);
  await cred.user.reload();
  const refreshed = auth.currentUser ?? cred.user;
  await refreshed.getIdToken(true);
  if (refreshed.emailVerified) {
    await ensureUserProfile(refreshed);
    await syncPendingDrugsToCloud(refreshed);
  }
  return refreshed;
}

export async function resendVerificationEmail(): Promise<void> {
  const current = auth.currentUser;
  if (!current) throw new Error('Nenhum usuário conectado.');
  await sendEmailVerification(current);
}

export async function reloadCurrentUser(): Promise<User | null> {
  const current = auth.currentUser;
  if (!current) return null;
  await current.reload();
  const refreshed = auth.currentUser;
  if (refreshed) {
    await refreshed.getIdToken(true);
    if (refreshed.emailVerified) {
      await ensureUserProfile(refreshed);
      await syncPendingDrugsToCloud(refreshed);
    }
  }
  return refreshed;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export const ADMIN_EMAIL = 'gugamilani940@gmail.com';

export function isAdminUser(user: User | null): boolean {
  if (!user || !user.emailVerified) return false;
  return (user.email ?? '').trim().toLowerCase() === ADMIN_EMAIL;
}

export interface AdminUserSummary {
  uid: string;
  displayName: string;
  email: string;
  googleLinked: boolean;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface AdminUserMetrics {
  totalUsers: number;
  recentUsers: AdminUserSummary[];
}

function toTimestampMillis(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis?: unknown }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function fetchAdminUserMetrics(user: User): Promise<AdminUserMetrics> {
  if (!isAdminUser(user)) {
    throw new Error('Acesso restrito ao administrador.');
  }

  const tokenRes = await user.getIdTokenResult();
  if (!tokenRes.claims.email_verified) {
    await user.getIdToken(true);
  }

  const usersCol = collection(db, 'users');
  let totalUsers = 0;
  try {
    const countSnap = await getCountFromServer(usersCol);
    totalUsers = countSnap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }

  try {
    const recentQ = query(usersCol, orderBy('updatedAt', 'desc'), limit(25));
    const recentSnap = await getDocs(recentQ);
    const recentUsers: AdminUserSummary[] = recentSnap.docs.map((d) => {
      const raw = d.data();
      return {
        uid: String(raw.uid ?? d.id),
        displayName: String(raw.displayName ?? 'Usuário'),
        email: String(raw.email ?? ''),
        googleLinked: Boolean(raw.googleLinked),
        createdAtMillis: toTimestampMillis(raw.createdAt),
        updatedAtMillis: toTimestampMillis(raw.updatedAt),
      };
    });
    return {
      totalUsers: Math.max(totalUsers, recentUsers.length),
      recentUsers,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}
