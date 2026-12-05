import { TherapeuticArea, resolveArea, type DrugEntity } from '../../types/pharma';

export enum BacteriaSubtype {
  GRAM_POSITIVA = 'GRAM_POSITIVA',
  GRAM_NEGATIVA = 'GRAM_NEGATIVA',
  MICOBACTERIA = 'MICOBACTERIA',
  HELICOBACTER_PYLORI = 'HELICOBACTER_PYLORI',
  CLOSTRIDIOIDES_DIFFICILE = 'CLOSTRIDIOIDES_DIFFICILE',
  TREPONEMA_PALLIDUM = 'TREPONEMA_PALLIDUM',
  PSEUDOMONAS_AERUGINOSA = 'PSEUDOMONAS_AERUGINOSA',
  MYCOPLASMA_ATIPICA = 'MYCOPLASMA_ATIPICA',
}

export const BACTERIA_SUBTYPE_META: Record<BacteriaSubtype, { displayName: string; shortDesc: string }> = {
  [BacteriaSubtype.GRAM_POSITIVA]: {
    displayName: 'Gram-Positiva',
    shortDesc: 'Peptidoglicano espesso sem membrana externa (MRSA/Streptococcus)',
  },
  [BacteriaSubtype.GRAM_NEGATIVA]: {
    displayName: 'Gram-Negativa',
    shortDesc: 'Membrana externa (LPS) + porinas OmpF + periplasma',
  },
  [BacteriaSubtype.MICOBACTERIA]: {
    displayName: 'Mycobacterium tuberculosis',
    shortDesc: 'Bacilo Álcool-Ácido Resistente (BAAR): ácidos micólicos, Cord Factor, Ddn/F420 & ATP Sintase',
  },
  [BacteriaSubtype.HELICOBACTER_PYLORI]: {
    displayName: 'Helicobacter pylori',
    shortDesc: 'Bacilo espiralado flagelado + Urease (escudo NH₃)',
  },
  [BacteriaSubtype.CLOSTRIDIOIDES_DIFFICILE]: {
    displayName: 'Clostridioides difficile',
    shortDesc: 'Anaeróbio formador de endósporos + toxinas TcdA/B',
  },
  [BacteriaSubtype.TREPONEMA_PALLIDUM]: {
    displayName: 'Treponema pallidum',
    shortDesc: 'Espiroqueta helicoidal com endoflagelos periplasmáticos',
  },
  [BacteriaSubtype.PSEUDOMONAS_AERUGINOSA]: {
    displayName: 'Pseudomonas aeruginosa',
    shortDesc: 'Biofilme alginato + porina OprD + bomba MexAB',
  },
  [BacteriaSubtype.MYCOPLASMA_ATIPICA]: {
    displayName: 'Atípica (Mycoplasma)',
    shortDesc: 'Sem parede de peptidoglicano (intrínseca anti-β-lactâmicos)',
  },
};

export enum ProtozoaSubtype {
  GIARDIA_LAMBLIA = 'GIARDIA_LAMBLIA',
  PLASMODIUM_FALCIPARUM = 'PLASMODIUM_FALCIPARUM',
  LEISHMANIA_TRYPANOSOMA = 'LEISHMANIA_TRYPANOSOMA',
  TOXOPLASMA_GONDII = 'TOXOPLASMA_GONDII',
}

export const PROTOZOA_SUBTYPE_META: Record<ProtozoaSubtype, { displayName: string; shortDesc: string }> = {
  [ProtozoaSubtype.GIARDIA_LAMBLIA]: {
    displayName: 'Giardia lamblia',
    shortDesc: 'Trofozoíto binucleado com 8 flagelos, disco ventral & PFOR',
  },
  [ProtozoaSubtype.PLASMODIUM_FALCIPARUM]: {
    displayName: 'Plasmodium falciparum',
    shortDesc: 'Vacúolo digestivo ácido com cristal de hemozoína & Fe²⁺',
  },
  [ProtozoaSubtype.LEISHMANIA_TRYPANOSOMA]: {
    displayName: 'Trypanosoma / Leishmania',
    shortDesc: 'Cinetoplasto (kDNA), membrana ondulante & NTR-I',
  },
  [ProtozoaSubtype.TOXOPLASMA_GONDII]: {
    displayName: 'Toxoplasma gondii',
    shortDesc: 'Taquizoíto falciforme com conoide apical & DHFR',
  },
};

export enum FungusSubtype {
  LEVEDURA = 'LEVEDURA',
  FILAMENTOSO = 'FILAMENTOSO',
  DIMORFICO_DERMATOFITO = 'DIMORFICO_DERMATOFITO',
}

