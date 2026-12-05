import type { ClinicalCase, QuizQuestion } from '../types/clinical';
import { TARGET_CELL_META, resolveCellType, type DrugEntity } from '../types/pharma';

export const CURATED_CLINICAL_CASES: ClinicalCase[] = [
  {
    id: 'case_tb_mdr_qt',
    title: 'Tuberculose MDR e Risco de Repolarização',
    specialty: 'Infectologia · Pneumologia',
    difficulty: 'Avançado',
    patientSummary: 'Homem, 44 anos, 62 kg, diagnóstico recente de TB resistente à rifampicina.',
    labsAndVitals: 'QTc basal 458 ms · K⁺ 3,6 mEq/L · ALT 38 U/L · ClCr 88 mL/min.',
    vignette:
      'Paciente inicia esquema BPaL (Bedaquilina + Pretomanid + Linezolida) e apresenta infecção bacteriana secundária para a qual a equipe cogita associar Moxifloxacino.',
    question:
      'Qual é o principal risco farmacológico da associação e a conduta prioritária antes de manter o esquema?',
    options: [
      'Aumentar a dose de Pretomanid para 2,0x para acelerar o clearance pulmonar.',
      'Prolongamento aditivo do intervalo QTc com risco de Torsades de Pointes; corrigir K⁺ e monitorar ECG seriamente.',
      'Substituir Pretomanid por Rifampicina para reduzir toxicidade cardíaca.',
      'Suspender toda monitorização eletrocardiográfica, pois fluoroquinolonas não afetam canais hERG.',
    ],
    correctIndex: 1,
    rationale:
      'Pretomanid, Bedaquilina e Moxifloxacino podem prolongar o intervalo QTc por bloqueio de canais de potássio cardíacos (IKr/hERG). A correção eletrolítica (K⁺/Mg²⁺) e o ECG seriado são obrigatórios.',
    primaryDrugId: 'pretomanid',
    secondaryDrugId: 'moxifloxacino',
    patientProfile: 'NORMAL',
    regimenMode: 'MULTI_24H',
    doseFactor: 1.0,
    cypModulator: 'NORMAL',
  },
  {
    id: 'case_statin_clarithromycin',
    title: 'Miopatia Aguda por Inibição de CYP3A4',
    specialty: 'Clínica Médica · Cardiologia',
    difficulty: 'Intermediário',
    patientSummary: 'Mulher, 66 anos, dislipidêmica em uso crônico de Sinvastatina 40 mg/dia.',
    labsAndVitals: 'CPK 1.480 U/L · Dor muscular proximal · ClCr 64 mL/min · Sem febre.',
    vignette:
      'Há 6 dias iniciou Claritromicina para pneumonia comunitária e evoluiu com mialgia intensa e urina escurecida.',
    question:
      'Qual mecanismo farmacocinético explica a elevação abrupta da concentração plasmática da Sinvastatina?',
    options: [
      'Indução de UGT1A1 pela Claritromicina gerando metabólitos musculares.',
      'Inibição potente de CYP3A4 pela Claritromicina, bloqueando a depuração da Sinvastatina e elevando sua AUC.',
      'Competição por secreção tubular renal proximal de ânions orgânicos.',
      'Deslocamento da ligação proteica de 10% da Claritromicina pela Sinvastatina.',
    ],
    correctIndex: 1,
    rationale:
      'Sinvastatina é fortemente metabolizada por CYP3A4 em primeira passagem e eliminação. Claritromicina é inibidor potente de CYP3A4, multiplicando a AUC plasmática e precipitando rabdomiólise.',
    primaryDrugId: 'sinvastatina',
    secondaryDrugId: 'claritromicina',
    patientProfile: 'ELDERLY',
    regimenMode: 'MULTI_24H',
    doseFactor: 1.0,
    cypModulator: 'INHIBITOR',
  },
  {
    id: 'case_metformin_drc',
    title: 'Ajuste em Doença Renal Crônica Moderada',
    specialty: 'Endocrinologia · Nefrologia',
    difficulty: 'Básico',
    patientSummary: 'Homem, 71 anos, DM2 há 12 anos, em uso de Metformina 850 mg 12/12h.',
    labsAndVitals: 'Creatinina 1,9 mg/dL · ClCr estimado 34 mL/min · Lactato 2,1 mmol/L.',
    vignette:
      'Paciente comparece para revisão ambulatorial com piora progressiva da função renal após desidratação.',
    question:
      'Considerando a farmacocinética da Metformina, qual afirmação é verdadeira na DRC moderada?',
    options: [
      'A Metformina sofre metabolismo intenso pelo CYP2C9, não necessitando ajuste renal.',
      'Por ter excreção quase exclusivamente renal inalterada, o ClCr reduzido prolonga a meia-vida e eleva risco de acidose lática; reduzir dose ou reavaliar.',
      'A insuficiência renal acelera a depuração biliar compensatória mantendo a AUC idêntica.',
      'Deve-se dobrar a dose para manter a captação hepática via OCT1.',
    ],
    correctIndex: 1,
    rationale:
      'Metformina não é metabolizada pelo fígado e é excretada inalterada pelos rins (filtração + secreção via OCT2/MATE). Na TFG entre 30–45 mL/min, deve-se reduzir a dose máxima e vigiar risco de acidose lática.',
    primaryDrugId: 'metformina',
    secondaryDrugId: 'dapagliflozina',
    patientProfile: 'RENAL_MOD',
    regimenMode: 'MULTI_12H',
    doseFactor: 0.5,
    cypModulator: 'NORMAL',
  },
  {
    id: 'case_paracetamol_nac',
    title: 'Intoxicação por Paracetamol & Glutadiona (NAC)',
    specialty: 'Toxicologia · Emergência',
    difficulty: 'Intermediário',
    patientSummary: 'Jovem, 23 anos, 60 kg, admitida 6h após ingesta intencional de 14 g de Paracetamol.',
    labsAndVitals: 'AST 92 U/L · INR 1,2 · Paracetamol sérico acima da linha de tratamento no nomograma.',
    vignette:
      'Em doses terapêuticas, a conjugação por Fase II (UGT/SULT) predomina; na superdosagem há saturação dessas vias e desvio para CYP2E1.',
    question:
      'Como a N-acetilcisteína (NAC) protege o hepatócito nesta intoxicação aguda?',
    options: [
      'Inibe diretamente os receptores opioides mu no sistema nervoso central.',
      'Fornece cisteína para ressíntese de glutationa (GSH), neutralizando o metabólito tóxico NAPQI gerado pelo CYP2E1.',
      'Induz CYP3A4 para acelerar a formação de metabólitos eletrofílicos.',
      'Bloqueia a absorção intestinal de água e glicose no enterócito.',
    ],
    correctIndex: 1,
    rationale:
      'Quando UGT e SULT saturam, CYP2E1 oxida o Paracetamol em NAPQI reativo. A NAC restaura os estoques hepáticos de glutationa (GSH), conjugando o NAPQI em ácido mercaptúrico atóxico.',
    primaryDrugId: 'paracetamol',
    secondaryDrugId: 'nac',
    patientProfile: 'HEPATIC_MOD',
    regimenMode: 'SINGLE',
    doseFactor: 2.0,
    cypModulator: 'NORMAL',
  },
  {
    id: 'case_rifampicin_inducer',
    title: 'Falha Terapêutica por Indução Enzimática (PXR)',
    specialty: 'Farmacologia Clínica',
    difficulty: 'Intermediário',
    patientSummary: 'Mulher, 38 anos, em uso de anticoncepcional oral e terapia com Clonazepam/Efavirenz.',
    labsAndVitals: 'Função hepática e renal normais · Queixa de retorno dos sintomas ansiosos após 2 semanas.',
    vignette:
      'Iniciou esquema contendo Rifampicina há 14 dias. Desde então percebeu perda gradual do efeito clínico dos medicamentos concomitantes.',
    question:
      'Qual fenômeno celular no núcleo do hepatócito explica o surgimento tardio (~7–14 dias) dessa interação?',
    options: [
      'Ativação do receptor nuclear PXR/CAR pela Rifampicina, aumentando a transcrição de CYP3A4/CYP2C e acelerando a depuração.',
      'Bloqueio imediato irreversível do ribossomo 50S no hepatócito.',
      'Inibição aguda competitiva da bomba H⁺/K⁺-ATPase gástrica.',
      'Queda imediata do volume de distribuição por desidratação intracelular.',
    ],
    correctIndex: 0,
    rationale:
      'A indução enzimática requer síntese de novo de RNAm e proteínas CYP450 mediada por PXR/CAR no núcleo do hepatócito, reduzindo a meia-vida e os níveis plasmáticos de substratos após dias de exposição.',
    primaryDrugId: 'clonazepam',
    secondaryDrugId: 'rifampicina',
    patientProfile: 'NORMAL',
    regimenMode: 'MULTI_12H',
    doseFactor: 1.0,
    cypModulator: 'INDUCER',
  },
  {
    id: 'case_morphine_naloxone',
    title: 'Reversão de Depressão Respiratória por Opioide',
    specialty: 'Terapia Intensiva · Anestesiologia',
    difficulty: 'Básico',
    patientSummary: 'Paciente pós-operatório recebe dose excessiva de Morfina IV em analgesia controlada.',
    labsAndVitals: 'FR 6 irpm · SpO₂ 86% em ar ambiente · Miose puntiforme · Sonolência profunda.',
    vignette:
      'Após administração de Naloxona IV em bolus, a frequência respiratória normaliza em 2 minutos, mas a meia-vida da Naloxona (~1h) é bem menor que a da Morfina.',
    question:
      'Por que a vigilância respiratória contínua continua indispensável após a melhora inicial com Naloxona?',
    options: [
      'Porque a Naloxona é um agonista irreversível do receptor GABA-A.',
      'Porque a meia-vida curta da Naloxona pode encerrar o bloqueio competitivo antes da eliminação da Morfina, causando renarcotização.',
      'Porque a Morfina ativa CYP2E1 aumentando o pH sanguíneo.',
      'Porque a Naloxona aumenta a biodisponibilidade oral da Morfina para 100%.',
    ],
    correctIndex: 1,
    rationale:
      'A Naloxona tem alta afinidade competitiva pelo receptor μ-opioide, mas t½ curto (~60–90 min). Quando sua concentração cai abaixo da CME antes da Morfina ser depurada, a depressão respiratória pode recorrer.',
    primaryDrugId: 'morfina',
    secondaryDrugId: 'naloxona',
    patientProfile: 'NORMAL',
    regimenMode: 'SINGLE',
    doseFactor: 1.5,
    cypModulator: 'NORMAL',
  },
];

