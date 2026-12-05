export enum TargetCellType {
  CELULA_BETA_PANCREATICA = 'CELULA_BETA_PANCREATICA',
  CELULA_ALFA_PANCREATICA = 'CELULA_ALFA_PANCREATICA',
  CELULA_GAMA_PANCREATICA = 'CELULA_GAMA_PANCREATICA',
  CELULA_HIPOFISARIA = 'CELULA_HIPOFISARIA',
  CELULA_PARATIREOIDE = 'CELULA_PARATIREOIDE',
  CELULA_ADRENOCORTICAL = 'CELULA_ADRENOCORTICAL',
  CELULA_ACINAR_EXOCRINA = 'CELULA_ACINAR_EXOCRINA',
  CELULA_ESPLENICA_TIMOCITO = 'CELULA_ESPLENICA_TIMOCITO',
  CELULA_GONADAL = 'CELULA_GONADAL',
  NEURONIO = 'NEURONIO',
  CARDIOMIOCITO = 'CARDIOMIOCITO',
  ENDOTELIO_VASCULAR = 'ENDOTELIO_VASCULAR',
  PLAQUETA = 'PLAQUETA',
  CELULA_IMUNE_MASTOCITO = 'CELULA_IMUNE_MASTOCITO',
  CELULA_PARIETAL_GASTRICA = 'CELULA_PARIETAL_GASTRICA',
  HEPATOCITO = 'HEPATOCITO',
  ENTEROCITO = 'ENTEROCITO',
  NEFRON = 'NEFRON',
  EPITELIO_BRONQUICO = 'EPITELIO_BRONQUICO',
  MUSCULO_LISO_BRONQUICO = 'MUSCULO_LISO_BRONQUICO',
  ADIPOCITO_MUSCULO = 'ADIPOCITO_MUSCULO',
  OSSO_OSTEOCLASTO = 'OSSO_OSTEOCLASTO',
  TIREOCITO = 'TIREOCITO',
  UROTELIO_PROSTATA = 'UROTELIO_PROSTATA',
  CELULA_TUMORAL = 'CELULA_TUMORAL',
  BACTERIA = 'BACTERIA',
  PROTOZOARIO = 'PROTOZOARIO',
  FUNGO = 'FUNGO',
  VIRUS = 'VIRUS',
  HELMINTO = 'HELMINTO',
}

export interface TargetCellMeta {
  type: TargetCellType;
  displayName: string;
  categoryLabel: string;
  keyOrganelle: string;
}