export const FUNGUS_SUBTYPE_META: Record<FungusSubtype, { displayName: string; shortDesc: string }> = {
  [FungusSubtype.LEVEDURA]: {
    displayName: 'Levedura (Candida)',
    shortDesc: 'Célula ovóide gemulante com parede 1,3-β-glucana',
  },
  [FungusSubtype.FILAMENTOSO]: {
    displayName: 'Filamentoso (Aspergillus)',
    shortDesc: 'Hifa septada ramificada com Spitzenkörper apical',
  },
  [FungusSubtype.DIMORFICO_DERMATOFITO]: {
    displayName: 'Dermatófito (Trichophyton)',
    shortDesc: 'Hifa queratinofílica + via Esqualeno Epoxidase',
  },
};

export enum VirusSubtype {
  HERPESVIRUS = 'HERPESVIRUS',
  INFLUENZA_CORONAVIRUS = 'INFLUENZA_CORONAVIRUS',
  RETROVIRUS_HIV = 'RETROVIRUS_HIV',
  HEPATITE_HCV = 'HEPATITE_HCV',
}

export const VIRUS_SUBTYPE_META: Record<VirusSubtype, { displayName: string; shortDesc: string }> = {
  [VirusSubtype.HERPESVIRUS]: {
    displayName: 'Herpesvírus (HSV/VZV)',
    shortDesc: 'Envelope + capsídeo icosaédrico + Timidina Quinase viral',
  },
  [VirusSubtype.INFLUENZA_CORONAVIRUS]: {
    displayName: 'Influenza / SARS-CoV-2',
    shortDesc: 'RNA viral + espículas NA/Spike & Protease Mpro',
  },
  [VirusSubtype.RETROVIRUS_HIV]: {
    displayName: 'Retrovírus (HIV)',
    shortDesc: 'Envelope gp120 + capsídeo cônico + Integrase 2x Mg²⁺',
  },
  [VirusSubtype.HEPATITE_HCV]: {
    displayName: 'Hepatite C (HCV)',
    shortDesc: 'Flavivírus hepatotrópico + RNA Polimerase NS5B',
  },
};

export enum HelminthSubtype {
  NEMATODEO = 'NEMATODEO',
  PLATELMINTO = 'PLATELMINTO',
}

export const HELMINTH_SUBTYPE_META: Record<HelminthSubtype, { displayName: string; shortDesc: string }> = {
  [HelminthSubtype.NEMATODEO]: {
    displayName: 'Nematódeo (Ascaris/Strongyloides)',
    shortDesc: 'Corpo cilíndrico anelado + β-tubulina & canais GluCl',
  },
  [HelminthSubtype.PLATELMINTO]: {
    displayName: 'Platelminto (Schistosoma/Taenia)',
    shortDesc: 'Corpo achatado com ventosas & canais Ca²⁺ tegumentares',
  },
};

export function resolveBacteriaSubtype(drug: DrugEntity | null | undefined): BacteriaSubtype {
  if (!drug) return BacteriaSubtype.MICOBACTERIA;
  const primaryText = `${drug.id} ${drug.name} ${drug.drugClass} ${drug.molecularTarget}`.toLowerCase();
  const fullText = `${primaryText} ${drug.clinicalIndications}`.toLowerCase();
  if (
    primaryText.includes('pylori') ||
    primaryText.includes('urease') ||
    primaryText.includes('bismuto') ||
    primaryText.includes('helicobacter')
  ) {
    return BacteriaSubtype.HELICOBACTER_PYLORI;
  }
  if (
    primaryText.includes('difficile') ||
    primaryText.includes('fidaxomicin') ||
    primaryText.includes('d-ala-d-ala')
  ) {
    return BacteriaSubtype.CLOSTRIDIOIDES_DIFFICILE;
  }
  if (
    primaryText.includes('treponema') ||
    primaryText.includes('sífilis') ||
    primaryText.includes('espiroqueta') ||
    primaryText.includes('penicilina_g')
  ) {
    return BacteriaSubtype.TREPONEMA_PALLIDUM;
  }
  if (
    primaryText.includes('pseudomonas') ||
    primaryText.includes('piperacilina') ||
    primaryText.includes('oprd') ||
    primaryText.includes('biofilme')
  ) {
    return BacteriaSubtype.PSEUDOMONAS_AERUGINOSA;
  }
  if (
    resolveArea(drug) === TherapeuticArea.TUBERCULOSE ||
    fullText.includes('tuberculosis') ||
    fullText.includes('micobacter') ||
    fullText.includes('micólico') ||
    fullText.includes('ddn') ||
    fullText.includes('katg') ||
    fullText.includes('pretomanid') ||
    fullText.includes('bedaquil') ||
    fullText.includes('delamanid') ||
    fullText.includes('isoniazid') ||
    fullText.includes('rifamp') ||
    fullText.includes('etambutol') ||
    fullText.includes('pirazinamida')
  ) {
    return BacteriaSubtype.MICOBACTERIA;
  }
  if (
    fullText.includes('mycoplasma') ||
    fullText.includes('atípica') ||
    primaryText.includes('azitromicina') ||
    primaryText.includes('doxiciclina')
  ) {
    return BacteriaSubtype.MYCOPLASMA_ATIPICA;
  }
  if (
    fullText.includes('gram-neg') ||
    fullText.includes('porina') ||
    fullText.includes('carbapen') ||
    fullText.includes('cefalosporina') ||
    fullText.includes('fluoroquinolona') ||
    fullText.includes('meropenem') ||
    fullText.includes('ciprofloxacino') ||
    fullText.includes('ceftriaxona')
  ) {
    return BacteriaSubtype.GRAM_NEGATIVA;
  }
  return BacteriaSubtype.GRAM_POSITIVA;
}

