import { FEATURED_AND_TB_DRUGS } from './seeds/featuredAndTbDrugs';
import { ANTIMICROBIAL_DRUGS } from './seeds/antimicrobialDrugs';
import { CNS_DRUGS } from './seeds/cnsDrugs';
import { ENDO_ONCO_DRUGS } from './seeds/endoOncoDrugs';
import { toxAndClinicalDrugs } from './seeds/toxAndClinicalDrugs';
import { EXPANDED_MICROBE_DRUGS } from './seeds/expandedMicrobeDrugs';
import { expandedHumanCellDrugs } from './seeds/expandedHumanCellDrugs';
import { endocrineExocrineDrugs } from './seeds/endocrineExocrineDrugs';
import type { DrugEntity } from '../types/pharma';

const RAW_SEEDS: DrugEntity[] = [
  ...FEATURED_AND_TB_DRUGS,
  ...ANTIMICROBIAL_DRUGS,
  ...CNS_DRUGS,
  ...ENDO_ONCO_DRUGS,
  ...toxAndClinicalDrugs,
  ...EXPANDED_MICROBE_DRUGS,
  ...expandedHumanCellDrugs,
  ...endocrineExocrineDrugs,
];

// Deduplicate by id (preserving first entry, matching Room primary-key behavior)
const seenIds = new Set<string>();
export const SEED_DRUGS: DrugEntity[] = RAW_SEEDS.filter((drug) => {
  if (seenIds.has(drug.id)) return false;
  seenIds.add(drug.id);
  return true;
});
