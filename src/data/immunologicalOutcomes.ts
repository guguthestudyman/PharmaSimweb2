import { TargetCellType, type DrugEntity } from '../types/pharma';

export interface ImmunologicalOutcomeInfo {
  effectorCell: string;
  immunePathway: string;
  finalResolution: string;
  isPathogenOrTumorClearance: boolean;
}

export function resolveImmunologicalOutcome(
  cellType: TargetCellType,
  drug: DrugEntity | null | undefined,
): ImmunologicalOutcomeInfo {
  const text = `${drug?.name ?? ''} ${drug?.drugClass ?? ''} ${drug?.molecularTarget ?? ''}`.toLowerCase();

  switch (cellType) {
    case TargetCellType.BACTERIA:
      return {
        effectorCell:
          text.includes('tb') ||
          text.includes('micól') ||
          text.includes('pretomanid') ||
          text.includes('rifamp') ||
          text.includes('isoniaz')
            ? 'Macrófago Alveolar (M1) + Linfócito Th1'
            : 'Neutrófilo PMN + Complemento C3b/C5b-9 (MAC)',
        immunePathway: 'Opsonização IgG/C3b -> Fagossomo + Burst Oxidativo (ROS/NO•)',
        finalResolution: 'Lise da parede bacteriana, fagocitose completa dos restos bacilares e resolução da infecção.',
        isPathogenOrTumorClearance: true,
      };
    case TargetCellType.VIRUS:
      return {
        effectorCell: 'Linfócito T CD8⁺ Citotóxico + Célula NK + IgG/IgA',
        immunePathway: 'Anticorpos neutralizantes + IFN-α/β + Perforina/Granzima B',
        finalResolution: 'Bloqueio de novos vírions, apoptose de células infectadas e depuração viral sistêmica.',
        isPathogenOrTumorClearance: true,
      };
    case TargetCellType.FUNGO:
      return {
        effectorCell: 'Neutrófilo (NETose) + Macrófago (Dectina-1)',
        immunePathway: 'Exposição de β-glucana -> Armadilhas Extracelulares (NETs) + ROS',
        finalResolution: 'Fragmentação da parede/membrana fúngica e erradicação por fagocitose e MPO.',
        isPathogenOrTumorClearance: true,
      };
    case TargetCellType.PROTOZOARIO:
      return {
        effectorCell: 'Macrófago Ativado por IFN-γ (Via Th1)',
        immunePathway: 'Estresse oxidativo (H₂O₂/NO•) + Fagocitose esplênica/hepática',
        finalResolution: 'Colapso de formas parasitárias (trofozoítos/hipnozoítos) e controle inflamatório.',
        isPathogenOrTumorClearance: true,
      };
    case TargetCellType.HELMINTO:
      return {
        effectorCell: 'Eosinófilo + Mastócito (Resposta Th2 / IgE)',
        immunePathway: 'Ligação IgE-FcεRI -> Degranulação de MBP e ECP (IL-4/IL-5/IL-13)',
        finalResolution: 'Paralisia neuromuscular do helminto, dano cuticular eosinofílico e expulsão luminal.',
        isPathogenOrTumorClearance: true,
      };
    case TargetCellType.CELULA_TUMORAL:
      if (
        text.includes('car-t') ||
        text.includes('biespecíf') ||
        text.includes('blinatumomab') ||
        text.includes('teclistamab')
      ) {
        return {
          effectorCell: 'Linfócito T CD8⁺ / CAR-T Citotóxico',
          immunePathway: 'Sinapse Imunológica Direta -> Perforina + Granzima B + IFN-γ',
          finalResolution: 'Citólise tumoral seletiva, corpos apoptóticos removidos por macrófagos e memória imune.',
          isPathogenOrTumorClearance: true,
        };
      }
      if (
        text.includes('pd-1') ||
        text.includes('ctla-4') ||
        text.includes('nivolum') ||
        text.includes('pembroliz') ||
        text.includes('ipilimum')
      ) {
        return {
          effectorCell: 'Linfócitos T Infiltrantes de Tumor (TILs CD8⁺)',
          immunePathway: 'Bloqueio de Checkpoint -> Reativação TCR e Morte Tumoral Imunogênica',
          finalResolution: 'Quebra da evasão tumoral, eliminação por T CD8⁺ e vigilância imunológica duradoura.',
          isPathogenOrTumorClearance: true,
        };
      }
      return {
        effectorCell: 'Célula NK (ADCC) + Macrófago (Eferocitose)',
        immunePathway: 'Parada de sinal oncogênico/apoptose + Exposição de Fosfatidilserina (DAMP)',
        finalResolution: 'Apoptose tumoral em G1/mitose e remoção limpa por macrófagos teciduais sem necrose.',
        isPathogenOrTumorClearance: true,
      };
    case TargetCellType.NEURONIO:
      return {
        effectorCell: 'Micróglia M2 (Resolutiva) + Astrócitos',
        immunePathway: 'Redução de IL-1β/TNF-α neuroinflamatórios & Estabilização GABA/Sináptica',
        finalResolution: 'Homeostase neuroimune restaurada, neuroproteção sináptica e cessação da excitotoxicidade.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.CARDIOMIOCITO:
      return {
        effectorCell: 'Macrófago Cardíaco Residente + Treg',
        immunePathway: 'Estabilização iônica (Ca²⁺/Na⁺) -> Redução de ROS e infiltrado inflamatório',
        finalResolution: 'Preservação do sarcômero, menor estresse miocárdico e função contrátil em equilíbrio.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.NEFRON:
      return {
        effectorCell: 'Treg Renal + Macrófago Anti-inflamatório',
        immunePathway: 'Modulação de NF-κB/TGF-β tubular -> Redução de fibrose e citocinas renais',
        finalResolution: 'Preservação da barreira glomerular, clearance tubular seguro e homeostase hidroeletrolítica.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.HEPATOCITO:
      return {
        effectorCell: 'Célula de Kupffer (Tolerogênica) + Sistema GSH',
        immunePathway: 'Conjugação polar (UGT/GST) -> Neutralização de metabólitos reativos (NAPQI/ROS)',
        finalResolution: 'Detoxificação hepática concluída, ausência de lesão imune por haptenos e fluxo biliar estável.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.ENTEROCITO:
      return {
        effectorCell: 'IgA Secretora (sIgA) + Células T Reguladoras da Lâmina Própria',
        immunePathway: 'Tolerância mucosa (IL-10/TGF-β) & Preservação das Tight Junctions',
        finalResolution: 'Barreira epitelial íntegra, absorção fisiológica segura e equilíbrio com a microbiota.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.EPITELIO_BRONQUICO:
      return {
        effectorCell: 'Macrófago Alveolar + Regulação Th2/Eosinofílica',
        immunePathway: 'Bloqueio de NF-κB/IL-5/Leucotrienos -> Restauração do batimento ciliar',
        finalResolution: 'Desinflamação das vias aéreas, depuração mucociliar eficaz e troca gasosa preservada.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.CELULA_BETA_PANCREATICA:
      return {
        effectorCell: 'Macrófago Residente de Ilhota + Células Treg',
        immunePathway: 'Secreção fisiológica de Insulina + Redução de estresse oxidativo de ilhotas',
        finalResolution: 'Homeostase glicêmica restaurada com preservação da massa funcional de células β.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.CELULA_ALFA_PANCREATICA:
      return {
        effectorCell: 'Sinalização Parácrina Insulina/Somatostatina + Treg',
        immunePathway: 'Freio SSTR2/Amilina sobre glucagon -> Redução de glicotoxicidade inflamatória',
        finalResolution: 'Supressão do excesso de glucagon pós-prandial e redução da produção hepática de glicose.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.CELULA_GAMA_PANCREATICA:
      return {
        effectorCell: 'Eixo Neuroimune Vagal (Reflexo Colinérgico Anti-inflamatório)',
        immunePathway: 'Modulação SSTR2/M3 do Polipeptídeo Pancreático (PP) & Equilíbrio Entérico',
        finalResolution: 'Regulação da motilidade gastrointestinal, secreção exócrina e apetite modulada.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.ENDOTELIO_VASCULAR:
      return {
        effectorCell: 'Endotélio Produtor de NO + Glicocálix Vascular',
        immunePathway: '↑ NO / ↓ VCAM-1 / ↓ Adesão Monocitária -> Vasodilatação laminar protetora',
        finalResolution: 'Pressão arterial controlada, endotélio não-trombogênico e remodelamento vascular atenuado.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.PLAQUETA:
      return {
        effectorCell: 'Homeostase Vascular (PGI2 Endotelial > TXA2)',
        immunePathway: 'Bloqueio TXA2 / P2Y12 / GPIIb-IIIa -> ↓ Agregados Plaquetários-Leucocitários',
        finalResolution: 'Prevenção eficaz de trombose arterial com redução de microinflamação plaquetária.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.CELULA_IMUNE_MASTOCITO:
      return {
        effectorCell:
          text.includes('rituxim') || text.includes('cd20')
            ? 'Célula NK (ADCC) + Complemento C1q (CDC)'
            : 'Mastócito Estabilizado + Linfócito T Regulado',
        immunePathway: text.includes('rituxim')
          ? 'Depleção dirigida de clones B CD20⁺ patogênicos via FcγRIIIa/C1q'
          : 'Bloqueio de H1 / CysLT1 / NFAT -> Queda de histamina, leucotrienos e IL-2',
        finalResolution: text.includes('rituxim')
          ? 'Depleção de linfócitos B autorreativos ou neoplásicos com remissão imune.'
          : 'Controle da cascata alérgica ou autoimune sem dano tecidual colateral.',
        isPathogenOrTumorClearance: text.includes('rituxim'),
      };
    case TargetCellType.CELULA_PARIETAL_GASTRICA:
      return {
        effectorCell: 'Mucosa Gástrica Protetora (Muco/HCO₃⁻ + IgA)',
        immunePathway: 'Bloqueio ácido (H⁺/K⁺-ATPase ou H2) -> Cicatrização epitelial & ↓ infiltrado neutrofílico',
        finalResolution: 'Elevação do pH gástrico permitindo regeneração mucosa e erradicação de H. pylori.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.MUSCULO_LISO_BRONQUICO:
      return {
        effectorCell: 'Epitélio-Músculo Brônquico Relaxado + Mucociliar',
        immunePathway: '↑ AMPc (β2) ou bloqueio M3 -> Menor broncoconstrição e menor secreção mucosa',
        finalResolution: 'Fluxo aéreo restaurado, redução da resistência de vias aéreas e melhora ventilatória.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.ADIPOCITO_MUSCULO:
      return {
        effectorCell: 'Macrófago Tecidual M2 (Adiponectina ↑)',
        immunePathway: 'PPAR-γ/β3 -> Polarização M2 no tecido adiposo + ↓ TNF-α/IL-6 metabólicos',
        finalResolution: 'Menor inflamação metabólica, melhor sensibilidade à insulina e captação via GLUT4.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.OSSO_OSTEOCLASTO:
      return {
        effectorCell: 'Osteoblasto Protetor + Eixo OPG > RANKL',
        immunePathway: 'Bloqueio de RANKL ou FPPS -> Redução da reabsorção osteoclástica inflamatória',
        finalResolution: 'Balanço positivo de remodelação óssea e prevenção de fraturas por fragilidade.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.TIREOCITO:
      return {
        effectorCell: 'Folículo Tireoidiano em Homeostase (Regulação Treg)',
        immunePathway: 'Normalização da organificação TPO ou reposição T4/T3 -> Equilíbrio do eixo TSH',
        finalResolution: 'Estado eutireoidiano estável sem hiperestimulação autoimune do folículo.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.UROTELIO_PROSTATA:
      return {
        effectorCell: 'Estroma Prostático Relaxado + Barreira Urotelial',
        immunePathway: 'Bloqueio α1A/5α-redutase -> Redução da congestão estromal e estase urinária',
        finalResolution: 'Esvaziamento vesical completo reduzindo risco de ITU e hiperplasia sintomática.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.CELULA_HIPOFISARIA:
      return {
        effectorCell: 'Eixo Hipotálamo-Hipófise + Células Foliculoestreladas',
        immunePathway: 'Estabilização D2/GnRH/V2 -> ↓ citocinas hipofisárias e feedback neuroendócrino',
        finalResolution: 'Eixo hormonal (prolactina, LH/FSH ou ADH) normalizado sem hiperplasia ou adenoma ativo.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.CELULA_PARATIREOIDE:
      return {
        effectorCell: 'Microambiente Paratireoidiano + Eixo Cálcio-Vitamina D',
        immunePathway: 'Modulação CaSR/VDR -> Supressão do PTH e redução de reabsorção osteo-inflamatória',
        finalResolution: 'Calcemia e fosfatemia estabilizadas com preservação óssea e vascular.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.CELULA_ADRENOCORTICAL:
      return {
        effectorCell: 'Eixo HPA + Macrófagos Adrenais Moduladores',
        immunePathway: 'Equilíbrio mineralocorticoide/cortisol/catecolaminas -> Modulação imune sistêmica',
        finalResolution: 'Estabilidade hemodinâmica e eletrolítica restaurando tônus neuro-imuno-endócrino.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.CELULA_ACINAR_EXOCRINA:
      return {
        effectorCell: 'Epitélio Secretor Exócrino + IgA Secretora (sIgA)',
        immunePathway: 'Hidratação ductal CFTR/AQP5 + enzimas exócrinas -> Lavagem mucosa anti-inflamatória',
        finalResolution: 'Fluxo salivar, lacrimal, sudoríparo e pancreático exócrino restaurado sem estase.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.CELULA_ESPLENICA_TIMOCITO:
      return {
        effectorCell:
          text.includes('fostamat') || text.includes('syk')
            ? 'Macrófago Esplênico Regulado (Bloqueio FcγR-SYK)'
            : 'Timócito & Linfócito T Tolerogênico (NFAT Inibido)',
        immunePathway:
          text.includes('fostamat') || text.includes('syk')
            ? 'Inibição SYK na polpa vermelha -> Interrupção da fagocitose esplênica de plaquetas'
            : 'Complexo FKBP12-Calcineurina -> Bloqueio seletivo de IL-2 e expansão alorreativa T',
        finalResolution:
          text.includes('fostamat') || text.includes('syk')
            ? 'Plaquetas preservadas na circulação sistêmica com redução de autoanticorpos patogênicos.'
            : 'Prevenção eficaz de rejeição imune com preservação da viabilidade do enxerto.',
        isPathogenOrTumorClearance: false,
      };
    case TargetCellType.CELULA_GONADAL:
      return {
        effectorCell: 'Microambiente Gonadal & Imunovigilância Hormonal',
        immunePathway: 'Bloqueio CYP19A1/CYP17A1/ERα -> Supressão de sinais proliferativos hormônio-dependentes',
        finalResolution: 'Priva clones tumorais estrogênio/androgênio-dependentes com regressão tecidual.',
        isPathogenOrTumorClearance:
          text.includes('anastroz') || text.includes('abirater') || text.includes('tamoxif'),
      };
  }
}
