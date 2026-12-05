import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  TARGET_CELL_LIST,
  TARGET_CELL_META,
  TargetCellType,
  resolveCellSteps,
  resolveCellType,
  type DrugEntity,
} from '../types/pharma';
import type { StudyNote, StudyTag } from '../types/clinical';
import { resolveMechanismVisualProfile } from '../data/mechanismProfiles';
import { resolveImmunologicalOutcome } from '../data/immunologicalOutcomes';
import { TargetCellDiagramCanvas } from '../components/TargetCellDiagramCanvas';
import { StudyNoteCard } from '../components/StudyNoteCard';
import {
  BACTERIA_SUBTYPE_META,
  BacteriaSubtype,
  FUNGUS_SUBTYPE_META,
  FungusSubtype,
  HELMINTH_SUBTYPE_META,
  HelminthSubtype,
  PROTOZOA_SUBTYPE_META,
  ProtozoaSubtype,
  VIRUS_SUBTYPE_META,
  VirusSubtype,
  resolveBacteriaSubtype,
  resolveFungusSubtype,
  resolveHelminthSubtype,
  resolveProtozoaSubtype,
  resolveVirusSubtype,
} from '../components/targetCells/microbeTypes';

interface TargetCellsScreenProps {
  drugs: DrugEntity[];
  selectedDrug: DrugEntity | null;
  selectedCellType: TargetCellType;
  isDark: boolean;
  favoriteIds?: Set<string>;
  studyNotes?: StudyNote[];
  onSelectCellType: (cellType: TargetCellType) => void;
  onSelectDrug: (drug: DrugEntity) => void;
  onUpdateCustomDrug?: (updated: DrugEntity) => Promise<void> | void;
  onToggleFavorite?: (drug: DrugEntity) => void;
  onSaveStudyNote?: (drug: DrugEntity, tag: StudyTag, content: string) => Promise<void>;
}

