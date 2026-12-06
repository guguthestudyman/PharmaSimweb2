import React, { useEffect } from 'react';
import {
  Activity,
  BookOpen,
  Bot,
  Sparkles,
  Table2,
  X,
} from 'lucide-react';

interface QuickGuideModalProps {
  open: boolean;
  onClose: () => void;
  onGoToSimulator: () => void;
  onGoToTable: () => void;
  onOpenClinicalAi: () => void;
}

const GUIDE_SECTIONS = [
  {
    index: '01.',
    title: 'Simulador PK & Atlas Corporal',
    icon: Activity,
    accentClass: 'text-primary',
    description:
      'Escolha um fármaco no seletor superior e acompanhe em tempo real a curva farmacocinética nos 15 órgãos do Atlas Corporal.',
    tips: [
      'Arraste a linha do tempo ou use Play/Pause para observar pico (Tmax) e depuração (t½).',
      'Ajuste fator de dose (0,25x–3,0x), regime (Dose Única, 12/12h, 24/24h), perfil renal/hepático e moduladores CYP450.',
      'Alterne para Células-Alvo e Hepatócito para ver o mecanismo molecular exclusivo e o metabolismo Fase I/II.',
    ],
    actionLabel: 'Abrir Simulador PK',
    actionKey: 'simulator' as const,
  },
  {
    index: '02.',
    title: 'Tabela Comparativa & DrugBank + Gemini AI',
    icon: Table2,
    accentClass: 'text-secondary',
    description:
      'Compare parâmetros PK/PD, ligação proteica, vias de excreção e potenciais interações entre todos os fármacos do catálogo.',
    tips: [
      'Filtre por área terapêutica, subtipo antimicrobiano, favoritos ou pesquise por nome e código DrugBank.',
      'Use "Adicionar via IA" para consultar o DrugBank + Gemini AI e gerar automaticamente novos fármacos com simulação celular própria.',
    ],
    actionLabel: 'Explorar Tabela',
    actionKey: 'table' as const,
  },
  {
    index: '03.',
    title: 'IA Clínica & Anotações de Estudo',
    icon: Bot,
    accentClass: 'text-tertiary',
    description:
      'Consulte a IA Clínica na barra superior para tirar dúvidas de PK/PD, ajustes em insuficiência orgânica e pares de interação CYP450.',
    tips: [
      'Analise um fármaco isolado ou compare dois agentes simultaneamente na tela de IA Clínica.',
      'Salve marcações (Prova, Plantão, Revisar) e snapshots de simulações diretamente na sua conta.',
    ],
    actionLabel: 'Abrir IA Clínica',
    actionKey: 'clinical_ai' as const,
  },
];

export const QuickGuideModal: React.FC<QuickGuideModalProps> = ({
  open,
  onClose,
  onGoToSimulator,
  onGoToTable,
  onOpenClinicalAi,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSectionAction = (actionKey: 'simulator' | 'table' | 'clinical_ai') => {
    onClose();
    if (actionKey === 'simulator') {
      onGoToSimulator();
    } else if (actionKey === 'table') {
      onGoToTable();
    } else {
      onOpenClinicalAi();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-outline bg-surface text-ink shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-outline">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-primary shrink-0" />
            <div className="min-w-0">
              <h2 id="quick-guide-title" className="font-display text-lg font-bold leading-tight">
                Guia Rápido do PharmaSim
              </h2>
              <p className="text-xs text-ink-muted">
                Principais recursos para simular farmacocinética, comparar fármacos e consultar a IA Clínica
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-surface-variant transition-colors cursor-pointer shrink-0"
            aria-label="Fechar Guia Rápido"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {GUIDE_SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <section
                key={section.index}
                className="rounded-xl border border-outline bg-bg/70 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono-num text-xs font-bold text-ink-muted">
                      {section.index}
                    </span>
                    <Icon className={`w-4 h-4 shrink-0 ${section.accentClass}`} />
                    <h3 className="font-display text-sm sm:text-base font-bold text-ink">
                      {section.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSectionAction(section.actionKey)}
                    className="px-3 min-h-[36px] rounded-lg border border-outline bg-surface hover:bg-surface-variant text-xs font-semibold text-primary transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {section.actionLabel}
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-ink-muted">
                  {section.description}
                </p>

                <ul className="space-y-1.5 border-t border-outline/70 pt-2.5">
                  {section.tips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-ink/90 leading-relaxed">
                      <span className="font-mono-num text-[11px] font-semibold text-ink-muted mt-0.5 shrink-0">
                        ·
                      </span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          <div className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary/8 px-3.5 py-2.5 text-xs text-ink">
            <Sparkles className="w-4 h-4 text-primary mt-0.5 shrink-0" />
            <p className="leading-relaxed">
              Quer expandir o catálogo? Use o botão <strong className="font-semibold">Adicionar via IA</strong> com qualquer nome ou código do DrugBank (<span className="font-mono">go.drugbank.com</span>) + Gemini AI.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-t border-outline bg-surface-variant/30">
          <p className="text-[11px] text-ink-muted">
            Você pode reabrir este guia a qualquer momento pelo botão <strong className="text-ink">Guia</strong> no topo.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl text-sm font-bold bg-primary text-on-primary hover:opacity-90 transition-opacity cursor-pointer shrink-0"
          >
            Entendi, começar
          </button>
        </div>
      </div>
    </div>
  );
};
