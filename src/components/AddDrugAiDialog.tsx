import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mic,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import {
  TARGET_CELL_META,
  resolveCellSteps,
  resolveCellType,
  type DrugEntity,
} from '../types/pharma';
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
  const [query, setQuery] = useState(initialQuery);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [aiState, setAiState] = useState<AiDialogState>({ stage: 'idle' });
  const [pendingRetryDrug, setPendingRetryDrug] = useState<DrugEntity | null>(null);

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
      let synthesizedDrug: DrugEntity | null = null;
      let streamErrorMessage: string | null = null;
      let shouldTryDirectFallback = false;

      const sseController = new AbortController();
      const sseTimeout = window.setTimeout(() => sseController.abort(), 38_000);

      try {
        const response = await fetch('/api/drugs/synthesize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: trimmed }),
          signal: sseController.signal,
        });

        if (!response.ok) {
          const errJson = (await response.json().catch(() => ({}))) as { message?: string };
          if (response.status === 400) {
            throw new Error(
              errJson.message || 'Informe o nome ou código DrugBank do fármaco.'
            );
          }
          shouldTryDirectFallback = true;
          streamErrorMessage =
            errJson.message ||
            `Falha HTTP ${response.status} ao comunicar com o servidor PharmaSim.`;
        } else {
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
        }
      } catch (sseErr) {
        if (sseErr instanceof Error && sseErr.message.includes('Informe o nome')) {
          throw sseErr;
        }
        shouldTryDirectFallback = true;
      } finally {
        window.clearTimeout(sseTimeout);
      }

      if (streamErrorMessage && !shouldTryDirectFallback) {
        setAiState({ stage: 'error', message: streamErrorMessage });
        return;
      }

      // Fallback to direct JSON request if proxy/connection stalled or dropped the SSE stream
      if (!synthesizedDrug) {
        setAiState({
          stage: 'streaming',
          bytesReceived: 0,
          sourceBadge: 'DrugBank + Gemini AI (resposta direta)...',
        });
        const fallbackController = new AbortController();
        const fallbackTimeout = window.setTimeout(() => fallbackController.abort(), 30_000);
        try {
          const fallbackRes = await fetch('/api/drugs/synthesize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: trimmed, stream: false }),
            signal: fallbackController.signal,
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
                streamErrorMessage ||
                'Não foi possível concluir a extração via DrugBank + Gemini AI. Tente novamente.',
            });
            return;
          }
          synthesizedDrug = fallbackPayload.drug;
        } finally {
          window.clearTimeout(fallbackTimeout);
        }
      }

      await persistDrug(synthesizedDrug);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'AbortError'
          ? 'Tempo limite excedido ao consultar DrugBank + Gemini AI. Tente novamente.'
          : err instanceof Error
            ? err.message
            : 'Erro de rede ao sintetizar fármaco via DrugBank + Gemini AI.';
      setAiState({
        stage: 'error',
        message: msg,
      });
    }
  };

  useEffect(() => {
    if (!open) return;
    setQuery(initialQuery);
    setVoiceFeedback(null);
    setPendingRetryDrug(null);
    setAiState({ stage: 'idle' });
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
            <div>
              <h2 id="ai-dialog-title" className="font-display text-lg font-bold leading-tight">
                Adicionar Fármaco via IA
              </h2>
              <p className="text-[11px] font-medium text-ink-muted">
                Integração direta DrugBank + Gemini AI
              </p>
            </div>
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

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {aiState.stage !== 'done' && (
            <>
              <img
                src="/assets/img_pharma_banner.jpg"
                alt="Ilustração molecular farmacológica"
                className="w-full h-24 object-cover rounded-xl border border-outline/60"
              />

              <p className="text-xs leading-relaxed text-ink-muted">
                Consulta estruturada exclusivamente ao DrugBank (<span className="font-mono">go.drugbank.com</span>) + Gemini AI
                para extrair parâmetros PK/PD, metabolismo hepático e gerar simulação celular exclusiva para uso imediato — sem depender de permissão do Firebase.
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

          {/* Pipeline Status */}
          {aiState.stage === 'lookup' && (
            <div className="flex items-center gap-3 rounded-xl bg-surface-variant p-3 border border-amber/30">
              <Loader2 className="w-5 h-5 text-amber animate-spin shrink-0" />
              <p className="text-xs font-medium text-amber">
                Etapa 1/2: Consultando DrugBank (go.drugbank.com) para &ldquo;{aiState.query}&rdquo;...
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
                Finalizando extração de {aiState.drug.name}...
              </p>
            </div>
          )}

          {aiState.stage === 'done' && (
            <div className="rounded-xl bg-secondary/15 border border-secondary/40 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-secondary">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="text-sm font-bold">
                  {aiState.drug.name} ({aiState.drug.drugBankId}) pronto!
                </span>
              </div>
              <p className="text-xs font-semibold text-ink">
                {aiState.savedToCloud
                  ? 'Extraído do DrugBank e sincronizado com sua conta na nuvem.'
                  : 'Extraído do DrugBank e salvo localmente neste dispositivo — pronto para simular imediatamente!'}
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
          ) : (
            <button
              type="button"
              onClick={() => void runSynthesis(query)}
              disabled={!query.trim() || isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-primary text-on-primary hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Extrair do DrugBank</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
