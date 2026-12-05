import React, { useState } from 'react';
import {
  Activity,
  BookmarkCheck,
  Bot,
  FlaskConical,
  GitCompareArrows,
  GraduationCap,
  Mic,
  Microscope,
  Play,
  Search,
  Sparkles,
  Table2,
  X,
} from 'lucide-react';
import {
  TARGET_CELL_LIST,
  TARGET_CELL_META,
  VIRTUAL_ORGAN_LIST,
  VIRTUAL_ORGAN_META,
  VirtualOrgan,
  resolveCellType,
  resolveOrgan,
  type DrugEntity,
} from '../types/pharma';
import {
  type ClinicalCase,
  type SavedSimulation,
  type StudyNote,
  type UserFavorite,
} from '../types/clinical';
import { MainDestination } from '../types/navigation';
import { cleanSpokenDrugQuery, useVoiceInput } from '../utils/voiceCommands';
import { DrugInteractionPanel } from '../components/DrugInteractionPanel';
import { StudyCasesQuizPanel } from '../components/StudyCasesQuizPanel';
import { SavedWorkspacePanel } from '../components/SavedWorkspacePanel';

export type HomeHubTab = 'OVERVIEW' | 'STUDY' | 'INTERACTIONS' | 'SAVED';
type HomeVoiceAction = 'SEARCH' | 'ADD_AI';

interface HomeScreenProps {
  drugs: DrugEntity[];
  selectedDrug: DrugEntity | null;
  secondaryDrugId: string;
  activeHubTab: HomeHubTab;
  favorites: UserFavorite[];
  studyNotes: StudyNote[];
  simulations: SavedSimulation[];
  isCloudSynced: boolean;
  onChangeHubTab: (tab: HomeHubTab) => void;
  onSelectDrugAndOpenAtlas: (drug: DrugEntity) => void;
  onSelectDrug: (drug: DrugEntity) => void;
  onSelectSecondaryDrugId: (id: string) => void;
  onSelectOrganAndOpenAtlas: (organ: VirtualOrgan) => void;
  onNavigate: (dest: MainDestination) => void;
  onVoiceSearchCatalog: (query: string) => void;
  onVoiceAddDrugWithAi: (query: string) => void;
  onOpenAiDialog: () => void;
  onOpenClinicalAi: (secondaryId?: string) => void;
  onVoiceFeedback: (message: string) => void;
  onToggleFavorite: (drug: DrugEntity) => void;
  onLoadSimulation: (sim: SavedSimulation) => void;
  onDeleteSimulation: (simId: string) => void;
  onLoadCaseInSimulator: (caseItem: ClinicalCase) => void;
  onSimulatePairInBody: (primary: DrugEntity, secondaryId: string) => void;
}

