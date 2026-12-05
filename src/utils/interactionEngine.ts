import type { DrugEntity } from '../types/pharma';

export type InteractionSeverity = 'HIGH' | 'MODERATE' | 'LOW';

export interface InteractionFinding {
  category: 'CYP450 / Metabolismo' | 'Farmacodinâmica & Segurança' | 'Ligação Proteica & Depuração';
  severity: InteractionSeverity;
  title: string;
  detail: string;
}

export interface InteractionReport {
  severity: InteractionSeverity;
  severityLabel: string;
  summary: string;
  findings: InteractionFinding[];
  recommendation: string;
}

const CYP_FAMILIES = ['CYP3A4', 'CYP2D6', 'CYP2C9', 'CYP2C19', 'CYP1A2', 'CYP2B6', 'UGT', 'P-gp'] as const;

function extractCypSignals(drug: DrugEntity) {
  const raw = `${drug.cypRole} ${drug.phase1Pathway} ${drug.phase2Pathway} ${drug.interactionsAndToxicity}`;
  const lower = raw.toLowerCase();
  const isInducer = lower.includes('indutor');
  const isInhibitor = lower.includes('inibidor');
  const isSubstrate = lower.includes('substrato');
  const enzymes = CYP_FAMILIES.filter((enz) => raw.toUpperCase().includes(enz.toUpperCase()));
  return { raw, lower, isInducer, isInhibitor, isSubstrate, enzymes };
}

function sharedKeywords(a: string, b: string, keywords: string[]): boolean {
  const la = a.toLowerCase();
  const lb = b.toLowerCase();
  return keywords.some((k) => la.includes(k)) && keywords.some((k) => lb.includes(k));
}

