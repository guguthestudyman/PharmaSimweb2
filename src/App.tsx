import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Accessibility,
  Bot,
  FlaskConical,
  HelpCircle,
  Home,
  Link2,
  Loader2,
  LogIn,
  Microscope,
  ShieldAlert,
  ShieldCheck,
  SunMoon,
  Table2,
} from 'lucide-react';
import { auth } from './firebase';
import {
  AntimicrobialSubtype,
  TargetCellType,
  TherapeuticArea,
  VirtualOrgan,
  resolveCellType,
  resolveOrgan,
  type DrugEntity,
} from './types/pharma';
import {
  REGIMEN_MODE_META,
  type ClinicalCase,
  type CypModulatorMode,
  type PatientPhysiologyProfile,
  type PkRegimenMode,
  type SavedSimulation,
  type StudyNote,
  type StudyTag,
  type UserFavorite,
} from './types/clinical';
import { MAIN_DESTINATIONS, MainDestination } from './types/navigation';
import { filterCatalogDrugs, mergeCatalogDrugs } from './data/drugCatalogStore';
import {
  deleteUserCustomDrug,
  ensureUserProfile,
  loadLocalDrugs,
  mergeUniqueDrugs,
  saveUserCustomDrug,
  subscribeUserCustomDrugs,
  syncPendingDrugsToCloud,
} from './services/firebaseUserDrugs';
import {
  deleteSimulationInWorkspace,
  loadLocalFavorites,
  loadLocalSimulations,
  loadLocalStudyNotes,
  saveSimulationInWorkspace,
  saveStudyNoteInWorkspace,
  setFavoriteInWorkspace,
  subscribeUserFavorites,
  subscribeUserSimulations,
  subscribeUserStudyNotes,
  syncPendingWorkspaceToCloud,
} from './services/firebaseUserWorkspace';
import { HomeScreen, type HomeHubTab } from './screens/HomeScreen';
import { VirtualBodyScreen } from './screens/VirtualBodyScreen';
import { TargetCellsScreen } from './screens/TargetCellsScreen';
import { HepatocyteScreen } from './screens/HepatocyteScreen';
import { ComparativeTableScreen } from './screens/ComparativeTableScreen';
import { AddDrugAiDialog, type AddDrugSaveResult } from './components/AddDrugAiDialog';
import { ClinicalAiConsultModal } from './components/ClinicalAiConsultModal';
import { AuthScreen } from './components/AuthScreen';
import { AccountModal } from './components/AccountModal';
import { QuickGuideModal } from './components/QuickGuideModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const THEME_STORAGE_KEY = 'pharmasim_dark_theme_v1';
const QUICK_GUIDE_SEEN_KEY = 'pharmasim_quick_guide_seen_v1';

function formatReadableFirestoreError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as {
      error?: string;
      operationType?: string;
      path?: string | null;
      authInfo?: { emailVerified?: boolean | null };
    };
    if (parsed.error) {
      if (parsed.error.includes('Missing or insufficient permissions') || parsed.error.includes('permission-denied')) {
        if (parsed.authInfo?.emailVerified === false) {
          return 'Permissão negada no banco de dados. Confirme seu e-mail ou entre novamente com o Google.';
        }
        const detail = [parsed.operationType, parsed.path].filter(Boolean).join(' · ');
        return detail
          ? `Permissão negada no banco de dados (${detail}). Saia e entre novamente com o Google.`
          : 'Permissão negada no banco de dados. Confirme seu e-mail ou entre novamente com o Google.';
      }
      return parsed.error;
    }
  } catch {
    // Plain error string
  }
  return raw;
}

function readInitialDarkTheme(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === null ? false : saved === 'true';
  } catch {
    return false;
  }
}