export const TARGET_CELL_META: Record<TargetCellType, TargetCellMeta> = {
  [TargetCellType.CELULA_BETA_PANCREATICA]: {
    type: TargetCellType.CELULA_BETA_PANCREATICA,
    displayName: 'Célula Beta (Pâncreas)',
    categoryLabel: 'Ilhota de Langerhans',
    keyOrganelle: 'Canal K_ATP (SUR1/Kir6.2), GLP-1R & Grânulos de Insulina',
  },
  [TargetCellType.CELULA_ALFA_PANCREATICA]: {
    type: TargetCellType.CELULA_ALFA_PANCREATICA,
    displayName: 'Célula Alfa (Pâncreas)',
    categoryLabel: 'Ilhota de Langerhans',
    keyOrganelle: 'Receptores SSTR2/5, GLP-1R & Grânulos de Glucagon',
  },
  [TargetCellType.CELULA_GAMA_PANCREATICA]: {
    type: TargetCellType.CELULA_GAMA_PANCREATICA,
    displayName: 'Célula Gama / PP (Pâncreas)',
    categoryLabel: 'Ilhota Pancreática (PP)',
    keyOrganelle: 'Receptor M3 Vagal, SSTR & Polipeptídeo Pancreático',
  },
  [TargetCellType.CELULA_HIPOFISARIA]: {
    type: TargetCellType.CELULA_HIPOFISARIA,
    displayName: 'Célula Hipofisária',
    categoryLabel: 'Hipotálamo & Hipófise',
    keyOrganelle: 'Receptores D2, GnRH-R, SSTR2/5 & Eixo V2/ACTH/GH',
  },
  [TargetCellType.CELULA_PARATIREOIDE]: {
    type: TargetCellType.CELULA_PARATIREOIDE,
    displayName: 'Célula Paratireoidiana',
    categoryLabel: 'Glândula Paratireoide',
    keyOrganelle: 'Receptor Sensor Ca²⁺ (CaSR), Receptor Vit. D (VDR) & PTH',
  },
  [TargetCellType.CELULA_ADRENOCORTICAL]: {
    type: TargetCellType.CELULA_ADRENOCORTICAL,
    displayName: 'Célula Suprarrenal (Adrenal)',
    categoryLabel: 'Córtex & Medula Adrenal',
    keyOrganelle: 'CYP11B1/CYP11B2, Receptor ACTH, Aldosterona & Cromafim',
  },
  [TargetCellType.CELULA_ACINAR_EXOCRINA]: {
    type: TargetCellType.CELULA_ACINAR_EXOCRINA,
    displayName: 'Célula Acinar Exócrina',
    categoryLabel: 'Salivar / Pâncreas / Suor',
    keyOrganelle: 'Receptor M3 Muscarínico, Canal CFTR Cl⁻ & Zimogênio',
  },
  [TargetCellType.CELULA_ESPLENICA_TIMOCITO]: {
    type: TargetCellType.CELULA_ESPLENICA_TIMOCITO,
    displayName: 'Célula Esplênica / Timócito',
    categoryLabel: 'Baço & Timo (Linfóide)',
    keyOrganelle: 'Macrófago Esplênico (SYK/FcγR), Linfócito T & Calcineurina',
  },
  [TargetCellType.CELULA_GONADAL]: {
    type: TargetCellType.CELULA_GONADAL,
    displayName: 'Célula Gonadal (Ovário/Test.)',
    categoryLabel: 'Gônadas Endócrinas',
    keyOrganelle: 'Aromatase (CYP19A1), CYP17A1, Receptor FSH/LH & ERα/AR',
  },
  [TargetCellType.NEURONIO]: {
    type: TargetCellType.NEURONIO,
    displayName: 'Neurônio',
    categoryLabel: 'Sistema Nervoso',
    keyOrganelle: 'Fenda Sináptica, Receptores GABA-A / D2 / NMDA',
  },
  [TargetCellType.CARDIOMIOCITO]: {
    type: TargetCellType.CARDIOMIOCITO,
    displayName: 'Cardiomiócito',
    categoryLabel: 'Miocárdio',
    keyOrganelle: 'Bomba Na⁺/K⁺-ATPase, Canal Ca²⁺-L & Retículo Sarcoplasmático',
  },
  [TargetCellType.ENDOTELIO_VASCULAR]: {
    type: TargetCellType.ENDOTELIO_VASCULAR,
    displayName: 'Endotélio & Vaso',
    categoryLabel: 'Sistema Vascular',
    keyOrganelle: 'eNOS (NO-cGMP), AT1R, ECA, PDE5 & Canal Cav1.2 Vascular',
  },
  [TargetCellType.PLAQUETA]: {
    type: TargetCellType.PLAQUETA,
    displayName: 'Plaqueta (Trombócito)',
    categoryLabel: 'Hemostasia & Sangue',
    keyOrganelle: 'COX-1 (Ser530), Receptor P2Y12 & Integrina GPIIb/IIIa',
  },
  [TargetCellType.CELULA_IMUNE_MASTOCITO]: {
    type: TargetCellType.CELULA_IMUNE_MASTOCITO,
    displayName: 'Célula Imune / Mastócito',
    categoryLabel: 'Imunidade & Inflamação',
    keyOrganelle: 'Receptor H1, CysLT1, Calcineurina/NFAT & CD20',
  },
  [TargetCellType.CELULA_PARIETAL_GASTRICA]: {
    type: TargetCellType.CELULA_PARIETAL_GASTRICA,
    displayName: 'Célula Parietal Gástrica',
    categoryLabel: 'Mucosa Gástrica',
    keyOrganelle: 'Bomba H⁺/K⁺-ATPase (Canalículo Secretor), Receptor H2 & M3',
  },
  [TargetCellType.HEPATOCITO]: {
    type: TargetCellType.HEPATOCITO,
    displayName: 'Hepatócito',
    categoryLabel: 'Parênquima Hepático',
    keyOrganelle: 'Retículo Liso (CYP450), HMG-CoA, UGT & Canalículo Biliar',
  },
  [TargetCellType.ENTEROCITO]: {
    type: TargetCellType.ENTEROCITO,
    displayName: 'Enterócito',
    categoryLabel: 'Epitélio Intestinal',
    keyOrganelle: 'Borda em Escova, Transportador OCT1/SGLT1 & P-gp',
  },
  [TargetCellType.NEFRON]: {
    type: TargetCellType.NEFRON,
    displayName: 'Néfron',
    categoryLabel: 'Túbulo Renal',
    keyOrganelle: 'Túbulo Proximal (SGLT2/OAT) & Ducto Coletor (ENaC/AQP2)',
  },
  [TargetCellType.EPITELIO_BRONQUICO]: {
    type: TargetCellType.EPITELIO_BRONQUICO,
    displayName: 'Epitélio Brônquico',
    categoryLabel: 'Via Aérea / Pulmão',
    keyOrganelle: 'Cílios, Macrófago Alveolar & Receptor GR Nuclear',
  },
  [TargetCellType.MUSCULO_LISO_BRONQUICO]: {
    type: TargetCellType.MUSCULO_LISO_BRONQUICO,
    displayName: 'Músculo Liso Brônquico',
    categoryLabel: 'Via Aérea / Brônquios',
    keyOrganelle: 'Receptor β2-Adrenérgico (Gs/AMPc) & Receptor Muscarínico M3',
  },
  [TargetCellType.ADIPOCITO_MUSCULO]: {
    type: TargetCellType.ADIPOCITO_MUSCULO,
    displayName: 'Adipócito & Músculo Esq.',
    categoryLabel: 'Tecido Metabólico',
    keyOrganelle: 'Receptor Nuclear PPAR-γ, Vesícula GLUT4 & β3-Adrenoceptor',
  },
  [TargetCellType.OSSO_OSTEOCLASTO]: {
    type: TargetCellType.OSSO_OSTEOCLASTO,
    displayName: 'Osteoclasto / Osso',
    categoryLabel: 'Remodelação Óssea',
    keyOrganelle: 'Via RANKL/RANK, Farnesil Pirofosfato Sintase & Borda Franjada',
  },
  [TargetCellType.TIREOCITO]: {
    type: TargetCellType.TIREOCITO,
    displayName: 'Tireócito (Tireoide)',
    categoryLabel: 'Glândula Tireoide',
    keyOrganelle: 'Simportador NIS (Na⁺/I⁻), Tireoperoxidase (TPO) & Receptor TR',
  },
  [TargetCellType.UROTELIO_PROSTATA]: {
    type: TargetCellType.UROTELIO_PROSTATA,
    displayName: 'Próstata & Urotélio',
    categoryLabel: 'Trato Geniturinário',
    keyOrganelle: 'Receptor α1A-Adrenérgico, 5α-Redutase & Canal M3 Vesical',
  },
  [TargetCellType.CELULA_TUMORAL]: {
    type: TargetCellType.CELULA_TUMORAL,
    displayName: 'Célula Tumoral',
    categoryLabel: 'Oncologia',
    keyOrganelle: 'Receptor HER2/EGFR, Via MAPK/PI3K & Núcleo Mitótico',
  },
  [TargetCellType.BACTERIA]: {
    type: TargetCellType.BACTERIA,
    displayName: 'Bactéria',
    categoryLabel: 'Célula Procariótica',
    keyOrganelle: 'M. tuberculosis (Ác. Micólicos/Ddn), Peptidoglicano, Urease (H. pylori) & 30S/50S',
  },
  [TargetCellType.PROTOZOARIO]: {
    type: TargetCellType.PROTOZOARIO,
    displayName: 'Protozoário',
    categoryLabel: 'Parasito Unicelular',
    keyOrganelle: 'Disco/Hidrogenossomo (Giardia), Hemozoína & Cinetoplasto',
  },
  [TargetCellType.FUNGO]: {
    type: TargetCellType.FUNGO,
    displayName: 'Fungo',
    categoryLabel: 'Célula Fúngica',
    keyOrganelle: 'Parede 1,3-β-glucana, Ergosterol & Esqualeno Epoxidase',
  },
  [TargetCellType.VIRUS]: {
    type: TargetCellType.VIRUS,
    displayName: 'Vírus',
    categoryLabel: 'Agente Viral',
    keyOrganelle: 'Capsídeo, Integrase, Neuraminidase, Protease Mpro & RdRp',
  },
  [TargetCellType.HELMINTO]: {
    type: TargetCellType.HELMINTO,
    displayName: 'Helminto',
    categoryLabel: 'Metazoário Parasito',
    keyOrganelle: 'Cutícula/Tegumento, β-Tubulina, GluCl & Canais de Ca²⁺',
  },
};

