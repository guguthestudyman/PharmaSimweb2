import type { DrugEntity } from '../types/pharma';
import {
  REGIMEN_MODE_META,
  type CypModulatorMode,
  type PatientPhysiologyProfile,
  type PkRegimenMode,
} from '../types/clinical';

export interface EffectivePkParams {
  effectiveHalfLifeHours: number;
  effectiveBioavailabilityPercent: number;
  clearanceMultiplier: number;
  renalFraction: number;
  hepaticFraction: number;
  adjustmentReason: string;
}

export interface PkTelemetryMetrics {
  cmax: number;
  trough: number;
  auc: number;
  timeInWindowPercent: number;
  peakStatus: 'THERAPEUTIC' | 'SUBTHERAPEUTIC' | 'TOXIC';
}

function parseRenalHepaticFractions(drug: DrugEntity): { renal: number; hepatic: number } {
  const split = `${drug.biliaryRenalSplit} ${drug.clearanceRoute}`.toLowerCase();
  const renalMatch = split.match(/(\d{1,3})\s*%\s*renal/);
  const biliaryMatch = split.match(/(\d{1,3})\s*%\s*(?:biliar|hep|fecal)/);

  if (renalMatch) {
    const r = Math.min(100, Math.max(0, Number(renalMatch[1]))) / 100;
    return { renal: r, hepatic: Math.max(0, 1 - r) };
  }
  if (biliaryMatch) {
    const h = Math.min(100, Math.max(0, Number(biliaryMatch[1]))) / 100;
    return { renal: Math.max(0, 1 - h), hepatic: h };
  }
  if (split.includes('renal') && !split.includes('hep') && !split.includes('biliar')) {
    return { renal: 0.75, hepatic: 0.25 };
  }
  if ((split.includes('hep') || split.includes('biliar') || split.includes('cyp')) && !split.includes('renal')) {
    return { renal: 0.15, hepatic: 0.85 };
  }
  return { renal: 0.45, hepatic: 0.55 };
}

function isProdrug(drug: DrugEntity): boolean {
  const text = `${drug.cypRole} ${drug.activeMetabolites} ${drug.phase1Pathway}`.toLowerCase();
  return text.includes('pró-fármaco') || text.includes('pro-farmaco') || text.includes('profarmaco');
}

function usesCypSignificantly(drug: DrugEntity): boolean {
  const text = `${drug.cypRole} ${drug.phase1Pathway}`.toLowerCase();
  return (
    text.includes('cyp') &&
    !text.includes('mínimo') &&
    !text.includes('sem cyp') &&
    !text.includes('não depende de cyp')
  );
}

export function computeEffectivePkParams(
  drug: DrugEntity,
  patientProfile: PatientPhysiologyProfile = 'NORMAL',
  cypModulator: CypModulatorMode = 'NORMAL'
): EffectivePkParams {
  const { renal, hepatic } = parseRenalHepaticFractions(drug);
  let clearanceMultiplier = 1.0;
  let bioavailabilityBoost = 1.0;
  const reasons: string[] = [];

  if (patientProfile === 'RENAL_MOD') {
    const renalPenalty = 0.65 * renal;
    clearanceMultiplier *= Math.max(0.28, 1 - renalPenalty);
    if (renal >= 0.4) {
      reasons.push(`DRC reduz depuração renal (${Math.round(renal * 100)}% da via)`);
    } else {
      reasons.push('DRC com impacto discreto (eliminação predominantemente não-renal)');
    }
  } else if (patientProfile === 'HEPATIC_MOD') {
    const hepaticPenalty = 0.58 * hepatic;
    clearanceMultiplier *= Math.max(0.32, 1 - hepaticPenalty);
    if (drug.bioavailabilityPercent < 80 && hepatic >= 0.45) {
      bioavailabilityBoost = 1.18;
      reasons.push('Disfunção hepática reduz metabolismo de 1ª passagem e depuração CYP');
    } else {
      reasons.push('Disfunção hepática reduz depuração metabólica');
    }
  } else if (patientProfile === 'ELDERLY') {
    clearanceMultiplier *= Math.max(0.45, 1 - 0.38 * renal - 0.22 * hepatic);
    reasons.push('Idade avançada reduz TFG e fluxo sanguíneo hepático');
  }

  if (cypModulator === 'INHIBITOR') {
    const factor = usesCypSignificantly(drug) ? 0.55 : 0.85;
    clearanceMultiplier *= factor;
    reasons.push(
      isProdrug(drug)
        ? 'Inibidor CYP pode reduzir bioativação do pró-fármaco'
        : 'Inibidor CYP reduz depuração oxidativa e eleva AUC'
    );
  } else if (cypModulator === 'INDUCER') {
    const factor = usesCypSignificantly(drug) ? 1.72 : 1.18;
    clearanceMultiplier *= factor;
    reasons.push('Indutor CYP acelera depuração metabólica e reduz t½');
  }

  const effectiveHalfLifeHours = Number(
    Math.max(0.25, drug.halfLifeHours / Math.max(0.22, clearanceMultiplier)).toFixed(1)
  );
  const effectiveBioavailabilityPercent = Math.min(
    100,
    Math.round(drug.bioavailabilityPercent * bioavailabilityBoost)
  );

  return {
    effectiveHalfLifeHours,
    effectiveBioavailabilityPercent,
    clearanceMultiplier,
    renalFraction: renal,
    hepaticFraction: hepatic,
    adjustmentReason:
      reasons.length > 0 ? reasons.join(' · ') : 'Parâmetros basais do adulto eutrófico.',
  };
}

