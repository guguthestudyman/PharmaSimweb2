import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookmarkCheck,
  Bot,
  Check,
  ExternalLink,
  FlaskConical,
  Mic,
  Microscope,
  Pause,
  Play,
  Save,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  TARGET_CELL_META,
  VIRTUAL_ORGAN_LIST,
  VIRTUAL_ORGAN_META,
  VirtualOrgan,
  resolveCellType,
  resolveOrgan,
  type DrugEntity,
} from '../types/pharma';
import {
  PATIENT_PROFILE_META,
  REGIMEN_MODE_META,
  type CypModulatorMode,
  type PatientPhysiologyProfile,
  type PkRegimenMode,
  type StudyNote,
  type StudyTag,
} from '../types/clinical';
import { VirtualHumanCanvas } from '../components/VirtualHumanCanvas';
import { PkCurveCanvas } from '../components/PkCurveCanvas';
import { StudyNoteCard } from '../components/StudyNoteCard';
import {
  computeConcentrationAtTime,
  computeEffectivePkParams,
  computePkTelemetryMetrics,
} from '../utils/pkMath';
import { cleanSpokenDrugQuery, useVoiceInput } from '../utils/voiceCommands';

interface VirtualBodyScreenProps {
  drugs: DrugEntity[];
  selectedDrug: DrugEntity | null;
  secondaryDrugId: string;
  selectedOrgan: VirtualOrgan;
  pkTimeHours: number;
  isPkPlaying: boolean;
  doseFactor: number;
  regimenMode: PkRegimenMode;
  patientProfile: PatientPhysiologyProfile;
  cypModulator: CypModulatorMode;
  isDark: boolean;
  isFavorite: boolean;
  studyNote: StudyNote | undefined;
  onSelectDrug: (drug: DrugEntity) => void;
  onSelectSecondaryDrugId: (id: string) => void;
  onSelectOrgan: (organ: VirtualOrgan) => void;
  onPkTimeChanged: (hours: number) => void;
  onTogglePkPlay: () => void;
  onDoseFactorChanged: (factor: number) => void;
  onRegimenModeChanged: (mode: PkRegimenMode) => void;
  onPatientProfileChanged: (profile: PatientPhysiologyProfile) => void;
  onCypModulatorChanged: (mod: CypModulatorMode) => void;
  onNavigateToCells: () => void;
  onNavigateToHepatocyte: () => void;
  onOpenAiDialog: () => void;
  onOpenAiDialogWithQuery: (query: string) => void;
  onOpenClinicalAi: () => void;
  onVoiceFeedback: (msg: string) => void;
  onToggleFavorite: (drug: DrugEntity) => void;
  onSaveStudyNote: (drug: DrugEntity, tag: StudyTag, content: string) => Promise<void>;
  onSaveSimulationSnapshot: (title: string, notes: string) => Promise<void>;
}

const DOSE_FACTORS = [0.5, 1.0, 1.5, 2.0];
const REGIMENS: PkRegimenMode[] = ['SINGLE', 'MULTI_12H', 'MULTI_24H'];
const PATIENT_PROFILES: PatientPhysiologyProfile[] = [
  'NORMAL',
  'RENAL_MOD',
  'HEPATIC_MOD',
  'ELDERLY',
];

