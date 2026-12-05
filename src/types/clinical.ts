export type PkRegimenMode = 'SINGLE' | 'MULTI_12H' | 'MULTI_24H';

export type PatientPhysiologyProfile = 'NORMAL' | 'RENAL_MOD' | 'HEPATIC_MOD' | 'ELDERLY';

export type CypModulatorMode = 'NORMAL' | 'INHIBITOR' | 'INDUCER';

export type StudyTag = 'GERAL' | 'PROVA' | 'PLANTAO' | 'REVISAR';

export const REGIMEN_MODE_META: Record<
  PkRegimenMode,
  { label: string; shortLabel: string; maxHours: number; intervalHours: number | null; description: string }
> = {
  SINGLE: {
    label: 'Dose Única (24h)',
    shortLabel: 'Dose Única',
    maxHours: 24,
    intervalHours: null,
    description: 'Administração única para observar absorção (Tmax) e decaimento exponencial.',
  },
  MULTI_12H: {
    label: 'Doses Múltiplas q12h (48h)',
    shortLabel: 'q12h (48h)',
    maxHours: 48,
    intervalHours: 12,
    description: 'Administração a cada 12 horas exibindo acúmulo até o estado de equilíbrio (steady-state).',
  },
  MULTI_24H: {
    label: 'Doses Múltiplas q24h (72h)',
    shortLabel: 'q24h (72h)',
    maxHours: 72,
    intervalHours: 24,
    description: 'Dose diária por 3 dias para avaliar vale (Cmin), pico e risco de acúmulo em t½ longo.',
  },
};

export const PATIENT_PROFILE_META: Record<
  PatientPhysiologyProfile,
  { label: string; shortLabel: string; clinicalNote: string }
> = {
  NORMAL: {
    label: 'Função Orgânica Normal',
    shortLabel: 'Normal',
    clinicalNote: 'Adulto 70 kg · ClCr ~100 mL/min · Função hepática preservada.',
  },
  RENAL_MOD: {
    label: 'DRC Moderada (ClCr 35 mL/min)',
    shortLabel: 'DRC Mod.',
    clinicalNote: 'Redução de depuração renal; fármacos de eliminação urinária acumulam e elevam t½.',
  },
  HEPATIC_MOD: {
    label: 'Insuficiência Hepática (Child-Pugh B/C)',
    shortLabel: 'Hepática',
    clinicalNote: 'Menor extração hepática de 1ª passagem (eleva F oral) e redução do metabolismo CYP450.',
  },
  ELDERLY: {
    label: 'Idoso Frágil (≥ 75 anos)',
    shortLabel: 'Idoso',
    clinicalNote: 'Redução combinada da TFG (~45%) e massa hepática; maior sensibilidade e t½ prolongado.',
  },
};

export const STUDY_TAG_LABELS: Record<StudyTag, string> = {
  GERAL: 'Geral',
  PROVA: 'Prova',
  PLANTAO: 'Plantão',
  REVISAR: 'Revisar',
};

export interface UserFavorite {
  id: string;
  drugName: string;
  updatedAtMillis: number;
}

export interface StudyNote {
  id: string;
  drugName: string;
  studyTag: StudyTag;
  content: string;
  updatedAtMillis: number;
}

export interface SavedSimulation {
  id: string;
  title: string;
  primaryDrugId: string;
  primaryDrugName: string;
  secondaryDrugId: string;
  secondaryDrugName: string;
  doseFactor: number;
  regimenMode: PkRegimenMode;
  patientProfile: PatientPhysiologyProfile;
  cypModulator: CypModulatorMode;
  notes: string;
  updatedAtMillis: number;
}

export interface ClinicalCase {
  id: string;
  title: string;
  specialty: string;
  difficulty: 'Básico' | 'Intermediário' | 'Avançado';
  patientSummary: string;
  labsAndVitals: string;
  vignette: string;
  question: string;
  options: string[];
  correctIndex: number;
  rationale: string;
  primaryDrugId: string;
  secondaryDrugId?: string;
  patientProfile: PatientPhysiologyProfile;
  regimenMode: PkRegimenMode;
  doseFactor: number;
  cypModulator: CypModulatorMode;
  isAiGenerated?: boolean;
}

export interface QuizQuestion {
  id: string;
  category: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  drugId: string;
  drugName: string;
}