export function analyzeDrugInteraction(drugA: DrugEntity, drugB: DrugEntity): InteractionReport {
  if (drugA.id === drugB.id) {
    return {
      severity: 'LOW',
      severityLabel: '● Mesmo Fármaco Selecionado',
      summary: 'Selecione dois fármacos distintos para cruzar riscos farmacocinéticos e farmacodinâmicos.',
      findings: [],
      recommendation: 'Escolha um segundo agente para simular polifarmácia ou bloqueio enzimático.',
    };
  }

  const findings: InteractionFinding[] = [];
  const sigA = extractCypSignals(drugA);
  const sigB = extractCypSignals(drugB);
  const sharedEnzymes = sigA.enzymes.filter((e) => sigB.enzymes.includes(e));

  const checkMetabolicPair = (modulator: DrugEntity, modSig: typeof sigA, target: DrugEntity, tgtSig: typeof sigA) => {
    const overlap = sharedEnzymes.length > 0 ? sharedEnzymes.join(', ') : 'CYP450 hepático';
    if (modSig.isInhibitor && (tgtSig.isSubstrate || sharedEnzymes.length > 0)) {
      findings.push({
        category: 'CYP450 / Metabolismo',
        severity: 'HIGH',
        title: `${modulator.name} pode inibir o metabolismo de ${target.name}`,
        detail: `Sobreposição em ${overlap}. A redução da depuração hepática tende a elevar a exposição plasmática (AUC) e o risco de toxicidade de ${target.name} (ou reduzir ativação se for pró-fármaco).`,
      });
    }
    if (modSig.isInducer && (tgtSig.isSubstrate || sharedEnzymes.length > 0)) {
      findings.push({
        category: 'CYP450 / Metabolismo',
        severity: 'HIGH',
        title: `${modulator.name} induz depuração acelerada de ${target.name}`,
        detail: `Indução enzimática envolvendo ${overlap}. Pode reduzir drasticamente a meia-vida e a concentração plasmática de ${target.name}, levando à falha terapêutica.`,
      });
    }
  };

  checkMetabolicPair(drugA, sigA, drugB, sigB);
  checkMetabolicPair(drugB, sigB, drugA, sigA);

  if (
    findings.length === 0 &&
    sharedEnzymes.length > 0 &&
    sigA.isSubstrate &&
    sigB.isSubstrate
  ) {
    findings.push({
      category: 'CYP450 / Metabolismo',
      severity: 'MODERATE',
      title: `Competição metabólica em ${sharedEnzymes.join(', ')}`,
      detail: `Ambos os fármacos utilizam ${sharedEnzymes.join(', ')} como via metabólica, podendo gerar competição moderada em pacientes com disfunção hepática.`,
    });
  }

  const toxA = `${drugA.interactionsAndToxicity} ${drugA.cellularEffect} ${drugA.mechanismOfAction}`;
  const toxB = `${drugB.interactionsAndToxicity} ${drugB.cellularEffect} ${drugB.mechanismOfAction}`;

  // QT prolongation check
  if (sharedKeywords(toxA, toxB, ['qt', 'qtc', 'torsades', 'arritmia'])) {
    findings.push({
      category: 'Farmacodinâmica & Segurança',
      severity: 'HIGH',
      title: 'Risco aditivo de prolongamento do intervalo QTc',
      detail: `${drugA.name} e ${drugB.name} possuem potencial de prolongar a repolarização ventricular; a associação aumenta o risco de Torsades de Pointes.`,
    });
  }

  // CNS depression check
  if (sharedKeywords(toxA, toxB, ['sedação', 'depressão respiratória', 'gaba', 'sonolência', 'snc'])) {
    findings.push({
      category: 'Farmacodinâmica & Segurança',
      severity: 'HIGH',
      title: 'Depressão aditiva do Sistema Nervoso Central',
      detail: `Associação entre ${drugA.name} e ${drugB.name} potencializa sedação, prejuízo psicomotor e risco de depressão respiratória.`,
    });
  }

  // Serotonergic check
  if (sharedKeywords(toxA, toxB, ['serotonin', 'isrs', 'serotonérg'])) {
    findings.push({
      category: 'Farmacodinâmica & Segurança',
      severity: 'HIGH',
      title: 'Risco de síndrome serotoninérgica',
      detail: `A combinação pode elevar o tônus serotoninérgico central (mioclonia, hipertermia, agitação autonômica).`,
    });
  }

  // Nephrotoxicity check
  if (sharedKeywords(toxA, toxB, ['nefrotox', 'renal', 'creatinina', 'túbulo'])) {
    findings.push({
      category: 'Farmacodinâmica & Segurança',
      severity: 'MODERATE',
      title: 'Sobrecarga ou nefrotoxicidade sinérgica',
      detail: `Ambos exigem vigilância da taxa de filtração glomerular e balanço hidroeletrolítico durante o uso concomitante.`,
    });
  }

  // Hepatotoxicity check
  if (sharedKeywords(toxA, toxB, ['hepatotox', 'transaminase', 'hepátic', 'tgo', 'tgp', 'alt'])) {
    findings.push({
      category: 'Farmacodinâmica & Segurança',
      severity: 'MODERATE',
      title: 'Potencial hepatotoxicidade cumulativa',
      detail: `Recomenda-se monitorar AST/ALT e bilirrubinas caso os dois agentes sejam mantidos juntos.`,
    });
  }

  // Hypoglycemia check
  if (sharedKeywords(toxA, toxB, ['hipoglicemia', 'insulina', 'glp-1', 'sulfonilureia'])) {
    findings.push({
      category: 'Farmacodinâmica & Segurança',
      severity: 'MODERATE',
      title: 'Risco aditivo de hipoglicemia',
      detail: `Avaliar redução preventiva de dose de secretagogos ou insulina ao associar agentes hipoglicemiantes.`,
    });
  }

  // Protein binding displacement
  if (drugA.proteinBindingPercent >= 88 && drugB.proteinBindingPercent >= 88) {
    findings.push({
      category: 'Ligação Proteica & Depuração',
      severity: 'MODERATE',
      title: 'Alta ligação a proteínas plasmáticas em ambos',
      detail: `${drugA.name} (${drugA.proteinBindingPercent}%) e ${drugB.name} (${drugB.proteinBindingPercent}%) ligam-se fortemente à albumina/AAG; risco de deslocamento transitório da fração livre em hipoalbuminemia.`,
    });
  }

  // Same primary renal elimination competition
  if (
    drugA.biliaryRenalSplit.toLowerCase().includes('renal') &&
    drugB.biliaryRenalSplit.toLowerCase().includes('renal') &&
    (drugA.biliaryRenalSplit.includes('80%') ||
      drugA.biliaryRenalSplit.includes('90%') ||
      drugB.biliaryRenalSplit.includes('80%') ||
      drugB.biliaryRenalSplit.includes('90%'))
  ) {
    findings.push({
      category: 'Ligação Proteica & Depuração',
      severity: 'LOW',
      title: 'Competição potencial por secreção tubular renal',
      detail: `Verifique o clearance de creatinina (ClCr), pois ambos dependem significativamente de excreção renal.`,
    });
  }

  const hasHigh = findings.some((f) => f.severity === 'HIGH');
  const hasModerate = findings.some((f) => f.severity === 'MODERATE');

  if (hasHigh) {
    return {
      severity: 'HIGH',
      severityLabel: '✖ Risco Elevado / Crítico',
      summary: `Foram detectados ${findings.length} ponto(s) de atenção clínica entre ${drugA.name} e ${drugB.name}.`,
      findings,
      recommendation:
        'Evite a associação sem monitorização intensiva (ECG, níveis séricos ou ajuste posológico) ou substitua por alternativa sem conflito CYP/PD.',
    };
  }

  if (hasModerate) {
    return {
      severity: 'MODERATE',
      severityLabel: '▲ Atenção / Ajuste Recomendado',
      summary: `Identificada(s) ${findings.length} interação(ões) moderada(s) que pedem acompanhamento laboratorial ou titulação.`,
      findings,
      recommendation:
        'Ajuste a dose inicial conforme função orgânica e acompanhe sinais clínicos ou marcadores laboratoriais nas primeiras 72h.',
    };
  }

  return {
    severity: 'LOW',
    severityLabel: '● Sem Conflito Maior Detectado',
    summary:
      findings.length > 0
        ? `Apenas observação farmacocinética leve entre ${drugA.name} e ${drugB.name}.`
        : `Não foram identificadas sobreposições críticas de CYP450 ou toxicidade aditiva direta entre ${drugA.name} e ${drugB.name}.`,
    findings,
    recommendation:
      'Mantenha avaliação clínica individualizada para idade, função renal/hepática e consulta ao Consultor IA se houver comorbidades complexas.',
  };
}
