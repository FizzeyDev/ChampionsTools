// Manual corrections layered on top of the bundled data.
//
// Movepools come from learnsets.ts (the real Champions movepools, generated
// from the game data). Move *data* (power, accuracy, type, effects) still
// comes from the Gen 9 dex, and Champions changed a number of moves: every
// known deviation lives in this one reviewable file.
//
// How to add one: confirm it on two sources (Serebii's Champions pages and
// the game data / Showdown's champions mod), add it here with a short
// "Verified:" comment, and run `npm run test:data`.

/** Moves a species can really use in Champions but that learnsets.ts lacks
 * (keyed by BASE species name: Mega forms use their base species' movepool).
 * Empty since the switch to the real Champions learnsets: Kingambit's Sucker
 * Punch and Aegislash's King's Shield, the two former entries, are in them. */
export const EXTRA_MOVES: Record<string, string[]> = {};

/** Moves present in learnsets.ts that Champions does NOT allow. */
export const REMOVED_MOVES: Record<string, string[]> = {};

/** Moves that are usable in Champions but flagged "Past" (hidden) in the
 * Gen 9 dex, so they would otherwise never show up in any move picker or
 * search. They are looked up in the raw, unfiltered dex instead.
 * Verified: these are exactly the moves the champions mod re-enables
 * (isNonstandard: null), and each is in at least one Champions learnset. */
export const RESTORED_MOVES: string[] = [
  "Burn Up",
  "Corrosive Gas",
  "Electrify",
  "King's Shield",
  "Light of Ruin",
  "Meteor Assault",
  "Octolock",
  "Snap Trap",
  "Storm Throw",
  "Trick-or-Treat",
];

type MoveFlags = Record<string, 1 | 0>;
type Secondary = { chance?: number; volatileStatus?: string; boosts?: Record<string, number>; status?: string };

/** The fields of a move that Champions changed. `secondary` replaces the
 * whole secondary effect (null = none); `flags` are merged into the dex flags. */
export interface MoveOverride {
  basePower?: number;
  accuracy?: number | true;
  type?: string;
  secondary?: Secondary | null;
  self?: { boosts: Record<string, number> };
  flags?: MoveFlags;
  /** English short description of the Champions behaviour, when it differs. */
  shortDesc?: string;
}

/** Champions move changes versus Scarlet/Violet.
 * Verified: every entry is on Serebii's "Updated Attacks" page
 * (serebii.net/pokemonchampions/updatedattacks.shtml) or its 1.3.0 patch
 * notes, AND in Showdown's champions mod (@pkmn/mods 0.11.2). PP changes are
 * left out on purpose (the site does not show PP and Serebii does not list
 * them all). Accuracy does not change damage; it only matters for display
 * and move suggestions. */
export const MOVE_OVERRIDES: Record<string, MoveOverride> = {
  // --- Patch 1.3.0 (2 Dec 2026, applies to every regulation) ---
  "Rock Slide": {
    accuracy: 95,
    secondary: { chance: 20, volatileStatus: "flinch" },
    shortDesc: "20% chance to make the foe(s) flinch.",
  },
  Screech: { accuracy: 100 },
  "Metal Sound": { accuracy: 100 },
  "Steel Wing": { accuracy: 100 },
  "Frost Breath": { accuracy: 100 },

  // --- Champions changes since launch ---
  Growth: { type: "Grass" },
  Crabhammer: { accuracy: 95 },
  Slash: { basePower: 80 },
  "Bone Rush": { basePower: 30 },
  "Iron Head": {
    secondary: { chance: 20, volatileStatus: "flinch" },
    shortDesc: "20% chance to make the target flinch.",
  },
  "Night Daze": { basePower: 90 },
  Moonblast: {
    secondary: { chance: 10, boosts: { spa: -1 } },
    shortDesc: "10% chance to lower the target's Sp. Atk by 1.",
  },
  "First Impression": { basePower: 100 },
  "Spirit Shackle": { basePower: 90 },
  "Fire Lash": { basePower: 90 },
  "Trop Kick": { basePower: 85 },
  "Beak Blast": { basePower: 120 },
  "Snipe Shot": { basePower: 85 },
  "Snap Trap": { type: "Steel" },
  "Apple Acid": { basePower: 90 },
  "Grav Apple": { basePower: 90 },
  "Meteor Assault": { basePower: 170 },
  "Dire Claw": {
    secondary: { chance: 30 },
    flags: { slicing: 1 },
    shortDesc: "30% chance to sleep, poison, or paralyze target.",
  },
  "Psyshield Bash": { basePower: 90 },
  "Mountain Gale": { basePower: 120 },
  "Infernal Parade": { basePower: 65 },
  "Make It Rain": {
    accuracy: 95,
    self: { boosts: { spa: -2 } },
    shortDesc: "Lowers the user's Sp. Atk by 2. Hits foe(s).",
  },
  "Syrup Bomb": { accuracy: 90 },
  // Flag changes (they matter for Sharpness, Iron Fist and Punk Rock).
  "Crush Claw": { flags: { slicing: 1 } },
  "Shadow Claw": { flags: { slicing: 1 } },
  "Dragon Claw": { flags: { slicing: 1 } },
  "Double Shock": { flags: { punch: 1 } },
  "Dragon Cheer": { flags: { sound: 1 } },
  "Toxic Thread": { shortDesc: "Lowers the target's Speed by 2 and poisons it." },
};

const OVERRIDE_BY_ID = new Map(
  Object.entries(MOVE_OVERRIDES).map(([name, o]) => [name.toLowerCase().replace(/[^a-z0-9]/g, ""), o])
);

/** Returns the Champions version of a dex move object (a copy when an
 * override applies, the same object otherwise). Used by the damage calc
 * (champGen.moves) and by every screen that shows move data. */
export function applyMoveOverrides<T extends object>(move: T): T;
export function applyMoveOverrides<T extends object>(move: T | undefined): T | undefined;
export function applyMoveOverrides<T extends object>(move: T | undefined): T | undefined {
  if (!move) return move;
  const m = move as T & { id?: string; name?: string; flags?: MoveFlags; secondary?: unknown };
  const o = OVERRIDE_BY_ID.get(m.id ?? (m.name ?? "").toLowerCase().replace(/[^a-z0-9]/g, ""));
  if (!o) return move;
  const copy = Object.assign(Object.create(Object.getPrototypeOf(m)), m) as Record<string, unknown>;
  if (o.basePower !== undefined) copy.basePower = o.basePower;
  if (o.accuracy !== undefined) copy.accuracy = o.accuracy;
  if (o.type !== undefined) copy.type = o.type;
  if (o.self !== undefined) copy.self = o.self;
  if (o.flags) copy.flags = { ...(m.flags ?? {}), ...o.flags };
  if (o.secondary !== undefined) {
    // Keep the original effect fields (e.g. Dire Claw's random status) and
    // only replace what the override names.
    const base = (m.secondary ?? {}) as Secondary;
    const next = o.secondary === null ? null : { ...base, ...o.secondary };
    copy.secondary = next;
    copy.secondaries = next ? [next] : null;
  }
  if (o.shortDesc) copy.shortDesc = o.shortDesc;
  return copy as T;
}
