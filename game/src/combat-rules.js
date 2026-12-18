// combat-rules.js — the rules engine: turns, mana, playing cards, faction-bond
// combos, keyword resolution, attacks, spells, fatigue and win/loss checks.
// Pure state transitions; every visible consequence is reported as an event so the
// renderer can animate it (damage numbers, lunges, deaths, combo banners).

import { CARDS, FACTIONS } from './cards-data.js';
import { instantiate, drawCards, shuffled } from './deck-and-draft.js';

export const BOARD_MAX = 5;
export const MANA_MAX = 8;

export function newSide(name, hp, deckIds, rng, isPlayer) {
  return {
    name, hp, maxHp: hp, mana: 0, maxMana: 0, isPlayer,
    deck: shuffled(deckIds, rng), hand: [], board: [],
  };
}

export function other(state, side) { return side === state.player ? state.enemy : state.player; }

function log(events, text) { events.push({ kind: 'log', text }); }

export function beginTurn(state, side, events, { draw = true } = {}) {
  side.maxMana = Math.min(MANA_MAX, side.maxMana + 1);
  side.mana = side.maxMana;
  for (const u of side.board) {
    if (u.frozen) { u.frozen = false; u.ready = false; log(events, `❄ ${u.name} thaws out, too stiff to attack.`); }
    else u.ready = true;
    u.justPlayed = false;
  }
  if (draw) drawCards(side, 1, (t) => log(events, t));
}

export function damageHero(state, side, amount, events, sourceName) {
  if (amount <= 0) return;
  side.hp -= amount;
  events.push({ kind: 'heroDamage', side: side.isPlayer ? 'player' : 'enemy', amount });
  log(events, `💥 ${side.name} takes ${amount} damage${sourceName ? ` from ${sourceName}` : ''} — ${Math.max(side.hp, 0)} HP left.`);
  if (!side.isPlayer) state.score += amount * 2;
}

export function healHero(state, side, amount, events) {
  const healed = Math.min(amount, side.maxHp - side.hp);
  if (healed <= 0) return;
  side.hp += healed;
  events.push({ kind: 'heroHeal', side: side.isPlayer ? 'player' : 'enemy', amount: healed });
  log(events, `💚 ${side.name} heals ${healed} — ${side.hp} HP.`);
}

export function damageUnit(state, owner, unit, amount, events, sourceName) {
  if (amount <= 0 || unit.hp <= 0) return 0;
  if (unit.wardUp) {
    unit.wardUp = false;
    events.push({ kind: 'ward', uid: unit.uid });
    log(events, `🛡 ${unit.name}'s WARD shrugs off the damage!`);
    return 0;
  }
  unit.hp -= amount;
  events.push({ kind: 'damage', uid: unit.uid, amount });
  if (unit.hp > 0 && unit.kw === 'frenzy') {
    unit.atk += 2;
    log(events, `😤 ${unit.name} FRENZY — now ${unit.atk} attack!`);
    events.push({ kind: 'buff', uid: unit.uid });
  }
  if (unit.hp <= 0) log(events, `☠ ${unit.name} is destroyed${sourceName ? ` by ${sourceName}` : ''}.`);
  return amount;
}

// Remove dead units from both boards; returns the fallen for animation/score.
export function sweepDeaths(state, events) {
  const fallen = [];
  for (const side of [state.player, state.enemy]) {
    side.board = side.board.filter((u) => {
      if (u.hp > 0) return true;
      fallen.push(u);
      events.push({ kind: 'death', uid: u.uid, name: u.name });
      if (!side.isPlayer) state.score += 15;
      return false;
    });
  }
  return fallen;
}

