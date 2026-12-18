// shot-states.js — deterministic showcase states for screenshots (?shot=cover|
// title|combo|end&seed=N). Each builds a real mid-game position through the same
// card instances the game uses, so screenshots are honest renders of play.

import { instantiate } from './deck-and-draft.js';

function unit(id, { atk, hp, ready = false, frozen = false } = {}) {
  const u = instantiate(id);
  if (atk !== undefined) u.atk = atk;
  if (hp !== undefined) u.hp = hp;
  u.ready = ready;
  u.frozen = frozen;
  u.wardUp = u.kw === 'ward';
  return u;
}
function hand(ids) { return ids.map((id) => instantiate(id)); }

// Cover: Rival 3 mid-duel — 4v4 board, six-card hand, bond combo just landed,
// rival intent telegraphed, both heroes wounded, log telling the story.
export function setupCoverShot(state) {
  state.rung = 2; state.turn = 7; state.score = 386; state.combo = 4;
  state.wins = 2; state.losses = 0;
  Object.assign(state.player, { hp: 17, maxHp: 24, mana: 4, maxMana: 7 });
  Object.assign(state.enemy, { name: 'Mother Undertow', hp: 19, maxHp: 28, mana: 3, maxMana: 7 });
  state.enemy.board = [
    unit('tide-turtle', { hp: 4 }), unit('tide-serpent', { atk: 5, hp: 4 }),
    unit('tide-warden', { hp: 6 }), unit('thorn-widow', { hp: 3 }),
  ];
  state.player.board = [
    unit('thorn-briar', { atk: 4, hp: 6, ready: true }), unit('ember-duelist', { hp: 3, ready: true }),
    unit('thorn-stag', { atk: 5, hp: 6, ready: true }), unit('gilt-lion', { hp: 4, ready: false }),
  ];
  state.player.hand = hand(['ember-rider', 'spell-spark', 'tide-siren', 'gilt-duchess', 'thorn-queen', 'spell-tide']);
  state.enemy.hand = hand(['tide-whale', 'spell-frost', 'tide-oracle', 'spell-mirror', 'thorn-ancient']);
  // Two wins = two draft picks: deck is 32, and turn 7 draw piles are spent.
  state.playerDeckIds = [...state.playerDeckIds, 'thorn-queen', 'tide-sovereign'];
  state.player.deck = state.player.deck.slice(0, 19);
  state.enemy.deck = state.enemy.deck.slice(0, 9);
  state.log = [
    '🌊 Mother Undertow plays Undertow Serpent (4/5) for 4 mana.',
    '▲ Thorn BOND! Mossback Stag gains +1/+1 (combo ×4).',
    '💚 You heal 2 — 17 HP.',
    '⚔ Ash Duelist (4/3) attacks Reef Turtle (1/5).',
    '🛡 Reef Turtle\'s WARD shrugs off the damage!',
    '✨ You cast Spark Bolt! Deal 3 damage to any target.',
    '💥 Mother Undertow takes 3 damage from Spark Bolt — 19 HP left.',
    '👁 Intent read: she will freeze your biggest unit. Counter it!',
  ];
  return { banner: '▲ THORN BOND +1/+1 · COMBO ×4', message: '“The deep is patient. I am not.”' };
}

// Combo: Rival 4, both boards full 5v5, FULL BLOOM just triggered, a ready
// attacker selected with legal targets lit, heroes in lethal range.
export function setupComboShot(state) {
  state.rung = 3; state.turn = 9; state.score = 742; state.combo = 6;
  state.wins = 3; state.losses = 0;
  Object.assign(state.player, { hp: 11, maxHp: 24, mana: 3, maxMana: 8 });
  Object.assign(state.enemy, { name: 'Duchess Auria', hp: 14, maxHp: 32, mana: 2, maxMana: 8 });
  state.enemy.board = [
    unit('gilt-colossus', { hp: 7 }), unit('gilt-lion', { atk: 7, hp: 3 }),
    unit('ember-witch', { hp: 2 }), unit('gilt-duchess', { atk: 6, hp: 6 }), unit('tide-warden', { hp: 4, frozen: true }),
  ];
  state.player.board = [
    unit('thorn-ancient', { atk: 6, hp: 9, ready: true }), unit('thorn-queen', { atk: 8, hp: 7, ready: true }),
    unit('thorn-stag', { atk: 5, hp: 5, ready: true }), unit('ember-rider', { hp: 4, ready: true }),
    unit('tide-sovereign', { hp: 8, ready: false }),
  ];
  state.player.hand = hand(['spell-rain', 'ember-dragon', 'spell-bloom', 'gilt-phoenix', 'tide-whale', 'spell-crown', 'gilt-page']);
  state.enemy.hand = hand(['gilt-emperor', 'spell-bribe', 'spell-feast', 'gilt-phoenix']);
  // Three wins = three draft picks: deck is 33, turn 9 draw piles are spent.
  state.playerDeckIds = [...state.playerDeckIds, 'thorn-queen', 'ember-dragon', 'tide-sovereign'];
  state.player.deck = state.player.deck.slice(0, 16);
  state.enemy.deck = state.enemy.deck.slice(0, 7);
  state.log = [
    '★ Rival Gilt BOND! Gilded Duchess gains +1/+1.',
    '▲ Thorn BOND! Queen of Thorns gains +1/+1 (combo ×6).',
    '🌸 FULL BLOOM! Three Thorn allies — draw a card, heal 2.',
    '❄ Mist Siren CHILL — Lantern Warden is frozen!',
    '⚔ Comet Rider strikes Duchess Auria for 6!',
    '💥 Duchess Auria takes 6 damage from Comet Rider — 14 HP left.',
    '😤 Mint Lion FRENZY — now 7 attack!',
    '⚔ Queen of Thorns is ready — pick a target!',
  ];
  return { banner: '🌸 FULL BLOOM COMBO — draw + heal 2', message: '“Everything here has a price. Including you.”', selectAttacker: 'thorn-queen' };
}

// End: campaign won undefeated (a loss ends the run, so 5 wins = 0 losses);
// the DEFEAT panel shows the fate dodged. Deck is 34 after four draft picks.
export function setupEndShot(state) {
  state.rung = 4; state.turn = 11; state.score = 1284; state.combo = 9;
  state.wins = 5; state.losses = 0; // a loss ends the campaign: 5 wins means 0 losses
  Object.assign(state.player, { hp: 9, maxHp: 24, mana: 0, maxMana: 8 });
  Object.assign(state.enemy, { name: 'VESKAR, THE GILDED THORN', hp: 0, maxHp: 38, mana: 0, maxMana: 8 });
  state.player.board = [unit('thorn-queen', { atk: 8, hp: 6 }), unit('ember-dragon', { hp: 5 }), unit('gilt-phoenix', { atk: 10, hp: 4 })];
  state.enemy.board = [unit('gilt-emperor', { hp: 3 })];
  state.player.hand = hand(['spell-crown', 'tide-sovereign']);
  state.enemy.hand = hand(['ember-dragon']);
  state.playerDeckIds = [...state.playerDeckIds, 'thorn-queen', 'ember-dragon', 'tide-sovereign', 'gilt-phoenix'];
  state.player.deck = state.player.deck.slice(0, 14);
  state.enemy.deck = state.enemy.deck.slice(0, 5);
  state.log = ['⚔ Queen of Thorns strikes VESKAR for 8!', '💥 VESKAR takes 8 damage — 0 HP left.', '🏆 VICTORY — the throne is yours!'];
  return { victory: true };
}
