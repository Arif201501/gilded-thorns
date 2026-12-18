// cards-data.js — the 44 original cards of GILDED THORNS, four factions told apart by
// colour AND shape: Thorn ▲ green (guard, thorns, bloom), Ember ◆ orange (swift, pierce,
// burn), Tide ● blue (ward, surge, chill), Gilt ★ gold (frenzy, gild, big bodies).
// Every card: cost, attack/health (units) or a spell effect, one keyword, short rules text.

export const FACTIONS = {
  thorn: { name: 'Thorn', shape: '▲', color: '#46c46a', dark: '#14532d', glow: 'rgba(70,196,106,.55)' },
  ember: { name: 'Ember', shape: '◆', color: '#ff7a3c', dark: '#5c2108', glow: 'rgba(255,122,60,.55)' },
  tide:  { name: 'Tide',  shape: '●', color: '#3fa9e0', dark: '#0d3550', glow: 'rgba(63,169,224,.55)' },
  gilt:  { name: 'Gilt',  shape: '★', color: '#f2c14e', dark: '#57400a', glow: 'rgba(242,193,78,.6)' },
};

export const KEYWORDS = {
  guard:  'GUARD — enemies must attack this first',
  swift:  'SWIFT — can attack the turn it is played',
  pierce: 'PIERCE — excess damage hits the hero',
  thorns: 'THORNS — attackers take 1 damage',
  ward:   'WARD — ignores the first damage it takes',
  bloom:  'BLOOM — heal your hero 2 when played',
  surge:  'SURGE — draw a card when played',
  chill:  'CHILL — freeze the strongest enemy when played',
  frenzy: 'FRENZY — +2 attack when it survives damage',
  gild:   'GILD — gain 1 mana and 5 thorns when played',
  none:   '',
};

// [id, name, faction, cost, attack, health, keyword, rules text]  (units)
const UNITS = [
  // Thorn ▲ — walls, roots and slow healing pressure
  ['thorn-sprout',   'Sprout Squire',    'thorn', 1, 1, 3, 'guard',  'A seed that refuses to move.'],
  ['thorn-hedge',    'Hedge Pup',        'thorn', 2, 2, 3, 'thorns', 'Pet it and regret it.'],
  ['thorn-medic',    'Petal Medic',      'thorn', 2, 1, 4, 'bloom',  'Pollen, patience, poultice.'],
  ['thorn-briar',    'Briar Knight',     'thorn', 3, 3, 5, 'guard',  'Her shield is a hedge maze.'],
  ['thorn-stag',     'Mossback Stag',    'thorn', 4, 4, 6, 'bloom',  'Where it kneels, gardens wake.'],
  ['thorn-widow',    'Widow of Vines',   'thorn', 4, 5, 4, 'thorns', 'Every embrace leaves a scar.'],
  ['thorn-ancient',  'Old Root Ancient', 'thorn', 6, 5, 10,'guard',  'It was old when the hill was young.'],
  ['thorn-queen',    'Queen of Thorns',  'thorn', 7, 7, 8, 'thorns', 'Bow, or bleed politely.'],
  // Ember ◆ — fast, fragile, straight at the hero
  ['ember-imp',      'Cinder Imp',       'ember', 1, 2, 1, 'swift',  'Already behind you.'],
  ['ember-fox',      'Spark Fox',        'ember', 2, 3, 2, 'swift',  'Nine tails, all on fire.'],
  ['ember-duelist',  'Ash Duelist',      'ember', 3, 4, 3, 'pierce', 'One cut is a sentence.'],
  ['ember-hound',    'Magma Hound',      'ember', 3, 3, 4, 'thorns', 'Its bark melts boots.'],
  ['ember-witch',    'Kiln Witch',       'ember', 4, 5, 4, 'pierce', 'She fires pots and people.'],
  ['ember-rider',    'Comet Rider',      'ember', 5, 6, 4, 'swift',  'Arrives before the warning bell.'],
  ['ember-golem',    'Furnace Golem',    'ember', 6, 7, 7, 'pierce', 'The forge learned to walk.'],
  ['ember-dragon',   'Veskar, First Flame','ember',8, 9, 8, 'swift',  'The mountain still apologises.'],
  // Tide ● — wards, card draw and freezing control
  ['tide-minnow',    'Glass Minnow',     'tide',  1, 1, 2, 'surge',  'It knows where the current hides.'],
  ['tide-turtle',    'Reef Turtle',      'tide',  2, 1, 5, 'ward',   'A harbour that swims.'],
  ['tide-siren',     'Mist Siren',       'tide',  3, 3, 4, 'chill',  'Her song is winter arriving early.'],
  ['tide-oracle',    'Pearl Oracle',     'tide',  3, 2, 4, 'surge',  'She reads tomorrow in foam.'],
  ['tide-serpent',   'Undertow Serpent', 'tide',  4, 4, 5, 'chill',  'The river pulls both ways.'],
  ['tide-warden',    'Lantern Warden',   'tide',  5, 4, 7, 'ward',   'His light keeps the deep polite.'],
  ['tide-whale',     'Cathedral Whale',  'tide',  7, 6, 10,'ward',   'Bells ring somewhere inside it.'],
  ['tide-sovereign','Sovereign of Tides','tide', 8, 8, 9, 'surge',  'The sea kneels in waves.'],
  // Gilt ★ — expensive, golden, snowballs when hurt
  ['gilt-page',      'Coin Page',        'gilt',  1, 2, 2, 'gild',   'Tips are mandatory.'],
  ['gilt-jester',    'Brass Jester',     'gilt',  2, 3, 2, 'frenzy', 'Laughs louder when hit.'],
  ['gilt-banker',    'Vault Banker',     'gilt',  3, 2, 5, 'gild',   'Interest compounds. So does he.'],
  ['gilt-lion',      'Mint Lion',        'gilt',  4, 5, 5, 'frenzy', 'Stamped on every coin, feared on every road.'],
  ['gilt-duchess',   'Gilded Duchess',   'gilt',  5, 5, 6, 'gild',   'Her smile is legal tender.'],
  ['gilt-colossus',  'Treasury Colossus','gilt',  6, 6, 9, 'guard',  'The vault door learned karate.'],
  ['gilt-phoenix',   'Bullion Phoenix',  'gilt',  7, 8, 6, 'frenzy', 'Burns, melts, returns richer.'],
  ['gilt-emperor',   'Emperor of Coin',  'gilt',  9, 10,10,'gild',   'Every debt in the world says his name.'],
];