export const TARGET_CELL_LIST: TargetCellMeta[] = Object.values(TARGET_CELL_META);

export enum TherapeuticArea {
  AVANCADOS_DOC = 'AVANCADOS_DOC',
  TUBERCULOSE = 'TUBERCULOSE',
  ANTIMICROBIANOS = 'ANTIMICROBIANOS',
  SNC = 'SNC',
  ENDOCRINOLOGIA = 'ENDOCRINOLOGIA',
  ONCOLOGIA = 'ONCOLOGIA',
  TOXICOLOGIA = 'TOXICOLOGIA',
  OUTROS_CLINICOS = 'OUTROS_CLINICOS',
}

export const THERAPEUTIC_AREA_META: Record<
  TherapeuticArea,
  { type: TherapeuticArea; displayName: string; shortLabel: string }
> = {
  [TherapeuticArea.AVANCADOS_DOC]: {
    type: TherapeuticArea.AVANCADOS_DOC,
    displayName: 'Avaliação Avançada (Doc)',
    shortLabel: 'Avançados',
  },
  [TherapeuticArea.TUBERCULOSE]: {
    type: TherapeuticArea.TUBERCULOSE,
    displayName: 'Tuberculose & Adjuvantes',
    shortLabel: 'Tuberculose',
  },
  [TherapeuticArea.ANTIMICROBIANOS]: {
    type: TherapeuticArea.ANTIMICROBIANOS,
    displayName: 'Antimicrobianos',
    shortLabel: 'Antimicrob.',
  },
  [TherapeuticArea.SNC]: {
    type: TherapeuticArea.SNC,
    displayName: 'Sistema Nervoso Central',
    shortLabel: 'SNC',
  },
  [TherapeuticArea.ENDOCRINOLOGIA]: {
    type: TherapeuticArea.ENDOCRINOLOGIA,
    displayName: 'Endocrinologia & Metab.',
    shortLabel: 'Endocrino',
  },
  [TherapeuticArea.ONCOLOGIA]: {
    type: TherapeuticArea.ONCOLOGIA,
    displayName: 'Oncologia & Terapias Avançadas',
    shortLabel: 'Oncologia',
  },
  [TherapeuticArea.TOXICOLOGIA]: {
    type: TherapeuticArea.TOXICOLOGIA,
    displayName: 'Toxicologia, Antídotos & CYP',
    shortLabel: 'Toxicologia',
  },
  [TherapeuticArea.OUTROS_CLINICOS]: {
    type: TherapeuticArea.OUTROS_CLINICOS,
    displayName: 'Outros Fármacos Clínicos',
    shortLabel: 'Clínicos',
  },
};

