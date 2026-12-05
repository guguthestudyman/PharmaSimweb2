import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardEdit,
  ExternalLink,
  Loader2,
  Mic,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ANTIMICROBIAL_SUBTYPE_LABELS,
  AntimicrobialSubtype,
  TARGET_CELL_LIST,
  TARGET_CELL_META,
  THERAPEUTIC_AREA_META,
  TargetCellType,
  TherapeuticArea,
  VIRTUAL_ORGAN_LIST,
  VIRTUAL_ORGAN_META,
  VirtualOrgan,
  resolveCellSteps,
  resolveCellType,
  type DrugEntity,
} from '../types/pharma';
import { buildGenerativeSpecFromDrug } from '../data/mechanismProfiles';
import { cleanSpokenDrugQuery, useVoiceInput } from '../utils/voiceCommands';

const SUGGESTED_DRUGBANK_QUERIES = [
  'Bedaquilina (DB08903)',
  'Linezolida (DB00601)',
  'Vancomicina (DB00512)',
  'Rivaroxabana (DB06228)',
  'Voriconazol (DB00582)',
];

export type AddDrugSaveResult = {
  savedToCloud: boolean;
  error?: string;
};

export type AiDialogState =
  | { stage: 'idle' }
  | { stage: 'lookup'; query: string }
  | { stage: 'streaming'; bytesReceived: number; sourceBadge: string }
  | { stage: 'saving'; drug: DrugEntity }
  | { stage: 'done'; drug: DrugEntity; savedToCloud: boolean }
  | { stage: 'error'; message: string };

type DialogMode = 'AI' | 'MANUAL';

interface AddDrugAiDialogProps {
  open: boolean;
  initialQuery?: string;
  autoTrigger?: boolean;
  onClose: () => void;
  onDrugAdded: (drug: DrugEntity) => Promise<AddDrugSaveResult>;
}

