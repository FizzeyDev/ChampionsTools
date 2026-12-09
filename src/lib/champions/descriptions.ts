import { gen } from "../calc/gen";
import { champGen } from "./megaSpecies";

/** Official short description of a move, ability, or item, straight from
 * the game data - used as tooltips/dropdown subtitles so people don't have
 * to leave the site to check what something does. Returns "" if unknown. */
export function getMoveDescription(name: string): string {
  const m = champGen.moves.get(name) as { shortDesc?: string; desc?: string } | undefined;
  return m?.shortDesc || m?.desc || "";
}

/** Abilities whose Champions behaviour differs from the Gen 9 dex text (or
 * that the bundled dex does not know yet). Verified: Showdown's champions
 * mod texts, cross-checked with Serebii / the 18 Nov 2026 announcement. */
const ABILITY_DESCRIPTION_OVERRIDES: Record<string, string> = {
  "Toxic Boost": "While this Pokemon is poisoned, its physical attacks have 2x power.",
  Stalwart: "This Pokemon's moves ignore substitutes and cannot be redirected by any effect.",
  "Flash Fire":
    "This Pokemon's Fire attacks do 1.5x damage if hit by one Fire move; Fire immunity. The boost stays after Mega Evolution.",
  "Special Order": "On switch-in, this Pokemon's Sp. Atk is raised by 1 stage.",
  Commander: "If ally is Dondozo: this Pokemon cannot act or be hit, +2 to all Dondozo's stats.",
};

export function getAbilityDescription(name: string): string {
  if (ABILITY_DESCRIPTION_OVERRIDES[name]) return ABILITY_DESCRIPTION_OVERRIDES[name];
  const a = gen.abilities.get(name);
  return a?.shortDesc || a?.desc || "";
}

export function getItemDescription(name: string): string {
  const id = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const it = champGen.items.get(id) as { shortDesc?: string; desc?: string } | undefined;
  return it?.shortDesc || it?.desc || "";
}