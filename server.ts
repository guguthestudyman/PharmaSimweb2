import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd =
  process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start';
const PORT = isProd ? Number(process.env.PORT) || 3000 : 3000;
const PRIMARY_FIRST_CHUNK_TIMEOUT_MS = 15_000;
const PRIMARY_TIMEOUT_MS = 26_000;
const FALLBACK_TIMEOUT_MS = 30_000;
const MECHANISM_PRIMARY_TIMEOUT_MS = 16_000;

const THERAPEUTIC_AREAS = [
  'AVANCADOS_DOC',
  'TUBERCULOSE',
  'ANTIMICROBIANOS',
  'SNC',
  'ENDOCRINOLOGIA',
  'ONCOLOGIA',
  'TOXICOLOGIA',
  'OUTROS_CLINICOS',
];

const ANTIMICROBIAL_SUBTYPES = [
  'NONE',
  'ANTIBIOTICO',
  'ANTIFUNGICO',
  'ANTIVIRAL',
  'ANTIPARASITARIO',
];

const VIRTUAL_ORGANS = [
  'CEREBRO',
  'HIPOTALAMO_HIPOFISE',
  'TIREOIDE',
  'GLANDULAS_EXOCRINAS',
  'TIMO',
  'PULMAO',
  'CORACAO',
  'FIGADO',
  'BACO',
  'PANCREAS_TECIDO',
  'SUPRARRENAIS',
  'RINS',
  'INTESTINO',
  'GONADAS_REPRODUTOR',
  'MEDULA_SANGUE',
];

const TARGET_CELL_TYPES = [
  'CELULA_BETA_PANCREATICA',
  'CELULA_ALFA_PANCREATICA',
  'CELULA_GAMA_PANCREATICA',
  'CELULA_HIPOFISARIA',
  'CELULA_PARATIREOIDE',
  'CELULA_ADRENOCORTICAL',
  'CELULA_ACINAR_EXOCRINA',
  'CELULA_ESPLENICA_TIMOCITO',
  'CELULA_GONADAL',
  'NEURONIO',
  'CARDIOMIOCITO',
  'ENDOTELIO_VASCULAR',
  'PLAQUETA',
  'CELULA_IMUNE_MASTOCITO',
  'CELULA_PARIETAL_GASTRICA',
  'HEPATOCITO',
  'ENTEROCITO',
  'NEFRON',
  'EPITELIO_BRONQUICO',
  'MUSCULO_LISO_BRONQUICO',
  'ADIPOCITO_MUSCULO',
  'OSSO_OSTEOCLASTO',
  'TIREOCITO',
  'UROTELIO_PROSTATA',
  'CELULA_TUMORAL',
  'BACTERIA',
  'PROTOZOARIO',
  'FUNGO',
  'VIRUS',
  'HELMINTO',
];

const GENERATIVE_INTERACTION_MODES = [
  'ENZYME_INHIBITION',
  'COVALENT_LOCK',
  'RECEPTOR_AGONISM',
  'RECEPTOR_ANTAGONISM',
  'CHANNEL_BLOCKER',
  'CHANNEL_OPENER',
  'TRANSPORTER_INHIBITION',
  'NUCLEAR_TRANSCRIPTION',
  'RIBOSOME_ARREST',
  'DNA_RNA_DISRUPTION',
  'MEMBRANE_PORATION',
  'REDOX_ROS_BURST',
  'BIOLOGIC_NEUTRALIZATION',
] as const;

const GENERATIVE_COMPARTMENTS = [
  'EXTRACELLULAR',
  'MEMBRANE',
  'CYTOSOL',
  'MITOCHONDRIA',
  'RIBOSOME_ER',
  'NUCLEUS',
] as const;

const GENERATIVE_LIGAND_FORMS = [
  'SMALL_MOLECULE',
  'PRODRUG_ACTIVATED',
  'BIOLOGIC_Y',
  'PEPTIDE_HELIX',
] as const;

const GENERATIVE_FLUX_DIRECTIONS = [
  'BLOCKED',
  'INFLUX',
  'EFFLUX',
  'CASCADE_UP',
  'CASCADE_DOWN',
] as const;

interface DrugBankLookupResult {
  originalQuery: string;
  normalizedNameQuery: string;
  drugBankId: string;
  molecularFormula: string;
  molecularWeight: string;
  iupacName: string;
  canonicalSmiles: string;
  pubChemCid: string;
  drugBankTitle: string;
  drugBankExcerpt: string;
  drugBankDirectReachable: boolean;
  pubChemReachable: boolean;
}

const DRUGBANK_ID_REGEX = /\bDB\d{5}\b/i;

function extractDrugBankId(input: string): string {
  const m = input.match(DRUGBANK_ID_REGEX);
  return m ? m[0].toUpperCase() : '';
}

