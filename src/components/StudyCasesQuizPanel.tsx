import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CURATED_CLINICAL_CASES, buildQuizQuestions } from '../data/clinicalCasesAndQuiz';
import { PATIENT_PROFILE_META, REGIMEN_MODE_META, type ClinicalCase } from '../types/clinical';
import type { DrugEntity } from '../types/pharma';

interface StudyCasesQuizPanelProps {
  drugs: DrugEntity[];
  selectedDrug: DrugEntity | null;
  onLoadCaseInSimulator: (caseItem: ClinicalCase) => void;
  onSelectDrugForStudy: (drug: DrugEntity) => void;
}

type StudyModeTab = 'CASES' | 'QUIZ';

export const StudyCasesQuizPanel: React.FC<StudyCasesQuizPanelProps> = ({
  drugs,
  selectedDrug,
  onLoadCaseInSimulator,
  onSelectDrugForStudy,
}) => {
  const [subTab, setSubTab] = useState<StudyModeTab>('CASES');

  // Clinical Cases State
  const [customCases, setCustomCases] = useState<ClinicalCase[]>([]);
  const allCases = useMemo(() => [...customCases, ...CURATED_CLINICAL_CASES], [customCases]);
  const [activeCaseIndex, setActiveCaseIndex] = useState(0);
  const [caseAnswer, setCaseAnswer] = useState<number | null>(null);
  const [generatingCase, setGeneratingCase] = useState(false);
  const [caseError, setCaseError] = useState<string | null>(null);
  const [caseFocusTopic, setCaseFocusTopic] = useState('');

  // Quiz State
  const quizQuestions = useMemo(() => buildQuizQuestions(drugs), [drugs]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelection, setQuizSelection] = useState<number | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizAnsweredCount, setQuizAnsweredCount] = useState(0);

  const activeCase = allCases[activeCaseIndex] ?? allCases[0] ?? null;
  const activeQuiz = quizQuestions[quizIndex % Math.max(1, quizQuestions.length)] ?? null;

  const handleSelectCase = (idx: number) => {
    setActiveCaseIndex(idx);
    setCaseAnswer(null);
    setCaseError(null);
  };

  const handleGenerateAiCase = async () => {
    if (generatingCase) return;
    setGeneratingCase(true);
    setCaseError(null);
    try {
      const res = await fetch('/api/ai/clinical-case', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedDrug,
          focusArea: caseFocusTopic.trim(),
        }),
      });
      const data = (await res.json()) as { caseItem?: ClinicalCase; error?: string };
      if (!res.ok || !data.caseItem) {
        throw new Error(data.error || `Falha HTTP ${res.status} ao gerar caso clínico.`);
      }
      setCustomCases((prev) => [data.caseItem!, ...prev]);
      setActiveCaseIndex(0);
      setCaseAnswer(null);
      setCaseFocusTopic('');
    } catch (err) {
      setCaseError(err instanceof Error ? err.message : 'Erro ao gerar caso clínico com IA.');
    } finally {
      setGeneratingCase(false);
    }
  };

  const handleAnswerQuiz = (idx: number) => {
    if (!activeQuiz || quizSelection !== null) return;
    setQuizSelection(idx);
    setQuizAnsweredCount((n) => n + 1);
    if (idx === activeQuiz.correctIndex) {
      setQuizCorrectCount((n) => n + 1);
    }
  };

  const handleNextQuiz = () => {
    setQuizSelection(null);
    setQuizIndex((i) => (i + 1) % Math.max(1, quizQuestions.length));
  };

  const handleResetQuiz = () => {
    setQuizIndex(0);
    setQuizSelection(null);
    setQuizCorrectCount(0);
    setQuizAnsweredCount(0);
  };

  return (
    <section className="space-y-4">
      {/* Sub-navigation between Clinical Cases & Active Quiz */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-outline bg-surface-variant">
          <button
            type="button"
            onClick={() => setSubTab('CASES')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'CASES'
                ? 'bg-surface text-primary shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Casos Clínicos ({allCases.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('QUIZ')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'QUIZ'
                ? 'bg-surface text-primary shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Quiz de Revisão ({quizQuestions.length})
          </button>
        </div>

        {subTab === 'QUIZ' && (
          <div className="flex items-center gap-3 text-xs font-mono-num text-ink-muted">
            <span>
              Acertos: <strong className="text-ink">{quizCorrectCount}</strong>/{quizAnsweredCount}
            </span>
            {quizAnsweredCount > 0 && (
              <button
                type="button"
                onClick={handleResetQuiz}
                className="min-h-[36px] px-2.5 py-1 rounded-lg border border-outline bg-surface hover:bg-surface-variant text-ink font-sans font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar</span>
              </button>
            )}
          </div>
        )}
      </div>

      {subTab === 'CASES' && activeCase && (
        <div className="space-y-4">
          {/* AI Case Generator Bar */}
          <div className="rounded-2xl border border-outline bg-surface p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="text"
              value={caseFocusTopic}
              onChange={(e) => setCaseFocusTopic(e.target.value)}
              placeholder={`Opcional: tema do novo caso (ex: sepse renal com ${selectedDrug?.name ?? 'fármaco atual'})...`}
              className="flex-1 min-h-[44px] rounded-xl border border-outline bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-primary focus:outline-none"
            />
            <button
              type="button"
              disabled={generatingCase}
              onClick={() => void handleGenerateAiCase()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:opacity-90 disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              {generatingCase ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{generatingCase ? 'Gerando Caso...' : 'Gerar Novo Caso (IA)'}</span>
            </button>
          </div>

          {caseError && (
            <div className="rounded-xl border border-danger/45 bg-danger/10 p-3 text-xs text-danger font-medium">
              {caseError}
            </div>
          )}

          {/* Case Selector Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {allCases.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectCase(idx)}
                className={`min-h-[40px] shrink-0 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  idx === activeCaseIndex
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface border-outline text-ink hover:bg-surface-variant'
                }`}
              >
                {c.isAiGenerated ? `IA · ${c.title}` : `${idx + 1}. ${c.title}`}
              </button>
            ))}
          </div>

          {/* Active Clinical Case Card */}
          <article className="rounded-2xl border border-outline bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs text-ink-muted">
                  {activeCase.specialty} · Nível {activeCase.difficulty}
                  {activeCase.isAiGenerated ? ' · Gerado via IA' : ''}
                </div>
                <h3 className="text-lg font-bold text-ink">{activeCase.title}</h3>
              </div>

              <button
                type="button"
                onClick={() => onLoadCaseInSimulator(activeCase)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-primary/50 bg-primary-container text-on-primary-container text-xs sm:text-sm font-semibold hover:opacity-90 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Activity className="w-4 h-4" />
                <span>Simular Caso no Corpo PK</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="rounded-xl bg-surface-variant p-3.5 space-y-1">
                <div className="text-xs font-bold text-ink-muted">Paciente</div>
                <p className="text-ink">{activeCase.patientSummary}</p>
              </div>
              <div className="rounded-xl bg-surface-variant p-3.5 space-y-1">
                <div className="text-xs font-bold text-ink-muted">Exames &amp; Sinais</div>
                <p className="font-mono-num text-ink">{activeCase.labsAndVitals}</p>
              </div>
            </div>

            <p className="text-sm text-ink leading-relaxed">{activeCase.vignette}</p>

            <div className="text-xs text-ink-muted">
              Parâmetros do cenário: {PATIENT_PROFILE_META[activeCase.patientProfile].label} ·{' '}
              {REGIMEN_MODE_META[activeCase.regimenMode].shortLabel} · Dose {activeCase.doseFactor.toFixed(1)}x
            </div>

            <div className="pt-2 border-t border-outline/70 space-y-3">
              <div className="flex items-start gap-2">
                <HelpCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <p className="text-sm font-bold text-ink">{activeCase.question}</p>
              </div>

              <div className="space-y-2">
                {activeCase.options.map((option, idx) => {
                  const answered = caseAnswer !== null;
                  const isChosen = caseAnswer === idx;
                  const isCorrect = idx === activeCase.correctIndex;
                  let btnStyle = 'border-outline bg-bg text-ink hover:border-primary/60';
                  if (answered) {
                    if (isCorrect) {
                      btnStyle = 'border-secondary bg-secondary-container/60 text-ink font-semibold';
                    } else if (isChosen) {
                      btnStyle = 'border-danger bg-danger/10 text-danger';
                    } else {
                      btnStyle = 'border-outline/50 bg-bg text-ink-muted opacity-70';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => setCaseAnswer(idx)}
                      className={`w-full min-h-[44px] text-left rounded-xl border px-4 py-2.5 text-sm transition-colors flex items-start justify-between gap-3 cursor-pointer disabled:cursor-default ${btnStyle}`}
                    >
                      <span>
                        <strong className="font-mono mr-2">{String.fromCharCode(65 + idx)}.</strong>
                        {option}
                      </span>
                      {answered && isCorrect && (
                        <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                      )}
                      {answered && isChosen && !isCorrect && (
                        <XCircle className="w-4 h-4 text-danger shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>

              {caseAnswer !== null && (
                <div className="rounded-xl border border-secondary/40 bg-secondary-container/35 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-secondary">
                    {caseAnswer === activeCase.correctIndex
                      ? '● Conduta Correta · Raciocínio Farmacológico'
                      : '▲ Revise o Mecanismo · Gabarito Comentado'}
                  </div>
                  <p className="text-sm text-ink leading-relaxed">{activeCase.rationale}</p>
                </div>
              )}
            </div>
          </article>
        </div>
      )}

      {subTab === 'QUIZ' && activeQuiz && (
        <article className="rounded-2xl border border-outline bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-ink-muted">
              {activeQuiz.category} · Questão {(quizIndex % quizQuestions.length) + 1} de{' '}
              {quizQuestions.length}
            </span>
            <button
              type="button"
              onClick={() => {
                const match = drugs.find((d) => d.id === activeQuiz.drugId);
                if (match) onSelectDrugForStudy(match);
              }}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Abrir ficha de {activeQuiz.drugName} →
            </button>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-ink leading-snug">
            {activeQuiz.prompt}
          </h3>

          <div className="space-y-2">
            {activeQuiz.options.map((opt, idx) => {
              const answered = quizSelection !== null;
              const isChosen = quizSelection === idx;
              const isCorrect = idx === activeQuiz.correctIndex;
              let style = 'border-outline bg-bg text-ink hover:border-primary/60';
              if (answered) {
                if (isCorrect) style = 'border-secondary bg-secondary-container/60 text-ink font-semibold';
                else if (isChosen) style = 'border-danger bg-danger/10 text-danger';
                else style = 'border-outline/50 bg-bg text-ink-muted opacity-70';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answered}
                  onClick={() => handleAnswerQuiz(idx)}
                  className={`w-full min-h-[44px] text-left rounded-xl border px-4 py-2.5 text-sm transition-colors flex items-start justify-between gap-3 cursor-pointer disabled:cursor-default ${style}`}
                >
                  <span>
                    <strong className="font-mono mr-2">{String.fromCharCode(65 + idx)}.</strong>
                    {opt}
                  </span>
                  {answered && isCorrect && <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />}
                  {answered && isChosen && !isCorrect && <XCircle className="w-4 h-4 text-danger shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>

          {quizSelection !== null && (
            <div className="space-y-3 pt-1">
              <div className="rounded-xl border border-outline bg-surface-variant p-4 space-y-1">
                <div
                  className={`text-xs font-bold ${
                    quizSelection === activeQuiz.correctIndex ? 'text-secondary' : 'text-amber'
                  }`}
                >
                  {quizSelection === activeQuiz.correctIndex
                    ? '● Resposta Correta'
                    : '▲ Explicação'}
                </div>
                <p className="text-sm text-ink leading-relaxed">{activeQuiz.explanation}</p>
              </div>

              <button
                type="button"
                onClick={handleNextQuiz}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 cursor-pointer"
              >
                <span>Próxima Questão</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </article>
      )}
    </section>
  );
};