export function resolveProtozoaSubtype(drug: DrugEntity | null | undefined): ProtozoaSubtype {
  if (!drug) return ProtozoaSubtype.GIARDIA_LAMBLIA;
  const text = `${drug.id} ${drug.name} ${drug.molecularTarget} ${drug.clinicalIndications}`.toLowerCase();
  if (
    text.includes('giardia') ||
    text.includes('pfor') ||
    text.includes('metronidazol') ||
    text.includes('nitazoxanida')
  ) {
    return ProtozoaSubtype.GIARDIA_LAMBLIA;
  }
  if (
    text.includes('trypanosoma') ||
    text.includes('chagas') ||
    text.includes('leishmania') ||
    text.includes('cinetoplasto')
  ) {
    return ProtozoaSubtype.LEISHMANIA_TRYPANOSOMA;
  }
  if (text.includes('toxoplasm') || text.includes('pirimetamina')) {
    return ProtozoaSubtype.TOXOPLASMA_GONDII;
  }
  return ProtozoaSubtype.PLASMODIUM_FALCIPARUM;
}

export function resolveFungusSubtype(drug: DrugEntity | null | undefined): FungusSubtype {
  if (!drug) return FungusSubtype.LEVEDURA;
  const text = `${drug.id} ${drug.name} ${drug.drugClass} ${drug.molecularTarget} ${drug.clinicalIndications}`.toLowerCase();
  if (
    text.includes('terbinafina') ||
    text.includes('esqualeno') ||
    text.includes('trichophyton') ||
    text.includes('onicomicose')
  ) {
    return FungusSubtype.DIMORFICO_DERMATOFITO;
  }
  if (
    text.includes('aspergil') ||
    text.includes('mucor') ||
    text.includes('cetoconazol') ||
    text.includes('voriconazol') ||
    text.includes('itraconazol')
  ) {
    return FungusSubtype.FILAMENTOSO;
  }
  return FungusSubtype.LEVEDURA;
}

export function resolveVirusSubtype(drug: DrugEntity | null | undefined): VirusSubtype {
  if (!drug) return VirusSubtype.INFLUENZA_CORONAVIRUS;
  const text = `${drug.id} ${drug.name} ${drug.molecularTarget} ${drug.clinicalIndications}`.toLowerCase();
  if (text.includes('sofosbuvir') || text.includes('ns5b') || text.includes('hepatite')) {
    return VirusSubtype.HEPATITE_HCV;
  }
  if (text.includes('dolutegravir') || text.includes('integrase') || text.includes('hiv')) {
    return VirusSubtype.RETROVIRUS_HIV;
  }
  if (
    text.includes('oseltamivir') ||
    text.includes('nirmatrelvir') ||
    text.includes('mpro') ||
    text.includes('influenza') ||
    text.includes('covid')
  ) {
    return VirusSubtype.INFLUENZA_CORONAVIRUS;
  }
  return VirusSubtype.HERPESVIRUS;
}

export function resolveHelminthSubtype(drug: DrugEntity | null | undefined): HelminthSubtype {
  if (!drug) return HelminthSubtype.NEMATODEO;
  const text = `${drug.id} ${drug.name} ${drug.molecularTarget} ${drug.clinicalIndications}`.toLowerCase();
  if (
    text.includes('praziquantel') ||
    text.includes('schistosoma') ||
    text.includes('taenia') ||
    text.includes('platelminto')
  ) {
    return HelminthSubtype.PLATELMINTO;
  }
  return HelminthSubtype.NEMATODEO;
}