export enum AntimicrobialSubtype {
  NONE = 'NONE',
  ANTIBIOTICO = 'ANTIBIOTICO',
  ANTIFUNGICO = 'ANTIFUNGICO',
  ANTIVIRAL = 'ANTIVIRAL',
  ANTIPARASITARIO = 'ANTIPARASITARIO',
}

export const ANTIMICROBIAL_SUBTYPE_LABELS: Record<AntimicrobialSubtype, string> = {
  [AntimicrobialSubtype.NONE]: 'Não antimicrobiano',
  [AntimicrobialSubtype.ANTIBIOTICO]: 'Antibióticos',
  [AntimicrobialSubtype.ANTIFUNGICO]: 'Antifúngicos',
  [AntimicrobialSubtype.ANTIVIRAL]: 'Antivirais',
  [AntimicrobialSubtype.ANTIPARASITARIO]: 'Antiparasitários',
};

export enum VirtualOrgan {
  CEREBRO = 'CEREBRO',
  HIPOTALAMO_HIPOFISE = 'HIPOTALAMO_HIPOFISE',
  TIREOIDE = 'TIREOIDE',
  GLANDULAS_EXOCRINAS = 'GLANDULAS_EXOCRINAS',
  TIMO = 'TIMO',
  PULMAO = 'PULMAO',
  CORACAO = 'CORACAO',
  FIGADO = 'FIGADO',
  BACO = 'BACO',
  PANCREAS_TECIDO = 'PANCREAS_TECIDO',
  SUPRARRENAIS = 'SUPRARRENAIS',
  RINS = 'RINS',
  INTESTINO = 'INTESTINO',
  GONADAS_REPRODUTOR = 'GONADAS_REPRODUTOR',
  MEDULA_SANGUE = 'MEDULA_SANGUE',
}

export interface VirtualOrganMeta {
  type: VirtualOrgan;
  displayName: string;
  physiologicalRole: string;
}