export const AddDrugAiDialog: React.FC<AddDrugAiDialogProps> = ({
  open,
  initialQuery = '',
  autoTrigger = false,
  onClose,
  onDrugAdded,
}) => {
  const [mode, setMode] = useState<DialogMode>('AI');
  const [query, setQuery] = useState(initialQuery);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [aiState, setAiState] = useState<AiDialogState>({ stage: 'idle' });
  const [pendingRetryDrug, setPendingRetryDrug] = useState<DrugEntity | null>(null);

  // Manual form state
  const [mName, setMName] = useState('');
  const [mDrugBankId, setMDrugBankId] = useState('');
  const [mDrugClass, setMDrugClass] = useState('');
  const [mArea, setMArea] = useState<TherapeuticArea>(TherapeuticArea.OUTROS_CLINICOS);
  const [mSubtype, setMSubtype] = useState<AntimicrobialSubtype>(AntimicrobialSubtype.NONE);
  const [mOrgan, setMOrgan] = useState<VirtualOrgan>(VirtualOrgan.FIGADO);
  const [mCell, setMCell] = useState<TargetCellType>(TargetCellType.HEPATOCITO);
  const [mRoute, setMRoute] = useState('VO');
  const [mBioavail, setMBioavail] = useState('75');
  const [mTmax, setMTmax] = useState('2');
  const [mHalfLife, setMHalfLife] = useState('8');
  const [mVd, setMVd] = useState('60');
  const [mProteinBinding, setMProteinBinding] = useState('60');
  const [mTarget, setMTarget] = useState('');
  const [mMechanism, setMMechanism] = useState('');
  const [mCypRole, setMCypRole] = useState('');
  const [mIndications, setMIndications] = useState('');

  const isLoading =
    aiState.stage === 'lookup' || aiState.stage === 'streaming' || aiState.stage === 'saving';

  const { isListening, startListening } = useVoiceInput(
    (spoken) => {
      setVoiceFeedback(null);
      setQuery(cleanSpokenDrugQuery(spoken));
    },
    (errMsg) => setVoiceFeedback(errMsg)
  );

  const persistDrug = async (drug: DrugEntity) => {
    setPendingRetryDrug(drug);
    setAiState({ stage: 'saving', drug });
    const result = await onDrugAdded(drug);
    if (result.error) {
      setAiState({ stage: 'error', message: result.error });
      return;
    }
    setPendingRetryDrug(null);
    setAiState({ stage: 'done', drug, savedToCloud: result.savedToCloud });
  };

  const runSynthesis = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;
    setVoiceFeedback(null);
    setPendingRetryDrug(null);
    setAiState({ stage: 'lookup', query: trimmed });

    try {
      const response = await fetch('/api/drugs/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      });

      if (!response.ok) {
        throw new Error(`Falha HTTP ${response.status} ao comunicar com o servidor PharmaSim.`);
      }

      let synthesizedDrug: DrugEntity | null = null;
      let streamErrorMessage: string | null = null;

      const processSseEvent = (evt: string) => {
        const lines = evt.split(/\r?\n/);
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          let payload: {
            stage?: string;
            query?: string;
            bytesReceived?: number;
            sourceBadge?: string;
            drug?: DrugEntity;
            message?: string;
          };
          try {
            payload = JSON.parse(jsonStr);
          } catch {
            continue;
          }

          if (payload.stage === 'lookup') {
            setAiState({ stage: 'lookup', query: payload.query ?? trimmed });
          } else if (payload.stage === 'streaming') {
            setAiState({
              stage: 'streaming',
              bytesReceived: payload.bytesReceived ?? 0,
              sourceBadge: payload.sourceBadge ?? 'DrugBank + Gemini AI',
            });
          } else if (payload.stage === 'done' && payload.drug) {
            synthesizedDrug = payload.drug;
          } else if (payload.stage === 'error') {
            streamErrorMessage =
              payload.message ?? 'Erro desconhecido ao sintetizar fármaco.';
          }
        }
      };

      if (response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split(/\r?\n\r?\n/);
          buffer = events.pop() ?? '';
          for (const evt of events) {
            processSseEvent(evt);
          }
        }
        buffer += decoder.decode();
        if (buffer.trim()) {
          for (const evt of buffer.split(/\r?\n\r?\n/)) {
            processSseEvent(evt);
          }
        }
      }

      if (streamErrorMessage) {
        setAiState({ stage: 'error', message: streamErrorMessage });
        return;
      }

      // Fallback to direct JSON request if proxy/connection dropped the SSE stream early
      if (!synthesizedDrug) {
        setAiState({
          stage: 'streaming',
          bytesReceived: 0,
          sourceBadge: 'Reconectando via resposta JSON direta...',
        });
        const fallbackRes = await fetch('/api/drugs/synthesize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: trimmed, stream: false }),
        });
        const fallbackPayload = (await fallbackRes.json().catch(() => ({}))) as {
          drug?: DrugEntity;
          message?: string;
        };
        if (!fallbackRes.ok || !fallbackPayload.drug) {
          setAiState({
            stage: 'error',
            message:
              fallbackPayload.message ||
              'A resposta do servidor foi encerrada antes de concluir o fármaco.',
          });
          return;
        }
        synthesizedDrug = fallbackPayload.drug;
      }

      await persistDrug(synthesizedDrug);
    } catch (err) {
      setAiState({
        stage: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Erro de rede ao sintetizar fármaco via DrugBank + Gemini.',
      });
    }
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = mName.trim();
    if (!cleanName) {
      setAiState({ stage: 'error', message: 'Informe pelo menos o nome do fármaco.' });
      return;
    }

    const now = Date.now();
    const slug =
      cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'custom';

    const numOr = (val: string, fallback: number) => {
      const parsed = Number(val.replace(',', '.'));
      return Number.isFinite(parsed) ? parsed : fallback;
    };

    const baseManualDrug: DrugEntity = {
      id: `manual_${slug}_${now % 100000}`,
      name: cleanName,
      drugBankId: mDrugBankId.trim() || 'Manual',
      isFeaturedDocDrug: false,
      isAiGenerated: true,
      therapeuticArea: mArea,
      antimicrobialSubtype:
        mArea === TherapeuticArea.ANTIMICROBIANOS ? mSubtype : AntimicrobialSubtype.NONE,
      drugClass: mDrugClass.trim() || 'Fármaco Personalizado',
      primaryOrgan: mOrgan,
      targetCellType: mCell,
      route: mRoute.trim() || 'VO',
      bioavailabilityPercent: Math.min(100, Math.max(0, Math.round(numOr(mBioavail, 75)))),
      tmaxHours: Math.max(0.05, numOr(mTmax, 2)),
      halfLifeHours: Math.max(0.1, numOr(mHalfLife, 8)),
      vdLiters: Math.max(1, numOr(mVd, 60)),
      proteinBindingPercent: Math.min(100, Math.max(0, Math.round(numOr(mProteinBinding, 60)))),
      clearanceRoute: 'Hepática / Renal',
      molecularTarget: mTarget.trim() || 'Alvo farmacológico cadastrado manualmente',
      mechanismOfAction:
        mMechanism.trim() ||
        `Ação farmacológica personalizada cadastrada para ${cleanName}.`,
      chemicalReaction: 'Interação ligante-receptor no tecido-alvo',
      cellularEffect: 'Modulação funcional no tecido-alvo selecionado.',
      phase1Pathway: 'Biotransformação hepática (Fase I)',
      phase1Reaction: 'Oxidação / Hidrólise microssomal',
      phase2Pathway: 'Conjugação polar (Fase II)',
      phase2Reaction: 'Glicuronidação / Sulfatação para excreção',
      cypRole: mCypRole.trim() || 'Substrato CYP450',
      activeMetabolites: 'Conforme ficha clínica pessoal',
      biliaryRenalSplit: '50% Renal / 50% Biliar',
      clinicalIndications: mIndications.trim() || 'Uso clínico registrado pelo usuário',
      interactionsAndToxicity: 'Monitorar interações CYP450 e função orgânica.',
      createdAtMillis: now,
      molecularFormula: '',
      cellBiochemSteps:
        'Ligação ao alvo molecular na membrana ou citosol | Modulação bioquímica intracelular | Resposta fisiológica no órgão-alvo',
      drugBankSourceNote: 'Cadastro Pessoal PharmaSim',
    };

    const manualDrug: DrugEntity = {
      ...baseManualDrug,
      generativeMechanism: buildGenerativeSpecFromDrug(baseManualDrug),
    };

    await persistDrug(manualDrug);
  };

  useEffect(() => {
    if (!open) return;
    setQuery(initialQuery);
    setVoiceFeedback(null);
    setPendingRetryDrug(null);
    setAiState({ stage: 'idle' });
    setMode('AI');
    if (autoTrigger && initialQuery.trim()) {
      void runSynthesis(initialQuery.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialQuery, autoTrigger]);

  if (!open) return null;

  const drugBankUrl = query.trim()
    ? `https://go.drugbank.com/unearth/q?query=${encodeURIComponent(query.trim())}`
    : 'https://go.drugbank.com';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-dialog-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-outline bg-surface text-ink shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-outline">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-primary" />
            <h2 id="ai-dialog-title" className="font-display text-lg font-bold">
              Adicionar &amp; Salvar Fármaco
            </h2>
          </div>
          <button
            type="button"
            onClick={() => !isLoading && onClose()}
            disabled={isLoading}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-variant disabled:opacity-40 cursor-pointer"
            aria-label="Fechar janela"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switch */}
        {aiState.stage !== 'done' && (
          <div className="px-5 pt-3">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-bg p-1 border border-outline/70">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setMode('AI');
                  setAiState({ stage: 'idle' });
                }}
                className={`py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  mode === 'AI'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Extrair via IA</span>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setMode('MANUAL');
                  setAiState({ stage: 'idle' });
                }}
                className={`py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  mode === 'MANUAL'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <ClipboardEdit className="w-3.5 h-3.5" />
                <span>Cadastro Manual</span>
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {mode === 'AI' && aiState.stage !== 'done' && (
            <>
              <img
                src="/assets/img_pharma_banner.jpg"
                alt="Ilustração molecular farmacológica"
                className="w-full h-24 object-cover rounded-xl border border-outline/60"
              />

              <p className="text-xs leading-relaxed text-ink-muted">
                Consulta estruturada ao DrugBank (<span className="font-mono">go.drugbank.com</span>) + PubChem integrada
                ao Gemini para preencher PK, PD, metabolismo hepático e salvar automaticamente na sua conta.
              </p>

              {/* Query Input + Voice */}
              <div className="space-y-1.5">
                <label htmlFor="ai-drug-query" className="block text-xs font-semibold text-ink-muted">
                  Nome do fármaco ou código DrugBank
                </label>
                <div className="flex items-center gap-1.5 rounded-xl border border-outline bg-bg px-3 py-2 focus-within:border-primary">
                  <input
                    id="ai-drug-query"
                    type="text"
                    value={query}
                    disabled={isLoading}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setVoiceFeedback(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && query.trim() && !isLoading) {
                        void runSynthesis(query);
                      }
                    }}
                    placeholder="Ex: Bedaquilina, Semaglutida, DB08903..."
                    className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none disabled:opacity-60"
                  />
                  {query && !isLoading && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="p-1 rounded-md text-ink-muted hover:text-ink cursor-pointer"
                      aria-label="Limpar campo"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={startListening}
                    disabled={isLoading}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      isListening
                        ? 'bg-danger/15 text-danger'
                        : 'text-primary hover:bg-primary/10'
                    } disabled:opacity-50`}
                    aria-label="Ditar nome do fármaco por voz"
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                </div>
                {isListening && (
                  <p className="text-xs font-medium text-danger">
                    Ouvindo em Português... Diga o nome do fármaco.
                  </p>
                )}
                {voiceFeedback && !isListening && (
                  <p className="text-xs font-medium text-danger">{voiceFeedback}</p>
                )}
              </div>

              {/* Suggestions */}
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_DRUGBANK_QUERIES.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={isLoading}
                    onClick={() => setQuery(suggestion)}
                    className="px-2.5 py-1 rounded-lg border border-outline bg-surface-variant/60 hover:bg-surface-variant text-xs font-medium text-ink transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              {/* External DrugBank link */}
              <a
                href={drugBankUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-outline hover:bg-surface-variant/60 text-xs font-semibold text-primary transition-colors"
              >
                <span>Abrir ficha no go.drugbank.com</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </>
          )}

          {mode === 'MANUAL' && aiState.stage !== 'done' && (
            <form id="manual-drug-form" onSubmit={(e) => void handleSaveManual(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Nome do fármaco *
                  </label>
                  <input
                    type="text"
                    required
                    value={mName}
                    disabled={isLoading}
                    onChange={(e) => setMName(e.target.value)}
                    placeholder="Ex: Azitromicina"
                    className="w-full rounded-xl border border-outline bg-bg px-3 py-2 text-xs text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    DrugBank ID (opcional)
                  </label>
                  <input
                    type="text"
                    value={mDrugBankId}
                    disabled={isLoading}
                    onChange={(e) => setMDrugBankId(e.target.value)}
                    placeholder="Ex: DB00207"
                    className="w-full rounded-xl border border-outline bg-bg px-3 py-2 text-xs text-ink focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Classe farmacológica
                  </label>
                  <input
                    type="text"
                    value={mDrugClass}
                    disabled={isLoading}
                    onChange={(e) => setMDrugClass(e.target.value)}
                    placeholder="Ex: Macrolídeo"
                    className="w-full rounded-xl border border-outline bg-bg px-3 py-2 text-xs text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Área terapêutica
                  </label>
                  <select
                    value={mArea}
                    disabled={isLoading}
                    onChange={(e) => setMArea(e.target.value as TherapeuticArea)}
                    className="w-full rounded-xl border border-outline bg-bg px-2.5 py-2 text-xs text-ink focus:border-primary focus:outline-none"
                  >
                    {Object.values(TherapeuticArea).map((area) => (
                      <option key={area} value={area}>
                        {THERAPEUTIC_AREA_META[area].shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {mArea === TherapeuticArea.ANTIMICROBIANOS && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Subtipo antimicrobiano
                  </label>
                  <select
                    value={mSubtype}
                    disabled={isLoading}
                    onChange={(e) => setMSubtype(e.target.value as AntimicrobialSubtype)}
                    className="w-full rounded-xl border border-outline bg-bg px-2.5 py-2 text-xs text-ink focus:border-primary focus:outline-none"
                  >
                    {Object.values(AntimicrobialSubtype).map((sub) => (
                      <option key={sub} value={sub}>
                        {ANTIMICROBIAL_SUBTYPE_LABELS[sub]}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Órgão principal
                  </label>
                  <select
                    value={mOrgan}
                    disabled={isLoading}
                    onChange={(e) => setMOrgan(e.target.value as VirtualOrgan)}
                    className="w-full rounded-xl border border-outline bg-bg px-2.5 py-2 text-xs text-ink focus:border-primary focus:outline-none"
                  >
                    {VIRTUAL_ORGAN_LIST.map((org) => (
                      <option key={org.type} value={org.type}>
                        {org.displayName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Célula-alvo
                  </label>
                  <select
                    value={mCell}
                    disabled={isLoading}
                    onChange={(e) => setMCell(e.target.value as TargetCellType)}
                    className="w-full rounded-xl border border-outline bg-bg px-2.5 py-2 text-xs text-ink focus:border-primary focus:outline-none"
                  >
                    {TARGET_CELL_LIST.map((cell) => (
                      <option key={cell.type} value={cell.type}>
                        {TARGET_CELL_META[cell.type].displayName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">Via</label>
                  <input
                    type="text"
                    value={mRoute}
                    disabled={isLoading}
                    onChange={(e) => setMRoute(e.target.value)}
                    className="w-full rounded-xl border border-outline bg-bg px-2 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">F (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={mBioavail}
                    disabled={isLoading}
                    onChange={(e) => setMBioavail(e.target.value)}
                    className="w-full rounded-xl border border-outline bg-bg px-2 py-1.5 text-xs font-mono-num text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">Tmax (h)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0.1}
                    value={mTmax}
                    disabled={isLoading}
                    onChange={(e) => setMTmax(e.target.value)}
                    className="w-full rounded-xl border border-outline bg-bg px-2 py-1.5 text-xs font-mono-num text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">t½ (h)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0.1}
                    value={mHalfLife}
                    disabled={isLoading}
                    onChange={(e) => setMHalfLife(e.target.value)}
                    className="w-full rounded-xl border border-outline bg-bg px-2 py-1.5 text-xs font-mono-num text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">Vd (L)</label>
                  <input
                    type="number"
                    min={1}
                    value={mVd}
                    disabled={isLoading}
                    onChange={(e) => setMVd(e.target.value)}
                    className="w-full rounded-xl border border-outline bg-bg px-2 py-1.5 text-xs font-mono-num text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">LPP (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={mProteinBinding}
                    disabled={isLoading}
                    onChange={(e) => setMProteinBinding(e.target.value)}
                    className="w-full rounded-xl border border-outline bg-bg px-2 py-1.5 text-xs font-mono-num text-ink focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-ink-muted">
                  Alvo molecular e mecanismo de ação
                </label>
                <input
                  type="text"
                  value={mTarget}
                  disabled={isLoading}
                  onChange={(e) => setMTarget(e.target.value)}
                  placeholder="Alvo molecular (ex: Subunidade 50S ribossomal)"
                  className="w-full rounded-xl border border-outline bg-bg px-3 py-1.5 text-xs text-ink focus:border-primary focus:outline-none mb-1.5"
                />
                <textarea
                  rows={2}
                  value={mMechanism}
                  disabled={isLoading}
                  onChange={(e) => setMMechanism(e.target.value)}
                  placeholder="Descreva o mecanismo de ação..."
                  className="w-full rounded-xl border border-outline bg-bg px-3 py-2 text-xs text-ink focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Papel CYP450
                  </label>
                  <input
                    type="text"
                    value={mCypRole}
                    disabled={isLoading}
                    onChange={(e) => setMCypRole(e.target.value)}
                    placeholder="Ex: Substrato / Inibidor CYP3A4"
                    className="w-full rounded-xl border border-outline bg-bg px-3 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Indicações principais
                  </label>
                  <input
                    type="text"
                    value={mIndications}
                    disabled={isLoading}
                    onChange={(e) => setMIndications(e.target.value)}
                    placeholder="Ex: Pneumonia comunitária"
                    className="w-full rounded-xl border border-outline bg-bg px-3 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </form>
          )}

          {/* Pipeline Status */}
          {aiState.stage === 'lookup' && (
            <div className="flex items-center gap-3 rounded-xl bg-surface-variant p-3 border border-amber/30">
              <Loader2 className="w-5 h-5 text-amber animate-spin shrink-0" />
              <p className="text-xs font-medium text-amber">
                Etapa 1/2: Consultando DrugBank e PubChem para &ldquo;{aiState.query}&rdquo;...
              </p>
            </div>
          )}

          {aiState.stage === 'streaming' && (
            <div className="flex items-center gap-3 rounded-xl bg-surface-variant p-3 border border-primary/30">
              <Loader2 className="w-5 h-5 text-primary animate-spin shrink-0" />
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-medium text-primary">
                  {aiState.bytesReceived > 0
                    ? `Etapa 2/2: Extraindo PK/PD, CYP450 e cascata celular (${aiState.bytesReceived} bytes)...`
                    : 'Etapa 2/2: Estruturando via Gemini AI...'}
                </p>
                <p className="text-[11px] text-ink-muted truncate">{aiState.sourceBadge}</p>
              </div>
            </div>
          )}

          {aiState.stage === 'saving' && (
            <div className="flex items-center gap-3 rounded-xl bg-surface-variant p-3 border border-secondary/30">
              <Loader2 className="w-5 h-5 text-secondary animate-spin shrink-0" />
              <p className="text-xs font-medium text-secondary">
                Salvando {aiState.drug.name} com segurança na sua conta...
              </p>
            </div>
          )}

          {aiState.stage === 'done' && (
            <div className="rounded-xl bg-secondary/15 border border-secondary/40 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-secondary">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="text-sm font-bold">
                  {aiState.drug.name} ({aiState.drug.drugBankId}) salvo!
                </span>
              </div>
              <p className="text-xs font-semibold text-ink">
                {aiState.savedToCloud
                  ? 'Sincronizado com segurança na sua conta na nuvem.'
                  : 'Salvo localmente neste dispositivo. Verifique seu e-mail ou vincule o Google na conta para enviar à nuvem.'}
              </p>
              <p className="text-xs font-medium text-primary">
                {aiState.drug.molecularFormula ? `Fórmula: ${aiState.drug.molecularFormula} · ` : ''}
                Layout: {TARGET_CELL_META[resolveCellType(aiState.drug)].displayName}
              </p>
              {aiState.drug.generativeMechanism && (
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-secondary bg-surface/80 border border-secondary/30 rounded-lg px-2.5 py-1">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Simulação Exclusiva: {aiState.drug.generativeMechanism.simTitle}</span>
                </p>
              )}
              <ul className="space-y-1 pt-0.5">
                {resolveCellSteps(aiState.drug).map((step, i) => (
                  <li key={i} className="text-xs text-ink/90">
                    · {step}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {aiState.stage === 'error' && (
            <div className="space-y-2">
              <div className="flex items-start gap-2.5 rounded-xl bg-danger/12 border border-danger/40 p-3 text-danger">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <p className="text-xs leading-relaxed whitespace-pre-wrap">{aiState.message}</p>
              </div>
              {pendingRetryDrug && (
                <button
                  type="button"
                  onClick={() => void persistDrug(pendingRetryDrug)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-secondary text-on-secondary text-xs font-bold hover:opacity-90 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Tentar salvar {pendingRetryDrug.name} novamente</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-outline bg-surface-variant/30">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-ink-muted hover:text-ink hover:bg-surface-variant disabled:opacity-40 cursor-pointer"
          >
            Fechar
          </button>
          {aiState.stage === 'done' ? (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-bold bg-secondary text-on-secondary hover:opacity-90 cursor-pointer"
            >
              Simular Agora
            </button>
          ) : mode === 'AI' ? (
            <button
              type="button"
              onClick={() => void runSynthesis(query)}
              disabled={!query.trim() || isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-primary text-on-primary hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Extrair &amp; Salvar</span>
            </button>
          ) : (
            <button
              type="submit"
              form="manual-drug-form"
              disabled={!mName.trim() || isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-primary text-on-primary hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Fármaco</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
