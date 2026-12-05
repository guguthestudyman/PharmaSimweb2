import {
  AntimicrobialSubtype,
  type DrugEntity,
  type TargetCellType,
  type TherapeuticArea,
  type VirtualOrgan,
} from '../../types/pharma';

export interface DrugEntryInput {
  id: string;
  name: string;
  drugBankId: string;
  area: TherapeuticArea;
  subtype?: AntimicrobialSubtype;
  drugClass: string;
  organ: VirtualOrgan;
  cell: TargetCellType;
  route: string;
  fPct: number;
  tmaxH: number;
  tHalfH: number;
  vdL: number;
  pbPct: number;
  clearance: string;
  target: string;
  moa: string;
  reaction: string;
  effect: string;
  p1Path: string;
  p1Rxn: string;
  p2Path: string;
  p2Rxn: string;
  cypRole: string;
  metabolites: string;
  biliaryRenal: string;
  indications: string;
  interactions: string;
  featured?: boolean;
  formula?: string;
  cellSteps?: string;
  sourceNote?: string;
}

export function drugEntry(input: DrugEntryInput): DrugEntity {
  return {
    id: input.id,
    name: input.name,
    drugBankId: input.drugBankId,
    isFeaturedDocDrug: input.featured ?? false,
    isAiGenerated: false,
    therapeuticArea: input.area,
    antimicrobialSubtype: input.subtype ?? AntimicrobialSubtype.NONE,
    drugClass: input.drugClass,
    primaryOrgan: input.organ,
    targetCellType: input.cell,
    route: input.route,
    bioavailabilityPercent: input.fPct,
    tmaxHours: input.tmaxH,
    halfLifeHours: input.tHalfH,
    vdLiters: input.vdL,
    proteinBindingPercent: input.pbPct,
    clearanceRoute: input.clearance,
    molecularTarget: input.target,
    mechanismOfAction: input.moa,
    chemicalReaction: input.reaction,
    cellularEffect: input.effect,
    phase1Pathway: input.p1Path,
    phase1Reaction: input.p1Rxn,
    phase2Pathway: input.p2Path,
    phase2Reaction: input.p2Rxn,
    cypRole: input.cypRole,
    activeMetabolites: input.metabolites,
    biliaryRenalSplit: input.biliaryRenal,
    clinicalIndications: input.indications,
    interactionsAndToxicity: input.interactions,
    createdAtMillis: 0,
    molecularFormula: input.formula ?? '',
    cellBiochemSteps: input.cellSteps ?? '',
    drugBankSourceNote: input.sourceNote ?? 'Avaliação Farmacoterapêutica / DrugBank Curado',
  };
}
