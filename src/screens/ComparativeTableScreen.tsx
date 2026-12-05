import React from 'react';
import {
  Bookmark,
  BookmarkCheck,
  GitCompareArrows,
  Mic,
  PlayCircle,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ANTIMICROBIAL_SUBTYPE_LABELS,
  AntimicrobialSubtype,
  TARGET_CELL_META,
  THERAPEUTIC_AREA_META,
  TherapeuticArea,
  VIRTUAL_ORGAN_META,
  resolveArea,
  resolveCellType,
  resolveOrgan,
  resolveSubtype,
  type DrugEntity,
} from '../types/pharma';
import { cleanSpokenDrugQuery, useVoiceInput } from '../utils/voiceCommands';

interface ComparativeTableScreenProps {
  drugs: DrugEntity[];
  selectedDrug: DrugEntity | null;
  searchQuery: string;
  areaFilter: TherapeuticArea | null;
  antimicrobialFilter: AntimicrobialSubtype | null;
  favoriteIds: Set<string>;
  favoritesOnly: boolean;
  onToggleFavoritesOnly: () => void;
  onSearchChange: (q: string) => void;
  onAreaFilterChange: (area: TherapeuticArea | null) => void;
  onAntimicrobialFilterChange: (sub: AntimicrobialSubtype | null) => void;
  onSelectDrugForSimulation: (drug: DrugEntity) => void;
  onToggleFavorite: (drug: DrugEntity) => void;
  onCompareInteraction: (drug: DrugEntity) => void;
  onDeleteCustomDrug: (drug: DrugEntity) => void;
  onOpenAiDialog: () => void;
  onOpenAiDialogWithQuery: (query: string) => void;
  onVoiceFeedback: (msg: string) => void;
}

const ANTIMICROBIAL_OPTIONS: AntimicrobialSubtype[] = [
  AntimicrobialSubtype.ANTIBIOTICO,
  AntimicrobialSubtype.ANTIFUNGICO,
  AntimicrobialSubtype.ANTIVIRAL,
  AntimicrobialSubtype.ANTIPARASITARIO,
];