// Faction bond: playing a unit beside a same-faction ally grants +1/+1;
// three of a faction together trigger FULL BLOOM (draw + heal). The combo heart.
function applyBond(state, side, unit, events) {
  const kin = side.board.filter((u) => u.faction === unit.faction && u.uid !== unit.uid);
  if (kin.length === 0) return;
  unit.atk += 1; unit.hp += 1; unit.maxHp += 1;
  const f = FACTIONS[unit.faction];
  if (side.isPlayer) { // the combo counter is the player's achievement only
    state.combo += 1;
    state.score += 10;
    events.push({ kind: 'combo', uid: unit.uid, text: `${f.shape} ${f.name.toUpperCase()} BOND +1/+1 · COMBO ×${state.combo}` });
    log(events, `${f.shape} ${f.name} BOND! ${unit.name} gains +1/+1 (your combo ×${state.combo}).`);
  } else {
    events.push({ kind: 'combo', uid: unit.uid, text: `${f.shape} RIVAL ${f.name.toUpperCase()} BOND +1/+1` });
    log(events, `${f.shape} Rival ${f.name} BOND! ${unit.name} gains +1/+1.`);
  }
  if (kin.length >= 2) {
    log(events, `🌸 FULL BLOOM! Three ${f.name} allies — draw a card, heal 2.`);
    events.push({ kind: 'combo', uid: unit.uid, text: '🌸 FULL BLOOM COMBO — draw + heal 2' });
    drawCards(side, 1, (t) => log(events, t));
    healHero(state, side, 2, events);
    if (side.isPlayer) state.score += 25;
  }
}

function onPlayKeyword(state, side, unit, events) {
  const foe = other(state, side);
  if (unit.kw === 'bloom') healHero(state, side, 2, events);
  if (unit.kw === 'surge') { drawCards(side, 1, (t) => log(events, t)); log(events, `🌊 ${unit.name} SURGE — draw a card.`); }
  if (unit.kw === 'gild') {
    side.mana = Math.min(MANA_MAX + 3, side.mana + 1);
    if (side.isPlayer) state.score += 5;
    log(events, `★ ${unit.name} GILD — +1 mana${side.isPlayer ? ', +5 thorns' : ''}.`);
  }
  if (unit.kw === 'chill' && foe.board.length) {
    const target = [...foe.board].sort((a, b) => b.atk - a.atk)[0];
    target.frozen = true; target.ready = false;
    events.push({ kind: 'freeze', uid: target.uid });
    log(events, `❄ ${unit.name} CHILL — ${target.name} is frozen!`);
  }
}

// Play hand[handIndex] as a unit. Returns false (no state change) if illegal.
export function playUnit(state, side, handIndex, events) {
  const card = side.hand[handIndex];
  if (!card || card.type !== 'unit' || card.cost > side.mana || side.board.length >= BOARD_MAX) return false;
  side.hand.splice(handIndex, 1);
  side.mana -= card.cost;
  const unit = { ...card, ready: card.kw === 'swift', justPlayed: true, wardUp: card.kw === 'ward' };
  side.board.push(unit);
  events.push({ kind: 'play', uid: unit.uid, side: side.isPlayer ? 'player' : 'enemy' });
  log(events, `${FACTIONS[unit.faction].shape} ${side.name} plays ${unit.name} (${unit.atk}/${unit.hp}) for ${unit.cost} mana.`);
  applyBond(state, side, unit, events);
  onPlayKeyword(state, side, unit, events);
  sweepDeaths(state, events);
  return true;
}