// [id, name, faction, cost, effect, amount, target, rules text]  (spells, 3 per faction)
const SPELLS = [
  ['spell-roots',   'Root Snare',      'thorn', 2, 'freeze', 0, 'enemy',  'Freeze an enemy unit for a turn.'],
  ['spell-bloom',   'Second Bloom',    'thorn', 3, 'heal',   6, 'hero',   'Heal your hero for 6.'],
  ['spell-thicket', 'Thicket Wall',    'thorn', 4, 'buffall',2, 'allies', 'Give all your units +1/+2.'],
  ['spell-spark',   'Spark Bolt',      'ember', 2, 'damage', 3, 'any',    'Deal 3 damage to any target.'],
  ['spell-rain',    'Cinder Rain',     'ember', 4, 'aoe',    2, 'enemies','Deal 2 damage to all enemy units.'],
  ['spell-fury',    'Ember Fury',      'ember', 3, 'buff',   3, 'ally',   'Give a friendly unit +3 attack.'],
  ['spell-tide',    'Turn the Tide',   'tide',  3, 'draw',   2, 'none',   'Draw 2 cards.'],
  ['spell-frost',   'Deep Frost',      'tide',  4, 'freezeall',0,'enemies','Freeze all enemy units.'],
  ['spell-mirror',  'Mirror Wave',     'tide',  5, 'damage', 5, 'any',    'Deal 5 damage to any target.'],
  ['spell-bribe',   'Golden Bribe',    'gilt',  3, 'steal',  0, 'enemy',  'Take control of an enemy unit with 3 or less attack.'],
  ['spell-feast',   'Feast of Coin',   'gilt',  4, 'mana',   3, 'none',   'Gain 3 mana this turn and draw a card.'],
  ['spell-crown',   'Crownfall',       'gilt',  6, 'aoe',    4, 'enemies','Deal 4 damage to all enemy units.'],
];

export const CARDS = {};
for (const [id, name, faction, cost, atk, hp, kw, text] of UNITS)
  CARDS[id] = { id, name, faction, cost, atk, hp, kw, text, type: 'unit' };
