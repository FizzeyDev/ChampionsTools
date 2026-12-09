import { calculate, Pokemon, Move, Field } from "@smogon/calc";
import { getModifiedStat, getFinalSpeed } from "@smogon/calc/dist/mechanics/util";
import { champGen } from "../champions/megaSpecies";
import type { FieldState, PokemonState } from "./types";

export interface MoveResult {
  move: string;
  description: string;
  range: [number, number] | null;
  percent: [number, number] | null;
  koText: string;
  rolls: number[] | null;
  multihit: boolean;
  hitBreakdown: [number, number][] | null;
  error?: string;
}

export function buildPokemon(state: PokemonState) {
  return new Pokemon(champGen, state.species, {
    level: state.level,
    item: state.item || undefined,
    ability: state.ability || undefined,
    nature: state.nature,
    teraType: state.useTera && state.teraType ? (state.teraType as never) : undefined,
    status: (state.status || "") as never,
    abilityOn: state.abilityOn,
    alliesFainted: state.alliesFainted || undefined,
    evs: state.evs,
    ivs: state.ivs,
    boosts: state.boosts,
  });
}

/** The same battlefield seen from the other Pokémon's point of view: swaps
 * the two sides so that "attacker side" always means the side of whoever is
 * attacking. Needed for every defender -> attacker calculation, otherwise a
 * Reflect or Helping Hand ticked under one card would land on the wrong
 * Pokémon. */
export function swapSides(field: FieldState): FieldState {
  return { ...field, attackerSide: field.defenderSide, defenderSide: field.attackerSide };
}

export function buildField(field: FieldState) {
  return new Field({
    gameType: field.gameType,
    weather: (field.weather || undefined) as never,
    terrain: (field.terrain || undefined) as never,
    isGravity: field.isGravity,
    isMagicRoom: field.isMagicRoom,
    isWonderRoom: field.isWonderRoom,
    isBeadsOfRuin: field.isBeadsOfRuin,
    isSwordOfRuin: field.isSwordOfRuin,
    isTabletsOfRuin: field.isTabletsOfRuin,
    isVesselOfRuin: field.isVesselOfRuin,
    attackerSide: field.attackerSide,
    defenderSide: field.defenderSide,
  });
}

/** Actual in-battle stats (base + EV/IV/nature/level applied, AND stage
 * boosts/drops - @smogon/calc's own `.stats` getter is the *raw*,
 * pre-stage number; the stage multiplier only gets applied ad-hoc deep
 * inside the damage calc itself, which is no good for just showing "what's
 * this Pokémon's stat right now" on the card).
 *
 * Speed is special-cased: stage boosts alone don't capture item/ability/
 * weather/Tailwind/paralysis modifiers (Choice Scarf, Swift Swim, etc.),
 * so whenever field context is available we run the same `getFinalSpeed`
 * the real damage calc uses internally, instead of just stage-modifying
 * the raw stat. Without field context (e.g. a roster card with no battle
 * side to reference) we fall back to the stage-only number. */
export function computeStats(
  state: PokemonState,
  field?: FieldState,
  sideKey: "attackerSide" | "defenderSide" = "attackerSide"
) {
  const pokemon = buildPokemon(state);
  const stats = { ...pokemon.stats };
  for (const key of ["hp", "atk", "def", "spa", "spd", "spe"] as const) {
    const boost = state.boosts[key] ?? 0;
    if (key === "spe" && field) {
      const f = buildField(field);
      stats.spe = getFinalSpeed(champGen, pokemon, f, f[sideKey]);
    } else if (boost !== 0) {
      stats[key] = getModifiedStat(pokemon.rawStats[key], boost);
    }
  }
  return stats;
}

interface AttackerPatch {
  attacker?: PokemonState;
  field?: FieldState;
  basePower?: number;
  /** Ability name to show in the calc description. */
  abilityLabel?: string;
}

/** Champions mechanics that @smogon/calc (gen 9 rules) does not know,
 * applied per move by adjusting the calc's inputs.
 *
 * - Toxic Boost is x2 in Champions (x1.5 in SV). Verified: Showdown's
 *   champions mod (chainModify(2)) and Pokebase's 1.3.0 notes. A base-power
 *   modifier of x2 chained with the others is exactly the same as doubling
 *   the move's base power, so the calc runs with the move's power doubled and
 *   without the poison status (which only matters for Toxic Boost and Facade,
 *   whose own x2 is folded into the power too).
 * - Flash Fire's Fire Boost stays after Mega Evolution. Verified: the
 *   18 Nov 2026 announcement coverage and Showdown's champions mod. The calc
 *   only applies the boost through the Flash Fire ability, so for a Fire move
 *   the attacker runs as Flash Fire (triggered). Infiltrator's screen bypass
 *   (Mega Chandelure) is kept by turning off the defender's screens. */