export const VIRTUAL_ORGAN_META: Record<VirtualOrgan, VirtualOrganMeta> = {
  [VirtualOrgan.CEREBRO]: {
    type: VirtualOrgan.CEREBRO,
    displayName: 'Encéfalo / SNC',
    physiologicalRole: 'Barreira Hematoencefálica, Pineal & Sinapses',
  },
  [VirtualOrgan.HIPOTALAMO_HIPOFISE]: {
    type: VirtualOrgan.HIPOTALAMO_HIPOFISE,
    displayName: 'Hipotálamo & Hipófise',
    physiologicalRole: 'Eixo Endócrino Mestre (TSH, ACTH, GH, Prolactina, ADH)',
  },
  [VirtualOrgan.TIREOIDE]: {
    type: VirtualOrgan.TIREOIDE,
    displayName: 'Tireoide & Paratireoides',
    physiologicalRole: 'Síntese T3/T4 (Folículo) & Regulação do Ca²⁺ (PTH)',
  },
  [VirtualOrgan.GLANDULAS_EXOCRINAS]: {
    type: VirtualOrgan.GLANDULAS_EXOCRINAS,
    displayName: 'Glândulas Exócrinas',
    physiologicalRole: 'Salivares (Parótida/Submand.), Lacrimais & Sudoríparas',
  },
  [VirtualOrgan.TIMO]: {
    type: VirtualOrgan.TIMO,
    displayName: 'Timo',
    physiologicalRole: 'Maturação de Linfócitos T & Imunidade Mediastinal',
  },
  [VirtualOrgan.PULMAO]: {
    type: VirtualOrgan.PULMAO,
    displayName: 'Pulmões / Brônquios',
    physiologicalRole: 'Alvéolos, Músculo Liso, Macrófagos & Mucosa',
  },
  [VirtualOrgan.CORACAO]: {
    type: VirtualOrgan.CORACAO,
    displayName: 'Coração',
    physiologicalRole: 'Miocárdio, Nó AV, Peptídeo ANP & Débito Cardíaco',
  },
  [VirtualOrgan.FIGADO]: {
    type: VirtualOrgan.FIGADO,
    displayName: 'Fígado (Hepatócito)',
    physiologicalRole: 'Metabolismo Fase I/II, Bile Exócrina & IGF-1',
  },
  [VirtualOrgan.BACO]: {
    type: VirtualOrgan.BACO,
    displayName: 'Baço',
    physiologicalRole: 'Polpa Branca/Vermelha, Fagocitose Esplênica & Imunidade',
  },
  [VirtualOrgan.PANCREAS_TECIDO]: {
    type: VirtualOrgan.PANCREAS_TECIDO,
    displayName: 'Pâncreas (Endócrino/Exócrino)',
    physiologicalRole: 'Ilhotas α/β/γ (Insulina/Glucagon) & Ácinos Digestivos',
  },
  [VirtualOrgan.SUPRARRENAIS]: {
    type: VirtualOrgan.SUPRARRENAIS,
    displayName: 'Suprarrenais (Adrenais)',
    physiologicalRole: 'Córtex (Cortisol/Aldosterona) & Medula (Catecolaminas)',
  },
  [VirtualOrgan.RINS]: {
    type: VirtualOrgan.RINS,
    displayName: 'Rins (Néfron)',
    physiologicalRole: 'Filtração Glomerular, Secreção, EPO & Excreção',
  },
  [VirtualOrgan.INTESTINO]: {
    type: VirtualOrgan.INTESTINO,
    displayName: 'Trato GI (Estômago/Intestino)',
    physiologicalRole: 'Mucosa Parietal Ácida, Absorção Portal & P-gp',
  },
  [VirtualOrgan.GONADAS_REPRODUTOR]: {
    type: VirtualOrgan.GONADAS_REPRODUTOR,
    displayName: 'Gônadas & Próstata',
    physiologicalRole: 'Ovários, Testículos, Estroma Prostático & Esteroides',
  },
  [VirtualOrgan.MEDULA_SANGUE]: {
    type: VirtualOrgan.MEDULA_SANGUE,
    displayName: 'Sangue / Medula / Linfa',
    physiologicalRole: 'Ligação Proteica, Plaquetas, Imunidade & Ossos',
  },
};

export const VIRTUAL_ORGAN_LIST: VirtualOrganMeta[] = Object.values(VIRTUAL_ORGAN_META);