function stripDrugBankCodeFromQuery(input: string): string {
  const cleaned = input
    .replace(/\(\s*DB\d{5}\s*\)/gi, '')
    .replace(/\bDB\d{5}\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || input.trim();
}

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': 'PharmaSimWeb/1.0 (Academic Pharmacology Simulator)',
        Accept: 'application/json,text/html;q=0.9',
      },
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text.slice(0, 120_000);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseDrugBankHtml(html: string) {
  const drugBankId = extractDrugBankId(html);
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = (titleMatch?.[1] ?? '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const metaMatch = html.match(
    /<meta\s+(?:name|property)=["'](?:description|og:description)["']\s+content=["']([^"']+)["']/i
  );
  const excerpt = (metaMatch?.[1] ?? '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return { drugBankId, title, excerpt };
}

async function lookupDrugBankAndPubChem(rawQuery: string): Promise<DrugBankLookupResult> {
  const trimmed = rawQuery.trim();
  const embeddedDbId = extractDrugBankId(trimmed);
  const cleanName = stripDrugBankCodeFromQuery(trimmed);

  const dbUrl = embeddedDbId
    ? `https://go.drugbank.com/drugs/${encodeURIComponent(embeddedDbId)}`
    : `https://go.drugbank.com/unearth/q?searcher=drugs&query=${encodeURIComponent(cleanName)}`;

  const pubChemEncoded = encodeURIComponent(cleanName);
  const pubChemUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${pubChemEncoded}/property/MolecularFormula,MolecularWeight,IUPACName,CanonicalSMILES/JSON`;

  const [dbHtml, pubChemJson] = await Promise.all([
    fetchWithTimeout(dbUrl, 5_000),
    cleanName ? fetchWithTimeout(pubChemUrl, 7_000) : Promise.resolve(null),
  ]);

  let dbParsed = { drugBankId: '', title: '', excerpt: '' };
  let dbReachable = false;
  if (dbHtml) {
    const parsed = parseDrugBankHtml(dbHtml);
    if (
      !/just a moment/i.test(parsed.title) &&
      !/attention required/i.test(parsed.title)
    ) {
      dbParsed = parsed;
      dbReachable = Boolean(parsed.excerpt || parsed.drugBankId);
    }
  }

  let molecularFormula = '';
  let molecularWeight = '';
  let iupacName = '';
  let canonicalSmiles = '';
  let pubChemCid = '';
  let pubChemReachable = false;

  if (pubChemJson) {
    try {
      const parsed = JSON.parse(pubChemJson) as {
        PropertyTable?: {
          Properties?: Array<Record<string, unknown>>;
        };
      };
      const props = parsed.PropertyTable?.Properties?.[0];
      if (props) {
        pubChemCid = props.CID != null ? String(props.CID) : '';
        molecularFormula = typeof props.MolecularFormula === 'string' ? props.MolecularFormula : '';
        molecularWeight = props.MolecularWeight != null ? String(props.MolecularWeight) : '';
        iupacName = typeof props.IUPACName === 'string' ? props.IUPACName : '';
        canonicalSmiles =
          (typeof props.CanonicalSMILES === 'string' && props.CanonicalSMILES) ||
          (typeof props.ConnectivitySMILES === 'string' && props.ConnectivitySMILES) ||
          (typeof props.IsomericSMILES === 'string' && props.IsomericSMILES) ||
          '';
        pubChemReachable = Boolean(molecularFormula);
      }
    } catch {
      // Ignore malformed JSON from external endpoint
    }
  }

  const resolvedDbId = dbParsed.drugBankId || embeddedDbId;

  return {
    originalQuery: trimmed,
    normalizedNameQuery: cleanName,
    drugBankId: resolvedDbId,
    molecularFormula,
    molecularWeight,
    iupacName,
    canonicalSmiles,
    pubChemCid,
    drugBankTitle: dbParsed.title,
    drugBankExcerpt: dbParsed.excerpt,
    drugBankDirectReachable: dbReachable,
    pubChemReachable,
  };
}

function buildSourceBadge(lookup: DrugBankLookupResult): string {
  const parts: string[] = [];
  if (lookup.drugBankDirectReachable && lookup.drugBankId) {
    parts.push(`go.drugbank.com (${lookup.drugBankId})`);
  } else if (lookup.drugBankId) {
    parts.push(`DrugBank ID ${lookup.drugBankId}`);
  }
  if (lookup.pubChemReachable && lookup.molecularFormula) {
    parts.push(`PubChem (${lookup.molecularFormula})`);
  }
  if (parts.length === 0) {
    return 'Base estruturada DrugBank + Gemini AI';
  }
  return `${parts.join(' • ')} + Gemini AI`;
}

function buildPromptContext(lookup: DrugBankLookupResult): string {
  const lines = ['DADOS RECUPERADOS DO BACKEND (DrugBank & PubChem):'];
  if (lookup.drugBankId) lines.push(`- Código DrugBank detectado: ${lookup.drugBankId}`);
  if (lookup.drugBankTitle) lines.push(`- Título DrugBank: ${lookup.drugBankTitle}`);
  if (lookup.drugBankExcerpt) lines.push(`- Resumo DrugBank: ${lookup.drugBankExcerpt}`);
  if (lookup.molecularFormula) lines.push(`- Fórmula Molecular: ${lookup.molecularFormula}`);
  if (lookup.molecularWeight) lines.push(`- Massa Molar: ${lookup.molecularWeight} g/mol`);
  if (lookup.iupacName) lines.push(`- Nome IUPAC: ${lookup.iupacName}`);
  if (lookup.canonicalSmiles) lines.push(`- SMILES: ${lookup.canonicalSmiles}`);
  if (lookup.pubChemCid) lines.push(`- PubChem CID: ${lookup.pubChemCid}`);
  if (!lookup.drugBankDirectReachable && !lookup.pubChemReachable) {
    lines.push(
      '- Consulta HTTP direta indisponível/protegida no momento; utilize o conhecimento curado do catálogo DrugBank (https://go.drugbank.com) para preencher todos os campos com rigor científico.'
    );
  }
  return lines.join('\n');
}

const DRUG_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: 'Nome oficial do fármaco em português' },
    drugBankId: { type: Type.STRING, description: 'Código DrugBank (ex: DB00316)' },
    molecularFormula: {
      type: Type.STRING,
      description: "Fórmula molecular química (ex: C14H12F3N3O5) ou 'Biológico (mAb/CAR-T)'",
    },
    therapeuticArea: {
      type: Type.STRING,
      enum: THERAPEUTIC_AREAS,
      description: 'Área terapêutica principal',
    },
    antimicrobialSubtype: {
      type: Type.STRING,
      enum: ANTIMICROBIAL_SUBTYPES,
      description: 'Subtipo antimicrobiano ou NONE',
    },
    drugClass: { type: Type.STRING, description: 'Classe farmacológica concisa em português' },
    primaryOrgan: {
      type: Type.STRING,
      enum: VIRTUAL_ORGANS,
      description: 'Órgão principal do local de ação no corpo humano virtual',
    },
    targetCellType: {
      type: Type.STRING,
      enum: TARGET_CELL_TYPES,
      description: `Tipo de célula ou microrganismo-alvo entre os ${TARGET_CELL_TYPES.length} layouts disponíveis`,
    },
    route: { type: Type.STRING, description: 'Via de administração principal (VO, IV, SC, etc)' },
    bioavailabilityPercent: {
      type: Type.INTEGER,
      description: 'Biodisponibilidade oral ou sistêmica (0 a 100)',
    },
    tmaxHours: { type: Type.NUMBER, description: 'Tempo para concentração máxima Tmax em horas' },
    halfLifeHours: { type: Type.NUMBER, description: 'Meia-vida de eliminação t1/2 em horas' },
    vdLiters: {
      type: Type.NUMBER,
      description: 'Volume aparente de distribuição em litros (adulto 70kg)',
    },
    proteinBindingPercent: {
      type: Type.INTEGER,
      description: 'Ligação a proteínas plasmáticas (0 a 100)',
    },
    clearanceRoute: { type: Type.STRING, description: 'Via principal de depuração' },
    molecularTarget: {
      type: Type.STRING,
      description: 'Alvo molecular específico (receptor, enzima, canal)',
    },
    mechanismOfAction: {
      type: Type.STRING,
      description: 'Mecanismo de ação celular e molecular detalhado em português',
    },
    chemicalReaction: {
      type: Type.STRING,
      description: 'Equação ou reação química/bioquímica resumida da ação do fármaco',
    },
    cellularEffect: {
      type: Type.STRING,
      description: 'Efeito fisiológico ou citotóxico resultante na célula-alvo',
    },
    cellStep1Entry: {
      type: Type.STRING,
      description: 'Etapa 1 na célula-alvo: captação, transporte ou ligação ao receptor de membrana',
    },
    cellStep2Reaction: {
      type: Type.STRING,
      description:
        'Etapa 2 na célula-alvo: reação bioquímica intracelular ou inibição enzimática',
    },
    cellStep3Outcome: {
      type: Type.STRING,
      description: 'Etapa 3 na célula-alvo: desfecho estrutural/metabólico final na organela',
    },
    phase1Pathway: {
      type: Type.STRING,
      description: 'Via metabólica hepática de Fase I (CYP450, hidrólise, redução, ou sem Fase I)',
    },
    phase1Reaction: {
      type: Type.STRING,
      description: 'Equação bioquímica da reação de Fase I no hepatócito',
    },
    phase2Pathway: {
      type: Type.STRING,
      description: 'Via metabólica de Fase II (UGT, SULT, GST, NAT2, ou ausente)',
    },
    phase2Reaction: {
      type: Type.STRING,
      description: 'Equação bioquímica da conjugação de Fase II',
    },
    cypRole: {
      type: Type.STRING,
      description: 'Papel em enzimas CYP450/transportadores (substrato, inibidor, indutor)',
    },
    activeMetabolites: {
      type: Type.STRING,
      description: 'Metabólitos ativos ou tóxicos relevantes',
    },
    biliaryRenalSplit: {
      type: Type.STRING,
      description: 'Proporção de excreção renal vs biliar/fecal',
    },
    clinicalIndications: { type: Type.STRING, description: 'Principais indicações clínicas' },
    interactionsAndToxicity: {
      type: Type.STRING,
      description: 'Principais interações medicamentosas e toxicidades',
    },
    generativeMechanism: {
      type: Type.OBJECT,
      description:
        'Especificação visual exclusiva da simulação molecular deste fármaco na célula-alvo (não copiar genéricos de classe; detalhar sítio, cofator e cascata próprios)',
      properties: {
        simTitle: {
          type: Type.STRING,
          description:
            'Título curto e exclusivo desta simulação molecular (máx 100 caracteres, citando o fármaco e o alvo exato)',
        },
        interactionMode: {
          type: Type.STRING,
          enum: [...GENERATIVE_INTERACTION_MODES],
          description: 'Modo cinético principal de interação molecular no diagrama 2D',
        },
        targetCompartment: {
          type: Type.STRING,
          enum: [...GENERATIVE_COMPARTMENTS],
          description: 'Compartimento subcelular onde ocorre a interação primária',
        },
        ligandForm: {
          type: Type.STRING,
          enum: [...GENERATIVE_LIGAND_FORMS],
          description: 'Morfologia molecular do ligante (pequena molécula, pró-fármaco ativado, anticorpo Y ou peptídeo)',
        },
        fluxDirection: {
          type: Type.STRING,
          enum: [...GENERATIVE_FLUX_DIRECTIONS],
          description: 'Direção do fluxo iônico, metabólico ou cascata sinalizadora resultante',
        },
        ligandShortTag: {
          type: Type.STRING,
          description: 'Sigla curta do fármaco/forma ativa para rótulo no ligante (3 a 16 caracteres, ex: RIVA-Xa, OMEP-S)',
        },
        targetShortLabel: {
          type: Type.STRING,
          description: 'Nome curto do sítio/enzima/subunidade específica (máx 44 chars, ex: Fator Xa (Sítio S1/S4))',
        },
        cofactorOrPartner: {
          type: Type.STRING,
          description:
            'Substrato endógeno, cofator, resíduo ou ligante competidor específico (máx 55 chars, ou vazio se não aplicável)',
        },
        fluxSpeciesLabel: {
          type: Type.STRING,
          description: 'Espécie iônica, substrato ou sinal alterado (máx 40 chars, ex: Trombina IIa ↓, K+ efluxo)',
        },
        downstreamNodeLabel: {
          type: Type.STRING,
          description: 'Nó ou via efetora subsequente na célula (máx 55 chars, ex: Fibrinogênio → Fibrina)',
        },
        outcomeBanner: {
          type: Type.STRING,
          description: 'Frase curta de desfecho estrutural/fisiológico para o rodapé do canvas (máx 75 chars)',
        },
        stage1Label: {
          type: Type.STRING,
          description: 'Rótulo curto da Etapa 1 na régua do canvas (máx 44 chars)',
        },
        stage2Label: {
          type: Type.STRING,
          description: 'Rótulo curto da Etapa 2 na régua do canvas (máx 44 chars)',
        },
        stage3Label: {
          type: Type.STRING,
          description: 'Rótulo curto da Etapa 3 na régua do canvas (máx 44 chars)',
        },
        primaryColorHex: {
          type: Type.STRING,
          description: 'Cor hex de destaque #RRGGBB para o ligante/sítio deste fármaco (ex: #00A896)',
        },
        secondaryColorHex: {
          type: Type.STRING,
          description: 'Cor hex complementar #RRGGBB para cofator/fluxo (ex: #E11D48)',
        },
      },
      required: [
        'simTitle',
        'interactionMode',
        'targetCompartment',
        'ligandForm',
        'fluxDirection',
        'ligandShortTag',
        'targetShortLabel',
        'cofactorOrPartner',
        'fluxSpeciesLabel',
        'downstreamNodeLabel',
        'outcomeBanner',
        'stage1Label',
        'stage2Label',
        'stage3Label',
        'primaryColorHex',
        'secondaryColorHex',
      ],
    },
  },
  required: [
    'name',
    'drugBankId',
    'therapeuticArea',
    'antimicrobialSubtype',
    'drugClass',
    'primaryOrgan',
    'targetCellType',
    'route',
    'bioavailabilityPercent',
    'tmaxHours',
    'halfLifeHours',
    'vdLiters',
    'proteinBindingPercent',
    'clearanceRoute',
    'molecularTarget',
    'mechanismOfAction',
    'chemicalReaction',
    'cellularEffect',
    'phase1Pathway',
    'phase1Reaction',
    'phase2Pathway',
    'phase2Reaction',
    'cypRole',
    'activeMetabolites',
    'biliaryRenalSplit',
    'clinicalIndications',
    'interactionsAndToxicity',
    'generativeMechanism',
  ],
};

const SYSTEM_INSTRUCTION =
  'Você é o motor farmacológico estruturado do PharmaSim, especialista sênior em Farmacologia Clínica, ' +
  'Farmacocinética (PK), Farmacodinâmica (PD) e Bioquímica Hepática. ' +
  'Sempre integre os dados reais recuperados do DrugBank (https://go.drugbank.com) e PubChem quando fornecidos, ' +
  `classifique corretamente o órgão-alvo em primaryOrgan (${VIRTUAL_ORGANS.join(', ')}) e o layout celular exclusivo em targetCellType (${TARGET_CELL_TYPES.join(', ')}), ` +
  'detalhe a cascata bioquímica intracelular em 3 etapas além das reações de Fase I e Fase II nos hepatócitos, e projete em generativeMechanism uma simulação molecular visual EXCLUSIVA para o mecanismo exato desse fármaco (nunca genérica da classe). ' +
  'Responda exclusivamente no esquema JSON em português técnico preciso.';

function isTransientAiFailure(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  if (/\b(?:400|401|403)\b/.test(msg)) return false;
  if (/\b(?:429|503|504)\b/.test(msg)) return true;
  if (msg.includes('timeout') || msg.includes('aborted')) return true;
  const phrases = [
    'unavailable',
    'overloaded',
    'high demand',
    'resource exhausted',
    'resource_exhausted',
    'quota',
    'rate limit',
    'too many requests',
    'deadline exceeded',
  ];
  return phrases.some((p) => msg.includes(p));
}

async function streamGeminiExtraction(
  ai: GoogleGenAI,
  model: string,
  thinkingLevel: ThinkingLevel,
  prompt: string,
  timeoutMs: number,
  firstChunkTimeoutMs: number,
  onProgress: (bytes: number) => void
): Promise<string> {
  const controller = new AbortController();
  let gotFirstChunk = false;
  const totalTimer = setTimeout(
    () => controller.abort(new Error(`Timeout after ${timeoutMs}ms`)),
    timeoutMs
  );
  const firstChunkTimer = setTimeout(() => {
    if (!gotFirstChunk) {
      controller.abort(new Error(`First-chunk timeout after ${firstChunkTimeoutMs}ms`));
    }
  }, firstChunkTimeoutMs);
  let buffer = '';
  try {
    const stream = await ai.models.generateContentStream({
      model,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: DRUG_RESPONSE_SCHEMA,
        thinkingConfig: { thinkingLevel },
        abortSignal: controller.signal,
      },
    });
    for await (const chunk of stream) {
      const delta = chunk.text ?? '';
      if (delta) {
        if (!gotFirstChunk) {
          gotFirstChunk = true;
          clearTimeout(firstChunkTimer);
        }
        buffer += delta;
        onProgress(buffer.length);
      }
    }
    return buffer;
  } finally {
    clearTimeout(totalTimer);
    clearTimeout(firstChunkTimer);
  }
}

async function generateDrugEntityWithFallback(
  ai: GoogleGenAI,
  prompt: string,
  lookup: DrugBankLookupResult,
  onProgress: (bytes: number) => void
) {
  let jsonText = '';
  try {
    jsonText = await streamGeminiExtraction(
      ai,
      'gemini-4-hydrogen',
      ThinkingLevel.LOW,
      prompt,
      PRIMARY_TIMEOUT_MS,
      PRIMARY_FIRST_CHUNK_TIMEOUT_MS,
      onProgress
    );
    if (!jsonText.trim()) {
      throw new Error('Empty JSON response from primary model');
    }
    return mapJsonToDrugEntity(jsonText, lookup);
  } catch (primaryErr) {
    const msg = (primaryErr instanceof Error ? primaryErr.message : String(primaryErr)).toLowerCase();
    const shouldFallback =
      isTransientAiFailure(primaryErr) ||
      msg.includes('empty json') ||
      primaryErr instanceof SyntaxError;
    if (!shouldFallback) {
      throw primaryErr;
    }
    jsonText = await streamGeminiExtraction(
      ai,
      'gemini-3.1-flash-lite',
      ThinkingLevel.MINIMAL,
      prompt,
      FALLBACK_TIMEOUT_MS,
      FALLBACK_TIMEOUT_MS,
      onProgress
    );
    if (!jsonText.trim()) {
      throw new Error('O modelo Gemini retornou uma resposta JSON vazia.');
    }
    return mapJsonToDrugEntity(jsonText, lookup);
  }
}

function clampTextLen(val: unknown, maxLen: number, fallback: string): string {
  const cleaned = (typeof val === 'string' ? val : String(val ?? ''))
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return fallback.slice(0, maxLen);
  return cleaned.slice(0, maxLen);
}

function sanitizeServerHex(val: unknown, fallback: string): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return /^#[0-9A-Fa-f]{6}$/.test(s) ? s : fallback;
}

function sanitizeServerGenerativeMechanism(
  raw: unknown,
  drugName: string,
  molecularTarget: string,
  cellularEffect: string,
  step1: string,
  step2: string,
  step3: string
) {
  const gm = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const fallbackTag =
    drugName
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 8) || 'DRUG';

  return {
    simTitle: clampTextLen(
      gm.simTitle,
      120,
      `Mecanismo Molecular de ${drugName}`
    ),
    interactionMode: GENERATIVE_INTERACTION_MODES.includes(
      String(gm.interactionMode) as (typeof GENERATIVE_INTERACTION_MODES)[number]
    )
      ? String(gm.interactionMode)
      : 'ENZYME_INHIBITION',
    targetCompartment: GENERATIVE_COMPARTMENTS.includes(
      String(gm.targetCompartment) as (typeof GENERATIVE_COMPARTMENTS)[number]
    )
      ? String(gm.targetCompartment)
      : 'CYTOSOL',
    ligandForm: GENERATIVE_LIGAND_FORMS.includes(
      String(gm.ligandForm) as (typeof GENERATIVE_LIGAND_FORMS)[number]
    )
      ? String(gm.ligandForm)
      : 'SMALL_MOLECULE',
    fluxDirection: GENERATIVE_FLUX_DIRECTIONS.includes(
      String(gm.fluxDirection) as (typeof GENERATIVE_FLUX_DIRECTIONS)[number]
    )
      ? String(gm.fluxDirection)
      : 'BLOCKED',
    ligandShortTag: clampTextLen(gm.ligandShortTag, 24, fallbackTag),
    targetShortLabel: clampTextLen(
      gm.targetShortLabel,
      48,
      molecularTarget || 'Alvo Molecular'
    ),
    cofactorOrPartner: clampTextLen(gm.cofactorOrPartner, 60, ''),
    fluxSpeciesLabel: clampTextLen(gm.fluxSpeciesLabel, 44, 'Via Efetora Modulada'),
    downstreamNodeLabel: clampTextLen(
      gm.downstreamNodeLabel,
      60,
      cellularEffect || 'Resposta Celular'
    ),
    outcomeBanner: clampTextLen(
      gm.outcomeBanner,
      80,
      cellularEffect || `Ação seletiva de ${drugName}`
    ),
    stage1Label: clampTextLen(gm.stage1Label, 48, step1 || `Ligação de ${drugName}`),
    stage2Label: clampTextLen(gm.stage2Label, 48, step2 || 'Modulação do Alvo'),
    stage3Label: clampTextLen(gm.stage3Label, 48, step3 || 'Desfecho Celular'),
    primaryColorHex: sanitizeServerHex(gm.primaryColorHex, '#0EA5E9'),
    secondaryColorHex: sanitizeServerHex(gm.secondaryColorHex, '#F97316'),
  };
}

function mapJsonToDrugEntity(jsonText: string, lookup: DrugBankLookupResult) {
  const sanitizedJson = jsonText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const json = JSON.parse(sanitizedJson) as Record<string, unknown>;
  const rawName = String(json.name ?? lookup.normalizedNameQuery ?? 'Fármaco').trim();
  const slug =
    rawName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'custom_drug';

  const resolvedDrugBankId =
    String(json.drugBankId ?? '').trim() || lookup.drugBankId || 'DrugBank';
  const resolvedFormula =
    String(json.molecularFormula ?? '').trim() || lookup.molecularFormula || '';

  const step1 = String(json.cellStep1Entry ?? '').trim();
  const step2 = String(json.cellStep2Reaction ?? '').trim();
  const step3 = String(json.cellStep3Outcome ?? '').trim();
  const combinedSteps = [step1, step2, step3].filter(Boolean).join(' | ');
  const molecularTarget = String(json.molecularTarget ?? 'Alvo molecular específico').trim();
  const cellularEffect = String(json.cellularEffect ?? '').trim();

  const clampInt = (val: unknown, fallback: number, min: number, max: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  };

  const clampNum = (val: unknown, fallback: number, min: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, n);
  };

  const now = Date.now();
  return {
    id: `ai_${slug}_${now % 100000}`,
    name: rawName,
    drugBankId: resolvedDrugBankId,
    isFeaturedDocDrug: false,
    isAiGenerated: true,
    therapeuticArea: THERAPEUTIC_AREAS.includes(String(json.therapeuticArea))
      ? String(json.therapeuticArea)
      : 'OUTROS_CLINICOS',
    antimicrobialSubtype: ANTIMICROBIAL_SUBTYPES.includes(String(json.antimicrobialSubtype))
      ? String(json.antimicrobialSubtype)
      : 'NONE',
    drugClass: String(json.drugClass ?? 'Fármaco Adicionado via IA').trim(),
    primaryOrgan: VIRTUAL_ORGANS.includes(String(json.primaryOrgan))
      ? String(json.primaryOrgan)
      : 'FIGADO',
    targetCellType: TARGET_CELL_TYPES.includes(String(json.targetCellType))
      ? String(json.targetCellType)
      : 'HEPATOCITO',
    route: String(json.route ?? 'VO').trim(),
    bioavailabilityPercent: clampInt(json.bioavailabilityPercent, 75, 0, 100),
    tmaxHours: clampNum(json.tmaxHours, 2.0, 0.05),
    halfLifeHours: clampNum(json.halfLifeHours, 8.0, 0.1),
    vdLiters: clampNum(json.vdLiters, 60.0, 1.0),
    proteinBindingPercent: clampInt(json.proteinBindingPercent, 50, 0, 100),
    clearanceRoute: String(json.clearanceRoute ?? 'Hepática + Renal').trim(),
    molecularTarget,
    mechanismOfAction: String(json.mechanismOfAction ?? '').trim(),
    chemicalReaction: String(json.chemicalReaction ?? '').trim(),
    cellularEffect,
    phase1Pathway: String(json.phase1Pathway ?? 'Oxidação CYP450').trim(),
    phase1Reaction: String(json.phase1Reaction ?? '').trim(),
    phase2Pathway: String(json.phase2Pathway ?? 'Glicuronidação (UGT)').trim(),
    phase2Reaction: String(json.phase2Reaction ?? '').trim(),
    cypRole: String(json.cypRole ?? 'Substrato CYP').trim(),
    activeMetabolites: String(json.activeMetabolites ?? 'Metabólitos polares').trim(),
    biliaryRenalSplit: String(json.biliaryRenalSplit ?? '50% Renal / 50% Biliar').trim(),
    clinicalIndications: String(json.clinicalIndications ?? '').trim(),
    interactionsAndToxicity: String(json.interactionsAndToxicity ?? '').trim(),
    createdAtMillis: now,
    molecularFormula: resolvedFormula,
    cellBiochemSteps: combinedSteps,
    drugBankSourceNote: buildSourceBadge(lookup),
    generativeMechanism: sanitizeServerGenerativeMechanism(
      json.generativeMechanism,
      rawName,
      molecularTarget,
      cellularEffect,
      step1,
      step2,
      step3
    ),
  };
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/drugs/synthesize', async (req: Request, res: Response) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const useSse = req.body?.stream !== false;

    if (!useSse) {
      if (!query) {
        res.status(400).json({ message: 'Informe o nome do fármaco ou código DrugBank.' });
        return;
      }
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        res.status(503).json({
          message:
            'Chave GEMINI_API_KEY não configurada no servidor. Configure-a em Settings > Secrets para sintetizar fármacos via IA.',
        });
        return;
      }
      try {
        const lookup = await lookupDrugBankAndPubChem(query);
        const sourceBadge = buildSourceBadge(lookup);
        const prompt = [
          `Extraia e estruture a ficha farmacológica completa para o fármaco solicitado: "${query}".`,
          '',
          buildPromptContext(lookup),
          '',
          'REQUISITOS OBRIGATÓRIOS PARA PREENCHIMENTO DOS MODELOS DO SIMULADOR:',
          '1. Farmacocinética (PK): F%, Tmax (h), t1/2 (h), Vd (L/70kg), ligação proteica (%), via de depuração e via principal.',
          '2. Farmacodinâmica & Mecanismo de Ação: alvo molecular exato, equação química resumida e efeito celular.',
          `3. Preenchimento dos Layouts Celulares (${TARGET_CELL_TYPES.length} tipos, incluindo células alfa/beta/gama pancreáticas, endotélio, plaqueta, parede gástrica, osso, tireoide, imune e microrganismos): escolha o layout mais adequado em targetCellType e preencha cellStep1Entry (captação/ligação), cellStep2Reaction (reação bioquímica intracelular) e cellStep3Outcome (desfecho na organela) com verbos técnicos e reagentes específicos.`,
          '4. Metabolismo Hepático nos Hepatócitos: vias e equações bioquímicas de Fase I (CYP450/redução/hidrólise) e Fase II (UGT/SULT/GST/NAT2), papel em CYP450, metabólitos ativos/tóxicos e proporção renal vs biliar.',
          '5. Simulação Visual Exclusiva (generativeMechanism): crie uma coreografia molecular ÚNICA para ESTE fármaco específico (nunca reaproveite descrição genérica de outro fármaco da classe). Especifique exatamente o sítio/resíduo/subunidade em targetShortLabel, o cofator ou substrato deslocado em cofactorOrPartner, a espécie iônica ou metabólica alterada em fluxSpeciesLabel, o alvo efetor subsequente em downstreamNodeLabel, e etapas curtas e fiéis à bioquímica real do composto (ex: ligação covalente em Cys813 vs bloqueio alostérico vs pró-fármaco ativado vs anticorpo monoclonal em Y).',
        ].join('\n');

        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });
        const drug = await generateDrugEntityWithFallback(ai, prompt, lookup, () => {});
        res.json({ drug, sourceBadge });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Erro desconhecido ao sintetizar fármaco.';
        res.status(500).json({ message });
      }
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    if (!query) {
      sendEvent({ stage: 'error', message: 'Informe o nome do fármaco ou código DrugBank.' });
      res.end();
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      sendEvent({
        stage: 'error',
        message:
          'Chave GEMINI_API_KEY não configurada no servidor. Configure-a em Settings > Secrets para sintetizar fármacos via IA.',
      });
      res.end();
      return;
    }

    const keepaliveTimer = setInterval(() => {
      if (!res.writableEnded) {
        res.write(': keepalive\n\n');
      }
    }, 4_000);

    try {
      sendEvent({ stage: 'lookup', query });
      const lookup = await lookupDrugBankAndPubChem(query);
      const sourceBadge = buildSourceBadge(lookup);
      sendEvent({ stage: 'streaming', bytesReceived: 0, sourceBadge });

      const prompt = [
        `Extraia e estruture a ficha farmacológica completa para o fármaco solicitado: "${query}".`,
        '',
        buildPromptContext(lookup),
        '',
        'REQUISITOS OBRIGATÓRIOS PARA PREENCHIMENTO DOS MODELOS DO SIMULADOR:',
        '1. Farmacocinética (PK): F%, Tmax (h), t1/2 (h), Vd (L/70kg), ligação proteica (%), via de depuração e via principal.',
        '2. Farmacodinâmica & Mecanismo de Ação: alvo molecular exato, equação química resumida e efeito celular.',
        `3. Preenchimento dos Layouts Celulares (${TARGET_CELL_TYPES.length} tipos, incluindo células alfa/beta/gama pancreáticas, endotélio, plaqueta, parede gástrica, osso, tireoide, imune e microrganismos): escolha o layout mais adequado em targetCellType e preencha cellStep1Entry (captação/ligação), cellStep2Reaction (reação bioquímica intracelular) e cellStep3Outcome (desfecho na organela) com verbos técnicos e reagentes específicos.`,
        '4. Metabolismo Hepático nos Hepatócitos: vias e equações bioquímicas de Fase I (CYP450/redução/hidrólise) e Fase II (UGT/SULT/GST/NAT2), papel em CYP450, metabólitos ativos/tóxicos e proporção renal vs biliar.',
        '5. Simulação Visual Exclusiva (generativeMechanism): crie uma coreografia molecular ÚNICA para ESTE fármaco específico (nunca reaproveite descrição genérica de outro fármaco da classe). Especifique exatamente o sítio/resíduo/subunidade em targetShortLabel, o cofator ou substrato deslocado em cofactorOrPartner, a espécie iônica ou metabólica alterada em fluxSpeciesLabel, o alvo efetor subsequente em downstreamNodeLabel, e etapas curtas e fiéis à bioquímica real do composto (ex: ligação covalente em Cys813 vs bloqueio alostérico vs pró-fármaco ativado vs anticorpo monoclonal em Y).',
      ].join('\n');

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const drug = await generateDrugEntityWithFallback(ai, prompt, lookup, (bytes) =>
        sendEvent({ stage: 'streaming', bytesReceived: bytes, sourceBadge })
      );
      sendEvent({ stage: 'done', drug });
      res.end();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erro desconhecido ao sintetizar fármaco.';
      sendEvent({ stage: 'error', message });
      res.end();
    } finally {
      clearInterval(keepaliveTimer);
    }
  });

  app.post('/api/drugs/generate-mechanism', async (req: Request, res: Response) => {
    const rawDrug = req.body?.drug as Record<string, unknown> | undefined;
    const drugName = typeof rawDrug?.name === 'string' ? rawDrug.name.trim() : '';

    if (!drugName) {
      res.status(400).json({ error: 'Informe os dados do fármaco para gerar a simulação.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'Chave GEMINI_API_KEY não configurada no servidor. Configure-a em Settings > Secrets para gerar simulações exclusivas via IA.',
      });
      return;
    }

    const MECHANISM_ONLY_SCHEMA = {
      type: Type.OBJECT,
      properties: {
        cellStep1Entry: {
          type: Type.STRING,
          description: 'Etapa 1 na célula-alvo: captação, ativação ou ligação exclusiva ao sítio',
        },
        cellStep2Reaction: {
          type: Type.STRING,
          description: 'Etapa 2 na célula-alvo: reação bioquímica/conformacional exclusiva',
        },
        cellStep3Outcome: {
          type: Type.STRING,
          description: 'Etapa 3 na célula-alvo: desfecho estrutural/fisiológico final',
        },
        generativeMechanism: DRUG_RESPONSE_SCHEMA.properties.generativeMechanism,
      },
      required: [
        'cellStep1Entry',
        'cellStep2Reaction',
        'cellStep3Outcome',
        'generativeMechanism',
      ],
    };

    const molecularTarget = String(rawDrug?.molecularTarget ?? '').trim();
    const cellularEffect = String(rawDrug?.cellularEffect ?? '').trim();
    const prompt = [
      `Crie uma simulação molecular 2D EXCLUSIVA e fiel ao mecanismo real do fármaco "${drugName}" na célula-alvo "${String(rawDrug?.targetCellType ?? 'HEPATOCITO')}".`,
      `- Classe: ${String(rawDrug?.drugClass ?? '')}`,
      `- Fórmula molecular: ${String(rawDrug?.molecularFormula ?? 'não informada')}`,
      `- Alvo molecular: ${molecularTarget}`,
      `- Mecanismo de ação: ${String(rawDrug?.mechanismOfAction ?? '')}`,
      `- Reação química/bioquímica: ${String(rawDrug?.chemicalReaction ?? '')}`,
      `- Efeito celular: ${cellularEffect}`,
      `- Papel CYP / pró-fármaco: ${String(rawDrug?.cypRole ?? '')} | Metabólitos ativos: ${String(rawDrug?.activeMetabolites ?? '')}`,
      '',
      'REGRAS DE EXCLUSIVIDADE:',
      '- NÃO gere rótulos genéricos de classe; mencione explicitamente o fármaco, seu grupo reativo ou epítopo/subunidade específica (ex: sítio S1/S4, resíduo Cys, subunidade 50S/30S, domínio quinase, canal iônico específico).',
      '- Se for pró-fármaco (ex: clopidogrel, omeprazol, pretomanida, aciclovir), use ligandForm = PRODRUG_ACTIVATED. Se for anticorpo monoclonal (-mab), use BIOLOGIC_Y. Se for peptídeo/análogos peptídicos, use PEPTIDE_HELIX.',
      '- Escolha duas cores hex contrastantes (#RRGGBB) adequadas ao mecanismo.',
    ].join('\n');

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const runSynthesis = async (
      model: string,
      thinkingLevel: ThinkingLevel,
      timeoutMs: number
    ) => {
      const controller = new AbortController();
      const timer = setTimeout(
        () => controller.abort(new Error(`Timeout after ${timeoutMs}ms`)),
        timeoutMs
      );
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction:
              'Você é um especialista em Bioquímica Farmacológica e Visualização Molecular. Retorne apenas JSON válido com uma coreografia molecular exclusiva para o fármaco.',
            responseMimeType: 'application/json',
            responseSchema: MECHANISM_ONLY_SCHEMA,
            thinkingConfig: { thinkingLevel },
            abortSignal: controller.signal,
          },
        });
        return (response.text ?? '').trim();
      } finally {
        clearTimeout(timer);
      }
    };

    try {
      let rawJson = '';
      try {
        rawJson = await runSynthesis(
          'gemini-4-hydrogen',
          ThinkingLevel.LOW,
          MECHANISM_PRIMARY_TIMEOUT_MS
        );
      } catch (primaryErr) {
        if (!isTransientAiFailure(primaryErr)) throw primaryErr;
        rawJson = await runSynthesis(
          'gemini-3.1-flash-lite',
          ThinkingLevel.MINIMAL,
          FALLBACK_TIMEOUT_MS
        );
      }

      if (!rawJson) {
        throw new Error('O modelo Gemini retornou resposta vazia ao sintetizar o mecanismo.');
      }

      const sanitized = rawJson
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const parsed = JSON.parse(sanitized) as Record<string, unknown>;
      const step1 = String(parsed.cellStep1Entry ?? '').trim();
      const step2 = String(parsed.cellStep2Reaction ?? '').trim();
      const step3 = String(parsed.cellStep3Outcome ?? '').trim();
      const cellBiochemSteps =
        [step1, step2, step3].filter(Boolean).join(' | ') ||
        String(rawDrug?.cellBiochemSteps ?? '').trim();

      const generativeMechanism = sanitizeServerGenerativeMechanism(
        parsed.generativeMechanism,
        drugName,
        molecularTarget,
        cellularEffect,
        step1,
        step2,
        step3
      );

      res.json({ generativeMechanism, cellBiochemSteps });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao gerar simulação molecular exclusiva via IA.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/consult', async (req: Request, res: Response) => {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const selectedDrug = req.body?.selectedDrug as Record<string, unknown> | undefined;
    const secondaryDrug = req.body?.secondaryDrug as Record<string, unknown> | undefined;
    const doseFactor = typeof req.body?.doseFactor === 'number' ? req.body.doseFactor : 1.0;
    const selectedOrgan = typeof req.body?.selectedOrgan === 'string' ? req.body.selectedOrgan : '';
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    if (!question) {
      sendEvent({ stage: 'error', message: 'Digite uma pergunta clínica ou farmacológica.' });
      res.end();
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      sendEvent({
        stage: 'error',
        message:
          'Chave GEMINI_API_KEY não configurada no servidor. Configure-a em Settings > Secrets para ativar a IA clínica.',
      });
      res.end();
      return;
    }

    const contextLines: string[] = [
      'Você é o Consultor Clínico e Farmacológico do PharmaSim (Português do Brasil).',
      'Responda de forma objetiva, tecnicamente rigorosa e bem estruturada em tópicos curtos (máximo ~220 palavras, sem markdown complexo excessivo).',
      'Sempre conecte farmacocinética (PK), farmacodinâmica (PD), metabolismo hepático (CYP450 Fase I/II) e segurança clínica.',
    ];

    if (selectedDrug && typeof selectedDrug.name === 'string') {
      contextLines.push(
        '',
        `FÁRMACO ATIVO NO SIMULADOR: ${selectedDrug.name} (${String(selectedDrug.drugBankId ?? 'N/A')})`,
        `- Classe: ${String(selectedDrug.drugClass ?? '')} | Via: ${String(selectedDrug.route ?? '')} | Dose simulada: ${doseFactor.toFixed(1)}x`,
        `- PK: F=${String(selectedDrug.bioavailabilityPercent ?? '')}%, Tmax=${String(selectedDrug.tmaxHours ?? '')}h, t1/2=${String(selectedDrug.halfLifeHours ?? '')}h, Vd=${String(selectedDrug.vdLiters ?? '')}L, Lig.Prot=${String(selectedDrug.proteinBindingPercent ?? '')}%`,
        `- Alvo molecular: ${String(selectedDrug.molecularTarget ?? '')}`,
        `- Mecanismo: ${String(selectedDrug.mechanismOfAction ?? '')}`,
        `- Metabolismo Fase I/II: ${String(selectedDrug.phase1Pathway ?? '')} | ${String(selectedDrug.phase2Pathway ?? '')} | CYP: ${String(selectedDrug.cypRole ?? '')}`,
        `- Depuração: ${String(selectedDrug.biliaryRenalSplit ?? '')} | Metabólitos: ${String(selectedDrug.activeMetabolites ?? '')}`,
        `- Indicações: ${String(selectedDrug.clinicalIndications ?? '')}`,
        `- Toxicidade/Interações: ${String(selectedDrug.interactionsAndToxicity ?? '')}`
      );
    }

    if (selectedOrgan) {
      contextLines.push(`- Órgão inspecionado no Atlas: ${selectedOrgan}`);
    }

    if (secondaryDrug && typeof secondaryDrug.name === 'string') {
      contextLines.push(
        '',
        `SEGUNDO FÁRMACO PARA ANÁLISE DE INTERAÇÃO: ${secondaryDrug.name} (${String(secondaryDrug.drugBankId ?? 'N/A')})`,
        `- Classe: ${String(secondaryDrug.drugClass ?? '')} | Alvo: ${String(secondaryDrug.molecularTarget ?? '')}`,
        `- CYP/Metabolismo: ${String(secondaryDrug.cypRole ?? '')} | ${String(secondaryDrug.phase1Pathway ?? '')} | ${String(secondaryDrug.phase2Pathway ?? '')}`,
        `- Interações/Toxicidade conhecidas: ${String(secondaryDrug.interactionsAndToxicity ?? '')}`
      );
    }

    const history = (rawHistory as unknown[])
      .filter(
        (m: unknown): m is { role: 'user' | 'model'; text: string } =>
          typeof m === 'object' &&
          m !== null &&
          ((m as { role?: unknown }).role === 'user' ||
            (m as { role?: unknown }).role === 'model') &&
          typeof (m as { text?: unknown }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .slice(-8)
      .map((m: { role: 'user' | 'model'; text: string }) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const streamConsult = async (model: string, thinkingLevel: ThinkingLevel) => {
      const chat = ai.chats.create({
        model,
        history,
        config: {
          systemInstruction: contextLines.join('\n'),
          thinkingConfig: { thinkingLevel },
        },
      });
      const stream = await chat.sendMessageStream({ message: question });
      let totalChars = 0;
      for await (const chunk of stream) {
        const text = chunk.text ?? '';
        if (text) {
          totalChars += text.length;
          sendEvent({ stage: 'chunk', text });
        }
      }
      if (totalChars === 0) {
        throw new Error('O modelo Gemini não retornou conteúdo para esta consulta.');
      }
    };

    try {
      try {
        await streamConsult('gemini-4-hydrogen', ThinkingLevel.LOW);
      } catch (primaryErr) {
        if (!isTransientAiFailure(primaryErr)) {
          throw primaryErr;
        }
        await streamConsult('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL);
      }
      sendEvent({ stage: 'done' });
      res.end();
    } catch (err) {
      const rawMsg =
        err instanceof Error ? err.message : 'Erro desconhecido ao consultar Gemini AI.';
      const friendlyMsg =
        /\b(?:400|401|403)\b/.test(rawMsg)
          ? 'Falha de autenticação com a Gemini API. Verifique sua chave em Settings > Secrets.'
          : rawMsg;
      sendEvent({ stage: 'error', message: friendlyMsg });
      res.end();
    }
  });

  app.post('/api/ai/clinical-case', async (req: Request, res: Response) => {
    const selectedDrug = req.body?.selectedDrug as Record<string, unknown> | undefined;
    const secondaryDrug = req.body?.secondaryDrug as Record<string, unknown> | undefined;
    const focusArea =
      typeof req.body?.focusArea === 'string' ? req.body.focusArea.trim() : '';

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'Chave GEMINI_API_KEY não configurada no servidor. Configure-a em Settings > Secrets para gerar casos clínicos via IA.',
      });
      return;
    }

    const CASE_SCHEMA = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Título clínico conciso em português' },
        specialty: { type: Type.STRING, description: 'Especialidade médica/farmacêutica' },
        difficulty: {
          type: Type.STRING,
          enum: ['Básico', 'Intermediário', 'Avançado'],
        },
        patientSummary: {
          type: Type.STRING,
          description: 'Resumo do paciente (idade, sexo, peso, diagnóstico)',
        },
        labsAndVitals: {
          type: Type.STRING,
          description: 'Sinais vitais e exames laboratoriais relevantes (ClCr, TGO/TGP, QTc, etc.)',
        },
        vignette: {
          type: Type.STRING,
          description: 'Cenário clínico de 2-3 frases contextualizando a prescrição e evolução',
        },
        question: {
          type: Type.STRING,
          description: 'Pergunta objetiva de raciocínio farmacoterapêutico',
        },
        option0: { type: Type.STRING, description: 'Alternativa A' },
        option1: { type: Type.STRING, description: 'Alternativa B' },
        option2: { type: Type.STRING, description: 'Alternativa C' },
        option3: { type: Type.STRING, description: 'Alternativa D' },
        correctIndex: {
          type: Type.INTEGER,
          description: 'Índice da alternativa correta entre 0 e 3',
        },
        rationale: {
          type: Type.STRING,
          description: 'Explicação mecanística de PK/PD/CYP450 justificando a resposta correta',
        },
        patientProfile: {
          type: Type.STRING,
          enum: ['NORMAL', 'RENAL_MOD', 'HEPATIC_MOD', 'ELDERLY'],
        },
        regimenMode: {
          type: Type.STRING,
          enum: ['SINGLE', 'MULTI_12H', 'MULTI_24H'],
        },
        doseFactor: {
          type: Type.NUMBER,
          description: 'Fator de dose sugerido entre 0.5 e 2.0',
        },
        cypModulator: {
          type: Type.STRING,
          enum: ['NORMAL', 'INHIBITOR', 'INDUCER'],
        },
      },
      required: [
        'title',
        'specialty',
        'difficulty',
        'patientSummary',
        'labsAndVitals',
        'vignette',
        'question',
        'option0',
        'option1',
        'option2',
        'option3',
        'correctIndex',
        'rationale',
        'patientProfile',
        'regimenMode',
        'doseFactor',
        'cypModulator',
      ],
    };

    const drugContext =
      selectedDrug && typeof selectedDrug.name === 'string'
        ? `Fármaco principal: ${selectedDrug.name} (${String(selectedDrug.drugClass ?? '')}), PK: F=${String(selectedDrug.bioavailabilityPercent ?? '')}%, t1/2=${String(selectedDrug.halfLifeHours ?? '')}h, CYP=${String(selectedDrug.cypRole ?? '')}, Toxicidade=${String(selectedDrug.interactionsAndToxicity ?? '')}.`
        : 'Escolha um fármaco relevante da prática médica/hospitalar brasileira.';

    const pairContext =
      secondaryDrug && typeof secondaryDrug.name === 'string'
        ? `Fármaco associado para potencial interação: ${secondaryDrug.name} (${String(secondaryDrug.cypRole ?? '')}).`
        : '';

    const prompt = [
      'Gere um caso clínico realista e educativo em Português (Brasil) para estudantes de medicina/farmácia ou residentes.',
      drugContext,
      pairContext,
      focusArea ? `Tema/enfoque desejado: ${focusArea}.` : '',
      'As 4 alternativas devem ser plausíveis, sem pistas óbvias, e o rationale deve conectar PK, PD ou metabolismo hepático.',
    ]
      .filter(Boolean)
      .join('\n');

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const runCase = async (model: string, thinkingLevel: ThinkingLevel) => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'Você é um preceptor sênior de Farmacologia Clínica e Medicina Interna. Responda apenas JSON válido no esquema solicitado.',
          responseMimeType: 'application/json',
          responseSchema: CASE_SCHEMA,
          thinkingConfig: { thinkingLevel },
        },
      });
      return (response.text ?? '').trim();
    };

    try {
      let rawJson = '';
      try {
        rawJson = await runCase('gemini-4-hydrogen', ThinkingLevel.LOW);
      } catch (primaryErr) {
        if (!isTransientAiFailure(primaryErr)) throw primaryErr;
        rawJson = await runCase('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL);
      }

      if (!rawJson) {
        throw new Error('O modelo Gemini retornou resposta vazia ao gerar o caso clínico.');
      }

      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const correctIndex = Math.min(3, Math.max(0, Math.round(Number(parsed.correctIndex ?? 0))));
      const doseFactor = Math.min(2.0, Math.max(0.5, Number(parsed.doseFactor ?? 1.0) || 1.0));
      const allowedProfiles = ['NORMAL', 'RENAL_MOD', 'HEPATIC_MOD', 'ELDERLY'];
      const allowedRegimens = ['SINGLE', 'MULTI_12H', 'MULTI_24H'];
      const allowedMods = ['NORMAL', 'INHIBITOR', 'INDUCER'];

      res.json({
        caseItem: {
          id: `ai_case_${Date.now()}`,
          title: String(parsed.title ?? 'Caso Clínico Farmacológico').trim(),
          specialty: String(parsed.specialty ?? 'Farmacologia Clínica').trim(),
          difficulty:
            parsed.difficulty === 'Básico' ||
            parsed.difficulty === 'Intermediário' ||
            parsed.difficulty === 'Avançado'
              ? parsed.difficulty
              : 'Intermediário',
          patientSummary: String(parsed.patientSummary ?? '').trim(),
          labsAndVitals: String(parsed.labsAndVitals ?? '').trim(),
          vignette: String(parsed.vignette ?? '').trim(),
          question: String(parsed.question ?? '').trim(),
          options: [
            String(parsed.option0 ?? '').trim(),
            String(parsed.option1 ?? '').trim(),
            String(parsed.option2 ?? '').trim(),
            String(parsed.option3 ?? '').trim(),
          ],
          correctIndex,
          rationale: String(parsed.rationale ?? '').trim(),
          primaryDrugId:
            selectedDrug && typeof selectedDrug.id === 'string' ? selectedDrug.id : 'pretomanid',
          secondaryDrugId:
            secondaryDrug && typeof secondaryDrug.id === 'string' ? secondaryDrug.id : undefined,
          patientProfile: allowedProfiles.includes(String(parsed.patientProfile))
            ? String(parsed.patientProfile)
            : 'NORMAL',
          regimenMode: allowedRegimens.includes(String(parsed.regimenMode))
            ? String(parsed.regimenMode)
            : 'SINGLE',
          doseFactor,
          cypModulator: allowedMods.includes(String(parsed.cypModulator))
            ? String(parsed.cypModulator)
            : 'NORMAL',
          isAiGenerated: true,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao gerar caso clínico via Gemini AI.';
      res.status(500).json({ error: msg });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(path.join(distDir, 'index.html'))) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PharmaSim server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