export const TargetCellsScreen: React.FC<TargetCellsScreenProps> = ({
  drugs,
  selectedDrug,
  selectedCellType,
  isDark,
  favoriteIds,
  studyNotes,
  onSelectCellType,
  onSelectDrug,
  onUpdateCustomDrug,
  onToggleFavorite,
  onSaveStudyNote,
}) => {
  const drugsForCell = useMemo(
    () => drugs.filter((d) => resolveCellType(d) === selectedCellType),
    [drugs, selectedCellType]
  );

  const activeDrug =
    selectedDrug && resolveCellType(selectedDrug) === selectedCellType
      ? selectedDrug
      : drugsForCell[0] ?? selectedDrug;

  const isActiveFavorite = activeDrug ? Boolean(favoriteIds?.has(activeDrug.id)) : false;
  const activeStudyNote = activeDrug
    ? studyNotes?.find((n) => n.id === activeDrug.id)
    : undefined;

  const [bacteriaSubtype, setBacteriaSubtype] = useState<BacteriaSubtype>(() =>
    resolveBacteriaSubtype(activeDrug)
  );
  const [protozoaSubtype, setProtozoaSubtype] = useState<ProtozoaSubtype>(() =>
    resolveProtozoaSubtype(activeDrug)
  );
  const [fungusSubtype, setFungusSubtype] = useState<FungusSubtype>(() =>
    resolveFungusSubtype(activeDrug)
  );
  const [virusSubtype, setVirusSubtype] = useState<VirusSubtype>(() =>
    resolveVirusSubtype(activeDrug)
  );
  const [helminthSubtype, setHelminthSubtype] = useState<HelminthSubtype>(() =>
    resolveHelminthSubtype(activeDrug)
  );

  useEffect(() => {
    switch (selectedCellType) {
      case TargetCellType.BACTERIA:
        setBacteriaSubtype(resolveBacteriaSubtype(activeDrug));
        break;
      case TargetCellType.PROTOZOARIO:
        setProtozoaSubtype(resolveProtozoaSubtype(activeDrug));
        break;
      case TargetCellType.FUNGO:
        setFungusSubtype(resolveFungusSubtype(activeDrug));
        break;
      case TargetCellType.VIRUS:
        setVirusSubtype(resolveVirusSubtype(activeDrug));
        break;
      case TargetCellType.HELMINTO:
        setHelminthSubtype(resolveHelminthSubtype(activeDrug));
        break;
      default:
        break;
    }
  }, [activeDrug, selectedCellType]);

  // Mechanism animation state (0 .. 1 over ~3.2s)
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showImmuneOverlay, setShowImmuneOverlay] = useState(true);
  const [isGeneratingMechanism, setIsGeneratingMechanism] = useState(false);
  const [mechAiError, setMechAiError] = useState<string | null>(null);
  const attemptedUpgradeIdsRef = useRef<Set<string>>(new Set());
  const rafRef = useRef<number | null>(null);
  const progressRef = useRef(0);
  progressRef.current = progress;

  const mechanismProfile = useMemo(() => resolveMechanismVisualProfile(activeDrug), [activeDrug]);
  const immuneOutcome = useMemo(
    () => resolveImmunologicalOutcome(selectedCellType, activeDrug),
    [selectedCellType, activeDrug]
  );

  const animKey = `${activeDrug?.id ?? ''}|${activeDrug?.generativeMechanism?.simTitle ?? ''}|${activeDrug?.generativeMechanism?.interactionMode ?? ''}|${selectedCellType}|${bacteriaSubtype}|${protozoaSubtype}|${fungusSubtype}|${virusSubtype}|${helminthSubtype}`;

  useEffect(() => {
    setProgress(0);
    setIsPlaying(true);
  }, [animKey]);

  useEffect(() => {
    setMechAiError(null);
  }, [activeDrug?.id]);

  useEffect(() => {
    if (!isPlaying) return;
    let lastTs = performance.now();
    const durationMs = 3200;

    const tick = (now: number) => {
      const dt = now - lastTs;
      lastTs = now;
      const next = Math.min(1, progressRef.current + dt / durationMs);
      progressRef.current = next;
      setProgress(next);
      if (next >= 1) {
        setIsPlaying(false);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying]);

  const jumpToStage = (stageIdx: number) => {
    const target = stageIdx === 0 ? 0.18 : stageIdx === 1 ? 0.52 : 1.0;
    setIsPlaying(false);
    setProgress(target);
  };

  const handleReplay = () => {
    progressRef.current = 0;
    setProgress(0);
    setIsPlaying(true);
  };

  const triggerGenerateExclusiveMechanism = async (drug: DrugEntity, manualTrigger = false) => {
    if (isGeneratingMechanism) return;
    setIsGeneratingMechanism(true);
    setMechAiError(null);
    try {
      const response = await fetch('/api/drugs/generate-mechanism', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ drug }),
      });
      const payload = (await response.json()) as {
        generativeMechanism?: DrugEntity['generativeMechanism'];
        cellBiochemSteps?: string;
        message?: string;
      };
      if (!response.ok || !payload.generativeMechanism) {
        throw new Error(
          payload.message || `Falha HTTP ${response.status} ao gerar simulação exclusiva.`
        );
      }
      const updatedDrug: DrugEntity = {
        ...drug,
        generativeMechanism: payload.generativeMechanism,
        cellBiochemSteps: payload.cellBiochemSteps || drug.cellBiochemSteps,
      };
      await onUpdateCustomDrug?.(updatedDrug);
      handleReplay();
    } catch (err) {
      if (manualTrigger) {
        setMechAiError(
          err instanceof Error
            ? err.message
            : 'Não foi possível gerar a simulação exclusiva via IA no momento.'
        );
      }
    } finally {
      setIsGeneratingMechanism(false);
    }
  };

  useEffect(() => {
    if (!activeDrug || !activeDrug.isAiGenerated || activeDrug.generativeMechanism) return;
    if (attemptedUpgradeIdsRef.current.has(activeDrug.id)) return;
    attemptedUpgradeIdsRef.current.add(activeDrug.id);
    void triggerGenerateExclusiveMechanism(activeDrug, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDrug?.id, activeDrug?.isAiGenerated, activeDrug?.generativeMechanism]);

  const handleTogglePlay = () => {
    if (progress >= 0.99 && !isPlaying) {
      handleReplay();
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const isCompleted = progress >= 0.96;
  const activeStageIdx = progress < 0.34 ? 0 : progress < 0.68 ? 1 : 2;
  const immuneProgress = showImmuneOverlay ? Math.max(0, Math.min(1, (progress - 0.6) / 0.4)) : 0;
  const cellMeta = TARGET_CELL_META[selectedCellType];
  const biochemSteps = useMemo(() => (activeDrug ? resolveCellSteps(activeDrug) : []), [activeDrug]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-4 space-y-4">
      <h1 className="font-display text-lg font-bold text-ink">
        {TARGET_CELL_LIST.length} Layouts Exclusivos de Células Humanas, Pâncreas &amp; Microrganismos
      </h1>

      {/* 30 Cell Selector Chips */}
      <div className="flex flex-wrap gap-1.5">
        {TARGET_CELL_LIST.map((cell) => {
          const active = cell.type === selectedCellType;
          return (
            <button
              key={cell.type}
              type="button"
              onClick={() => onSelectCellType(cell.type)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface border-outline text-ink hover:bg-surface-variant'
              }`}
            >
              {cell.displayName}
            </button>
          );
        })}
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Interactive Diagram + Drugs for Cell */}
        <div className="lg:col-span-7 space-y-4">
          <section className="rounded-2xl border border-outline bg-surface p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold text-primary">
                  {cellMeta.displayName}
                </h2>
                <p className="text-xs text-ink-muted">
                  {cellMeta.categoryLabel} • {cellMeta.keyOrganelle}
                </p>
              </div>
              <span className="shrink-0 px-2.5 py-1 rounded-lg bg-secondary/15 text-secondary text-xs font-bold">
                {drugsForCell.length} fármacos
              </span>
            </div>

            {/* Microbe Subtype Chips */}
            {selectedCellType === TargetCellType.BACTERIA && (
              <MicrobeSubtypeBar
                items={Object.values(BacteriaSubtype)}
                selected={bacteriaSubtype}
                getLabel={(s) => BACTERIA_SUBTYPE_META[s].displayName}
                desc={BACTERIA_SUBTYPE_META[bacteriaSubtype].shortDesc}
                accentClass="text-secondary"
                onSelect={setBacteriaSubtype}
              />
            )}
            {selectedCellType === TargetCellType.PROTOZOARIO && (
              <MicrobeSubtypeBar
                items={Object.values(ProtozoaSubtype)}
                selected={protozoaSubtype}
                getLabel={(s) => PROTOZOA_SUBTYPE_META[s].displayName}
                desc={PROTOZOA_SUBTYPE_META[protozoaSubtype].shortDesc}
                accentClass="text-primary"
                onSelect={setProtozoaSubtype}
              />
            )}
            {selectedCellType === TargetCellType.FUNGO && (
              <MicrobeSubtypeBar
                items={Object.values(FungusSubtype)}
                selected={fungusSubtype}
                getLabel={(s) => FUNGUS_SUBTYPE_META[s].displayName}
                desc={FUNGUS_SUBTYPE_META[fungusSubtype].shortDesc}
                accentClass="text-amber"
                onSelect={setFungusSubtype}
              />
            )}
            {selectedCellType === TargetCellType.VIRUS && (
              <MicrobeSubtypeBar
                items={Object.values(VirusSubtype)}
                selected={virusSubtype}
                getLabel={(s) => VIRUS_SUBTYPE_META[s].displayName}
                desc={VIRUS_SUBTYPE_META[virusSubtype].shortDesc}
                accentClass="text-primary"
                onSelect={setVirusSubtype}
              />
            )}
            {selectedCellType === TargetCellType.HELMINTO && (
              <MicrobeSubtypeBar
                items={Object.values(HelminthSubtype)}
                selected={helminthSubtype}
                getLabel={(s) => HELMINTH_SUBTYPE_META[s].displayName}
                desc={HELMINTH_SUBTYPE_META[helminthSubtype].shortDesc}
                accentClass="text-secondary"
                onSelect={setHelminthSubtype}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="flex-1 min-w-[200px] rounded-xl px-3 py-1.5 border text-xs font-bold flex items-center justify-between gap-2"
                style={{
                  backgroundColor: `${mechanismProfile.accentColor}1F`,
                  borderColor: `${mechanismProfile.accentColor}59`,
                  color: mechanismProfile.accentColor,
                }}
              >
                <span className="truncate">
                  Mecanismo Animado: {mechanismProfile.title}
                </span>
                {mechanismProfile.isExclusiveGenerative && (
                  <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-bg/70 text-[10px] font-bold">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>
                      {activeDrug?.generativeMechanism
                        ? 'IA Generativa Exclusiva'
                        : 'Exclusivo'}
                    </span>
                  </span>
                )}
              </div>
              {activeDrug?.isAiGenerated && (
                <button
                  type="button"
                  disabled={isGeneratingMechanism}
                  onClick={() => void triggerGenerateExclusiveMechanism(activeDrug, true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-primary/45 bg-primary/10 text-primary hover:bg-primary/20 disabled:opacity-50 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  title="Gerar simulação molecular exclusiva baseada no mecanismo real deste fármaco"
                >
                  {isGeneratingMechanism ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isGeneratingMechanism
                      ? 'Gerando IA...'
                      : activeDrug.generativeMechanism
                        ? 'Regenerar IA'
                        : 'Gerar Simulação IA'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowImmuneOverlay((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  showImmuneOverlay
                    ? 'bg-secondary/15 border-secondary/45 text-secondary'
                    : 'bg-surface-variant border-outline text-ink-muted'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Resposta Imune</span>
              </button>
            </div>
            {mechAiError && (
              <p className="text-xs font-medium text-danger px-1">{mechAiError}</p>
            )}

            {/* Diagram Canvas */}
            <div className="w-full h-[300px] sm:h-[335px] rounded-xl overflow-hidden bg-bg border border-outline/60">
              <TargetCellDiagramCanvas
                cellType={selectedCellType}
                drugName={activeDrug?.name ?? cellMeta.displayName}
                progress={progress}
                mechanismProfile={mechanismProfile}
                molecularFormula={activeDrug?.molecularFormula ?? ''}
                biochemSteps={biochemSteps}
                bacteriaSubtype={bacteriaSubtype}
                protozoaSubtype={protozoaSubtype}
                fungusSubtype={fungusSubtype}
                virusSubtype={virusSubtype}
                helminthSubtype={helminthSubtype}
                immuneOverlay={
                  showImmuneOverlay ? { outcome: immuneOutcome, progress: immuneProgress } : null
                }
                isDark={isDark}
                onStageSelected={jumpToStage}
              />
            </div>

            {/* Animation Controls */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="w-11 h-11 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center hover:opacity-90 shrink-0 cursor-pointer"
                aria-label={isPlaying ? 'Pausar mecanismo' : 'Reproduzir mecanismo'}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
              <button
                type="button"
                onClick={handleReplay}
                className="w-11 h-11 rounded-full bg-surface-variant text-primary flex items-center justify-center hover:opacity-90 shrink-0 cursor-pointer"
                aria-label="Repetir ação farmacológica"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={progress}
                onChange={(e) => {
                  setIsPlaying(false);
                  setProgress(parseFloat(e.target.value));
                }}
                className="flex-1 accent-cyan-400 cursor-pointer"
                aria-label="Progresso da cascata bioquímica"
              />
            </div>

            {/* Stage Chips */}
            <div className="flex flex-wrap gap-1.5">
              {mechanismProfile.stageLabels.map((label, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => jumpToStage(idx)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                    activeStageIdx === idx
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-bg border-outline text-ink-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {isCompleted && activeDrug && (
              <div className="flex items-start gap-2 rounded-xl bg-secondary/14 border border-secondary/45 p-3">
                <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                <p className="text-xs text-ink">
                  <span className="font-bold">Desfecho bem-sucedido:</span> {activeDrug.cellularEffect}
                </p>
              </div>
            )}
          </section>

          {/* Drugs acting on selected cell */}
          {drugsForCell.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-bold text-primary">
                Fármacos atuantes em {cellMeta.displayName}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {drugsForCell.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onSelectDrug(d)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      d.id === activeDrug?.id
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface border-outline text-ink hover:bg-surface-variant'
                    }`}
                  >
                    {d.name}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right: Biochemical Mechanism Details & Immunological Outcome */}
        {activeDrug && (
          <div className="lg:col-span-5 space-y-4">
            <section className="rounded-2xl bg-surface-variant border border-outline/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-primary min-w-0 truncate">
                  {activeDrug.name} ({activeDrug.drugBankId})
                </h3>
                <div className="flex items-center gap-1.5 shrink-0">
                  {activeDrug.molecularFormula && (
                    <span className="px-2 py-0.5 rounded-md bg-primary/15 text-primary font-mono text-[11px] font-bold">
                      {activeDrug.molecularFormula}
                    </span>
                  )}
                  {onToggleFavorite && (
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(activeDrug)}
                      className={`p-1.5 rounded-lg border cursor-pointer ${
                        isActiveFavorite
                          ? 'bg-secondary/15 border-secondary/45 text-secondary'
                          : 'bg-surface border-outline text-ink-muted hover:text-ink'
                      }`}
                      title={isActiveFavorite ? 'Remover dos favoritos' : 'Favoritar fármaco'}
                      aria-label={isActiveFavorite ? 'Remover dos favoritos' : 'Favoritar fármaco'}
                    >
                      {isActiveFavorite ? (
                        <BookmarkCheck className="w-4 h-4" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {selectedCellType === TargetCellType.BACTERIA && (
                <p className="text-xs font-semibold text-secondary">
                  Morfologia: {BACTERIA_SUBTYPE_META[bacteriaSubtype].displayName} —{' '}
                  {BACTERIA_SUBTYPE_META[bacteriaSubtype].shortDesc}
                </p>
              )}
              {selectedCellType === TargetCellType.PROTOZOARIO && (
                <p className="text-xs font-semibold text-primary">
                  Espécie: {PROTOZOA_SUBTYPE_META[protozoaSubtype].displayName} —{' '}
                  {PROTOZOA_SUBTYPE_META[protozoaSubtype].shortDesc}
                </p>
              )}
              {selectedCellType === TargetCellType.FUNGO && (
                <p className="text-xs font-semibold text-amber">
                  Morfologia: {FUNGUS_SUBTYPE_META[fungusSubtype].displayName} —{' '}
                  {FUNGUS_SUBTYPE_META[fungusSubtype].shortDesc}
                </p>
              )}
              {selectedCellType === TargetCellType.VIRUS && (
                <p className="text-xs font-semibold text-primary">
                  Família Viral: {VIRUS_SUBTYPE_META[virusSubtype].displayName} —{' '}
                  {VIRUS_SUBTYPE_META[virusSubtype].shortDesc}
                </p>
              )}
              {selectedCellType === TargetCellType.HELMINTO && (
                <p className="text-xs font-semibold text-secondary">
                  Classe: {HELMINTH_SUBTYPE_META[helminthSubtype].displayName} —{' '}
                  {HELMINTH_SUBTYPE_META[helminthSubtype].shortDesc}
                </p>
              )}

              {activeDrug.drugBankSourceNote && (
                <p className="text-[11px] text-ink-muted">
                  Origem: {activeDrug.drugBankSourceNote}
                </p>
              )}

              <div className="text-xs font-bold text-secondary">
                Alvo Molecular: {activeDrug.molecularTarget}
              </div>
              <p className="text-sm text-ink leading-relaxed">{activeDrug.mechanismOfAction}</p>

              <div className="rounded-xl bg-bg border border-outline/60 p-3 space-y-1.5">
                <div className="text-[11px] font-bold text-primary">
                  Cascata Bioquímica Intracelular ({cellMeta.displayName})
                </div>
                <ol className="space-y-1">
                  {biochemSteps.map((stepText, idx) => (
                    <li key={idx} className="text-xs text-ink">
                      {idx + 1}. {stepText.replace(new RegExp(`^${idx + 1}\\.\\s*`), '')}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-xl bg-bg border border-outline/60 p-3 space-y-1">
                <div className="text-[11px] font-bold text-amber">Reação Química no Alvo</div>
                <p className="text-xs font-mono text-ink leading-relaxed">
                  {activeDrug.chemicalReaction}
                </p>
              </div>

              <p className="text-xs text-ink leading-relaxed">
                <span className="font-bold">Efeito Celular:</span> {activeDrug.cellularEffect}
              </p>
            </section>

            {/* Immunological Resolution Card */}
            <section className="rounded-2xl border border-secondary/35 bg-surface p-4 space-y-2">
              <div className="flex items-center gap-2 text-secondary">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <h3 className="text-xs font-bold uppercase tracking-wide">
                  {immuneOutcome.isPathogenOrTumorClearance
                    ? 'Clearance Imune Pós-Ação'
                    : 'Homeostase & Resolução Imunológica'}
                </h3>
              </div>
              <p className="text-xs text-ink">
                <span className="font-bold text-primary">Célula Efetora:</span>{' '}
                {immuneOutcome.effectorCell}
              </p>
              <p className="text-xs text-ink-muted">
                <span className="font-bold text-ink">Via Imune:</span> {immuneOutcome.immunePathway}
              </p>
              <p className="text-xs text-ink-muted">{immuneOutcome.finalResolution}</p>
            </section>

            {onToggleFavorite && onSaveStudyNote && (
              <StudyNoteCard
                drug={activeDrug}
                existingNote={activeStudyNote}
                isFavorite={isActiveFavorite}
                onToggleFavorite={onToggleFavorite}
                onSaveNote={onSaveStudyNote}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

function MicrobeSubtypeBar<T extends string>({
  items,
  selected,
  getLabel,
  desc,
  accentClass,
  onSelect,
}: {
  items: T[];
  selected: T;
  getLabel: (item: T) => string;
  desc: string;
  accentClass: string;
  onSelect: (item: T) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-1.5">
        {items.map((sub) => (
          <button
            key={sub}
            type="button"
            onClick={() => onSelect(sub)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
              sub === selected
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-bg border-outline text-ink-muted hover:text-ink'
            }`}
          >
            {getLabel(sub)}
          </button>
        ))}
      </div>
      <p className={`text-[11px] font-medium ${accentClass}`}>{desc}</p>
    </div>
  );
}
