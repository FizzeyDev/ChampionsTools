import { champGen, MEGA_SPECIES_NAMES } from "../champions/megaSpecies";

/** Returns the species' real ability slots (normal 1, normal 2, hidden), in order. */
export function getSpeciesAbilities(species: string): string[] {
  if (!species) return [];
  const id = species.toLowerCase().replace(/[^a-z0-9]/g, "");
  const s = champGen.species.get(id) as { abilities?: Record<string, string> } | undefined;
  if (!s?.abilities) return [];
  return Object.values(s.abilities).filter((a): a is string => !!a);
}

/** True for a Mega whose base species can have Flash Fire (Mega Heatran,
 * Mega Chandelure, Mega Houndoom...). In Champions the "Fire Boost" from
 * Flash Fire stays after Mega Evolution, so the calculator offers a
 * separate toggle for it. Verified: 18 Nov 2026 announcement coverage and
 * Showdown's champions mod. */
export function canKeepFireBoost(species: string): boolean {
  if (!species) return false;
  const id = species.toLowerCase().replace(/[^a-z0-9]/g, "");
  const s = champGen.species.get(id) as { baseSpecies?: string; name?: string } | undefined;
  if (!s?.baseSpecies || s.baseSpecies === species) return false;
  if (!MEGA_SPECIES_NAMES.includes(species)) return false;
  return getSpeciesAbilities(s.baseSpecies).includes("Flash Fire");
}
