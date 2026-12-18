# GILDED THORNS ▲◆●★

A complete, original duelling card game in the browser: **44 unique cards** across
four factions told apart by colour **and** shape — Thorn ▲ (guard, thorns, bloom),
Ember ◆ (swift, pierce, burn), Tide ● (ward, surge, chill), Gilt ★ (frenzy, gild) —
a **five-rival campaign ladder**, faction-bond combos, a **telegraphed AI intent**
you can read and counter, and a **draft reward** (1 of 3 cards + heal) after every win.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Static files only, no build step, no network, no libraries. Sound is synthesised
live with WebAudio; card art is procedural SVG.

- **Mouse:** click a glowing hand card to play/cast it (targeted spells then ask for
  a glowing target), click a ready (green) unit then an enemy unit or the rival hero
  to attack, END TURN when done.
- **Keyboard:** `1–8` preview a hand card, `Enter` plays it, `Space`/`E` ends turn,
  `Esc` cancels, `H` help, `M` mute.
- **Combos:** play a unit beside a same-faction ally for +1/+1 (Faction Bond);
  three of a faction trigger FULL BLOOM (draw + heal 2).
- **Intent:** the rival's next-turn plan and its counter are always shown.
- **Campaign:** hero health carries between matches; draft a card and heal 6 after
  each win; lose once and the campaign ends. Score is counted in 🌵 thorns.

## Structure (one job per file)

| File | Job |
| --- | --- |
| `game/index.html` | table layout: rails, boards, hands, overlay |
| `game/styles/gilded-table.css` | felt table, faction colours, card states |
| `game/src/cards-data.js` | the 44 cards, 4 factions, starter deck, 5 rivals |
| `game/src/deck-and-draft.js` | seeded RNG, shuffle, draw, draft choices |
| `game/src/combat-rules.js` | turns, mana, bonds, keywords, attacks, spells |
| `game/src/ai-opponent.js` | intent telegraph + rival decision-making |
| `game/src/render-table.js` | draws hands, boards, heroes, ladder, log |
| `game/src/screens.js` | title, help, draft, Two Fates end screen |
| `game/src/animations.js` | flips, lunges, floaters, banners, win flourish |
| `game/src/audio-synth.js` | WebAudio-synthesised sound effects |
| `game/src/input-keyboard-mouse.js` | mouse + keyboard input |
| `game/src/shot-states.js` | deterministic screenshot positions |
| `game/src/main.js` | campaign/match flow, actions, self-test |
| `main.ts` | hands in `game/` + `screenshots/`, writes the dossier |
| `serve.ts` | local static server for `game/` |

Screenshots: `?shot=cover|title|combo|end&seed=7`. Self-test: `?autotest=1`
(fixed seed 7, deterministic: a greedy bot must win match 1, draft a card and
finish match 2 through the real rules/AI, with a playable 1-mana opening card
in both matches — `ok` is false otherwise; result in `#autotest-result`).

Entry title (166 characters):

> GILDED THORNS — 44 original cards, 4 shape-and-colour factions ▲◆●★, bond combos + FULL BLOOM, readable AI intent, draft rewards, 5-rival campaign ladder, synth sound