// Cast hand[handIndex] as a spell. target: a unit, 'hero' (enemy hero),
// 'ownHero', or null for untargeted spells.
export function castSpell(state, side, handIndex, target, events) {
  const card = side.hand[handIndex];
  if (!card || card.type !== 'spell' || card.cost > side.mana) return false;
  const foe = other(state, side);
  side.hand.splice(handIndex, 1);
  side.mana -= card.cost;
  events.push({ kind: 'spell', name: card.name, side: side.isPlayer ? 'player' : 'enemy' });
  log(events, `✨ ${side.name} casts ${card.name}! ${card.text}`);
  const amt = card.amount;
  switch (card.effect) {
    case 'damage':
      if (target === 'hero') damageHero(state, foe, amt, events, card.name);
      else if (target === 'ownHero') damageHero(state, side, amt, events, card.name);
      else if (target) damageUnit(state, foe.board.includes(target) ? foe : side, target, amt, events, card.name);
      break;
    case 'aoe':
      for (const u of [...foe.board]) damageUnit(state, foe, u, amt, events, card.name);
      break;
    case 'heal': healHero(state, side, amt, events); break;
    case 'draw': drawCards(side, amt, (t) => log(events, t)); break;
    case 'mana': side.mana += amt; drawCards(side, 1, (t) => log(events, t)); break;
    case 'freeze':
      if (target) { target.frozen = true; target.ready = false; events.push({ kind: 'freeze', uid: target.uid }); log(events, `❄ ${target.name} is frozen solid.`); }
      break;
    case 'freezeall':
      for (const u of foe.board) { u.frozen = true; u.ready = false; events.push({ kind: 'freeze', uid: u.uid }); }
      log(events, `❄ Every enemy unit freezes!`);
      break;
    case 'buff':
      if (target) { target.atk += amt; events.push({ kind: 'buff', uid: target.uid }); log(events, `🔥 ${target.name} gains +${amt} attack — now ${target.atk}/${target.hp}.`); }
      break;
    case 'buffall':
      for (const u of side.board) { u.atk += 1; u.hp += amt; u.maxHp += amt; events.push({ kind: 'buff', uid: u.uid }); }
      log(events, `🌿 The whole thicket thickens: all allies +1/+${amt}.`);
      break;
    case 'steal':
      if (target && target.atk <= 3 && side.board.length < BOARD_MAX) {
        foe.board = foe.board.filter((u) => u.uid !== target.uid);
        target.ready = false;
        side.board.push(target);
        events.push({ kind: 'steal', uid: target.uid });
        log(events, `★ ${target.name} defects for gold! Now fighting for ${side.name}.`);
        if (side.isPlayer) state.score += 30;
      }
      break;
  }
  sweepDeaths(state, events);
  return true;
}

// Which targets may `attacker` legally hit? GUARD units must be attacked first.
export function legalAttackTargets(state, side) {
  const foe = other(state, side);
  const guards = foe.board.filter((u) => u.kw === 'guard');
  return guards.length ? guards : [...foe.board, 'hero'];
}

// Attack with a ready unit. target is an enemy unit or 'hero'.
export function attack(state, side, attacker, target, events) {
  const foe = other(state, side);
  if (!attacker.ready || attacker.frozen || attacker.atk <= 0) return false;
  if (!legalAttackTargets(state, side).includes(target)) return false;
  attacker.ready = false;
  events.push({ kind: 'attack', uid: attacker.uid, targetUid: target === 'hero' ? null : target.uid, targetHero: target === 'hero' });
  if (target === 'hero') {
    log(events, `⚔ ${attacker.name} strikes ${foe.name} for ${attacker.atk}!`);
    damageHero(state, foe, attacker.atk, events, attacker.name);
  } else {
    log(events, `⚔ ${attacker.name} (${attacker.atk}/${attacker.hp}) attacks ${target.name} (${target.atk}/${target.hp}).`);
    const hpBefore = target.hp;
    const dealt = damageUnit(state, foe, target, attacker.atk, events, attacker.name);
    if (attacker.kw === 'pierce' && dealt > 0 && attacker.atk > hpBefore)
      damageHero(state, foe, attacker.atk - hpBefore, events, `${attacker.name} PIERCE`);
    if (target.hp > 0 || true) damageUnit(state, side, attacker, target.atk, events, target.name);
    if (target.kw === 'thorns' && attacker.hp > 0) {
      log(events, `🌵 ${target.name}'s THORNS prick ${attacker.name} for 1.`);
      damageUnit(state, side, attacker, 1, events, 'thorns');
    }
  }
  sweepDeaths(state, events);
  return true;
}

// 'player' | 'enemy' | null — who has won this match.
export function matchWinner(state) {
  if (state.enemy.hp <= 0 && state.player.hp > 0) return 'player';
  if (state.player.hp <= 0) return 'enemy';
  return null;
}

export function cardById(id) { return CARDS[id]; }
export { instantiate };
