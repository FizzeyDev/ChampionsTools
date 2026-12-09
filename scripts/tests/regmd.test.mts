/* eslint-disable @typescript-eslint/no-explicit-any -- tsx exposes CJS named exports under `default` */
// Regulation M-D (2 Dec 2026) and patch 1.3.0: roster, Megas, items, move
// changes, Champions movepools and the Champions-only damage mechanics.
import test from "node:test";
import assert from "node:assert/strict";
import * as DA from "../../src/lib/champions/data";
import * as PD from "../../src/lib/champions/pokedex";
import * as GN from "../../src/lib/calc/gen";
import * as MS from "../../src/lib/features/megaStoneLookup";
import * as IC from "../../src/lib/champions/itemCategories";
import * as MV from "../../src/lib/champions/moveset";
import * as CE from "../../src/lib/calc/calcEngine";
import * as TY from "../../src/lib/calc/types";
import * as SP from "../../src/lib/champions/statPoints";
import * as SC from "../../src/lib/features/speedComparator";
import * as SA from "../../src/lib/features/speciesAbilities";

const pick = <T,>(m: any, key: string): T => (m[key] ? m : m.default) as T;
const data = pick<typeof DA>(DA, "getSpeciesInfo");
const pokedex = pick<typeof PD>(PD, "REG_MD_SPECIES");
const gen = pick<typeof GN>(GN, "ITEM_NAMES");
const megaStone = pick<typeof MS>(MS, "getMegaStoneItem");
const cats = pick<typeof IC>(IC, "getItemCategory");
const moveset = pick<typeof MV>(MV, "getChampionsMoveset");
const calc = pick<typeof CE>(CE, "computeMoveResults");
const types = pick<typeof TY>(TY, "defaultPokemon");
const sp = pick<typeof SP>(SP, "spToEv");
const speed = pick<typeof SC>(SC, "computeRowSpeed");
const abil = pick<typeof SA>(SA, "canKeepFireBoost");

const NEW_SPECIES = [
  "Grumpig", "Flygon", "Zangoose", "Seviper", "Kecleon", "Regirock", "Regice", "Registeel",
  "Latias", "Latios", "Porygon-Z", "Heatran", "Regigigas", "Cryogonal", "Cobalion", "Terrakion",
  "Virizion", "Greninja-Bond", "Regieleki", "Regidrago", "Grafaiai", "Flamigo", "Dondozo",
  "Tatsugiri", "Tatsugiri-Droopy", "Tatsugiri-Stretchy",
];

test("M-D: the 24 new species (26 entries with forms) resolve with types and stats", () => {
  for (const n of NEW_SPECIES) {
    const info = data.getSpeciesInfo(n);
    assert.ok(info, `${n} does not resolve`);
    assert.ok(gen.SPECIES_NAMES.includes(n), `${n} not selectable`);
    assert.ok(info.bst > 0 && info.types.length > 0);
  }
  assert.deepEqual(data.getSpeciesInfo("Heatran")!.types, ["Fire", "Steel"]);
  assert.equal(data.getSpeciesInfo("Regigigas")!.baseStats.atk, 160);
  assert.ok(data.allAbilitiesOf(data.getSpeciesInfo("Greninja-Bond")!).includes("Battle Bond"));
  for (const n of NEW_SPECIES) assert.ok(pokedex.REG_MD_SPECIES.includes(n));
});

