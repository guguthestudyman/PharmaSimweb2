import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Loader2,
  Mic,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { VIRTUAL_ORGAN_META, VirtualOrgan, type DrugEntity } from '../types/pharma';
import { useVoiceInput } from '../utils/voiceCommands';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface ClinicalAiConsultModalProps {
  open: boolean;
  selectedDrug: DrugEntity | null;
  allDrugs: DrugEntity[];
  doseFactor: number;
  selectedOrgan: VirtualOrgan;
  initialSecondaryDrugId?: string;
  onClose: () => void;
  onOpenAddDrugAi: () => void;
}

const QUICK_PROMPTS = [
  'Explique a farmacocinética e o mecanismo celular deste fármaco.',
  'Quais ajustes de dose são necessários na disfunção renal ou hepática?',
  'Quais são os principais riscos toxicológicos e exames de monitorização?',
  'Analise a interação medicamentosa e vias CYP450 com o 2º fármaco selecionado.',
];

export const ClinicalAiConsultModal: React.FC<ClinicalAiConsultModalProps> = ({
  open,
  selectedDrug,
  allDrugs,
  doseFactor,
  selectedOrgan,
  initialSecondaryDrugId,
  onClose,
  onOpenAddDrugAi,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [secondaryDrugId, setSecondaryDrugId] = useState<string>(initialSecondaryDrugId ?? '');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const lastDrugIdRef = useRef<string | null>(selectedDrug?.id ?? null);

  const secondaryDrug = useMemo(
    () => allDrugs.find((d) => d.id === secondaryDrugId) ?? null,
    [allDrugs, secondaryDrugId]
  );

  const otherDrugs = useMemo(
    () => allDrugs.filter((d) => d.id !== selectedDrug?.id),
    [allDrugs, selectedDrug?.id]
  );

  const { isListening, startListening } = useVoiceInput(
    (spoken) => {
      setVoiceFeedback(null);
      setInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
    },
    (msg) => setVoiceFeedback(msg)
  );

  useEffect(() => {
    if (open && initialSecondaryDrugId !== undefined) {
      setSecondaryDrugId(initialSecondaryDrugId === selectedDrug?.id ? '' : initialSecondaryDrugId);
    }
  }, [open, initialSecondaryDrugId, selectedDrug?.id]);

  useEffect(() => {
    const currentId = selectedDrug?.id ?? null;
    if (lastDrugIdRef.current !== currentId) {
      lastDrugIdRef.current = currentId;
      setMessages([]);
      setErrorMsg(null);
      if (secondaryDrugId === currentId) {
        setSecondaryDrugId('');
      }
    }
  }, [selectedDrug?.id, secondaryDrugId]);

  useEffect(() => {
    if (!open) return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming, open]);

  if (!open) return null;

  const sendQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || isStreaming) return;

    setErrorMsg(null);
    setVoiceFeedback(null);
    setInput('');

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: question,
    };
    const modelMsgId = `m_${Date.now()}`;
    const historyPayload = messages.map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg, { id: modelMsgId, role: 'model', text: '' }]);
    setIsStreaming(true);

    try {
      const response = await fetch('/api/ai/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          selectedDrug,
          secondaryDrug,
          doseFactor,
          selectedOrgan: VIRTUAL_ORGAN_META[selectedOrgan]?.displayName ?? selectedOrgan,
          history: historyPayload,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Falha HTTP ${response.status} ao consultar o servidor PharmaSim.`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const evt of events) {
          for (const line of evt.split('\n')) {
            if (!line.startsWith('data:')) continue;
            const raw = line.slice(5).trim();
            if (!raw) continue;
            const payload = JSON.parse(raw) as {
              stage?: string;
              text?: string;
              message?: string;
            };

            if (payload.stage === 'chunk' && payload.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === modelMsgId ? { ...m, text: m.text + payload.text } : m
                )
              );
            } else if (payload.stage === 'error') {
              setErrorMsg(payload.message ?? 'Erro ao consultar Gemini AI.');
              setMessages((prev) => prev.filter((m) => !(m.id === modelMsgId && !m.text)));
            }
          }
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro de conexão com o consultor de IA.'
      );
      setMessages((prev) => prev.filter((m) => !(m.id === modelMsgId && !m.text)));
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clinical-ai-title"
    >
      <div className="w-full max-w-2xl h-[88vh] max-h-[760px] flex flex-col rounded-2xl border border-outline bg-surface text-ink shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-outline">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/35 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-primary" />
            </div>
            <div className="min-w-0">
              <h2 id="clinical-ai-title" className="font-display text-base font-bold truncate">
                Consultor Farmacológico IA
              </h2>
              <p className="text-[11px] text-ink-muted truncate">
                {selectedDrug
                  ? `Contexto: ${selectedDrug.name} • Dose ${doseFactor.toFixed(1)}x • ${VIRTUAL_ORGAN_META[selectedOrgan].displayName}`
                  : 'Selecione um fármaco para contextualizar a simulação'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAddDrugAi();
              }}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-primary/40 bg-primary/10 text-[11px] font-semibold text-primary hover:bg-primary/20 cursor-pointer"
              title="Extrair novo fármaco via DrugBank + IA"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo Fármaco</span>
            </button>
            {messages.length > 0 && !isStreaming && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setErrorMsg(null);
                }}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-variant cursor-pointer"
                title="Limpar conversa"
                aria-label="Limpar conversa"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-variant cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Interaction Comparator Bar */}
        <div className="px-5 py-2.5 border-b border-outline/70 bg-surface-variant/40 flex flex-wrap items-center gap-2">
          <label
            htmlFor="secondary-drug-select"
            className="text-[11px] font-semibold text-ink-muted shrink-0"
          >
            Comparar interação com:
          </label>
          <select
            id="secondary-drug-select"
            value={secondaryDrugId}
            disabled={isStreaming}
            onChange={(e) => setSecondaryDrugId(e.target.value)}
            className="flex-1 min-w-[180px] rounded-lg border border-outline bg-bg px-2.5 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
          >
            <option value="">Nenhum (análise individual)</option>
            {otherDrugs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.drugBankId})
              </option>
            ))}
          </select>
        </div>

        {/* Conversation Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {messages.length === 0 ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-primary/30 bg-primary/8 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-primary">
                  <Sparkles className="w-4 h-4" />
                  <span>Análise Clínica Integrada ao Simulador</span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Pergunte sobre farmacocinética, ajustes posológicos, metabolismo hepático
                  CYP450 ou selecione um segundo fármaco acima para avaliar interações em tempo
                  real com os dados do simulador.
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-ink-muted uppercase tracking-wide">
                  Consultas rápidas
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isStreaming}
                      onClick={() => void sendQuestion(prompt)}
                      className="text-left rounded-xl border border-outline bg-surface-variant/50 hover:bg-surface-variant hover:border-primary/50 p-3 text-xs font-medium text-ink transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-primary text-on-primary font-medium'
                      : 'bg-surface-variant border border-outline/70 text-ink'
                  }`}
                >
                  {msg.text || (
                    <span className="inline-flex items-center gap-2 text-ink-muted">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Analisando dados farmacológicos...</span>
                    </span>
                  )}
                </div>
              </div>
            ))
          )}

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-xl bg-danger/12 border border-danger/40 p-3 text-danger">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p className="text-xs leading-relaxed">{errorMsg}</p>
            </div>
          )}

          <div ref={listEndRef} />
        </div>

        {/* Input Footer */}
        <div className="p-3.5 border-t border-outline bg-surface-variant/30 space-y-1.5">
          {voiceFeedback && <p className="text-[11px] text-danger font-medium">{voiceFeedback}</p>}
          <div className="flex items-center gap-2 rounded-xl border border-outline bg-bg px-3 py-2 focus-within:border-primary">
            <input
              type="text"
              value={input}
              disabled={isStreaming}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && input.trim() && !isStreaming) {
                  void sendQuestion(input);
                }
              }}
              placeholder="Pergunte sobre PK, interações CYP450, doses ou toxicidade..."
              className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none disabled:opacity-60"
            />
            <button
              type="button"
              onClick={startListening}
              disabled={isStreaming}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isListening ? 'bg-danger/15 text-danger' : 'text-primary hover:bg-primary/10'
              } disabled:opacity-50`}
              aria-label="Ditar pergunta por voz"
            >
              <Mic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void sendQuestion(input)}
              disabled={!input.trim() || isStreaming}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-90 disabled:opacity-40 cursor-pointer"
              aria-label="Enviar consulta"
            >
              {isStreaming ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Enviar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
