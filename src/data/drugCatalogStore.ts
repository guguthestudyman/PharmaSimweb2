import { SEED_DRUGS } from './seedCatalog';
import {
  AntimicrobialSubtype,
  TherapeuticArea,
  resolveArea,
  resolveSubtype,
  type DrugEntity,
} from '../types/pharma';

const CUSTOM_DRUGS_STORAGE_KEY = 'pharmasim_custom_drugs_v1';

export function loadCustomDrugs(): DrugEntity[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_DRUGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is DrugEntity =>
        Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.name === 'string')
    );
  } catch {
    return [];
  }
}

export function saveCustomDrugs(drugs: DrugEntity[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_DRUGS_STORAGE_KEY, JSON.stringify(drugs));
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeCatalogDrugs(customDrugs: DrugEntity[]): DrugEntity[] {
  const byId = new Map<string, DrugEntity>();
  for (const seed of SEED_DRUGS) {
    byId.set(seed.id, seed);
  }
  for (const custom of customDrugs) {
    byId.set(custom.id, { ...custom, isAiGenerated: true });
  }
  return Array.from(byId.values()).sort((a, b) => {
    if (a.isFeaturedDocDrug !== b.isFeaturedDocDrug) {
      return a.isFeaturedDocDrug ? -1 : 1;
    }
    if (a.isAiGenerated !== b.isAiGenerated) {
      return a.isAiGenerated ? -1 : 1;
    }
    return a.name.localeCompare(b.name, 'pt-BR');
  });
}

export function filterCatalogDrugs(
  drugs: DrugEntity[],
  searchQuery: string,
  areaFilter: TherapeuticArea | null,
  antimicrobialFilter: AntimicrobialSubtype | null
): DrugEntity[] {
  const q = searchQuery.trim().toLowerCase();
  return drugs.filter((drug) => {
    const areaOk = areaFilter == null || resolveArea(drug) === areaFilter;
    const subOk = antimicrobialFilter == null || resolveSubtype(drug) === antimicrobialFilter;
    const queryOk =
      q.length === 0 ||
      drug.name.toLowerCase().includes(q) ||
      drug.drugClass.toLowerCase().includes(q) ||
      drug.drugBankId.toLowerCase().includes(q) ||
      drug.molecularTarget.toLowerCase().includes(q) ||
      drug.cypRole.toLowerCase().includes(q);
    return areaOk && subOk && queryOk;
  });
}