function computeSingleDoseCurve(
  drug: DrugEntity,
  tHours: number,
  doseFactor: number,
  effectiveHalfLife: number,
  effectiveBioavailability: number
): number {
  if (tHours < 0) return 0;
  if (tHours === 0) {
    const isIvZero = drug.route.trim().toLowerCase().startsWith('iv') && drug.tmaxHours <= 0.6;
    return isIvZero ? doseFactor : 0;
  }

  const tHalf = Math.max(0.25, effectiveHalfLife);
  const ke = Math.LN2 / tHalf;
  const isIv = drug.route.trim().toLowerCase().startsWith('iv') && drug.tmaxHours <= 0.6;

  if (isIv) {
    return Math.max(0, Math.exp(-ke * tHours) * doseFactor);
  }

  const tmax = Math.max(0.3, drug.tmaxHours);
  const ka = Math.max(ke * 1.45, (Math.LN2 / tmax) * 1.65);
  const fScale = Math.max(0.25, Math.min(100, Math.max(10, effectiveBioavailability)) / 100.0);

  const raw =
    Math.abs(ka - ke) < 1e-4
      ? tHours * Math.exp(-ke * tHours)
      : (Math.exp(-ke * tHours) - Math.exp(-ka * tHours)) / (ka - ke);

  // Normalize against baseline half-life peak so impaired clearance visibly raises Cmax and AUC
  const baseKe = Math.LN2 / Math.max(0.25, drug.halfLifeHours);
  const baseKa = Math.max(baseKe * 1.45, (Math.LN2 / tmax) * 1.65);
  const peakRaw =
    Math.abs(baseKa - baseKe) < 1e-4
      ? (1.0 / baseKe) * Math.exp(-1.0)
      : (() => {
          const tPeak = Math.log(baseKa / baseKe) / (baseKa - baseKe);
          return (Math.exp(-baseKe * tPeak) - Math.exp(-baseKa * tPeak)) / (baseKa - baseKe);
        })();

  const normalized = peakRaw > 0 ? raw / peakRaw : 0;
  return Math.max(0, normalized * (0.65 + 0.35 * fScale) * doseFactor);
}

/**
 * Backward-compatible single-dose normalized plasma concentration helper.
 */
export function computeNormalizedConcentration(
  drug: DrugEntity,
  tHours: number,
  doseFactor: number
): number {
  if (tHours <= 0) return 0;
  return computeSingleDoseCurve(
    drug,
    tHours,
    doseFactor,
    drug.halfLifeHours,
    drug.bioavailabilityPercent
  );
}

/**
 * Superposition PK curve supporting single-dose and multi-dose regimens (q12h / q24h)
 * under patient organ-function profiles and CYP450 modulators.
 */
export function computeConcentrationAtTime(
  drug: DrugEntity,
  tHours: number,
  doseFactor: number,
  regimenMode: PkRegimenMode = 'SINGLE',
  patientProfile: PatientPhysiologyProfile = 'NORMAL',
  cypModulator: CypModulatorMode = 'NORMAL'
): number {
  if (tHours < 0) return 0;
  const effective = computeEffectivePkParams(drug, patientProfile, cypModulator);
  const interval = REGIMEN_MODE_META[regimenMode].intervalHours;

  if (!interval) {
    return computeSingleDoseCurve(
      drug,
      tHours,
      doseFactor,
      effective.effectiveHalfLifeHours,
      effective.effectiveBioavailabilityPercent
    );
  }

  let total = 0;
  const maxDoses = Math.floor(tHours / interval) + 1;
  for (let n = 0; n < maxDoses; n++) {
    const dt = tHours - n * interval;
    if (dt >= 0) {
      total += computeSingleDoseCurve(
        drug,
        dt,
        doseFactor,
        effective.effectiveHalfLifeHours,
        effective.effectiveBioavailabilityPercent
      );
    }
  }
  return Math.max(0, total);
}

export function computePkTelemetryMetrics(
  drug: DrugEntity,
  doseFactor: number,
  regimenMode: PkRegimenMode,
  patientProfile: PatientPhysiologyProfile,
  cypModulator: CypModulatorMode
): PkTelemetryMetrics {
  const maxHours = REGIMEN_MODE_META[regimenMode].maxHours;
  const samples = 120;
  const dt = maxHours / samples;
  let cmax = 0;
  let auc = 0;
  let inWindowCount = 0;
  let prevC = computeConcentrationAtTime(
    drug,
    0,
    doseFactor,
    regimenMode,
    patientProfile,
    cypModulator
  );

  for (let i = 1; i <= samples; i++) {
    const t = i * dt;
    const c = computeConcentrationAtTime(
      drug,
      t,
      doseFactor,
      regimenMode,
      patientProfile,
      cypModulator
    );
    if (c > cmax) cmax = c;
    auc += ((prevC + c) / 2) * dt;
    if (c >= 0.35 && c <= 1.15) inWindowCount += 1;
    prevC = c;
  }

  const trough = computeConcentrationAtTime(
    drug,
    maxHours,
    doseFactor,
    regimenMode,
    patientProfile,
    cypModulator
  );

  const peakStatus: PkTelemetryMetrics['peakStatus'] =
    cmax > 1.15 ? 'TOXIC' : cmax < 0.35 ? 'SUBTHERAPEUTIC' : 'THERAPEUTIC';

  return {
    cmax,
    trough,
    auc,
    timeInWindowPercent: Math.round((inWindowCount / samples) * 100),
    peakStatus,
  };
}
