# CLAUDE.md - Champions Tools

Outil fanmade (calculateur de dégâts + outils d'équipe) pour **Pokémon Champions**.
Site statique Next.js 16 (App Router, `output: export`), React 19, TypeScript, Tailwind 4.
Moteur de dégâts : `@smogon/calc`. Données : `@pkmn/dex` / `@pkmn/data` + couche Champions maison.
Déployé sur GitHub Pages : `https://fizzeydev.github.io/ChampionsTools/`. Auteur : Alexis (fizzeydev).

## Mission en cours : passage au règlement M-D (version 1.1.0)

Le règlement **M-D** de Pokémon Champions est actif depuis le **2 décembre 2026** (02:00 UTC) jusqu'au **3 mars 2027** (01:59 UTC). Il remplace M-C. Tout ce qui était légal en M-A, M-B et M-C reste légal : le roster de M-D est un **sur-ensemble**, donc on **ajoute**, on ne retire rien. Le patch d'équilibrage de la version 1.3.0 du jeu (2 décembre) s'applique à **tous** les règlements.

Objectif : le site doit refléter M-D (nouveaux Pokémon, Méga-Évolutions, objets, talents, attaques, changements d'équilibrage), avec les noms FR, les tests et le changelog à jour.

### Faits à implémenter (à vérifier avant de coder, voir "Sources")

**24 nouveaux Pokémon** (décompte officiel, Tatsugiri compte pour une seule espèce avec ses 3 formes) :
Grumpig, Flygon, Zangoose, Seviper, Kecleon, Regirock, Regice, Registeel, Latias, Latios, Porygon-Z, Heatran, Regigigas, Cryogonal, Cobalion, Terrakion, Virizion, Greninja (Battle Bond), Regieleki, Regidrago, Grafaiai, Flamigo, Dondozo, Tatsugiri (Curly, Droopy, Stretchy).
Heatran est le premier légendaire autorisé en Ranked Champions.
Greninja de base est déjà dans le roster : "Battle Bond" est une entrée **en plus** (talent Battle Bond : +1 Atq/Atq Spé/Vit au KO, une fois par combat).

**4 nouvelles Méga-Évolutions** (chaque Méga Stone arrive avec sa Méga) :

| Méga | Types | Talent | Stats PV/Atq/Déf/AtqSpé/DéfSpé/Vit | Pierre |
|---|---|---|---|---|
| Mega Latias | Dragon/Psy | Lévitation | 80/100/120/140/150/110 | Latiasite |
| Mega Latios | Dragon/Psy | Lévitation | 80/130/100/160/120/110 | Latiosite |
| Mega Heatran | Feu/Acier | Water Compaction | 91/120/106/175/141/67 | Heatranite |
| Mega Tatsugiri | Dragon/Eau | Special Order | 68/65/90/135/125/92 | Tatsugirinite |

Latias et Latios sont des Méga classiques (stats dans `@pkmn/dex`). Heatran et Tatsugiri sont des Méga Legends Z-A : stats à saisir à la main dans `megaSpecies.ts` après vérification Serebii. Les sommes de stats cohérentes : 700, 700, 700, 575.

**8 nouveaux objets tenus** : Choice Band, Choice Specs, Assault Vest, Weakness Policy, Toxic Orb, Flame Orb, Adrenaline Orb, Mirror Herb. (Avant M-D, Choice Scarf était le seul objet "Choice" et l'Assault Vest n'existait pas.)

**Nouveaux talents / talents modifiés** :
- Water Compaction (Mega Heatran) : +2 Défense quand touché par une attaque Eau. Le Flash Fire de Heatran de base ne passe pas sur la Méga.
- Special Order (Mega Tatsugiri) : +1 Atq Spé à l'entrée.
- Commander (Tatsugiri) : entre dans la bouche de Dondozo allié, qui gagne +2 Atq/Déf/AtqSpé/DéfSpé/Vit.
- Transistor (Regieleki, +30 % attaques Électrik), Dragon's Maw (Regidrago, +50 % Dragon), Costar (Flamigo, copie les boosts de l'allié), Slow Start (Regigigas, Atq et Vit divisées par 2 pendant 5 tours).
- **Toxic Boost** : puissance des attaques physiques empoisonné **+50 % -> +100 %** (x2).
- **Flash Fire** : l'effet (statut "Fire Boost") **reste après la Méga-Évolution**. Il peut aussi être transmis par Relais, mais seulement si le receveur a Flash Fire ou est une Méga.
- **Stalwart** : ignore aussi le Clone (Substitute) de la cible.

**Changements d'équilibrage (tous règlements)** :
- Rock Slide : précision 90 -> 95, chance de flinch 30 -> 20 %.
- Screech : précision 85 -> 100. Metal Sound : 85 -> 100. Steel Wing : 90 -> 100. Frost Breath : 90 -> 100.

**Attaques ajoutées à des Pokémon existants** : Psych Up (22 Pokémon, chaque Rotom compte), Play Rough (les Évolitions, "sept" selon les sources : vérifier lesquelles), Roost (Beedrill, Hydreigon), Slack Off (Emboar), Tailwind (Emolga), Wonder Room (Umbreon).

**Hors périmètre** : le système "Special Pokémon" (recrutement unique, Greninja Battle Bond) concerne le Roster Ranch du jeu, pas le calculateur. Ignorer.

### Sources et conflits

Ordre de confiance : 1) annonce officielle The Pokémon Company / site Pokémon Champions, 2) Serebii (`serebii.net/pokedex-champions/`) et le jeu lui-même, 3) agrégateurs (pokebase.app, champteams.gg, metavgc.com, gamewith.ai, pokemoneros.com).
Un agrégateur (pokefeed.app) annonce "26 Pokémon, 6 Mégas, 12 objets" : ce n'est **pas** le décompte officiel (24 / 4 / 8). Pokebase liste 30 entrées parce qu'il compte les formes (Tatsugiri x3, Mégas). Ne pas se fier à ces chiffres sans les recouper.
Chiffres de contrôle officiels de M-D : 275 Pokémon autorisés, 85 Méga-Évolutions (source : pokemoneros.com). Compare avec `CHAMPIONS_POKEDEX` après ajout et **signale l'écart à Alexis** au lieu de le corriger au hasard (les formes se comptent peut-être différemment).
Règle d'or : **ne jamais inventer** une stat, un nom FR ou une attaque. Si une donnée n'est pas confirmée par deux sources, laisse un `// TODO(verify): ...` et liste-la dans ton compte rendu final.