export const App: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(readInitialDarkTheme);
  const [route, setRoute] = useState<MainDestination>(MainDestination.HOME);
  const [homeHubTab, setHomeHubTab] = useState<HomeHubTab>('OVERVIEW');

  // Firebase Auth state
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authRevision, setAuthRevision] = useState(0);
  const [guestMode, setGuestMode] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  // User catalog + personal study workspace
  const [customDrugs, setCustomDrugs] = useState<DrugEntity[]>([]);
  const [favorites, setFavorites] = useState<UserFavorite[]>([]);
  const [studyNotes, setStudyNotes] = useState<StudyNote[]>([]);
  const [simulations, setSimulations] = useState<SavedSimulation[]>([]);

  const allDrugs = useMemo(() => mergeCatalogDrugs(customDrugs), [customDrugs]);
  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);

  const [selectedDrugId, setSelectedDrugId] = useState<string>('pretomanid');
  const [secondaryDrugId, setSecondaryDrugId] = useState<string>('');
  const selectedDrug = useMemo(
    () => allDrugs.find((d) => d.id === selectedDrugId) ?? allDrugs[0] ?? null,
    [allDrugs, selectedDrugId]
  );

  const selectedStudyNote = useMemo(
    () => (selectedDrug ? studyNotes.find((n) => n.id === selectedDrug.id) : undefined),
    [studyNotes, selectedDrug]
  );

  const [selectedOrgan, setSelectedOrgan] = useState<VirtualOrgan>(VirtualOrgan.PULMAO);
  const [selectedCellType, setSelectedCellType] = useState<TargetCellType>(TargetCellType.BACTERIA);

  // PK simulation state
  const [pkTimeHours, setPkTimeHours] = useState<number>(4.5);
  const [isPkPlaying, setIsPkPlaying] = useState<boolean>(true);
  const [doseFactor, setDoseFactor] = useState<number>(1.0);
  const [regimenMode, setRegimenMode] = useState<PkRegimenMode>('SINGLE');
  const [patientProfile, setPatientProfile] = useState<PatientPhysiologyProfile>('NORMAL');
  const [cypModulator, setCypModulator] = useState<CypModulatorMode>('NORMAL');

  // Comparative Table filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [areaFilter, setAreaFilter] = useState<TherapeuticArea | null>(null);
  const [antimicrobialFilter, setAntimicrobialFilter] = useState<AntimicrobialSubtype | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);

  const filteredDrugs = useMemo(
    () => filterCatalogDrugs(allDrugs, searchQuery, areaFilter, antimicrobialFilter),
    [allDrugs, searchQuery, areaFilter, antimicrobialFilter]
  );

  // AI DrugBank Dialog state
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [aiPrefillQuery, setAiPrefillQuery] = useState('');
  const [aiAutoTrigger, setAiAutoTrigger] = useState(false);

  // Clinical AI Consultant state
  const [consultAiOpen, setConsultAiOpen] = useState(false);
  const [consultSecondaryId, setConsultSecondaryId] = useState<string | undefined>(undefined);

  // Quick Guide Modal state (auto-opens once for new users)
  const [quickGuideOpen, setQuickGuideOpen] = useState(false);
  const quickGuideCheckedRef = useRef(false);

  // Toast / Snackbar
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || (!currentUser && !guestMode) || quickGuideCheckedRef.current) return;
    quickGuideCheckedRef.current = true;
    try {
      const seen = window.localStorage.getItem(QUICK_GUIDE_SEEN_KEY);
      if (seen !== 'true') {
        setQuickGuideOpen(true);
      }
    } catch {
      setQuickGuideOpen(true);
    }
  }, [authReady, currentUser, guestMode]);

  const closeQuickGuide = () => {
    setQuickGuideOpen(false);
    try {
      window.localStorage.setItem(QUICK_GUIDE_SEEN_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, String(isDark));
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 4000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (user) {
        setAuthModalOpen(false);
        setGuestMode(false);
      } else {
        setCustomDrugs(loadLocalDrugs(null));
        setFavorites(loadLocalFavorites(null));
        setStudyNotes(loadLocalStudyNotes(null));
        setSimulations(loadLocalSimulations(null));
      }
    });
    return unsubscribe;
  }, []);

  // Sync per-user custom drugs & personal workspace from Firestore once authenticated & verified
  const currentUid = currentUser?.uid ?? null;
  const isEmailVerified = currentUser?.emailVerified ?? false;

  useEffect(() => {
    if (!authReady) return;

    if (!currentUid || !currentUser) {
      setCustomDrugs(loadLocalDrugs(null));
      setFavorites(loadLocalFavorites(null));
      setStudyNotes(loadLocalStudyNotes(null));
      setSimulations(loadLocalSimulations(null));
      return;
    }

    if (!isEmailVerified) {
      setCustomDrugs(loadLocalDrugs(currentUser));
      setFavorites(loadLocalFavorites(currentUser));
      setStudyNotes(loadLocalStudyNotes(currentUser));
      setSimulations(loadLocalSimulations(currentUser));
      return;
    }

    let active = true;
    const unsubs: Array<() => void> = [];

    void (async () => {
      try {
        const tokenRes = await currentUser.getIdTokenResult();
        if (!tokenRes.claims.email_verified) {
          await currentUser.getIdToken(true);
        }
        if (!active) return;

        await ensureUserProfile(currentUser);
        if (!active) return;

        unsubs.push(
          subscribeUserCustomDrugs(
            currentUser,
            (drugs) => {
              if (active) {
                setCustomDrugs(mergeUniqueDrugs(drugs, loadLocalDrugs(currentUser)));
              }
            },
            (err) => {
              console.warn('Custom drugs cloud sync fallback to local storage:', err);
              if (active) {
                setCustomDrugs(loadLocalDrugs(currentUser));
              }
            }
          ),
          subscribeUserFavorites(
            currentUser,
            (items) => {
              if (active) setFavorites(items);
            },
            (err) => {
              if (active) setToastMsg(formatReadableFirestoreError(err));
            }
          ),
          subscribeUserStudyNotes(
            currentUser,
            (items) => {
              if (active) setStudyNotes(items);
            },
            (err) => {
              if (active) setToastMsg(formatReadableFirestoreError(err));
            }
          ),
          subscribeUserSimulations(
            currentUser,
            (items) => {
              if (active) setSimulations(items);
            },
            (err) => {
              if (active) setToastMsg(formatReadableFirestoreError(err));
            }
          )
        );

        const [syncedDrugs, syncedWorkspace] = await Promise.all([
          syncPendingDrugsToCloud(currentUser),
          syncPendingWorkspaceToCloud(currentUser),
        ]);
        const totalSynced = syncedDrugs + syncedWorkspace;
        if (active && totalSynced > 0) {
          setToastMsg(`${totalSynced} item(ns) sincronizado(s) com segurança na sua conta.`);
        }
      } catch (err) {
        if (active) {
          setToastMsg(formatReadableFirestoreError(err));
        }
      }
    })();

    return () => {
      active = false;
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [authReady, currentUid, isEmailVerified, currentUser, authRevision]);

  const maxPkHours = REGIMEN_MODE_META[regimenMode].maxHours;

  // PK simulation ticker (only when Simulator tab is visible and playing)
  useEffect(() => {
    if (!isPkPlaying || route !== MainDestination.SIMULATOR) return;
    const step = maxPkHours > 24 ? 0.36 : 0.18;
    const timer = setInterval(() => {
      setPkTimeHours((prev) => {
        const next = prev + step;
        return next > maxPkHours ? 0 : next;
      });
    }, 90);
    return () => clearInterval(timer);
  }, [isPkPlaying, route, maxPkHours]);

  const selectDrug = (drug: DrugEntity) => {
    setSelectedDrugId(drug.id);
    setSelectedOrgan(resolveOrgan(drug));
    setSelectedCellType(resolveCellType(drug));
    setPkTimeHours(Math.min(maxPkHours - 1, Math.max(0.5, drug.tmaxHours)));
    if (secondaryDrugId === drug.id) {
      setSecondaryDrugId('');
    }
  };

  const handlePkScrub = (hours: number) => {
    setIsPkPlaying(false);
    setPkTimeHours(Math.min(maxPkHours, Math.max(0, hours)));
  };

  const handleRegimenModeChange = (mode: PkRegimenMode) => {
    setRegimenMode(mode);
    const nextMax = REGIMEN_MODE_META[mode].maxHours;
    setPkTimeHours((prev) => Math.min(nextMax, prev));
  };

  const handleAreaFilterChange = (area: TherapeuticArea | null) => {
    setAreaFilter(area);
    if (area !== TherapeuticArea.ANTIMICROBIANOS) {
      setAntimicrobialFilter(null);
    }
  };

  const handleAntimicrobialFilterChange = (sub: AntimicrobialSubtype | null) => {
    setAntimicrobialFilter(sub);
    if (sub !== null) {
      setAreaFilter(TherapeuticArea.ANTIMICROBIANOS);
    }
  };

  const openAiDialog = (prefill = '', autoTrigger = false) => {
    setAiPrefillQuery(prefill.trim());
    setAiAutoTrigger(autoTrigger && prefill.trim().length > 0);
    setAiDialogOpen(true);
  };

  const openClinicalAi = (withSecondaryId?: string) => {
    setConsultSecondaryId(withSecondaryId ?? (secondaryDrugId || undefined));
    setConsultAiOpen(true);
  };

  const handleDrugAdded = async (created: DrugEntity): Promise<AddDrugSaveResult> => {
    selectDrug(created);
    const result = await saveUserCustomDrug(currentUser, created);
    setCustomDrugs((prev) => mergeUniqueDrugs([result.drug], prev));
    setToastMsg(
      result.savedToCloud
        ? `${result.drug.name} extraído do DrugBank e salvo na sua conta.`
        : `${result.drug.name} extraído do DrugBank e pronto para simulação!`
    );
    return { savedToCloud: result.savedToCloud };
  };

  const handleDeleteCustomDrug = (drug: DrugEntity) => {
    if (!drug.isAiGenerated) return;
    if (selectedDrugId === drug.id) {
      setSelectedDrugId('pretomanid');
    }
    setCustomDrugs((prev) => prev.filter((d) => d.id !== drug.id));
    void (async () => {
      await deleteUserCustomDrug(currentUser, drug.id);
      setToastMsg(`${drug.name} removido.`);
    })();
  };

  const handleUpdateCustomDrug = async (updated: DrugEntity): Promise<void> => {
    if (!updated.isAiGenerated) return;
    const result = await saveUserCustomDrug(currentUser, updated);
    setCustomDrugs((prev) =>
      prev.some((d) => d.id === result.drug.id)
        ? prev.map((d) => (d.id === result.drug.id ? result.drug : d))
        : mergeUniqueDrugs([result.drug], prev)
    );
  };

  const handleToggleFavorite = (drug: DrugEntity) => {
    const nextFav = !favoriteIds.has(drug.id);
    void (async () => {
      try {
        const res = await setFavoriteInWorkspace(currentUser, drug.id, drug.name, nextFav);
        if (res.items) setFavorites(res.items);
        setToastMsg(
          nextFav
            ? `${drug.name} adicionado aos favoritos.`
            : `${drug.name} removido dos favoritos.`
        );
      } catch (err) {
        setToastMsg(formatReadableFirestoreError(err));
      }
    })();
  };

  const handleSaveStudyNote = async (drug: DrugEntity, tag: StudyTag, content: string) => {
    try {
      const res = await saveStudyNoteInWorkspace(currentUser, {
        drugId: drug.id,
        drugName: drug.name,
        studyTag: tag,
        content,
      });
      if (res.items) setStudyNotes(res.items);
      setToastMsg(
        content.trim()
          ? `Anotação de ${drug.name} salva${res.savedToCloud ? ' na nuvem.' : ' localmente.'}`
          : `Anotação de ${drug.name} removida.`
      );
    } catch (err) {
      setToastMsg(formatReadableFirestoreError(err));
    }
  };

  const handleSaveSimulationSnapshot = async (title: string, notes: string) => {
    if (!selectedDrug) return;
    const sec = secondaryDrugId ? allDrugs.find((d) => d.id === secondaryDrugId) : undefined;
    try {
      const res = await saveSimulationInWorkspace(currentUser, {
        title,
        primaryDrugId: selectedDrug.id,
        primaryDrugName: selectedDrug.name,
        secondaryDrugId: sec?.id ?? '',
        secondaryDrugName: sec?.name ?? '',
        doseFactor,
        regimenMode,
        patientProfile,
        cypModulator,
        notes,
      });
      if (res.items) setSimulations(res.items);
      setToastMsg(
        `Simulação "${title}" salva${res.savedToCloud ? ' na sua conta.' : ' localmente.'}`
      );
    } catch (err) {
      setToastMsg(formatReadableFirestoreError(err));
    }
  };

  const handleDeleteSimulation = (simId: string) => {
    void (async () => {
      try {
        const res = await deleteSimulationInWorkspace(currentUser, simId);
        if (res.items) setSimulations(res.items);
        setToastMsg('Simulação removida.');
      } catch (err) {
        setToastMsg(formatReadableFirestoreError(err));
      }
    })();
  };

  const handleLoadSimulation = (sim: SavedSimulation) => {
    const primary = allDrugs.find((d) => d.id === sim.primaryDrugId) ?? selectedDrug;
    if (primary) {
      selectDrug(primary);
    }
    setSecondaryDrugId(sim.secondaryDrugId ?? '');
    setDoseFactor(sim.doseFactor || 1.0);
    setRegimenMode(sim.regimenMode || 'SINGLE');
    setPatientProfile(sim.patientProfile || 'NORMAL');
    setCypModulator(sim.cypModulator || 'NORMAL');
    setRoute(MainDestination.SIMULATOR);
    setToastMsg(`Simulação "${sim.title}" carregada no Corpo PK.`);
  };

  const handleLoadCaseInSimulator = (caseItem: ClinicalCase) => {
    const primary = allDrugs.find((d) => d.id === caseItem.primaryDrugId);
    if (primary) {
      selectDrug(primary);
    }
    const sec = caseItem.secondaryDrugId
      ? allDrugs.find((d) => d.id === caseItem.secondaryDrugId)
      : undefined;
    setSecondaryDrugId(sec?.id ?? '');
    setDoseFactor(caseItem.doseFactor ?? 1.0);
    setRegimenMode(caseItem.regimenMode ?? 'SINGLE');
    setPatientProfile(caseItem.patientProfile ?? 'NORMAL');
    setCypModulator(caseItem.cypModulator ?? 'NORMAL');
    setRoute(MainDestination.SIMULATOR);
    setToastMsg(`Caso clínico "${caseItem.title}" carregado no Corpo PK.`);
  };

  const handleSimulatePairInBody = (primary: DrugEntity, secId: string) => {
    selectDrug(primary);
    setSecondaryDrugId(secId === primary.id ? '' : secId);
    setRoute(MainDestination.SIMULATOR);
  };

  const handleCompareInteractionFromTable = (drug: DrugEntity) => {
    if (selectedDrug && selectedDrug.id !== drug.id) {
      setSecondaryDrugId(drug.id);
    } else {
      selectDrug(drug);
      const fallbackSecond = allDrugs.find((d) => d.id !== drug.id);
      setSecondaryDrugId(fallbackSecond?.id ?? '');
    }
    setHomeHubTab('INTERACTIONS');
    setRoute(MainDestination.HOME);
  };

  const renderNavIcon = (dest: MainDestination) => {
    switch (dest) {
      case MainDestination.HOME:
        return <Home className="w-5 h-5" />;
      case MainDestination.SIMULATOR:
        return <Accessibility className="w-5 h-5" />;
      case MainDestination.CELLS:
        return <Microscope className="w-5 h-5" />;
      case MainDestination.HEPATOCYTE:
        return <FlaskConical className="w-5 h-5" />;
      case MainDestination.TABLE:
        return <Table2 className="w-5 h-5" />;
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-bg text-ink flex flex-col items-center justify-center gap-3 p-4">
        <Loader2 className="w-7 h-7 text-primary animate-spin" />
        <p className="text-xs font-semibold text-ink-muted">Carregando sessão segura...</p>
      </div>
    );
  }

  if (!currentUser && !guestMode) {
    return (
      <AuthScreen
        onAuthenticated={() => setGuestMode(false)}
        onContinueAsGuest={() => setGuestMode(true)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 h-14 border-b border-outline bg-surface/95 backdrop-blur px-4 flex items-center justify-between gap-3">
        <div className="font-display font-bold text-base sm:text-lg truncate">
          {selectedDrug ? `PharmaSim · ${selectedDrug.name}` : 'PharmaSim'}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setQuickGuideOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-outline bg-surface-variant/60 px-2.5 sm:px-3 min-h-[38px] text-xs font-semibold text-ink hover:bg-surface-variant transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Abrir Guia Rápido"
            aria-label="Abrir Guia Rápido"
          >
            <HelpCircle className="w-3.5 h-3.5 text-primary" />
            <span className="hidden sm:inline">Guia</span>
          </button>

          <button
            type="button"
            onClick={() => openClinicalAi()}
            className="flex items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-2.5 sm:px-3 min-h-[38px] text-xs font-semibold text-primary hover:bg-primary/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Abrir Consultor Farmacológico Gemini AI"
          >
            <Bot className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">IA Clínica</span>
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={() => setAccountModalOpen(true)}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 min-h-[38px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentUser.emailVerified
                  ? 'border-secondary/40 bg-secondary/12 text-secondary hover:bg-secondary/20'
                  : 'border-amber/40 bg-amber/12 text-amber hover:bg-amber/20'
              }`}
              title="Gerenciar conta e vínculo com Google"
            >
              {currentUser.emailVerified ? (
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="max-w-[96px] sm:max-w-[140px] truncate">
                {currentUser.displayName || currentUser.email?.split('@')[0] || 'Conta'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-outline bg-surface-variant/60 px-3 min-h-[38px] text-xs font-semibold text-ink hover:bg-surface-variant transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-primary" />
              <span>Entrar</span>
            </button>
          )}

          <PWAInstallButton />
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className="p-2 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-outline bg-surface-variant/60 hover:bg-surface-variant text-ink transition-colors shrink-0 cursor-pointer"
            aria-label="Alternar tema claro/escuro"
            title="Alternar tema claro/escuro"
          >
            <SunMoon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {currentUser && !currentUser.emailVerified && (
        <div className="bg-amber/12 border-b border-amber/35 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-amber font-medium">
            Vincule seu e-mail do Google ou confirme seu e-mail para salvar fármacos, notas e simulações na nuvem.
          </span>
          <button
            type="button"
            onClick={() => setAccountModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber text-slate-950 font-bold hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Vincular Google</span>
          </button>
        </div>
      )}

      {/* Main Content + Desktop Navigation Rail */}
      <div className="flex-1 flex min-h-0">
        {/* Desktop Rail */}
        <aside className="hidden md:flex flex-col w-20 shrink-0 border-r border-outline bg-surface py-3 items-center gap-2 sticky top-14 h-[calc(100vh-3.5rem)]">
          {MAIN_DESTINATIONS.map((dest) => {
            const active = route === dest.route;
            return (
              <button
                key={dest.route}
                type="button"
                onClick={() => setRoute(dest.route)}
                className={`w-16 py-2.5 rounded-xl flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-ink-muted hover:text-ink hover:bg-surface-variant/60'
                }`}
              >
                {renderNavIcon(dest.route)}
                <span>{dest.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Active Screen */}
        <main className="flex-1 min-w-0 pb-20 md:pb-8">
          {route === MainDestination.HOME && (
            <HomeScreen
              drugs={allDrugs}
              selectedDrug={selectedDrug}
              secondaryDrugId={secondaryDrugId}
              activeHubTab={homeHubTab}
              favorites={favorites}
              studyNotes={studyNotes}
              simulations={simulations}
              isCloudSynced={Boolean(currentUser?.emailVerified)}
              onChangeHubTab={setHomeHubTab}
              onSelectDrugAndOpenAtlas={(drug) => {
                selectDrug(drug);
                setRoute(MainDestination.SIMULATOR);
              }}
              onSelectDrug={selectDrug}
              onSelectSecondaryDrugId={setSecondaryDrugId}
              onSelectOrganAndOpenAtlas={(organ) => {
                const organDrug = allDrugs.find((d) => resolveOrgan(d) === organ);
                if (organDrug) {
                  selectDrug(organDrug);
                } else {
                  setSelectedOrgan(organ);
                }
                setRoute(MainDestination.SIMULATOR);
              }}
              onNavigate={setRoute}
              onVoiceSearchCatalog={(q) => {
                setSearchQuery(q);
                setRoute(MainDestination.TABLE);
              }}
              onVoiceAddDrugWithAi={(q) => openAiDialog(q, true)}
              onOpenAiDialog={() => openAiDialog()}
              onOpenClinicalAi={(secId) => openClinicalAi(secId)}
              onVoiceFeedback={setToastMsg}
              onToggleFavorite={handleToggleFavorite}
              onLoadSimulation={handleLoadSimulation}
              onDeleteSimulation={handleDeleteSimulation}
              onLoadCaseInSimulator={handleLoadCaseInSimulator}
              onSimulatePairInBody={handleSimulatePairInBody}
            />
          )}

          {route === MainDestination.SIMULATOR && (
            <VirtualBodyScreen
              drugs={allDrugs}
              selectedDrug={selectedDrug}
              secondaryDrugId={secondaryDrugId}
              selectedOrgan={selectedOrgan}
              pkTimeHours={pkTimeHours}
              isPkPlaying={isPkPlaying}
              doseFactor={doseFactor}
              regimenMode={regimenMode}
              patientProfile={patientProfile}
              cypModulator={cypModulator}
              isDark={isDark}
              isFavorite={selectedDrug ? favoriteIds.has(selectedDrug.id) : false}
              studyNote={selectedStudyNote}
              onSelectDrug={selectDrug}
              onSelectSecondaryDrugId={setSecondaryDrugId}
              onSelectOrgan={setSelectedOrgan}
              onPkTimeChanged={handlePkScrub}
              onTogglePkPlay={() => setIsPkPlaying((p) => !p)}
              onDoseFactorChanged={setDoseFactor}
              onRegimenModeChanged={handleRegimenModeChange}
              onPatientProfileChanged={setPatientProfile}
              onCypModulatorChanged={setCypModulator}
              onNavigateToCells={() => setRoute(MainDestination.CELLS)}
              onNavigateToHepatocyte={() => setRoute(MainDestination.HEPATOCYTE)}
              onOpenAiDialog={() => openAiDialog()}
              onOpenAiDialogWithQuery={(q) => openAiDialog(q, true)}
              onOpenClinicalAi={() => openClinicalAi()}
              onVoiceFeedback={setToastMsg}
              onToggleFavorite={handleToggleFavorite}
              onSaveStudyNote={handleSaveStudyNote}
              onSaveSimulationSnapshot={handleSaveSimulationSnapshot}
            />
          )}

          {route === MainDestination.CELLS && (
            <TargetCellsScreen
              drugs={allDrugs}
              selectedDrug={selectedDrug}
              selectedCellType={selectedCellType}
              isDark={isDark}
              favoriteIds={favoriteIds}
              studyNotes={studyNotes}
              onSelectCellType={setSelectedCellType}
              onSelectDrug={selectDrug}
              onUpdateCustomDrug={handleUpdateCustomDrug}
              onToggleFavorite={handleToggleFavorite}
              onSaveStudyNote={handleSaveStudyNote}
            />
          )}

          {route === MainDestination.HEPATOCYTE && (
            <HepatocyteScreen
              selectedDrug={selectedDrug}
              isDark={isDark}
              cypModulatorMode={cypModulator}
              isFavorite={selectedDrug ? favoriteIds.has(selectedDrug.id) : false}
              studyNote={selectedStudyNote}
              onCypModulatorChanged={setCypModulator}
              onToggleFavorite={handleToggleFavorite}
              onSaveStudyNote={handleSaveStudyNote}
            />
          )}

          {route === MainDestination.TABLE && (
            <ComparativeTableScreen
              drugs={filteredDrugs}
              selectedDrug={selectedDrug}
              searchQuery={searchQuery}
              areaFilter={areaFilter}
              antimicrobialFilter={antimicrobialFilter}
              favoriteIds={favoriteIds}
              favoritesOnly={favoritesOnly}
              onToggleFavoritesOnly={() => setFavoritesOnly((prev) => !prev)}
              onSearchChange={setSearchQuery}
              onAreaFilterChange={handleAreaFilterChange}
              onAntimicrobialFilterChange={handleAntimicrobialFilterChange}
              onSelectDrugForSimulation={(drug) => {
                selectDrug(drug);
                setRoute(MainDestination.SIMULATOR);
              }}
              onToggleFavorite={handleToggleFavorite}
              onCompareInteraction={handleCompareInteractionFromTable}
              onDeleteCustomDrug={handleDeleteCustomDrug}
              onOpenAiDialog={() => openAiDialog()}
              onOpenAiDialogWithQuery={(q) => openAiDialog(q, true)}
              onVoiceFeedback={setToastMsg}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-outline bg-surface/95 backdrop-blur grid grid-cols-5">
        {MAIN_DESTINATIONS.map((dest) => {
          const active = route === dest.route;
          return (
            <button
              key={dest.route}
              type="button"
              onClick={() => setRoute(dest.route)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                active ? 'text-primary' : 'text-ink-muted'
              }`}
            >
              {renderNavIcon(dest.route)}
              <span>{dest.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Voice / Info Toast */}
      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-surface-elevated border border-primary/40 text-ink text-xs font-semibold shadow-xl max-w-[92vw] text-center">
          {toastMsg}
        </div>
      )}

      {/* AI DrugBank Dialog */}
      <AddDrugAiDialog
        open={aiDialogOpen}
        initialQuery={aiPrefillQuery}
        autoTrigger={aiAutoTrigger}
        onClose={() => setAiDialogOpen(false)}
        onDrugAdded={handleDrugAdded}
      />

      {/* Clinical AI Consultant Modal */}
      <ClinicalAiConsultModal
        open={consultAiOpen}
        selectedDrug={selectedDrug}
        allDrugs={allDrugs}
        doseFactor={doseFactor}
        selectedOrgan={selectedOrgan}
        initialSecondaryDrugId={consultSecondaryId}
        onClose={() => setConsultAiOpen(false)}
        onOpenAddDrugAi={() => openAiDialog()}
      />

      {/* Account & Google Link Modal */}
      {currentUser && (
        <AccountModal
          open={accountModalOpen}
          user={currentUser}
          userDrugsCount={customDrugs.length}
          onClose={() => setAccountModalOpen(false)}
          onUserUpdated={(updated) => {
            setCurrentUser(updated);
            setAuthRevision((r) => r + 1);
          }}
        />
      )}

      {/* Modal Auth Prompt for Guest Mode */}
      {authModalOpen && !currentUser && (
        <AuthScreen
          modalMode
          onAuthenticated={() => {
            setAuthModalOpen(false);
            setGuestMode(false);
          }}
          onCloseModal={() => setAuthModalOpen(false)}
        />
      )}

      {/* Quick Guide Onboarding Modal */}
      <QuickGuideModal
        open={quickGuideOpen}
        onClose={closeQuickGuide}
        onGoToSimulator={() => setRoute(MainDestination.SIMULATOR)}
        onGoToTable={() => setRoute(MainDestination.TABLE)}
        onOpenClinicalAi={() => openClinicalAi()}
      />

      {/* Offline Connectivity Banner */}
      <OfflineIndicator />
    </div>
  );
};

export default App;