export function championsAttackerPatch(
  attacker: PokemonState,
  field: FieldState,
  move: Move
): AttackerPatch {
  if (
    attacker.ability === "Toxic Boost" &&
    (attacker.status === "psn" || attacker.status === "tox") &&
    move.category === "Physical" &&
    move.bp > 0
  ) {
    const facade = move.named("Facade") ? 2 : 1;
    return {
      attacker: { ...attacker, status: "" },
      basePower: move.bp * 2 * facade,
      abilityLabel: "Toxic Boost",
    };
  }
  if (attacker.fireBoost && move.hasType("Fire") && move.category !== "Status") {
    if (attacker.ability === "Flash Fire") return { attacker: { ...attacker, abilityOn: true } };
    const patch: AttackerPatch = {
      attacker: { ...attacker, ability: "Flash Fire", abilityOn: true },
      abilityLabel: "Flash Fire",
    };
    if (attacker.ability === "Infiltrator") {
      patch.field = {
        ...field,
        defenderSide: { ...field.defenderSide, isReflect: false, isLightScreen: false, isAuroraVeil: false },
      };
    }
    return patch;
  }
  return {};
}

export function computeMoveResults(
  attacker: PokemonState,
  defender: PokemonState,
  field: FieldState,
  moveList?: string[]
): MoveResult[] {
  const results: MoveResult[] = [];
  const atk = buildPokemon(attacker);
  const def = buildPokemon(defender);
  const f = buildField(field);
  const maxHP = def.maxHP();
  const moves = moveList ?? attacker.moves;

  const targetOverride =
    field.spreadOverride === "spread"
      ? "allAdjacentFoes"
      : field.spreadOverride === "single"
        ? "normal"
        : undefined;

  for (let i = 0; i < moves.length; i++) {
    const moveName = moves[i];
    if (!moveName) continue;
    try {
      const baseOverrides: Record<string, unknown> = targetOverride ? { target: targetOverride } : {};
      let move = new Move(champGen, moveName, {
        isCrit: !!attacker.critMoves[i],
        overrides: Object.keys(baseOverrides).length ? (baseOverrides as never) : undefined,
      });
      const patch = championsAttackerPatch(attacker, field, move);
      if (patch.basePower !== undefined) {
        move = new Move(champGen, moveName, {
          isCrit: !!attacker.critMoves[i],
          overrides: { ...baseOverrides, basePower: patch.basePower } as never,
        });
      }
      const result = calculate(
        champGen,
        patch.attacker ? buildPokemon(patch.attacker) : atk.clone(),
        def.clone(),
        move,
        patch.field ? buildField(patch.field) : f.clone()
      );
      if (patch.abilityLabel) result.rawDesc.attackerAbility = patch.abilityLabel;
      const range = result.range();
      const percent: [number, number] = [
        Math.round((range[0] / maxHP) * 1000) / 10,
        Math.round((range[1] / maxHP) * 1000) / 10,
      ];
      const flatRolls =
        Array.isArray(result.damage) && typeof result.damage[0] === "number"
          ? (result.damage as number[])
          : null;
      const isNestedHits =
        !flatRolls && Array.isArray(result.damage) && Array.isArray(result.damage[0]);
      const hitBreakdown: [number, number][] | null = isNestedHits
        ? (result.damage as number[][]).map((hit) => [Math.min(...hit), Math.max(...hit)])
        : null;
      results.push({
        move: moveName,
        description: result.desc(),
        range,
        percent,
        koText: result.kochance().text,
        rolls: flatRolls,
        multihit: isNestedHits,
        hitBreakdown,
      });
    } catch (err) {
      results.push({
        move: moveName,
        description: "",
        range: null,
        percent: null,
        koText: "",
        rolls: null,
        multihit: false,
        hitBreakdown: null,
        error: err instanceof Error ? err.message : "Calcul impossible",
      });
    }
  }

  return results;
}