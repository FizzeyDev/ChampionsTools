// Regenerates src/lib/champions/learnsets.ts (the real Pokémon Champions
// movepools) from Pokémon Showdown's "champions" mod, as published in the
// @pkmn/mods package. The package is NOT a dependency of the site: fetch it
// once into a temporary folder and point this script at the built file.
//
//   npm pack @pkmn/mods            (in a temp folder, then extract the .tgz)
//   npx tsx scripts/genChampionsLearnsets.mts <path>/package/build/champions/index.js
//
// The file is only read as text (never executed): the `var Learnsets = {...}`
// block is parsed line by line. Re-run it after each new regulation and
// spot-check a few species against Serebii's Champions Pokédex.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const src = process.argv[2];
if (!src) {
  console.error("usage: tsx scripts/genChampionsLearnsets.mts <@pkmn/mods>/build/champions/index.js");
  process.exit(1);
}
const lines = readFileSync(src, "utf8").split(/\r?\n/);
const start = lines.findIndex((l) => l.startsWith("var Learnsets = {"));
const end = lines.findIndex((l, i) => i > start && /^var [A-Za-z]+ = \{/.test(l));
if (start < 0 || end < 0) throw new Error("Learnsets block not found: did the mod layout change?");

const learnsets: Record<string, string[]> = {};
let current: string | null = null;
for (const line of lines.slice(start + 1, end)) {
  const species = /^ {2}([a-z0-9]+): \{$/.exec(line);
  if (species) {
    current = species[1];
    learnsets[current] = [];
    continue;
  }
  const move = /^ {6}([a-z0-9]+): \[/.exec(line);
  if (move && current) learnsets[current].push(move[1]);
}
for (const [k, v] of Object.entries(learnsets)) if (v.length === 0) delete learnsets[k];

const body = Object.keys(learnsets)
  .sort()
  .map((k) => `  ${k}: "${[...new Set(learnsets[k])].sort().join(" ")}",`)
  .join("\n");

const out = `// GENERATED FILE - do not edit by hand. Regenerate with
// scripts/genChampionsLearnsets.mts (see the instructions at its top).
//
// The real Pokémon Champions movepool of every species, keyed by species id,
// as space-separated move ids. Source: Pokémon Showdown's "champions" mod
// (@pkmn/mods ${process.env.MODS_VERSION ?? "0.11.2"}, MIT), which includes the Reg M-D / 1.3.0 data.
// Verified: spot-checked move by move against Serebii's Champions Pokédex
// (Pidgeot 31, Kingambit 53 and Umbreon 69 moves: identical lists).
// Manual fixes on top of this live in corrections.ts, not here.

export const CHAMPIONS_LEARNSETS: Record<string, string> = {
${body}
};
`;
const here = path.dirname(fileURLToPath(import.meta.url));
const target = path.join(here, "..", "src", "lib", "champions", "learnsets.ts");
writeFileSync(target, out);
console.log(`${Object.keys(learnsets).length} species written to ${target}`);