### Checklist de travail (dans cet ordre)

1. **Vérifier la version de `@pkmn/dex` / `@smogon/calc`** installée (`npm ls`, `npm view @pkmn/dex version`, `npm view @smogon/calc version`). Regarde si une version plus récente connaît déjà Mega Heatran/Tatsugiri, la formule Toxic Boost x2, etc. Monter une dépendance seulement si c'est nécessaire et que les tests passent ; sinon patcher côté app. Demande avant d'ajouter une nouvelle dépendance.
2. **Roster** : ajouter les espèces dans `src/lib/champions/pokedex.ts` (nouvelle section `// Reg M-D (2 déc. 2026)`). Les noms doivent correspondre exactement à `@pkmn/dex` (par ex. forme Battle Bond, `Tatsugiri-Droopy`, `Tatsugiri-Stretchy`). Le test `data.test.mts` vérifie que chaque espèce se résout.
3. **Méga-Évolutions** : `src/lib/champions/megaSpecies.ts` (`megaDefs.push({...})` ou `classicMega(...)` pour Latias/Latios). Mega Heatran et Mega Tatsugiri en définition manuelle avec le commentaire de source, comme les autres. Décide (après vérif Serebii) si les 3 formes de Tatsugiri ont chacune une Méga ou une seule. Mets à jour le commentaire d'en-tête (il mentionne M-C comme "pending").
4. **Objets** : `src/lib/champions/items.ts` : les 8 objets dans `HOLD_ITEMS` (corrige le commentaire "Notably absent") et les 4 pierres dans `NEW_MEGA_STONES`. Puis `itemCategories.ts` (catégorie de chaque objet). Vérifie le mapping pierre -> Méga via `getMegaStoneItem` (`src/lib/features/megaStoneLookup.ts`).
5. **Sprites d'objets** : les pierres inédites n'existent pas sur le CDN PokeAPI. Ajoute leurs noms kebab-case (`heatranite`, `tatsugirinite`, `latiasite`, `latiosite`) à `MISSING_ITEM_SPRITES` dans `src/lib/features/spriteOverrides.ts` si le CDN renvoie 404 (teste l'URL), et préviens Alexis qu'il faut déposer les PNG dans `public/custom-sprites/items/`. Teste aussi les sprites des nouveaux Pokémon, Tatsugiri forms inclus.
6. **Attaques** : `src/lib/champions/corrections.ts`. `EXTRA_MOVES` pour les ajouts de movepool qui manquent dans le dex (vérifie d'abord ce que le dex donne déjà, ne duplique pas). Pour les **changements de précision/flinch**, il n'existe pas encore de couche d'override des données d'attaque : crée un `MOVE_OVERRIDES` documenté dans `corrections.ts` et applique-le partout où l'app lit `accuracy` / `secondary` (cherche `accuracy` dans `src`, notamment `DatabaseView` et `PokemonSheet`). Le calcul de dégâts n'est pas affecté par la précision.
7. **Talents et calcul de dégâts** (`src/lib/calc/calcEngine.ts`, `src/lib/features/speedComparator.ts`) :
   - Toxic Boost x2 : vérifier ce que fait la version de `@smogon/calc` installée (x1.5 en amont). Si non supporté, patcher proprement et ajouter un test qui prouve le rapport ~x2 face au même calcul sans le talent.
   - Fire Boost (Flash Fire) conservé après Méga : prévoir un réglage indépendant du talent actuel (cas réel : Mega Heatran avec Water Compaction et Fire Boost actif -> attaques Feu x1.5). Voir comment `abilityOn` est géré dans `FieldBar` / `PokemonCard` avant de choisir.
   - Slow Start (Regigigas) : vérifier que Atq et Vit divisées par 2 sont bien prises en compte (dégâts **et** Speed Tiers).
   - Commander : proposer un préset de boosts "Commander" (+2 sur 5 stats) pour Dondozo dans `BoostPresets`. Vérifie la règle exacte (bonus selon la forme de Tatsugiri, restrictions) sur une source fiable avant de l'implémenter ; sinon `TODO(verify)`.
   - Special Order : +1 Atq Spé à l'entrée (préset de boost ou case "talent déclenché" existante).
   - Water Compaction, Costar, Stalwart (Clone), Adrenaline Orb, Mirror Herb, Weakness Policy : pas d'effet automatique dans le calcul (réactifs). Mets seulement à jour les descriptions (`descriptions.ts`) si l'app les affiche.
8. **Traductions FR** : `src/lib/champions/gameTranslations.ts` (espèces, attaques, talents, objets) et clés d'interface dans `src/lib/i18n/translations.ts` / `extra.ts` (format `"clé": ["EN", "FR"]`, toujours **les deux** langues). Les noms officiels viennent des CSV PokeAPI (`data/v2/csv/*_names.csv`) ou de Pokébip. Les Mégas et pierres exclusives à Champions n'ont pas de nom officiel : construis-les sur le modèle existant ("Méga-X", "Xite") et laisse-les marqués best-effort comme les autres. Tout nom FR introuvable : fallback anglais + liste dans ton compte rendu (ne pas deviner).
9. **Règlement visible** : ajouter une petite constante (id `M-D`, dates UTC début/fin) et l'afficher discrètement (Pokédex ou pied de page) avec le texte FR/EN. Optionnel, à proposer à Alexis avant d'aller plus loin : un badge "Nouveau en M-D" sur les 24 espèces dans le Pokédex et la recherche (champ `since` dans les données).
10. **metaSets** (`src/lib/champions/metaSets.ts`) : n'ajoute des sets M-D que s'ils viennent d'une source réelle (Pikalytics, champteams.gg...) avec `source` renseigné ; `spConfirmed: false` si le spread n'est pas confirmé. Sinon ne touche pas.
11. **Changelog** : nouvelle entrée `1.1.0` en tête de `src/lib/features/changelog.ts` (notes EN + FR, tags `new` / `update` comme les entrées existantes), et `package.json` + `package-lock.json` en `1.1.0`. La fenêtre "Nouveautés" s'affichera alors aux utilisateurs.
12. **Tests** (`scripts/tests/`) : ajoute des tests pour : les 24 espèces se résolvent avec types et stats ; les 4 Mégas existent et `getMegaStoneItem` renvoie la bonne pierre ; les 8 objets sont dans `ITEM_NAMES` et catégorisés ; les overrides d'attaques (Rock Slide 95 %, Screech 100 %...) ; Toxic Boost x2 ; Slow Start ; chaque nom ajouté a une traduction FR ou est dans l'allowlist. Les tests existants (40) doivent continuer à passer.
13. **Vérification finale** : `npm test`, `npm run build`, puis contrôle visuel (voir Commandes). Compte rendu en français : ce qui est fait, ce qui reste en `TODO(verify)`, les noms FR non confirmés, les sprites manquants, les écarts de décompte.

## Règles de travail (à respecter toujours)

- **Réponds en français.** Le texte de l'interface existe en EN et FR : toute chaîne ajoutée a les deux.
- **Pas de tirets cadratins** (le long tiret Unicode U+2014, typique des textes d'IA) nulle part : ni code, ni commentaires, ni textes de l'interface, ni README. Utilise un tiret normal "-". Les demi-cadratins (U+2013) des plages comme 0 à 32 sont tolérés.
- **Pas de commit ni de push** sauf si Alexis le demande. Ne touche pas à `.git`.
- **Fanmade à 100 %** : ne jamais copier d'assets officiels ; garder le bandeau "non affilié" du pied de page.
- **Pas d'IA, pas d'aide qui "joue à ta place", pas de page Meta/Usage, pas de page de règles du jeu** : décisions déjà prises, ne pas les rouvrir. Les outils servent à construire et préparer une équipe plus vite.
- **Ne rien inventer** (stats, noms, attaques). Source citée en commentaire, convention du dépôt : `// Verified: <où>`.
- **Préserver les fins de ligne.** Plusieurs fichiers sont en CRLF (README, `globals.css`, `changelog.ts`, `gameTranslations.ts`, `shareLink.ts`, `page.tsx`, `Sidebar.tsx`, `PokemonCard.tsx`, `ResultPanel.tsx`, `TeamCoverage.tsx`...). Vérifie avec `file <fichier>` avant d'éditer et garde le même style.
- Pas de nouvelle dépendance sans demander. Les fichiers temporaires (scripts de test, captures) ne vont jamais dans le dépôt : mets-les hors du projet et supprime-les.
- Style : TypeScript strict, composants fonctionnels, variables CSS du thème (`var(--color-...)`, jamais de couleurs en dur : le site a 6 thèmes dans `globals.css`), accessibilité de base (labels, `aria-*` sur les boutons-icônes).

## Commandes

```bash
npm install
npm run dev            # http://localhost:3000
npm test               # tests Node via tsx (scripts/tests/*.test.mts), 40 tests au départ
npm run test:data      # seulement l'intégrité des données
npm run build          # export statique dans out/
npm run lint           # des erreurs "setState dans un effet" existaient déjà : n'en ajoute pas
npx serve out -l 3100  # servir le build pour un contrôle visuel
```

- `basePath` = `/ChampionsTools` **uniquement** si `GITHUB_ACTIONS=true` (build CI). En local il n'y en a pas.
- Les tests importent avec le motif `(X as any).fn ? X : X.default` (compat tsx) : garde-le dans les nouveaux tests.
- Contrôle visuel : Playwright (`npm install --no-save playwright`, ne pas l'ajouter au `package.json`). Le texte des titres est mis en majuscules par le CSS (`.heading`) : utilise des regex insensibles à la casse.
- Après build : vérifier les vues Pokédex, Recherche avancée, Base de données (attaque, talent, objet), Types et coverage, Speed Tiers, Calculateur (EN et FR, bureau et mobile), sans erreur console ni débordement horizontal.

## Architecture

```
src/
  app/            page.tsx (SPA, état view/mode, liens #state= #search= #team=), layout.tsx, globals.css (thèmes)
  components/
    calculator/   PokemonCard, FieldBar, ResultPanel, ResultRow, StatRow, BoostPresets, ComboTray,
                  MoveComparator, AllVsAllMatrix, SavedPokemonModal, NotesPanel, OptimizerView
    team/         TeamCoverage, TeamRoster, TeamSlotCard
    speed/        SpeedComparator, SpeedGlobalPanels, SpeedTierRow
    encyclopedia/ PokedexView, PokemonSheet, SearchView, DatabaseView, TypeToolsView, SpeciesGrid
    ui/           IconSearchSelect, Seg, ChipPicker, TypeBadge, TypeChart, TypeChips, NameLink
    shell/        Sidebar, KeyboardShortcuts, ServiceWorkerRegister, ChangelogPage, SettingsView
  lib/
    calc/         calcEngine (Pokemon/Move/Field + calcul), gen (listes d'options), types, natures, typeChart
    share/        shareLink, showdownSet, teamShare, teamImage
    app/          nav (NavContext), settings (thèmes + sauvegarde), sprites, typeColors
    champions/    DONNÉES DU JEU : pokedex, megaSpecies, items, itemCategories, moveset, corrections,
                  data (fiche unifiée getSpeciesInfo), pokedexSearch, typeTools, statPoints,
                  gameTranslations (FR), descriptions, metaSets, baseStats
    features/     logique réutilisable : speedComparator, spreadOptimizer, combo, bestMoves, reverseCalc,
                  teamCoverage, savedPokemon, savedTeam, notes, changelog, megaStoneLookup,
                  spriteOverrides, abilityFieldSync, speciesAbilities, autofillSpecies...
    i18n/         translations.ts + extra.ts (paires [EN, FR]), LocaleContext
scripts/tests/    calc, data, i18n, speed, teamshare, typetools
public/           sprites perso, icônes, manifest PWA, sw.js, og.png
```

Points clés à connaître avant de toucher aux données :
- Le sélecteur d'espèces = `CHAMPIONS_POKEDEX` + `MEGA_SPECIES_NAMES` (`lib/calc/gen.ts`). Les objets = `CHAMPIONS_ITEM_NAMES` (pool Champions exact, pas tout le VGC).
- Les Mégas n'existent pas toutes dans `@pkmn/dex` : `megaSpecies.ts` fabrique un `champGen` (objet compatible `@smogon/calc`) qui les ajoute par-dessus la gen 9. Les pierres passent par le dex brut car taguées "Past".
- `getSpeciesInfo` (`champions/data.ts`) refuse les noms inconnus : bon garde-fou, ne pas l'assouplir.
- Stats en **Stat Points** (0-32 par stat, budget 66) : conversions `spToEv` / `evToSp` dans `statPoints.ts`.
- Pour calculer du défenseur vers l'attaquant, il faut inverser les côtés du terrain avec `swapSides()` (`calcEngine.ts`).
- L'état sauvegardé est dans le `localStorage` (clés `champcalc.*`) : ne renomme pas ces clés (les sauvegardes des utilisateurs casseraient).
- Service worker (`public/sw.js`) : si tu changes la stratégie de cache, change la constante `VERSION` pour invalider les anciens caches.

## Définition de "terminé"

`npm test` vert, `npm run build` sans erreur, aucun tiret cadratin ajouté (`grep -rnP "\x{2014}" src README.md` ne renvoie rien), FR et EN complets, changelog 1.1.0 présent, et un compte rendu clair des points non vérifiés.