export type GenerativeInteractionMode =
  | 'ENZYME_INHIBITION'
  | 'COVALENT_LOCK'
  | 'RECEPTOR_AGONISM'
  | 'RECEPTOR_ANTAGONISM'
  | 'CHANNEL_BLOCKER'
  | 'CHANNEL_OPENER'
  | 'TRANSPORTER_INHIBITION'
  | 'NUCLEAR_TRANSCRIPTION'
  | 'RIBOSOME_ARREST'
  | 'DNA_RNA_DISRUPTION'
  | 'MEMBRANE_PORATION'
  | 'REDOX_ROS_BURST'
  | 'BIOLOGIC_NEUTRALIZATION';

export type GenerativeCompartment =
  | 'EXTRACELLULAR'
  | 'MEMBRANE'
  | 'CYTOSOL'
  | 'MITOCHONDRIA'
  | 'RIBOSOME_ER'
  | 'NUCLEUS';

export type GenerativeLigandForm =
  | 'SMALL_MOLECULE'
  | 'PRODRUG_ACTIVATED'
  | 'BIOLOGIC_Y'
  | 'PEPTIDE_HELIX';

export type GenerativeFluxDirection =
  | 'BLOCKED'
  | 'INFLUX'
  | 'EFFLUX'
  | 'CASCADE_UP'
  | 'CASCADE_DOWN';

export interface GenerativeMechanismSpec {
  simTitle: string;
  interactionMode: GenerativeInteractionMode;
  targetCompartment: GenerativeCompartment;
  ligandForm: GenerativeLigandForm;
  fluxDirection: GenerativeFluxDirection;
  ligandShortTag: string;
  targetShortLabel: string;
  cofactorOrPartner: string;
  fluxSpeciesLabel: string;
  downstreamNodeLabel: string;
  outcomeBanner: string;
  stage1Label: string;
  stage2Label: string;
  stage3Label: string;
  primaryColorHex: string;
  secondaryColorHex: string;
}

export interface DrugEntity {
  id: string;
  name: string;
  drugBankId: string;
  isFeaturedDocDrug: boolean;
  isAiGenerated: boolean;
  therapeuticArea: string;
  antimicrobialSubtype: string;
  drugClass: string;
  primaryOrgan: string;
  targetCellType: string;
  route: string;
  bioavailabilityPercent: number;
  tmaxHours: number;
  halfLifeHours: number;
  vdLiters: number;
  proteinBindingPercent: number;
  clearanceRoute: string;
  molecularTarget: string;
  mechanismOfAction: string;
  chemicalReaction: string;
  cellularEffect: string;
  phase1Pathway: string;
  phase1Reaction: string;
  phase2Pathway: string;
  phase2Reaction: string;
  cypRole: string;
  activeMetabolites: string;
  biliaryRenalSplit: string;
  clinicalIndications: string;
  interactionsAndToxicity: string;
  createdAtMillis: number;
  molecularFormula: string;
  cellBiochemSteps: string;
  drugBankSourceNote: string;
  generativeMechanism?: GenerativeMechanismSpec;
}

export function resolveArea(drug: DrugEntity): TherapeuticArea {
  return (
    Object.values(TherapeuticArea).find((v) => v === drug.therapeuticArea) ??
    TherapeuticArea.OUTROS_CLINICOS
  );
}

export function resolveSubtype(drug: DrugEntity): AntimicrobialSubtype {
  return (
    Object.values(AntimicrobialSubtype).find((v) => v === drug.antimicrobialSubtype) ??
    AntimicrobialSubtype.NONE
  );
}

export function resolveCellType(drug: DrugEntity): TargetCellType {
  return (
    Object.values(TargetCellType).find((v) => v === drug.targetCellType) ??
    TargetCellType.HEPATOCITO
  );
}

export function resolveOrgan(drug: DrugEntity): VirtualOrgan {
  return (
    Object.values(VirtualOrgan).find((v) => v === drug.primaryOrgan) ?? VirtualOrgan.FIGADO
  );
}

export function resolveCellSteps(drug: DrugEntity): string[] {
  const explicit = drug.cellBiochemSteps
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
  if (explicit.length >= 3) return explicit.slice(0, 3);
  const meta = TARGET_CELL_META[resolveCellType(drug)];
  return [
    `1. Ligação/Entrada em ${meta.displayName}: ${drug.molecularTarget}`,
    `2. Reação Bioquímica: ${drug.chemicalReaction}`,
    `3. Desfecho Celular: ${drug.cellularEffect}`,
  ];
}