test("M-D: the 4 new Megas exist with the right stats and Mega Stone", () => {
  const expected: Record<string, { stone: string; types: string[]; ability: string; stats: number[] }> = {
    "Latias-Mega": { stone: "Latiasite", types: ["Dragon", "Psychic"], ability: "Levitate", stats: [80, 100, 120, 140, 150, 110] },
    "Latios-Mega": { stone: "Latiosite", types: ["Dragon", "Psychic"], ability: "Levitate", stats: [80, 130, 100, 160, 120, 110] },
    "Mega Heatran": { stone: "Heatranite", types: ["Fire", "Steel"], ability: "Water Compaction", stats: [91, 120, 106, 175, 141, 67] },
    "Mega Tatsugiri": { stone: "Tatsugirinite", types: ["Dragon", "Water"], ability: "Special Order", stats: [68, 65, 90, 135, 125, 92] },
  };
  for (const [name, e] of Object.entries(expected)) {
    const info = data.getSpeciesInfo(name);
    assert.ok(info?.isMega, `${name} missing`);
    assert.deepEqual(info.types, e.types, name);
    assert.deepEqual(info.abilities, [e.ability], name);
    const b = info.baseStats;
    assert.deepEqual([b.hp, b.atk, b.def, b.spa, b.spd, b.spe], e.stats, name);
    assert.equal(megaStone.getMegaStoneItem(name), e.stone, name);
  }
});

test("M-D: the 8 new items are selectable and categorized", () => {
  const items = ["Choice Band", "Choice Specs", "Assault Vest", "Weakness Policy", "Toxic Orb", "Flame Orb", "Adrenaline Orb", "Mirror Herb"];
  for (const it of items) {
    assert.ok(gen.ITEM_NAMES.includes(it), `${it} not in ITEM_NAMES`);
    assert.ok(cats.getItemCategory(it));
  }
  assert.equal(cats.getItemCategory("Choice Band"), "power");
  assert.equal(cats.getItemCategory("Assault Vest"), "stat");
  for (const stone of ["Latiasite", "Latiosite", "Heatranite", "Tatsugirinite"]) {
    assert.equal(cats.getItemCategory(stone), "mega");
  }
});

test("1.3.0: move accuracy / flinch changes are applied", () => {
  const acc = (m: string) => data.getMoveInfo(m)!.accuracy;
  assert.equal(acc("Rock Slide"), 95);
  assert.equal(acc("Screech"), 100);
  assert.equal(acc("Metal Sound"), 100);
  assert.equal(acc("Steel Wing"), 100);
  assert.equal(acc("Frost Breath"), 100);
  assert.match(data.getMoveInfo("Rock Slide")!.description, /20%/);
});

test("Champions move changes reach the damage calc", () => {
  assert.equal(data.getMoveInfo("Psyshield Bash")!.basePower, 90);
  assert.equal(data.getMoveInfo("Growth")!.type, "Grass");
  assert.equal(data.getMoveInfo("Snap Trap")!.type, "Steel");
  // Psyshield Bash 70 -> 90: the calc must see the new power.
  const atk = types.defaultPokemon("Wyrdeer", ["Psyshield Bash"]);
  const def = types.defaultPokemon("Garchomp");
  const r = calc.computeMoveResults(atk, def, types.defaultField())[0];
  assert.match(r.description, /Psyshield Bash/);
  const ref = types.defaultPokemon("Wyrdeer", ["Zen Headbutt"]); // 80 BP, same type/category
  const z = calc.computeMoveResults(ref, def, types.defaultField())[0];
  assert.ok(r.range![1] > z.range![1], "90 BP Psyshield Bash must out-damage 80 BP Zen Headbutt");
});

test("movepools are the real Champions ones", async () => {
  const umbreon = await moveset.getChampionsMoveset("Umbreon");
  for (const m of ["Wonder Room", "Play Rough", "Psych Up", "Foul Play"]) assert.ok(umbreon.has(m), `Umbreon ${m}`);
  const venusaur = await moveset.getChampionsMoveset("Venusaur");
  assert.ok(venusaur.has("Outrage") && venusaur.has("Terrain Pulse"));
  assert.ok(!venusaur.has("Growl") && !venusaur.has("Tera Blast"), "moves cut from Champions must be gone");
  assert.equal((await moveset.getChampionsMoveset("Pidgeot")).size, 31); // Serebii: 31 moves
  assert.ok((await moveset.getChampionsMoveset("Emboar")).has("Slack Off"));
  assert.ok((await moveset.getChampionsMoveset("Emolga")).has("Tailwind"));
  assert.ok((await moveset.getChampionsMoveset("Hydreigon")).has("Roost"));
  // Megas and forms use their base species' movepool.
  assert.ok((await moveset.getChampionsMoveset("Mega Heatran")).has("Magma Storm"));
  assert.ok((await moveset.getChampionsMoveset("Tatsugiri-Droopy")).size > 0);
  assert.ok((await moveset.getChampionsMoveset("Mega Floette")).has("Light of Ruin"));
  for (const n of NEW_SPECIES) assert.ok((await moveset.getChampionsMoveset(n)).size > 10, `${n} movepool`);
});

