import React, { useState } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import {
  HEPATOCYTE_ZONE_META,
  HepatocyteCanvas,
  HepatocyteZone,
  type CypModulatorMode,
} from '../components/HepatocyteCanvas';
import { StudyNoteCard } from '../components/StudyNoteCard';
import type { StudyNote, StudyTag } from '../types/clinical';
import type { DrugEntity } from '../types/pharma';

interface HepatocyteScreenProps {
  selectedDrug: DrugEntity | null;
  isDark: boolean;
  cypModulatorMode?: CypModulatorMode;
  isFavorite?: boolean;
  studyNote?: StudyNote;
  onCypModulatorChanged?: (mode: CypModulatorMode) => void;
  onToggleFavorite?: (drug: DrugEntity) => void;
  onSaveStudyNote?: (drug: DrugEntity, tag: StudyTag, content: string) => Promise<void>;
}

const MODULATORS: Array<{ mode: CypModulatorMode; label: string }> = [
  { mode: 'NORMAL', label: 'Estado Basal' },
  { mode: 'INHIBITOR', label: '+ Inibidor CYP (Claritromicina / Cetoconazol)' },
  { mode: 'INDUCER', label: '+ Indutor CYP (Rifampicina / Carbamazepina)' },
];

export const HepatocyteScreen: React.FC<HepatocyteScreenProps> = ({
  selectedDrug,
  isDark,
  cypModulatorMode: externalModulator,
  isFavorite = false,
  studyNote,
  onCypModulatorChanged,
  onToggleFavorite,
  onSaveStudyNote,
}) => {
  const [selectedZone, setSelectedZone] = useState<HepatocyteZone>(HepatocyteZone.PHASE1);
  const [localModulator, setLocalModulator] = useState<CypModulatorMode>('NORMAL');
  const cypModulatorMode = externalModulator ?? localModulator;
  const setCypModulatorMode = (next: CypModulatorMode) => {
    setLocalModulator(next);
    onCypModulatorChanged?.(next);
  };

  if (!selectedDrug) return null;

  const zoneMeta = HEPATOCYTE_ZONE_META[selectedZone];

  return (
    <div className="max-w-7xl mx-auto px-4 py-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-amber">
            Hepatócito Bioquímico — {selectedDrug.name}
          </h1>
          <p className="text-xs text-ink-muted">
            Toque nas estações metabólicas do diagrama para inspecionar reações bioquímicas de Fase I, Fase II e excreção.
          </p>
        </div>
        {onToggleFavorite && (
          <button
            type="button"
            onClick={() => onToggleFavorite(selectedDrug)}
            className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              isFavorite
                ? 'bg-secondary/15 border-secondary/45 text-secondary'
                : 'bg-surface border-outline text-ink hover:bg-surface-variant'
            }`}
          >
            {isFavorite ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            <span>{isFavorite ? 'Favoritado' : 'Favoritar'}</span>
          </button>
        )}
      </div>

      {/* Modulator Simulator Chips */}
      <div className="flex flex-wrap gap-2">
        {MODULATORS.map(({ mode, label }) => (
          <button
            key={mode}
            type="button"
            onClick={() => setCypModulatorMode(mode)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              cypModulatorMode === mode
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface border-outline text-ink hover:bg-surface-variant'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Interactive Hepatocyte Diagram */}
        <section className="lg:col-span-6 rounded-2xl border border-outline bg-surface p-3.5 space-y-3">
          <div className="w-full h-64 sm:h-72 rounded-xl overflow-hidden bg-bg border border-outline/60">
            <HepatocyteCanvas
              drug={selectedDrug}
              selectedZone={selectedZone}
              cypModulatorMode={cypModulatorMode}
              isDark={isDark}
              onZoneSelected={setSelectedZone}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {Object.values(HepatocyteZone).map((zone) => (
              <button
                key={zone}
                type="button"
                onClick={() => setSelectedZone(zone)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  zone === selectedZone
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-bg border-outline text-ink-muted hover:text-ink'
                }`}
              >
                {HEPATOCYTE_ZONE_META[zone].title}
              </button>
            ))}
          </div>

          {cypModulatorMode !== 'NORMAL' && (
            <div
              className={`rounded-xl p-3 border space-y-1 ${
                cypModulatorMode === 'INHIBITOR'
                  ? 'bg-danger/12 border-danger/45'
                  : 'bg-secondary/12 border-secondary/45'
              }`}
            >
              <div
                className={`text-xs font-bold ${
                  cypModulatorMode === 'INHIBITOR' ? 'text-danger' : 'text-secondary'
                }`}
              >
                {cypModulatorMode === 'INHIBITOR'
                  ? 'Simulação: Inibição Enzimática'
                  : 'Simulação: Indução Transcricional (PXR/CAR)'}
              </div>
              <p className="text-xs text-ink leading-relaxed">
                {cypModulatorMode === 'INHIBITOR'
                  ? `Papel CYP de ${selectedDrug.name}: ${selectedDrug.cypRole}. Se for substrato CYP3A4/2D6, a AUC plasmática sobe e há risco de toxicidade; se for pró-fármaco, perde ativação!`
                  : `Rifampicina/Carbamazepina aumentam síntese de CYP3A4/UGT no núcleo do hepatócito, reduzindo meia-vida de substratos como ${selectedDrug.name} (${selectedDrug.cypRole}).`}
              </p>
            </div>
          )}
        </section>

        {/* Right: Biochemical Reaction Cards & Study Notes */}
        <div className="lg:col-span-6 space-y-3">
          <section className="rounded-2xl bg-surface-variant border border-outline/70 p-3.5 space-y-1">
            <h2 className="text-sm font-bold text-primary">{zoneMeta.title}</h2>
            <p className="text-xs text-ink-muted">{zoneMeta.subtitle}</p>
          </section>

          <BiochemReactionCard
            badge="FASE I · OXIDAÇÃO / REDUÇÃO / HIDRÓLISE"
            pathway={selectedDrug.phase1Pathway}
            equation={selectedDrug.phase1Reaction}
            tone="amber"
            highlighted={selectedZone === HepatocyteZone.PHASE1}
          />

          <BiochemReactionCard
            badge="FASE II · CONJUGAÇÃO POLAR"
            pathway={selectedDrug.phase2Pathway}
            equation={selectedDrug.phase2Reaction}
            tone="violet"
            highlighted={selectedZone === HepatocyteZone.PHASE2}
          />

          <section className="rounded-2xl border border-outline bg-surface p-3.5 space-y-2">
            <h3 className="text-sm font-bold text-secondary">Perfil Enzimático &amp; Metabólitos</h3>
            <p className="text-xs sm:text-sm font-semibold text-ink">
              Papel CYP450 / Transportador: {selectedDrug.cypRole}
            </p>
            <p className="text-xs sm:text-sm text-ink">
              Metabólitos Ativos/Tóxicos: {selectedDrug.activeMetabolites}
            </p>
            <p className="text-xs font-semibold text-primary">
              Excreção Biliar vs Renal: {selectedDrug.biliaryRenalSplit}
            </p>
            <p className="text-xs text-ink-muted leading-relaxed">
              Interações &amp; Toxicidade: {selectedDrug.interactionsAndToxicity}
            </p>
          </section>

          {onToggleFavorite && onSaveStudyNote && (
            <StudyNoteCard
              drug={selectedDrug}
              existingNote={studyNote}
              isFavorite={isFavorite}
              onToggleFavorite={onToggleFavorite}
              onSaveNote={onSaveStudyNote}
            />
          )}
        </div>
      </div>
    </div>
  );
};

const BiochemReactionCard: React.FC<{
  badge: string;
  pathway: string;
  equation: string;
  tone: 'amber' | 'violet';
  highlighted: boolean;
}> = ({ badge, pathway, equation, tone, highlighted }) => {
  const borderColor = highlighted
    ? tone === 'amber'
      ? 'border-2 border-amber'
      : 'border-2 border-tertiary'
    : 'border border-outline';
  const badgeColor = tone === 'amber' ? 'text-amber' : 'text-tertiary';

  return (
    <section className={`rounded-2xl bg-surface p-3.5 space-y-2 ${borderColor}`}>
      <div className={`text-[11px] font-bold tracking-wide ${badgeColor}`}>{badge}</div>
      <div className="text-sm font-semibold text-ink">{pathway}</div>
      <div className="rounded-xl bg-bg border border-outline/60 p-2.5 text-xs font-mono text-ink leading-relaxed">
        {equation}
      </div>
    </section>
  );
};