export const ComparativeTableScreen: React.FC<ComparativeTableScreenProps> = ({
  drugs,
  selectedDrug,
  searchQuery,
  areaFilter,
  antimicrobialFilter,
  favoriteIds,
  favoritesOnly,
  onToggleFavoritesOnly,
  onSearchChange,
  onAreaFilterChange,
  onAntimicrobialFilterChange,
  onSelectDrugForSimulation,
  onToggleFavorite,
  onCompareInteraction,
  onDeleteCustomDrug,
  onOpenAiDialog,
  onOpenAiDialogWithQuery,
  onVoiceFeedback,
}) => {
  const { isListening, startListening } = useVoiceInput(
    (spoken) => {
      const cleaned = cleanSpokenDrugQuery(spoken);
      if (cleaned) onSearchChange(cleaned);
    },
    onVoiceFeedback
  );

  const visibleDrugs = favoritesOnly ? drugs.filter((d) => favoriteIds.has(d.id)) : drugs;

  return (
    <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-3 md:h-[calc(100vh-4.5rem)] md:min-h-[540px]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h1 className="font-display text-lg font-bold text-ink truncate">
            Tabela Comparativa Farmacoterapêutica
          </h1>
          <p className="text-xs text-ink-muted tabular-nums">
            {visibleDrugs.length} fármacos exibidos · Toque para simular no Corpo PK ou comparar interações
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAiDialog}
          className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl border border-primary/40 bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>+ Fármaco IA</span>
        </button>
      </div>

      {/* Search Bar with Voice */}
      <div className="flex items-center gap-2 rounded-xl border border-outline bg-surface px-3 py-2 focus-within:border-primary shrink-0">
        <Search className="w-4 h-4 text-ink-muted shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar ou falar fármaco, classe, DrugBank ID, alvo ou CYP..."
          className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="p-1.5 text-ink-muted hover:text-ink cursor-pointer"
            aria-label="Limpar busca"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          onClick={startListening}
          className={`p-2 rounded-lg cursor-pointer ${
            isListening ? 'bg-danger/15 text-danger' : 'text-primary hover:bg-primary/10'
          }`}
          aria-label="Pesquisar fármaco por voz"
        >
          <Mic className="w-4 h-4" />
        </button>
      </div>

      {/* Therapeutic Area Filters + Favorites Toggle */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 shrink-0">
        <button
          type="button"
          onClick={onToggleFavoritesOnly}
          className={`inline-flex items-center gap-1.5 shrink-0 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
            favoritesOnly
              ? 'bg-secondary text-on-secondary border-secondary'
              : 'bg-surface border-outline text-ink hover:bg-surface-variant'
          }`}
        >
          <BookmarkCheck className="w-3.5 h-3.5" />
          <span className="tabular-nums">Favoritos ({favoriteIds.size})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onAreaFilterChange(null);
            onAntimicrobialFilterChange(null);
          }}
          className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
            areaFilter === null && antimicrobialFilter === null
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface border-outline text-ink hover:bg-surface-variant'
          }`}
        >
          Todos
        </button>
        {Object.values(TherapeuticArea).map((area) => (
          <button
            key={area}
            type="button"
            onClick={() => onAreaFilterChange(areaFilter === area ? null : area)}
            className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
              areaFilter === area
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface border-outline text-ink hover:bg-surface-variant'
            }`}
          >
            {THERAPEUTIC_AREA_META[area].shortLabel}
          </button>
        ))}
      </div>

      {/* Antimicrobial 4-way Subfilters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 shrink-0">
        <span className="text-[11px] font-bold text-secondary shrink-0 mr-1">Antimicrobianos:</span>
        {ANTIMICROBIAL_OPTIONS.map((sub) => (
          <button
            key={sub}
            type="button"
            onClick={() => onAntimicrobialFilterChange(antimicrobialFilter === sub ? null : sub)}
            className={`shrink-0 px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
              antimicrobialFilter === sub
                ? 'bg-secondary text-on-secondary border-secondary'
                : 'bg-surface border-outline text-ink hover:bg-surface-variant'
            }`}
          >
            {ANTIMICROBIAL_SUBTYPE_LABELS[sub]}
          </button>
        ))}
      </div>

      {/* Empty State */}
      {visibleDrugs.length === 0 ? (
        <div className="rounded-2xl border border-outline bg-surface p-6 space-y-3">
          <p className="text-sm font-semibold text-ink">
            {favoritesOnly
              ? 'Nenhum fármaco favoritado corresponde aos filtros atuais.'
              : searchQuery.trim()
              ? `Nenhum fármaco encontrado para "${searchQuery.trim()}".`
              : 'Nenhum fármaco corresponde aos filtros atuais.'}
          </p>
          {searchQuery.trim() && !favoritesOnly && (
            <button
              type="button"
              onClick={() => onOpenAiDialogWithQuery(searchQuery.trim())}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Adicionar &ldquo;{searchQuery.trim()}&rdquo; via DrugBank + IA</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Responsive Card List */}
          <div className="md:hidden space-y-2.5">
            {visibleDrugs.map((drug) => {
              const isSelected = drug.id === selectedDrug?.id;
              const isFav = favoriteIds.has(drug.id);
              const organName = VIRTUAL_ORGAN_META[resolveOrgan(drug)].displayName;
              const cellName = TARGET_CELL_META[resolveCellType(drug)].displayName;

              return (
                <article
                  key={drug.id}
                  onClick={() => onSelectDrugForSimulation(drug)}
                  className={`rounded-2xl border p-3.5 space-y-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-primary bg-primary/8'
                      : 'border-outline bg-surface hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-ink truncate">{drug.name}</h2>
                      <p className="text-[11px] font-mono text-ink-muted truncate">
                        {drug.drugBankId} · {drug.drugClass}
                      </p>
                    </div>
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(drug)}
                        className={`p-2 rounded-lg cursor-pointer ${
                          isFav
                            ? 'text-secondary bg-secondary/12'
                            : 'text-ink-muted hover:bg-surface-variant'
                        }`}
                        aria-label={isFav ? `Remover ${drug.name} dos favoritos` : `Favoritar ${drug.name}`}
                      >
                        {isFav ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onCompareInteraction(drug)}
                        className="p-2 rounded-lg text-amber hover:bg-amber/12 cursor-pointer"
                        aria-label={`Comparar interação com ${drug.name}`}
                        title="Comparar interação medicamentosa"
                      >
                        <GitCompareArrows className="w-4 h-4" />
                      </button>
                      {drug.isAiGenerated && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomDrug(drug)}
                          className="p-2 rounded-lg text-danger hover:bg-danger/12 cursor-pointer"
                          aria-label={`Remover ${drug.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-surface-variant/60 px-2.5 py-2 text-[11px] font-mono-num">
                    <div>
                      <span className="text-ink-muted block">F / Via</span>
                      <span className="font-bold text-ink">
                        {drug.bioavailabilityPercent}% · {drug.route}
                      </span>
                    </div>
                    <div>
                      <span className="text-ink-muted block">Tmax / t½</span>
                      <span className="font-bold text-amber">
                        {drug.tmaxHours}h / {drug.halfLifeHours}h
                      </span>
                    </div>
                    <div>
                      <span className="text-ink-muted block">Órgão</span>
                      <span className="font-semibold text-primary truncate block">{organName}</span>
                    </div>
                  </div>

                  <p className="text-xs text-ink-muted line-clamp-2">
                    <span className="font-semibold text-ink">{cellName}:</span> {drug.mechanismOfAction}
                  </p>
                </article>
              );
            })}
          </div>

          {/* Desktop Data Table */}
          <div className="hidden md:block flex-1 min-h-0 rounded-2xl border border-outline bg-surface overflow-auto">
            <table className="w-full min-w-[1260px] text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-surface-variant border-b border-outline">
                <tr>
                  <th className="py-2.5 px-3 text-xs font-bold text-primary w-[180px]">Fármaco / DB</th>
                  <th className="py-2.5 px-3 text-xs font-bold text-primary w-[195px]">Classe / Subtipo</th>
                  <th className="py-2.5 px-3 text-xs font-bold text-primary w-[160px]">Órgão &amp; Célula-Alvo</th>
                  <th className="py-2.5 px-3 text-xs font-bold text-primary w-[185px]">PK (Via / F / Tmax / t½)</th>
                  <th className="py-2.5 px-3 text-xs font-bold text-primary w-[250px]">Alvo &amp; Mecanismo</th>
                  <th className="py-2.5 px-3 text-xs font-bold text-primary w-[220px]">Hepatócito (Fase I / II / CYP)</th>
                  <th className="py-2.5 px-3 text-xs font-bold text-primary w-[180px]">Excreção &amp; Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/45">
                {visibleDrugs.map((drug) => {
                  const isSelected = drug.id === selectedDrug?.id;
                  const isFav = favoriteIds.has(drug.id);
                  const sub = resolveSubtype(drug);
                  const subLabel =
                    sub !== AntimicrobialSubtype.NONE
                      ? ANTIMICROBIAL_SUBTYPE_LABELS[sub]
                      : THERAPEUTIC_AREA_META[resolveArea(drug)].shortLabel;
                  const organName = VIRTUAL_ORGAN_META[resolveOrgan(drug)].displayName;
                  const cellName = TARGET_CELL_META[resolveCellType(drug)].displayName;

                  return (
                    <tr
                      key={drug.id}
                      onClick={() => onSelectDrugForSimulation(drug)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-primary-container/25' : 'hover:bg-surface-variant/40'
                      }`}
                    >
                      <td className="py-2.5 px-3 align-middle">
                        <div
                          className={`text-xs font-bold ${
                            drug.isFeaturedDocDrug
                              ? 'text-primary'
                              : drug.isAiGenerated
                              ? 'text-tertiary'
                              : 'text-ink'
                          }`}
                        >
                          {drug.name}
                        </div>
                        <div className="text-[11px] font-mono text-ink-muted">
                          {drug.drugBankId}
                          {drug.isFeaturedDocDrug ? ' · DOC' : ''}
                          {drug.isAiGenerated ? ' · IA' : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 align-middle">
                        <div className="text-xs text-ink line-clamp-2">{drug.drugClass}</div>
                        <div className="text-[11px] font-semibold text-secondary">{subLabel}</div>
                      </td>
                      <td className="py-2.5 px-3 align-middle">
                        <div className="text-xs font-semibold text-ink truncate">{organName}</div>
                        <div className="text-[11px] text-primary truncate">{cellName}</div>
                      </td>
                      <td className="py-2.5 px-3 align-middle">
                        <div className="text-[11px] font-mono-num text-ink">
                          {drug.route} · F: {drug.bioavailabilityPercent}%
                        </div>
                        <div className="text-[11px] font-mono-num text-amber">
                          Tmax {drug.tmaxHours}h · t½ {drug.halfLifeHours}h · Vd {Math.round(drug.vdLiters)}L
                        </div>
                      </td>
                      <td className="py-2.5 px-3 align-middle">
                        <div className="text-[11px] font-semibold text-secondary truncate">
                          {drug.molecularTarget}
                        </div>
                        <div className="text-xs text-ink-muted line-clamp-2">{drug.mechanismOfAction}</div>
                      </td>
                      <td className="py-2.5 px-3 align-middle">
                        <div className="text-[11px] font-semibold text-amber truncate">{drug.cypRole}</div>
                        <div className="text-xs text-ink-muted line-clamp-2">
                          {drug.phase1Pathway} | {drug.phase2Pathway}
                        </div>
                      </td>
                      <td
                        className="py-2.5 px-3 align-middle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] text-ink-muted line-clamp-2 flex-1">
                            {drug.biliaryRenalSplit}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(drug)}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              isFav
                                ? 'text-secondary bg-secondary/12'
                                : 'text-ink-muted hover:text-ink hover:bg-surface-variant'
                            }`}
                            title={isFav ? `Remover ${drug.name} dos favoritos` : `Favoritar ${drug.name}`}
                            aria-label={isFav ? `Remover ${drug.name} dos favoritos` : `Favoritar ${drug.name}`}
                          >
                            {isFav ? (
                              <BookmarkCheck className="w-4 h-4" />
                            ) : (
                              <Bookmark className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onCompareInteraction(drug)}
                            className="p-1.5 rounded-lg text-amber hover:bg-amber/15 cursor-pointer"
                            title={`Comparar interação com ${drug.name}`}
                            aria-label={`Comparar interação com ${drug.name}`}
                          >
                            <GitCompareArrows className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectDrugForSimulation(drug)}
                            className="p-1.5 rounded-lg text-primary hover:bg-primary/15 cursor-pointer"
                            title={`Simular ${drug.name}`}
                            aria-label={`Simular ${drug.name}`}
                          >
                            <PlayCircle className="w-4 h-4" />
                          </button>
                          {drug.isAiGenerated && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomDrug(drug)}
                              className="p-1.5 rounded-lg text-danger hover:bg-danger/15 cursor-pointer"
                              title={`Remover ${drug.name}`}
                              aria-label={`Remover ${drug.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