export function buildQuizQuestions(drugs: DrugEntity[]): QuizQuestion[] {
  const pool = drugs.filter((d) => d.molecularTarget && d.cypRole && d.halfLifeHours > 0);
  const questions: QuizQuestion[] = [];

  // Curated high-yield conceptual items grounded in real catalog drugs
  const conceptual: Array<{
    drugId: string;
    category: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }> = [
    {
      drugId: 'pretomanid',
      category: 'Mecanismo & Antimicrobianos',
      prompt: 'Qual enzima micobacteriana é essencial para bioativar o pró-fármaco Pretomanid dentro de M. tuberculosis?',
      options: [
        'Enzima Ddn dependente do cofator F420 (deazaflavina)',
        'DNA girase A de bactérias Gram-positivas',
        'Beta-lactamase de espectro estendido',
        '1,3-beta-glucana sintase da parede fúngica',
      ],
      correctIndex: 0,
      explanation:
        'O Pretomanid é ativado pela nitrorredutase Ddn dependente de F420, inibindo a síntese de ácidos micólicos e liberando óxido nítrico (NO) em bacilos dormentes.',
    },
    {
      drugId: 'zuranolona',
      category: 'SNC & Receptores',
      prompt: 'Como a Zuranolona atua nos receptores GABA-A em comparação aos benzodiazepínicos clássicos?',
      options: [
        'Bloqueia o poro de sódio dependente de voltagem',
        'Modula alostericamente receptores GABA-A sinápticos e extrassinápticos como neuroesteroide',
        'Inibe exclusivamente a recaptação pré-sináptica de dopamina',
        'Atua como antagonista competitivo no sítio do glutamato NMDA',
      ],
      correctIndex: 1,
      explanation:
        'Por ser análogo sintético da alopregnanolona, a Zuranolona potencializa tanto receptores GABA-A sinápticos (fásicos) quanto extrassinápticos (tônicos).',
    },
    {
      drugId: 'semaglutida',
      category: 'Endocrinologia & PK',
      prompt: 'Qual característica explica a meia-vida prolongada (~168 horas) da Semaglutida em comparação ao GLP-1 endógeno?',
      options: [
        'Excreção biliar bloqueada por inibição irreversível da P-gp',
        'Resistência à DPP-4 e ligação de >99% à albumina plasmática via cadeia de ácido graxo C18',
        'Conversão em pró-fármaco ativo exclusivamente no túbulo distal',
        'Ausência completa de degradação proteolítica no organismo',
      ],
      correctIndex: 1,
      explanation:
        'A substituição de aminoácido protege contra clivagem pela DPP-4 e a cauda acila promove ligação de 99% à albumina, reduzindo depuração renal e estendendo t½ para ~7 dias.',
    },
    {
      drugId: 'dapagliflozina',
      category: 'Nefrologia & Metabolismo',
      prompt: 'Qual é o sítio anatômico e o transportador bloqueado pela Dapagliflozina no néfron?',
      options: [
        'Alça ascendente espessa — cotransportador NKCC2',
        'Túbulo contorcido proximal (segmento S1) — cotransportador SGLT2',
        'Ducto coletor medular — canais ENaC e aquaporina-2',
        'Mácula densa — bomba Na⁺/K⁺-ATPase basolateral',
      ],
      correctIndex: 1,
      explanation:
        'A Dapagliflozina inibe seletivamente o SGLT2 no túbulo contorcido proximal, bloqueando a reabsorção de ~90% da glicose filtrada e promovendo glicosúria e natriurese.',
    },
  ];

  for (const item of conceptual) {
    const match = pool.find((d) => d.id === item.drugId);
    if (match) {
      questions.push({
        id: `quiz_concept_${item.drugId}`,
        category: item.category,
        prompt: item.prompt,
        options: item.options,
        correctIndex: item.correctIndex,
        explanation: item.explanation,
        drugId: match.id,
        drugName: match.name,
      });
    }
  }

  // Generate dynamic catalog-grounded questions for variety across target cells & PK
  const sampleDrugs = pool.slice(0, 12);
  sampleDrugs.forEach((drug, idx) => {
    const correctTarget = TARGET_CELL_META[resolveCellType(drug)].displayName;
    const distractors = pool
      .filter((other) => resolveCellType(other) !== resolveCellType(drug))
      .map((other) => TARGET_CELL_META[resolveCellType(other)].displayName)
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .slice(idx % 3, (idx % 3) + 3);

    if (distractors.length === 3) {
      const insertAt = idx % 4;
      const options = [...distractors];
      options.splice(insertAt, 0, correctTarget);
      questions.push({
        id: `quiz_cell_${drug.id}`,
        category: 'Alvo Celular & Mecanismo',
        prompt: `Em qual célula ou microrganismo-alvo o fármaco ${drug.name} (${drug.drugClass}) exerce sua ação primária no simulador?`,
        options,
        correctIndex: insertAt,
        explanation: `${drug.name} atua em ${correctTarget} sobre o alvo "${drug.molecularTarget}", resultando em: ${drug.cellularEffect}`,
        drugId: drug.id,
        drugName: drug.name,
      });
    }
  });

  return questions;
}
