import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookmarkCheck,
  NotebookPen,
  Play,
  Trash2,
} from 'lucide-react';
import {
  PATIENT_PROFILE_META,
  REGIMEN_MODE_META,
  STUDY_TAG_LABELS,
  type SavedSimulation,
  type StudyNote,
  type StudyTag,
  type UserFavorite,
} from '../types/clinical';
import type { DrugEntity } from '../types/pharma';

interface SavedWorkspacePanelProps {
  drugs: DrugEntity[];
  favorites: UserFavorite[];
  studyNotes: StudyNote[];
  simulations: SavedSimulation[];
  isCloudSynced: boolean;
  onOpenDrugInSimulator: (drug: DrugEntity) => void;
  onRemoveFavorite: (drug: DrugEntity) => void;
  onLoadSimulation: (sim: SavedSimulation) => void;
  onDeleteSimulation: (simId: string) => void;
}

export const SavedWorkspacePanel: React.FC<SavedWorkspacePanelProps> = ({
  drugs,
  favorites,
  studyNotes,
  simulations,
  isCloudSynced,
  onOpenDrugInSimulator,
  onRemoveFavorite,
  onLoadSimulation,
  onDeleteSimulation,
}) => {
  const [noteTagFilter, setNoteTagFilter] = useState<StudyTag | 'ALL'>('ALL');

  const drugById = useMemo(() => {
    const map = new Map<string, DrugEntity>();
    for (const d of drugs) map.set(d.id, d);
    return map;
  }, [drugs]);

  const filteredNotes = useMemo(() => {
    if (noteTagFilter === 'ALL') return studyNotes;
    return studyNotes.filter((n) => n.studyTag === noteTagFilter);
  }, [studyNotes, noteTagFilter]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span>
          {favorites.length} favoritos · {simulations.length} simulações salvas · {studyNotes.length} notas de estudo
        </span>
        <span className={isCloudSynced ? 'text-secondary font-semibold' : 'text-amber font-semibold'}>
          {isCloudSynced
            ? '● Sincronizado na nuvem'
            : '▲ Salvo neste dispositivo (vincule Google para sincronizar)'}
        </span>
      </div>

      {/* Saved PK Simulations */}
      <div className="rounded-2xl border border-outline bg-surface p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary" />
          <h2 className="text-base font-bold text-ink">Simulações PK Salvas</h2>
        </div>

        {simulations.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Nenhuma simulação salva ainda. Abra o módulo Corpo PK, ajuste o regime ou perfil renal/hepático e clique em &ldquo;Salvar Simulação&rdquo;.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {simulations.map((sim) => (
              <div
                key={sim.id}
                className="rounded-xl border border-outline bg-surface-variant/50 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-sm font-bold text-ink">{sim.title}</div>
                  <div className="text-xs text-ink-muted">
                    {sim.primaryDrugName}
                    {sim.secondaryDrugName ? ` + ${sim.secondaryDrugName}` : ''} ·{' '}
                    {REGIMEN_MODE_META[sim.regimenMode].shortLabel} · Dose{' '}
                    <span className="font-mono-num">{sim.doseFactor.toFixed(1)}x</span>
                  </div>
                  <div className="text-xs text-primary font-medium">
                    {PATIENT_PROFILE_META[sim.patientProfile].label}
                    {sim.cypModulator !== 'NORMAL' ? ` · ${sim.cypModulator}` : ''}
                  </div>
                  {sim.notes && <p className="text-xs text-ink-muted pt-1">{sim.notes}</p>}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-outline/60">
                  <button
                    type="button"
                    onClick={() => onLoadSimulation(sim)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Carregar no Atlas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSimulation(sim.id)}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg text-danger hover:bg-danger/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    aria-label={`Excluir simulação ${sim.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Excluir</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Favorites & Study Notes Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Favorites */}
        <div className="lg:col-span-5 rounded-2xl border border-outline bg-surface p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="w-4 h-4 text-primary" />
            <h2 className="text-base font-bold text-ink">Fármacos Favoritos</h2>
          </div>

          {favorites.length === 0 ? (
            <p className="text-sm text-ink-muted">
              Marque fármacos como favoritos no Corpo PK ou na Tabela Comparativa para acesso rápido aqui.
            </p>
          ) : (
            <div className="divide-y divide-outline/60">
              {favorites.map((fav) => {
                const drug = drugById.get(fav.id);
                return (
                  <div
                    key={fav.id}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      disabled={!drug}
                      onClick={() => drug && onOpenDrugInSimulator(drug)}
                      className="text-left min-w-0 flex-1 hover:text-primary cursor-pointer disabled:opacity-60"
                    >
                      <div className="text-sm font-semibold text-ink truncate">
                        {drug?.name ?? fav.drugName}
                      </div>
                      {drug && (
                        <div className="text-xs text-ink-muted truncate">
                          {drug.drugClass} · t½ {drug.halfLifeHours}h
                        </div>
                      )}
                    </button>
                    {drug && (
                      <button
                        type="button"
                        onClick={() => onRemoveFavorite(drug)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-ink-muted hover:text-danger hover:bg-danger/10 cursor-pointer"
                        title="Remover dos favoritos"
                        aria-label={`Remover ${drug.name} dos favoritos`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Study Notes */}
        <div className="lg:col-span-7 rounded-2xl border border-outline bg-surface p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <NotebookPen className="w-4 h-4 text-primary" />
              <h2 className="text-base font-bold text-ink">Caderno de Notas</h2>
            </div>
            <div className="flex flex-wrap gap-1">
              {(['ALL', 'PROVA', 'PLANTAO', 'REVISAR', 'GERAL'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setNoteTagFilter(t)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                    noteTagFilter === t
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-bg border-outline text-ink-muted hover:text-ink'
                  }`}
                >
                  {t === 'ALL' ? 'Todas' : STUDY_TAG_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          {filteredNotes.length === 0 ? (
            <p className="text-sm text-ink-muted">
              Nenhuma nota encontrada neste filtro. Abra qualquer fármaco para registrar resumos de prova ou plantão.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredNotes.map((note) => {
                const drug = drugById.get(note.id);
                return (
                  <div
                    key={note.id}
                    className="rounded-xl border border-outline bg-surface-variant/50 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={!drug}
                        onClick={() => drug && onOpenDrugInSimulator(drug)}
                        className="text-sm font-bold text-primary hover:underline text-left cursor-pointer disabled:opacity-60"
                      >
                        {drug?.name ?? note.drugName}
                      </button>
                      <span className="text-xs font-semibold text-ink-muted">
                        {STUDY_TAG_LABELS[note.studyTag]}
                      </span>
                    </div>
                    <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
                      {note.content}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