export const VirtualBodyScreen: React.FC<VirtualBodyScreenProps> = ({
  drugs,
  selectedDrug,
  secondaryDrugId,
  selectedOrgan,
  pkTimeHours,
  isPkPlaying,
  doseFactor,
  regimenMode,
  patientProfile,
  cypModulator,
  isDark,
  isFavorite,
  studyNote,
  onSelectDrug,
  onSelectSecondaryDrugId,
  onSelectOrgan,
  onPkTimeChanged,
  onTogglePkPlay,
  onDoseFactorChanged,
  onRegimenModeChanged,
  onPatientProfileChanged,
  onCypModulatorChanged,
  onNavigateToCells,
  onNavigateToHepatocyte,
  onOpenAiDialog,
  onOpenAiDialogWithQuery,
  onOpenClinicalAi,
  onVoiceFeedback,
  onToggleFavorite,
  onSaveStudyNote,
  onSaveSimulationSnapshot,
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [simTitle, setSimTitle] = useState('');
  const [simNotes, setSimNotes] = useState('');
  const [savingSim, setSavingSim] = useState(false);

  const featuredDrugs = useMemo(
    () => drugs.filter((d) => d.isFeaturedDocDrug || d.isAiGenerated),
    [drugs]
  );

  const secondaryDrug = useMemo(
    () =>
      secondaryDrugId && selectedDrug && secondaryDrugId !== selectedDrug.id
        ? drugs.find((d) => d.id === secondaryDrugId) ?? null
        : null,
    [drugs, secondaryDrugId, selectedDrug]
  );

  const effectivePk = useMemo(
    () =>
      selectedDrug
        ? computeEffectivePkParams(selectedDrug, patientProfile, cypModulator)
        : null,
    [selectedDrug, patientProfile, cypModulator]
  );

  const telemetry = useMemo(
    () =>
      selectedDrug
        ? computePkTelemetryMetrics(
            selectedDrug,
            doseFactor,
            regimenMode,
            patientProfile,
            cypModulator
          )
        : null,
    [selectedDrug, doseFactor, regimenMode, patientProfile, cypModulator]
  );

  if (!selectedDrug || !effectivePk || !telemetry) return null;

  const primaryOrgan = resolveOrgan(selectedDrug);
  const primaryCell = resolveCellType(selectedDrug);
  const maxHours = REGIMEN_MODE_META[regimenMode].maxHours;
  const clampedTime = Math.min(maxHours, pkTimeHours);
  const plasmaLevel = computeConcentrationAtTime(
    selectedDrug,
    clampedTime,
    doseFactor,
    regimenMode,
    patientProfile,
    cypModulator
  );

  const drugBankUrl = selectedDrug.drugBankId.startsWith('DB')
    ? `https://go.drugbank.com/drugs/${selectedDrug.drugBankId}`
    : `https://go.drugbank.com/unearth/q?query=${encodeURIComponent(selectedDrug.name)}`;

  const windowStatusLabel =
    telemetry.peakStatus === 'TOXIC'
      ? '▲ Acima da MTC (Risco Tóxico)'
      : telemetry.peakStatus === 'SUBTHERAPEUTIC'
      ? '▼ Abaixo da CME'
      : '● Dentro da Janela Terapêutica';

  const windowStatusClass =
    telemetry.peakStatus === 'TOXIC'
      ? 'text-danger'
      : telemetry.peakStatus === 'SUBTHERAPEUTIC'
      ? 'text-amber'
      : 'text-secondary';

  const handleOpenSaveSim = () => {
    setSimTitle(
      `${selectedDrug.name} · ${PATIENT_PROFILE_META[patientProfile].shortLabel} · ${REGIMEN_MODE_META[regimenMode].shortLabel}`
    );
    setSimNotes('');
    setSaveDialogOpen(true);
  };

  const handleConfirmSaveSim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSim(true);
    try {
      await onSaveSimulationSnapshot(simTitle, simNotes);
      setSaveDialogOpen(false);
    } finally {
      setSavingSim(false);
    }
  };

  const renderNonPrimaryOrganNote = () => {
    if (selectedOrgan === primaryOrgan) {
      return (
        <p className="text-xs font-bold text-secondary">
          Local Primário de Ação: {selectedDrug.molecularTarget}
        </p>
      );
    }
    let text = `Alvo principal: ${VIRTUAL_ORGAN_META[primaryOrgan].displayName} (${TARGET_CELL_META[primaryCell].displayName})`;
    if (selectedOrgan === VirtualOrgan.FIGADO) {
      text = `Metabolismo Hepático: ${selectedDrug.phase1Pathway} / ${selectedDrug.phase2Pathway}`;
    } else if (selectedOrgan === VirtualOrgan.RINS) {
      text = `Depuração: ${selectedDrug.biliaryRenalSplit}`;
    } else if (selectedOrgan === VirtualOrgan.INTESTINO) {
      text = `Absorção (${selectedDrug.route}): F = ${effectivePk.effectiveBioavailabilityPercent}%`;
    }
    return <p className="text-sm text-ink">{text}</p>;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-4 space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-lg font-bold text-ink">
          Simulador Farmacocinético &amp; Atlas Anatômico
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(selectedDrug)}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              isFavorite
                ? 'bg-primary-container text-on-primary-container border-primary/50'
                : 'bg-surface border-outline text-ink hover:bg-surface-variant'
            }`}
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>{isFavorite ? 'Favorito' : 'Favoritar'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenSaveSim}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-outline bg-surface hover:bg-surface-variant text-xs font-semibold text-ink cursor-pointer whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5 text-primary" />
            <span>Salvar Simulação</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPicker(true)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Trocar Fármaco ({drugs.length})</span>
          </button>
        </div>
      </div>

      {/* Featured & AI Shortcuts */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {featuredDrugs.map((d) => {
          const isSelected = d.id === selectedDrug.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDrug(d)}
              className={`min-h-[38px] shrink-0 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface border-outline text-ink hover:bg-surface-variant'
              }`}
            >
              {d.isAiGenerated ? `IA · ${d.name}` : d.name}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenAiDialog}
          className="min-h-[38px] shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline bg-surface text-xs font-semibold text-primary hover:border-primary cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>+ Fármaco IA</span>
        </button>
      </div>

      {/* Active Drug Clinical Header */}
      <section className="rounded-2xl bg-surface border border-outline p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink truncate">
              {selectedDrug.name}
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted">
              {selectedDrug.drugClass} · <span className="font-mono">{selectedDrug.drugBankId}</span>
              {selectedDrug.molecularFormula ? ` · ${selectedDrug.molecularFormula}` : ''}
            </p>
          </div>
          <a
            href={drugBankUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[38px] shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline bg-surface-variant text-ink text-xs font-semibold hover:border-primary/60 whitespace-nowrap"
          >
            <span>DrugBank</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Clean Tabular Telemetry Strip */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 pt-2 border-t border-outline/60">
          <MetricCell label="Via" value={selectedDrug.route} />
          <MetricCell
            label="Biodisp. (F)"
            value={`${effectivePk.effectiveBioavailabilityPercent}%`}
            delta={
              effectivePk.effectiveBioavailabilityPercent !== selectedDrug.bioavailabilityPercent
                ? `basal ${selectedDrug.bioavailabilityPercent}%`
                : undefined
            }
          />
          <MetricCell label="Tmax" value={`${selectedDrug.tmaxHours} h`} />
          <MetricCell
            label="Meia-vida (t½)"
            value={`${effectivePk.effectiveHalfLifeHours} h`}
            delta={
              effectivePk.effectiveHalfLifeHours !== selectedDrug.halfLifeHours
                ? `basal ${selectedDrug.halfLifeHours}h`
                : undefined
            }
          />
          <MetricCell label="Vd (70 kg)" value={`${Math.round(selectedDrug.vdLiters)} L`} />
          <MetricCell label="Lig. Proteica" value={`${selectedDrug.proteinBindingPercent}%`} />
        </div>
      </section>

      {/* Main Split: Virtual Body Atlas + Upgraded PK Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Left: Virtual Human Canvas */}
        <section className="rounded-2xl border border-outline bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink">Atlas Anatômico Virtual (Toque no Órgão)</h3>
            <span className="text-xs font-semibold text-secondary">
              Alvo: {VIRTUAL_ORGAN_META[primaryOrgan].displayName}
            </span>
          </div>

          <div className="w-full h-[430px] sm:h-[490px] rounded-xl overflow-hidden bg-bg border border-outline/60">
            <VirtualHumanCanvas
              drug={selectedDrug}
              selectedOrgan={selectedOrgan}
              doseFactor={doseFactor}
              pkTimeHours={clampedTime}
              isDark={isDark}
              onOrganSelected={onSelectOrgan}
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {VIRTUAL_ORGAN_LIST.map((organ) => {
              const active = organ.type === selectedOrgan;
              return (
                <button
                  key={organ.type}
                  type="button"
                  onClick={() => onSelectOrgan(organ.type)}
                  className={`min-h-[36px] shrink-0 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-bg border-outline text-ink-muted hover:text-ink'
                  }`}
                >
                  {organ.displayName}
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Multi-Dose PK Curve + Clinical Presets + Organ Inspector */}
        <div className="space-y-4">
          <section className="rounded-2xl border border-outline bg-surface p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-ink">
                  Simulador PK · {REGIMEN_MODE_META[regimenMode].label}
                </h3>
                <p className="text-xs font-mono-num font-semibold text-primary mt-0.5">
                  t = {clampedTime.toFixed(1)}h · Cp = {Math.round(plasmaLevel * 100)}% Cmax · Dose{' '}
                  {doseFactor.toFixed(1)}x
                </p>
              </div>
              <button
                type="button"
                onClick={onTogglePkPlay}
                className="min-w-[44px] min-h-[44px] rounded-full bg-primary-container text-on-primary-container flex items-center justify-center hover:opacity-90 cursor-pointer shrink-0"
                aria-label={isPkPlaying ? 'Pausar PK' : 'Reproduzir PK'}
              >
                {isPkPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
            </div>

            {/* Regimen Mode Segmented Toggle */}
            <div className="flex flex-wrap items-center gap-1.5">
              {REGIMENS.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onRegimenModeChanged(mode)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    regimenMode === mode
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-bg border-outline text-ink-muted hover:text-ink'
                  }`}
                >
                  {REGIMEN_MODE_META[mode].shortLabel}
                </button>
              ))}
            </div>

            {/* PK Canvas */}
            <div className="w-full h-48 rounded-xl overflow-hidden bg-bg border border-outline/60">
              <PkCurveCanvas
                drug={selectedDrug}
                secondaryDrug={secondaryDrug}
                pkTimeHours={clampedTime}
                doseFactor={doseFactor}
                regimenMode={regimenMode}
                patientProfile={patientProfile}
                cypModulator={cypModulator}
                isDark={isDark}
                onTimeScrub={onPkTimeChanged}
              />
            </div>

            {/* Time Scrubber */}
            <div className="space-y-1">
              <input
                type="range"
                min={0}
                max={maxHours}
                step={0.2}
                value={clampedTime}
                onChange={(e) => onPkTimeChanged(parseFloat(e.target.value))}
                className="w-full accent-sky-600 dark:accent-cyan-400 cursor-pointer"
                aria-label="Tempo pós-dose em horas"
              />
              <div className="flex justify-between text-[11px] font-mono-num text-ink-muted">
                <span>0h</span>
                <span>{Math.round(maxHours / 2)}h</span>
                <span>{maxHours}h</span>
              </div>
            </div>

            {/* Telemetry Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-outline/60 text-xs">
              <div>
                <div className="text-ink-muted">Pico (Cmax)</div>
                <div className="font-mono-num font-bold text-ink">
                  {Math.round(telemetry.cmax * 100)}%
                </div>
              </div>
              <div>
                <div className="text-ink-muted">Vale final</div>
                <div className="font-mono-num font-bold text-ink">
                  {Math.round(telemetry.trough * 100)}%
                </div>
              </div>
              <div>
                <div className="text-ink-muted">AUC relativa</div>
                <div className="font-mono-num font-bold text-ink">
                  {telemetry.auc.toFixed(1)} u·h
                </div>
              </div>
              <div>
                <div className="text-ink-muted">Na janela</div>
                <div className="font-mono-num font-bold text-ink">
                  {telemetry.timeInWindowPercent}% do tempo
                </div>
              </div>
            </div>
            <div className={`text-xs font-bold ${windowStatusClass}`}>{windowStatusLabel}</div>

            {/* Dose & Patient Physiology Controls */}
            <div className="space-y-2.5 pt-2 border-t border-outline/60">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-ink-muted">Dose:</span>
                {DOSE_FACTORS.map((factor) => (
                  <button
                    key={factor}
                    type="button"
                    onClick={() => onDoseFactorChanged(factor)}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                      doseFactor === factor
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-bg border-outline text-ink hover:bg-surface-variant'
                    }`}
                  >
                    {factor.toFixed(1)}x
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-ink-muted">
                  Perfil Fisiológico do Paciente:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PATIENT_PROFILES.map((profile) => (
                    <button
                      key={profile}
                      type="button"
                      onClick={() => onPatientProfileChanged(profile)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                        patientProfile === profile
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-bg border-outline text-ink hover:bg-surface-variant'
                      }`}
                    >
                      {PATIENT_PROFILE_META[profile].shortLabel}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-ink-muted">{effectivePk.adjustmentReason}</p>
              </div>

              {/* CYP Modulator & Secondary Comparator */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="pk-cyp-mod" className="text-xs font-semibold text-ink-muted">
                    Modulador CYP450
                  </label>
                  <select
                    id="pk-cyp-mod"
                    value={cypModulator}
                    onChange={(e) => onCypModulatorChanged(e.target.value as CypModulatorMode)}
                    className="w-full min-h-[40px] rounded-xl border border-outline bg-bg px-2.5 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
                  >
                    <option value="NORMAL">Basal (Sem modulador)</option>
                    <option value="INHIBITOR">+ Inibidor CYP (↑ AUC)</option>
                    <option value="INDUCER">+ Indutor CYP (↓ t½)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="pk-secondary-drug" className="text-xs font-semibold text-ink-muted">
                    Sobreposição na Curva (2º Fármaco)
                  </label>
                  <select
                    id="pk-secondary-drug"
                    value={secondaryDrug?.id ?? ''}
                    onChange={(e) => onSelectSecondaryDrugId(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-outline bg-bg px-2.5 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
                  >
                    <option value="">Nenhum (curva única)</option>
                    {drugs
                      .filter((d) => d.id !== selectedDrug.id)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} (t½ {d.halfLifeHours}h)
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* Organ & Mechanism Card */}
          <section className="rounded-2xl bg-surface border border-outline p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-primary">
              Órgão Inspecionado: {VIRTUAL_ORGAN_META[selectedOrgan].displayName}
            </h3>
            <p className="text-xs text-ink-muted">
              {VIRTUAL_ORGAN_META[selectedOrgan].physiologicalRole}
            </p>
            {renderNonPrimaryOrganNote()}

            <div className="pt-1">
              <div className="text-xs font-bold text-ink">Mecanismo de Ação</div>
              <p className="text-sm text-ink leading-relaxed mt-0.5">
                {selectedDrug.mechanismOfAction}
              </p>
            </div>

            <div className="rounded-xl bg-surface-variant p-3 space-y-1">
              <div className="text-xs font-bold text-amber">Reação Química / Molecular</div>
              <p className="text-xs font-mono text-ink leading-relaxed">
                {selectedDrug.chemicalReaction}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <button
                type="button"
                onClick={onNavigateToCells}
                className="min-h-[42px] px-3 rounded-xl bg-primary text-on-primary font-semibold text-xs inline-flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer"
              >
                <Microscope className="w-4 h-4 shrink-0" />
                <span className="truncate">{TARGET_CELL_META[primaryCell].displayName}</span>
              </button>
              <button
                type="button"
                onClick={onNavigateToHepatocyte}
                className="min-h-[42px] px-3 rounded-xl border border-outline bg-surface-variant text-ink font-semibold text-xs inline-flex items-center justify-center gap-1.5 hover:border-primary/60 cursor-pointer"
              >
                <FlaskConical className="w-4 h-4 text-amber shrink-0" />
                <span>Hepatócito CYP</span>
              </button>
              <button
                type="button"
                onClick={onOpenClinicalAi}
                className="min-h-[42px] px-3 rounded-xl border border-primary/40 bg-primary-container/60 text-on-primary-container font-semibold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-primary-container cursor-pointer"
              >
                <Bot className="w-4 h-4 shrink-0" />
                <span>Consultar IA</span>
              </button>
            </div>
          </section>

          {/* Study Notes Card synced per drug */}
          <StudyNoteCard
            drug={selectedDrug}
            existingNote={studyNote}
            isFavorite={isFavorite}
            onToggleFavorite={onToggleFavorite}
            onSaveNote={onSaveStudyNote}
          />
        </div>
      </div>

      {/* Save Simulation Snapshot Modal */}
      {saveDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => void handleConfirmSaveSim(e)}
            className="w-full max-w-md rounded-2xl border border-outline bg-surface text-ink shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-outline">
              <h2 className="text-base font-bold">Salvar Cenário PK</h2>
              <button
                type="button"
                onClick={() => setSaveDialogOpen(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div className="space-y-1">
                <label htmlFor="sim-title" className="text-xs font-semibold text-ink-muted">
                  Título da Simulação
                </label>
                <input
                  id="sim-title"
                  type="text"
                  required
                  maxLength={120}
                  value={simTitle}
                  onChange={(e) => setSimTitle(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-outline bg-bg px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="sim-notes" className="text-xs font-semibold text-ink-muted">
                  Observação Clínica (opcional)
                </label>
                <textarea
                  id="sim-notes"
                  rows={2}
                  maxLength={500}
                  value={simNotes}
                  onChange={(e) => setSimNotes(e.target.value)}
                  placeholder="Ex.: Observar acúmulo na dose q12h com ClCr 35 mL/min..."
                  className="w-full rounded-xl border border-outline bg-bg px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
              <div className="text-xs text-ink-muted">
                {selectedDrug.name}
                {secondaryDrug ? ` + ${secondaryDrug.name}` : ''} ·{' '}
                {REGIMEN_MODE_META[regimenMode].shortLabel} · {PATIENT_PROFILE_META[patientProfile].shortLabel}
              </div>
            </div>
            <div className="px-5 py-3 border-t border-outline flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSaveDialogOpen(false)}
                className="min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-semibold text-ink-muted hover:bg-surface-variant cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingSim || !simTitle.trim()}
                className="min-h-[40px] px-4 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {savingSim ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showPicker && (
        <CatalogPickerModal
          drugs={drugs}
          selectedDrugId={selectedDrug.id}
          onSelectDrug={(d) => {
            onSelectDrug(d);
            setShowPicker(false);
          }}
          onOpenAiWithQuery={(q) => {
            setShowPicker(false);
            onOpenAiDialogWithQuery(q);
          }}
          onVoiceFeedback={onVoiceFeedback}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
};

const MetricCell: React.FC<{
  label: string;
  value: string;
  delta?: string;
}> = ({ label, value, delta }) => (
  <div>
    <div className="text-[11px] font-medium text-ink-muted">{label}</div>
    <div className="text-sm sm:text-base font-mono-num font-bold text-ink">{value}</div>
    {delta && <div className="text-[10px] font-mono-num text-amber">{delta}</div>}
  </div>
);

const CatalogPickerModal: React.FC<{
  drugs: DrugEntity[];
  selectedDrugId: string;
  onSelectDrug: (drug: DrugEntity) => void;
  onOpenAiWithQuery: (query: string) => void;
  onVoiceFeedback: (msg: string) => void;
  onClose: () => void;
}> = ({
  drugs,
  selectedDrugId,
  onSelectDrug,
  onOpenAiWithQuery,
  onVoiceFeedback,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const { isListening, startListening } = useVoiceInput(
    (spoken) => {
      const cleaned = cleanSpokenDrugQuery(spoken);
      if (cleaned) setQuery(cleaned);
    },
    onVoiceFeedback
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return drugs;
    return drugs.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.drugClass.toLowerCase().includes(q) ||
        d.drugBankId.toLowerCase().includes(q)
    );
  }, [drugs, query]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-outline bg-surface text-ink shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-outline">
          <h2 className="font-display text-base font-bold">
            Catálogo Farmacológico ({drugs.length})
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 flex-1 overflow-hidden flex flex-col">
          <div className="flex items-center gap-2 rounded-xl border border-outline bg-bg px-3 py-2">
            <Search className="w-4 h-4 text-ink-muted shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrar ou falar fármaco..."
              className="flex-1 bg-transparent text-sm text-ink focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={startListening}
              className={`p-1.5 rounded-lg cursor-pointer ${
                isListening ? 'text-danger bg-danger/15' : 'text-primary hover:bg-primary/10'
              }`}
              aria-label="Buscar no catálogo por voz"
            >
              <Mic className="w-4 h-4" />
            </button>
          </div>

          {filtered.length === 0 && query.trim() && (
            <button
              type="button"
              onClick={() => onOpenAiWithQuery(query.trim())}
              className="w-full min-h-[42px] py-2 px-3 rounded-xl border border-primary/40 bg-primary-container text-on-primary-container text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Adicionar &ldquo;{query.trim()}&rdquo; via DrugBank + IA</span>
            </button>
          )}

          <div className="flex-1 overflow-y-auto divide-y divide-outline/40 pr-1">
            {filtered.map((d) => {
              const current = d.id === selectedDrugId;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDrug(d)}
                  className="w-full min-h-[48px] py-2.5 px-2 flex items-center justify-between gap-2 text-left hover:bg-surface-variant/50 rounded-lg cursor-pointer"
                >
                  <div className="min-w-0">
                    <div
                      className={`text-sm ${
                        current ? 'font-bold text-primary' : 'font-semibold text-ink'
                      }`}
                    >
                      {d.name}
                    </div>
                    <div className="text-xs text-ink-muted truncate">
                      {d.drugClass} · {d.drugBankId}
                    </div>
                  </div>
                  {current && <Check className="w-4 h-4 text-primary shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-outline flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold text-primary hover:bg-surface-variant cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
