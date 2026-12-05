import React, { useMemo } from 'react';
import { Activity, AlertTriangle, Bot, CheckCircle2, ShieldAlert } from 'lucide-react';
import { analyzeDrugInteraction, type InteractionSeverity } from '../utils/interactionEngine';
import type { DrugEntity } from '../types/pharma';

interface DrugInteractionPanelProps {
  drugs: DrugEntity[];
  primaryDrug: DrugEntity | null;
  secondaryDrugId: string;
  onSelectPrimaryDrug: (drug: DrugEntity) => void;
  onSelectSecondaryDrugId: (id: string) => void;
  onSimulatePairInBody: (primary: DrugEntity, secondaryId: string) => void;
  onConsultAiPair: (primary: DrugEntity, secondaryId: string) => void;
}

export const DrugInteractionPanel: React.FC<DrugInteractionPanelProps> = ({
  drugs,
  primaryDrug,
  secondaryDrugId,
  onSelectPrimaryDrug,
  onSelectSecondaryDrugId,
  onSimulatePairInBody,
  onConsultAiPair,
}) => {
  const effectivePrimary = primaryDrug ?? drugs[0] ?? null;
  const effectiveSecondary = useMemo(() => {
    if (!effectivePrimary) return null;
    const match = drugs.find((d) => d.id === secondaryDrugId);
    if (match && match.id !== effectivePrimary.id) return match;
    return drugs.find((d) => d.id !== effectivePrimary.id) ?? null;
  }, [drugs, effectivePrimary, secondaryDrugId]);

  const report = useMemo(() => {
    if (!effectivePrimary || !effectiveSecondary) return null;
    return analyzeDrugInteraction(effectivePrimary, effectiveSecondary);
  }, [effectivePrimary, effectiveSecondary]);

  if (!effectivePrimary || !effectiveSecondary || !report) return null;

  const badgeTone = (sev: InteractionSeverity) => {
    if (sev === 'HIGH') return 'border-danger/50 bg-danger/10 text-danger';
    if (sev === 'MODERATE') return 'border-amber/50 bg-amber/10 text-amber';
    return 'border-secondary/50 bg-secondary/10 text-secondary';
  };

  const renderSeverityIcon = (sev: InteractionSeverity) => {
    if (sev === 'HIGH') return <ShieldAlert className="w-4 h-4 shrink-0" />;
    if (sev === 'MODERATE') return <AlertTriangle className="w-4 h-4 shrink-0" />;
    return <CheckCircle2 className="w-4 h-4 shrink-0" />;
  };

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-outline bg-surface p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-ink">
              Analisador de Interações Medicamentosas &amp; CYP450
            </h2>
            <p className="text-sm text-ink-muted mt-0.5">
              Cruze vias hepáticas Fase I/II, ligação proteica, depuração renal e riscos farmacodinâmicos aditivos.
            </p>
          </div>
          <div className={`px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 ${badgeTone(report.severity)}`}>
            {renderSeverityIcon(report.severity)}
            <span>{report.severityLabel}</span>
          </div>
        </div>

        {/* Pair Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="interaction-drug-a" className="text-xs font-semibold text-ink-muted">
              Fármaco A (Principal)
            </label>
            <select
              id="interaction-drug-a"
              value={effectivePrimary.id}
              onChange={(e) => {
                const found = drugs.find((d) => d.id === e.target.value);
                if (found) onSelectPrimaryDrug(found);
              }}
              className="w-full min-h-[44px] rounded-xl border border-outline bg-bg px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
            >
              {drugs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} · {d.drugClass}
                </option>
              ))}
            </select>
            <p className="text-xs text-ink-muted truncate">
              CYP: {effectivePrimary.cypRole} · t½ {effectivePrimary.halfLifeHours}h
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="interaction-drug-b" className="text-xs font-semibold text-ink-muted">
              Fármaco B (Associado)
            </label>
            <select
              id="interaction-drug-b"
              value={effectiveSecondary.id}
              onChange={(e) => onSelectSecondaryDrugId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-outline bg-bg px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
            >
              {drugs
                .filter((d) => d.id !== effectivePrimary.id)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} · {d.drugClass}
                  </option>
                ))}
            </select>
            <p className="text-xs text-ink-muted truncate">
              CYP: {effectiveSecondary.cypRole} · t½ {effectiveSecondary.halfLifeHours}h
            </p>
          </div>
        </div>

        {/* Report Summary */}
        <div className="pt-2 border-t border-outline/70 space-y-3">
          <p className="text-sm font-medium text-ink">{report.summary}</p>

          {report.findings.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.findings.map((finding, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-outline bg-surface-variant/60 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="text-ink-muted">{finding.category}</span>
                    <span className={finding.severity === 'HIGH' ? 'text-danger' : finding.severity === 'MODERATE' ? 'text-amber' : 'text-secondary'}>
                      {finding.severity === 'HIGH'
                        ? '✖ Alto Risco'
                        : finding.severity === 'MODERATE'
                        ? '▲ Moderado'
                        : '● Leve'}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-ink">{finding.title}</div>
                  <p className="text-xs text-ink-muted leading-relaxed">{finding.detail}</p>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-outline bg-bg p-3.5 space-y-1">
            <div className="text-xs font-bold text-primary">Conduta Recomendada</div>
            <p className="text-sm text-ink leading-relaxed">{report.recommendation}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onSimulatePairInBody(effectivePrimary, effectiveSecondary.id)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Activity className="w-4 h-4" />
            <span>Sobrepor na Curva PK</span>
          </button>

          <button
            type="button"
            onClick={() => onConsultAiPair(effectivePrimary, effectiveSecondary.id)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-outline bg-surface-variant hover:border-primary/60 text-sm font-semibold text-ink inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Bot className="w-4 h-4 text-primary" />
            <span>Aprofundar com IA Clínica</span>
          </button>
        </div>
      </div>
    </section>
  );
};