function zangoose(move: string, status: string) {
  const p = types.defaultPokemon("Zangoose", [move]);
  p.ability = "Toxic Boost";
  p.status = status;
  p.nature = "Adamant";
  p.evs.atk = sp.spToEv(32);
  return p;
}

test("Toxic Boost is x2 in Champions (not x1.5)", () => {
  const def = types.defaultPokemon("Snorlax");
  const f = types.defaultField();
  const poisoned = calc.computeMoveResults(zangoose("Close Combat", "psn"), def, f)[0];
  const healthy = calc.computeMoveResults(zangoose("Close Combat", ""), def, f)[0];
  const ratio = poisoned.range![1] / healthy.range![1];
  assert.ok(ratio > 1.95 && ratio < 2.05, `ratio ${ratio}`);
  assert.match(poisoned.description, /Toxic Boost/);
  // Facade keeps its own x2 on top: x4 overall.
  const facadePsn = calc.computeMoveResults(zangoose("Facade", "tox"), def, f)[0];
  const facade = calc.computeMoveResults(zangoose("Facade", ""), def, f)[0];
  const r2 = facadePsn.range![1] / facade.range![1];
  assert.ok(r2 > 3.9 && r2 < 4.1, `facade ratio ${r2}`);
  // Special moves are untouched.
  const special = calc.computeMoveResults(zangoose("Flamethrower", "psn"), def, f)[0];
  const specialHealthy = calc.computeMoveResults(zangoose("Flamethrower", ""), def, f)[0];
  assert.deepEqual(special.range, specialHealthy.range);
});

test("Fire Boost kept after Mega Evolution (Mega Heatran)", () => {
  assert.ok(abil.canKeepFireBoost("Mega Heatran"));
  assert.ok(!abil.canKeepFireBoost("Heatran"));
  assert.ok(!abil.canKeepFireBoost("Mega Tatsugiri"));
  const atk = types.defaultPokemon("Mega Heatran", ["Flamethrower", "Flash Cannon"]);
  atk.ability = "Water Compaction";
  const def = types.defaultPokemon("Garchomp");
  const f = types.defaultField();
  const off = calc.computeMoveResults(atk, def, f);
  const on = calc.computeMoveResults({ ...atk, fireBoost: true }, def, f);
  const ratio = on[0].range![1] / off[0].range![1];
  assert.ok(ratio > 1.45 && ratio < 1.55, `fire ratio ${ratio}`);
  assert.deepEqual(on[1].range, off[1].range, "non-Fire moves are not boosted");
});

test("Slow Start halves Regigigas' Attack and Speed", () => {
  const gigas = types.defaultPokemon("Regigigas", ["Body Slam"]);
  gigas.ability = "Slow Start";
  const def = types.defaultPokemon("Garchomp");
  const f = types.defaultField();
  const slow = calc.computeMoveResults({ ...gigas, abilityOn: true }, def, f)[0];
  const full = calc.computeMoveResults(gigas, def, f)[0];
  const ratio = slow.range![1] / full.range![1];
  assert.ok(ratio > 0.45 && ratio < 0.56, `attack ratio ${ratio}`);
  const base = speed.defaultRowConfig("Regigigas");
  const row = (on: boolean) =>
    speed.resolveRow({ ...base, abilityChoice: "Slow Start", abilityOn: on }, "opp", speed.defaultGlobal());
  const fast = speed.computeRowSpeed(row(false));
  const halved = speed.computeRowSpeed(row(true));
  assert.equal(halved, Math.floor(fast / 2));
});