for (const [id, name, faction, cost, effect, amount, target, text] of SPELLS)
  CARDS[id] = { id, name, faction, cost, atk: 0, hp: 0, kw: 'none', text, type: 'spell', effect, amount, target };

export const ALL_CARD_IDS = Object.keys(CARDS); // 44 unique cards

// The player's starting 30-card deck: a curve across all four factions.
export const STARTER_DECK = [
  'thorn-sprout', 'thorn-sprout', 'ember-imp', 'tide-minnow', 'gilt-page',
  'thorn-hedge', 'thorn-medic', 'ember-fox', 'tide-turtle', 'gilt-jester',
  'thorn-briar', 'ember-duelist', 'tide-siren', 'tide-oracle', 'gilt-banker',
  'thorn-stag', 'thorn-widow', 'ember-witch', 'tide-serpent', 'gilt-lion',
  'ember-rider', 'tide-warden', 'gilt-duchess', 'spell-spark', 'spell-roots',
  'spell-tide', 'spell-bloom', 'thorn-ancient', 'ember-golem', 'gilt-colossus',
];

// Five campaign rivals: theme, hero health, deck, personality (face = hits hero,
// trade = kills units, control = freezes/burns the biggest threat), taunt lines.
export const RIVALS = [
  { name: 'Pip the Sprout-Keeper', title: 'Rival 1 · Thorn ▲', hp: 20, style: 'trade', face: '🌱',
    taunt: 'Mind the hedges, friend.', lose: 'My garden… outgrown!',
    deck: ['thorn-sprout','thorn-sprout','thorn-hedge','thorn-hedge','thorn-medic','thorn-briar','thorn-briar','thorn-stag','thorn-widow','thorn-ancient','spell-roots','spell-bloom','tide-turtle','gilt-page','ember-imp','thorn-sprout','thorn-medic','thorn-stag','thorn-hedge','thorn-briar'] },
  { name: 'Rook Emberhand', title: 'Rival 2 · Ember ◆', hp: 24, style: 'face', face: '🔥',
    taunt: 'Hope you brought water.', lose: 'Burned by my own spark…',
    deck: ['ember-imp','ember-imp','ember-fox','ember-fox','ember-duelist','ember-hound','ember-witch','ember-rider','spell-spark','spell-spark','spell-fury','ember-golem','gilt-jester','thorn-hedge','ember-duelist','ember-witch','spell-rain','ember-rider','tide-minnow','ember-dragon'] },
  { name: 'Mother Undertow', title: 'Rival 3 · Tide ●', hp: 28, style: 'control', face: '🌊',
    taunt: 'The deep is patient. I am not.', lose: 'The tide… turns against me.',
    deck: ['tide-minnow','tide-minnow','tide-turtle','tide-turtle','tide-siren','tide-oracle','tide-serpent','tide-warden','spell-tide','spell-frost','spell-mirror','tide-whale','thorn-medic','gilt-banker','tide-siren','tide-serpent','spell-roots','tide-warden','thorn-ancient','tide-sovereign'] },
  { name: 'Duchess Auria', title: 'Rival 4 · Gilt ★', hp: 32, style: 'trade', face: '👑',
    taunt: 'Everything here has a price. Including you.', lose: 'Bankrupt?! Impossible!',
    deck: ['gilt-page','gilt-page','gilt-jester','gilt-jester','gilt-banker','gilt-lion','gilt-lion','gilt-duchess','spell-bribe','spell-feast','gilt-colossus','gilt-phoenix','thorn-briar','ember-witch','gilt-banker','gilt-duchess','spell-crown','gilt-lion','tide-warden','gilt-emperor'] },
  { name: 'VESKAR, THE GILDED THORN', title: 'Final Rival · All factions', hp: 38, style: 'face', face: '🐉',
    taunt: 'Four gardens. One throne. Mine.', lose: 'The thorns… choose you?!',
    deck: ['thorn-queen','ember-dragon','tide-sovereign','gilt-emperor','thorn-ancient','ember-golem','tide-whale','gilt-colossus','gilt-phoenix','ember-rider','tide-warden','gilt-duchess','spell-crown','spell-rain','spell-frost','thorn-widow','ember-witch','tide-serpent','gilt-lion','spell-mirror'] },
];