const ENDOCRINE_ORGANS: VirtualOrgan[] = [
  VirtualOrgan.HIPOTALAMO_HIPOFISE,
  VirtualOrgan.TIREOIDE,
  VirtualOrgan.GLANDULAS_EXOCRINAS,
  VirtualOrgan.TIMO,
  VirtualOrgan.BACO,
  VirtualOrgan.SUPRARRENAIS,
  VirtualOrgan.PANCREAS_TECIDO,
  VirtualOrgan.GONADAS_REPRODUTOR,
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  drugs,
  selectedDrug,
  secondaryDrugId,
  activeHubTab,
  favorites,
  studyNotes,
  simulations,
  isCloudSynced,
  onChangeHubTab,
  onSelectDrugAndOpenAtlas,
  onSelectDrug,
  onSelectSecondaryDrugId,
  onSelectOrganAndOpenAtlas,
  onNavigate,
  onVoiceSearchCatalog,
  onVoiceAddDrugWithAi,
  onOpenAiDialog,
  onOpenClinicalAi,
  onVoiceFeedback,
  onToggleFavorite,
  onLoadSimulation,
  onDeleteSimulation,
  onLoadCaseInSimulator,
  onSimulatePairInBody,
}) => {
  const [quickQuery, setQuickQuery] = useState('');
  const [pendingVoiceAction, setPendingVoiceAction] = useState<HomeVoiceAction>('SEARCH');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const featuredDrugs = drugs.filter((d) => d.isFeaturedDocDrug).slice(0, 3);

  const { isListening, startListening } = useVoiceInput(
    (spoken) => {
      const cleaned = cleanSpokenDrugQuery(spoken);
      setQuickQuery(cleaned);
      if (!cleaned) return;
      if (pendingVoiceAction === 'SEARCH') {
        const exact = drugs.find(
          (d) =>
            d.name.toLowerCase() === cleaned.toLowerCase() ||
            d.drugBankId.toLowerCase() === cleaned.toLowerCase()
        );
        if (exact) {
          onVoiceFeedback(`Abrindo ${exact.name} no Atlas PK`);
          onSelectDrugAndOpenAtlas(exact);
        } else {
          onVoiceSearchCatalog(cleaned);
        }
      } else {
        onVoiceFeedback(`Buscando "${cleaned}" no DrugBank + Gemini...`);
        onVoiceAddDrugWithAi(cleaned);
      }
    },
    (msg) => onVoiceFeedback(msg)
  );

  const handleSearchAction = () => {
    if (quickQuery.trim()) {
      const cleaned = cleanSpokenDrugQuery(quickQuery);
      const exact = drugs.find(
        (d) =>
          d.name.toLowerCase() === cleaned.toLowerCase() ||
          d.drugBankId.toLowerCase() === cleaned.toLowerCase()
      );
      if (exact) {
        onSelectDrugAndOpenAtlas(exact);
      } else {
        onVoiceSearchCatalog(cleaned);
      }
    } else {
      setPendingVoiceAction('SEARCH');
      startListening();
    }
  };

  const handleAddAiAction = () => {
    if (quickQuery.trim()) {
      onVoiceAddDrugWithAi(cleanSpokenDrugQuery(quickQuery));
    } else {
      setPendingVoiceAction('ADD_AI');
      startListening();
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 space-y-6">
      {/* Workspace Hub Segmented Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl border border-outline bg-surface-variant overflow-x-auto max-w-full">
          <HubTabButton
            active={activeHubTab === 'OVERVIEW'}
            onClick={() => onChangeHubTab('OVERVIEW')}
            label="Visão Geral"
          />
          <HubTabButton
            active={activeHubTab === 'STUDY'}
            onClick={() => onChangeHubTab('STUDY')}
            icon={<GraduationCap className="w-3.5 h-3.5" />}
            label="Casos & Quiz"
          />
          <HubTabButton
            active={activeHubTab === 'INTERACTIONS'}
            onClick={() => onChangeHubTab('INTERACTIONS')}
            icon={<GitCompareArrows className="w-3.5 h-3.5" />}
            label="Interações"
          />
          <HubTabButton
            active={activeHubTab === 'SAVED'}
            onClick={() => onChangeHubTab('SAVED')}
            icon={<BookmarkCheck className="w-3.5 h-3.5" />}
            label={`Salvos (${favorites.length + simulations.length + studyNotes.length})`}
          />
        </div>

        <button
          type="button"
          onClick={onOpenAiDialog}
          className="min-h-[42px] px-3.5 py-1.5 rounded-xl border border-outline bg-surface hover:border-primary/60 text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>Adicionar Fármaco (IA)</span>
        </button>
      </div>

      {activeHubTab === 'STUDY' && (
        <StudyCasesQuizPanel
          drugs={drugs}
          selectedDrug={selectedDrug}
          onLoadCaseInSimulator={onLoadCaseInSimulator}
          onSelectDrugForStudy={(drug) => onSelectDrugAndOpenAtlas(drug)}
        />
      )}

      {activeHubTab === 'INTERACTIONS' && (
        <DrugInteractionPanel
          drugs={drugs}
          primaryDrug={selectedDrug}
          secondaryDrugId={secondaryDrugId}
          onSelectPrimaryDrug={onSelectDrug}
          onSelectSecondaryDrugId={onSelectSecondaryDrugId}
          onSimulatePairInBody={onSimulatePairInBody}
          onConsultAiPair={(primary, secId) => {
            onSelectDrug(primary);
            onOpenClinicalAi(secId);
          }}
        />
      )}

      {activeHubTab === 'SAVED' && (
        <SavedWorkspacePanel
          drugs={drugs}
          favorites={favorites}
          studyNotes={studyNotes}
          simulations={simulations}
          isCloudSynced={isCloudSynced}
          onOpenDrugInSimulator={onSelectDrugAndOpenAtlas}
          onRemoveFavorite={onToggleFavorite}
          onLoadSimulation={onLoadSimulation}
          onDeleteSimulation={onDeleteSimulation}
        />
      )}

      {activeHubTab === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* Clinical Hero Card */}
          <section className="relative rounded-2xl overflow-hidden border border-outline bg-slate-900 min-h-[210px] flex flex-col justify-between">
            {!heroImgFailed && (
              <img
                src="/assets/img_home_hero_1796398257813.jpg"
                alt="Atlas anatômico e farmacologia molecular PharmaSim"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(8,16,28,0.52) 0%, rgba(8,16,28,0.84) 55%, rgba(8,16,28,0.96) 100%)',
              }}
            />

            <div className="relative z-10 p-5 sm:p-6 flex flex-col justify-between flex-1 gap-5">
              <div className="text-xs font-mono text-slate-200/90">
                {drugs.length} fármacos · {VIRTUAL_ORGAN_LIST.length} órgãos ·{' '}
                {TARGET_CELL_LIST.length} alvos celulares
              </div>

              <div className="space-y-3">
                <h1 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight max-w-2xl">
                  Painel Clínico &amp; Simulador Farmacocinético
                </h1>
                <p className="text-sm text-slate-200 max-w-2xl leading-relaxed">
                  Analise curvas multi-dose com ajuste renal e hepático, cruze interações CYP450,
                  revise casos clínicos e salve suas anotações de estudo na nuvem.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate(MainDestination.SIMULATOR)}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm bg-sky-500 text-white hover:bg-sky-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Abrir Simulador PK</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeHubTab('STUDY')}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm border border-white/25 bg-white/10 text-white hover:bg-white/18 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>Casos &amp; Quiz</span>
                  </button>
                  {selectedDrug && (
                    <span className="text-xs font-medium text-emerald-300">
                      Ativo: {selectedDrug.name}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Quick Search & Voice Control Hub */}
          <section className="rounded-2xl bg-surface border border-outline p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold text-ink">
              Busca Rápida &amp; Extração por Voz (DrugBank + IA)
            </h2>

            <div className="flex items-center gap-2 rounded-xl border border-outline bg-bg px-3.5 py-2.5 focus-within:border-primary">
              <Search className="w-4 h-4 text-ink-muted shrink-0" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && quickQuery.trim()) {
                    handleSearchAction();
                  }
                }}
                placeholder="Digite ou fale um fármaco (ex: Levotiroxina, Semaglutida, Metformina)..."
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
              />
              {quickQuery && (
                <button
                  type="button"
                  onClick={() => setQuickQuery('')}
                  className="p-1.5 text-ink-muted hover:text-ink cursor-pointer"
                  aria-label="Limpar texto"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleSearchAction}
                className="min-h-[44px] px-4 rounded-xl border border-outline bg-surface-variant hover:border-primary/50 inline-flex items-center justify-center gap-2 text-sm font-semibold text-ink transition-colors cursor-pointer"
              >
                <Mic
                  className={`w-4 h-4 ${
                    isListening && pendingVoiceAction === 'SEARCH'
                      ? 'text-danger animate-pulse'
                      : 'text-primary'
                  }`}
                />
                <span>{quickQuery.trim() ? 'Buscar no Catálogo' : 'Pesquisar por Voz'}</span>
              </button>

              <button
                type="button"
                onClick={handleAddAiAction}
                className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary hover:opacity-90 inline-flex items-center justify-center gap-2 text-sm font-semibold transition-opacity cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>{quickQuery.trim() ? 'Extrair Fármaco via IA' : 'Adicionar por Voz'}</span>
              </button>
            </div>

            {isListening && (
              <div className="flex items-center gap-2.5 rounded-xl bg-danger/10 border border-danger/35 px-3 py-2 text-danger text-xs font-medium">
                <span>Ouvindo em Português... Diga o nome do fármaco (toque novamente para parar).</span>
              </div>
            )}
          </section>

          {/* Featured Reference Drugs */}
          {featuredDrugs.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">Fármacos em Destaque para Estudo</h2>
                <button
                  type="button"
                  onClick={() => onNavigate(MainDestination.TABLE)}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  Ver todos ({drugs.length}) →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {featuredDrugs.map((drug) => (
                  <button
                    key={drug.id}
                    type="button"
                    onClick={() => onSelectDrugAndOpenAtlas(drug)}
                    className="text-left rounded-2xl border border-outline bg-surface hover:border-primary/60 p-4 space-y-1.5 transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-bold text-primary">{drug.name}</div>
                    <div className="text-xs font-mono text-ink-muted">
                      {drug.drugBankId} · t½ {drug.halfLifeHours}h · F {drug.bioavailabilityPercent}%
                    </div>
                    <div className="text-xs text-ink-muted line-clamp-2">
                      {VIRTUAL_ORGAN_META[resolveOrgan(drug)].displayName} ·{' '}
                      {TARGET_CELL_META[resolveCellType(drug)].displayName}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Module Cards Grid */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-ink">Bancada Farmacológica</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <ModuleCard
                title="Corpo PK Multi-Dose"
                subtitle={`${VIRTUAL_ORGAN_LIST.length} órgãos · Ajuste renal/hepático`}
                icon={<Activity className="w-5 h-5 text-primary" />}
                onClick={() => onNavigate(MainDestination.SIMULATOR)}
              />
              <ModuleCard
                title={`${TARGET_CELL_LIST.length} Células-Alvo`}
                subtitle="Mecanismos & desfecho imune"
                icon={<Microscope className="w-5 h-5 text-secondary" />}
                onClick={() => onNavigate(MainDestination.CELLS)}
              />
              <ModuleCard
                title="Hepatócito CYP450"
                subtitle="Fase I, Fase II & indução/inibição"
                icon={<FlaskConical className="w-5 h-5 text-amber" />}
                onClick={() => onNavigate(MainDestination.HEPATOCYTE)}
              />
              <ModuleCard
                title="Tabela Comparativa"
                subtitle={`${drugs.length} fichas + comparação rápida`}
                icon={<Table2 className="w-5 h-5 text-tertiary" />}
                onClick={() => onNavigate(MainDestination.TABLE)}
              />
            </div>
          </section>

          {/* Endocrine / Exocrine Organ Shortcuts */}
          <section className="space-y-2.5">
            <h2 className="text-sm font-bold text-ink">
              Atalhos Anatômicos no Atlas
            </h2>
            <div className="flex flex-wrap gap-2">
              {ENDOCRINE_ORGANS.map((organ) => (
                <button
                  key={organ}
                  type="button"
                  onClick={() => onSelectOrganAndOpenAtlas(organ)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-outline bg-surface hover:border-primary/60 hover:text-primary text-xs font-semibold text-ink transition-colors cursor-pointer"
                >
                  {VIRTUAL_ORGAN_META[organ].displayName}
                </button>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChangeHubTab('INTERACTIONS')}
              className="w-full min-h-[48px] rounded-xl border border-outline bg-surface hover:border-primary/60 inline-flex items-center justify-center gap-2 text-sm font-semibold text-ink transition-colors cursor-pointer"
            >
              <GitCompareArrows className="w-4 h-4 text-primary" />
              <span>Abrir Analisador de Interações</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenClinicalAi()}
              className="w-full min-h-[48px] rounded-xl border border-primary/40 bg-primary-container/60 hover:bg-primary-container inline-flex items-center justify-center gap-2 text-sm font-semibold text-on-primary-container transition-colors cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              <span>Consultor Clínico &amp; Preceptor (IA)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const HubTabButton: React.FC<{
  active: boolean;
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
}> = ({ active, label, icon, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
      active ? 'bg-surface text-primary shadow-sm' : 'text-ink-muted hover:text-ink'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

const ModuleCard: React.FC<{
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onClick: () => void;
}> = ({ title, subtitle, icon, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="text-left rounded-2xl border border-outline bg-surface hover:border-primary/60 p-4 space-y-2 transition-colors cursor-pointer"
  >
    <div>{icon}</div>
    <div className="text-sm font-bold text-ink">{title}</div>
    <div className="text-xs text-ink-muted line-clamp-2">{subtitle}</div>
  </button>
);
