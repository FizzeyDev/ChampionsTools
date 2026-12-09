import { Dex } from "@pkmn/dex";
import { gen } from "../calc/gen";
import { champGen } from "./megaSpecies";
import { getMetaSet } from "./metaSets";
import { EXTRA_MOVES, REMOVED_MOVES } from "./corrections";
import { CHAMPIONS_LEARNSETS } from "./learnsets";

const toId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Species whose Champions learnset lives under another id. The game only
 * has Eternal Flower Floette (Mega Floette evolves from it), so the plain
 * "Floette" entry shares that movepool. */
const LEARNSET_ALIASES: Record<string, string> = {
  floette: "floetteeternal",
};

/** Finds the learnset key for a species: its own entry first (Rotom-Wash,
 * Meowstic-F... have their own movepool), then its base species (Mega forms,
 * Greninja-Bond, Tatsugiri-Droopy use their base species' moveset). */
function resolveLearnsetId(species: string): string | null {
  const own = toId(species);
  const candidates = [own];
  const s = champGen.species.get(own) as { baseSpecies?: string } | undefined;
  if (s?.baseSpecies) candidates.push(toId(s.baseSpecies));
  for (const c of candidates) {
    const key = LEARNSET_ALIASES[c] ?? c;
    if (CHAMPIONS_LEARNSETS[key]) return key;
  }
  return null;
}

const cache = new Map<string, Set<string>>();

/** Move ids -> display names. A few Champions moves are hidden ("Past") in
 * the Gen 9 dex (see RESTORED_MOVES), so fall back to the raw dex. */
function learnsetNames(key: string): Set<string> {
  const hit = cache.get(key);
  if (hit) return hit;
  const names = new Set<string>();
  for (const id of CHAMPIONS_LEARNSETS[key].split(" ")) {
    const gm = gen.moves.get(id as never) as { exists?: boolean; name: string } | undefined;
    const move = gm && gm.exists !== false ? gm : Dex.moves.get(id);
    if (move?.exists !== false && move?.name) names.add(move.name);
  }
  cache.set(key, names);
  return names;
}

/** The species' real Pokémon Champions moveset (see learnsets.ts, generated
 * from the game data and checked against Serebii). Mega forms resolve to
 * their base species' moveset.
 *
 * The manual layers still apply on top: EXTRA_MOVES / REMOVED_MOVES from
 * corrections.ts, and the moves of the species' own curated meta set
 * (metaSets.ts) so a sourced set can never be flagged as illegal. Kept async
 * so existing callers do not change. */
export async function getChampionsMoveset(species: string): Promise<Set<string>> {
  if (!species) return new Set();
  const key = resolveLearnsetId(species);
  const learned = key ? learnsetNames(key) : new Set<string>();
  const metaMoves = getMetaSet(species)?.moves.filter(Boolean) ?? [];
  // Manual corrections (corrections.ts) are keyed by base-species name.
  const baseName =
    (champGen.species.get(toId(species)) as { baseSpecies?: string } | undefined)?.baseSpecies || species;
  const extra = EXTRA_MOVES[baseName] ?? [];
  const removed = new Set(REMOVED_MOVES[baseName] ?? []);
  if (metaMoves.length === 0 && extra.length === 0 && removed.size === 0) return learned;
  const merged = new Set([...learned, ...extra, ...metaMoves]);
  // Removed moves never override a move a curated, sourced set really uses.
  for (const m of removed) if (!metaMoves.includes(m)) merged.delete(m);
  return merged;
}
