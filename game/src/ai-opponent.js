// ai-opponent.js — the rival brain. Two jobs:
//  1. planIntent(): telegraph next turn in plain sight (icon, threat, counter-play)
//     so the player can read and counter it — no hidden cheap shots.
//  2. aiTakeOneAction(): one visible decision at a time (play, cast, attack),
//     shaped by the rival's personality: face (hero rush), trade (value kills),
//     control (freeze/burn the biggest threat).

import { FACTIONS } from './cards-data.js';
import { playUnit, castSpell, attack, legalAttackTargets, BOARD_MAX } from './combat-rules.js';

export function planIntent(state, rival) {
  const me = state.enemy, foe = state.player;
  const nextMana = Math.min(8, me.maxMana + 1);
  const affordable = me.hand.filter((c) => c.cost <= nextMana);
  const readyAtk = me.board.filter((u) => !u.frozen).reduce((s, u) => s + u.atk, 0);
  const guards = foe.board.filter((u) => u.kw === 'guard');
  const burn = affordable.find((c) => c.type === 'spell' && c.effect === 'damage');
  const aoe = affordable.find((c) => c.type === 'spell' && (c.effect === 'aoe' || c.effect === 'freezeall'));
  const bigUnit = affordable.filter((c) => c.type === 'unit').sort((a, b) => b.cost - a.cost)[0];
  const swiftAtk = affordable.filter((c) => c.type === 'unit' && c.kw === 'swift').reduce((s, c) => s + c.atk, 0);

  const boardToHero = guards.length ? 0 : readyAtk; // a Guard eats the board's attacks
  if (burn && foe.hp <= burn.amount + boardToHero)
    return { icon: '☠', title: `LETHAL NEXT TURN — ${burn.name} (${burn.amount}) + board (${boardToHero})`, counter: 'Counter: heal, play a Guard, or kill their board NOW.' };
  if (aoe && foe.board.length >= 3)
    return { icon: '🌧', title: `Intent: ${aoe.name} — punish your wide board`, counter: 'Counter: hold a card back, buff health, or go tall not wide.' };
  if (guards.length && readyAtk > 0)
    return { icon: '🛡', title: `Intent: break your Guard (${guards[0].name}, ${guards[0].hp} HP) with ${readyAtk} attack`, counter: 'Counter: heal/buff the Guard, or set up a revenge trade.' };
  if (readyAtk + swiftAtk >= 6)
    return { icon: '⚔', title: `Intent: strike your hero for ~${readyAtk + swiftAtk}`, counter: 'Counter: play a ▲ Guard, freeze their biggest, or race them.' };
  if (bigUnit && bigUnit.cost >= 5)
    return { icon: FACTIONS[bigUnit.faction].shape, title: `Intent: summon ${bigUnit.name} (${bigUnit.atk}/${bigUnit.hp})`, counter: 'Counter: save removal/freeze, or build a board it cannot eat.' };
  if (burn)
    return { icon: '🔥', title: `Intent: burn — ${burn.name} for ${burn.amount}`, counter: 'Counter: keep key units above ' + burn.amount + ' HP, or bait it out.' };
  if (affordable.length >= 2)
    return { icon: '🌱', title: `Intent: swarm — ${affordable.length} cards next turn`, counter: 'Counter: area damage, a Guard, or out-value them.' };
  return { icon: '👁', title: `Intent: ${rival.style === 'face' ? 'rush your hero' : rival.style === 'control' ? 'freeze & remove your best unit' : 'trade into your board'}`, counter: 'Counter: develop a unit and keep mana curve tight.' };
}

function bestUnitToPlay(state, rival) {
  const me = state.enemy;
  if (me.board.length >= BOARD_MAX) return -1;
  let best = -1, bestScore = -1;
  me.hand.forEach((c, i) => {
    if (c.type !== 'unit' || c.cost > me.mana) return;
    let score = c.cost * 2 + c.atk + c.hp * 0.7;
    if (me.board.some((u) => u.faction === c.faction)) score += 3;      // chase the bond
    if (c.kw === 'guard' && state.player.board.length >= 2) score += 3; // wall up when behind
    if (c.kw === 'swift' && rival.style === 'face') score += 2;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

function spellPlay(state, rival) {
  const me = state.enemy, foe = state.player;
  for (let i = 0; i < me.hand.length; i++) {
    const c = me.hand[i];
    if (c.type !== 'spell' || c.cost > me.mana) continue;
    switch (c.effect) {
      case 'damage': {
        if (foe.hp <= c.amount) return [i, 'hero'];                       // lethal burn
        const kill = foe.board.filter((u) => u.hp <= c.amount && !u.wardUp).sort((a, b) => b.atk - a.atk)[0];
        if (kill && (rival.style !== 'face' || kill.atk >= 4)) return [i, kill];
        if (rival.style === 'face' && me.mana >= c.cost && foe.board.length === 0) return [i, 'hero'];
        break;
      }
      case 'aoe': {
        const kills = foe.board.filter((u) => u.hp <= c.amount && !u.wardUp).length;
        if (kills >= 2 || (foe.board.length >= 3 && c.amount >= 4)) return [i, null];
        break;
      }
      case 'freezeall': if (foe.board.filter((u) => u.atk >= 3).length >= 2) return [i, null]; break;
      case 'freeze': {
        const t = [...foe.board].sort((a, b) => b.atk - a.atk)[0];
        if (t && t.atk >= 4) return [i, t];
        break;
      }
      case 'heal': if (me.hp <= me.maxHp - c.amount) return [i, null]; break;
      case 'draw': case 'mana': return [i, null];
      case 'buff': {
        const t = me.board.filter((u) => u.ready).sort((a, b) => b.hp - a.hp)[0];
        if (t) return [i, t];
        break;
      }
      case 'buffall': if (me.board.length >= 2) return [i, null]; break;
      case 'steal': {
        const t = foe.board.filter((u) => u.atk <= 3).sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
        if (t && me.board.length < BOARD_MAX) return [i, t];
        break;
      }
    }
  }
  return null;
}

function chooseAttack(state, rival) {
  const me = state.enemy, foe = state.player;
  const attackers = me.board.filter((u) => u.ready && !u.frozen && u.atk > 0)
    .sort((a, b) => a.atk - b.atk);
  if (!attackers.length) return null;
  const targets = legalAttackTargets(state, me);
  const unitTargets = targets.filter((t) => t !== 'hero');
  const canHitHero = targets.includes('hero');

  for (const atk of attackers) {
    // Favourable trade: kill a unit and survive, or kill something bigger.
    const goodTrade = unitTargets
      .filter((t) => atk.atk >= t.hp && (t.atk < atk.hp || t.atk + t.hp > atk.atk + atk.hp))
      .sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
    if (goodTrade && rival.style !== 'face') return [atk, goodTrade];
    if (goodTrade && goodTrade.kw === 'guard') return [atk, goodTrade];
  }
  const atk = attackers[attackers.length - 1]; // biggest attacker leads the charge
  if (!canHitHero) { // must chew through Guard(s): send the attacker that kills cleanest
    const guard = unitTargets.sort((a, b) => a.hp - b.hp)[0];
    const killer = attackers.find((a) => a.atk >= guard.hp) || atk;
    return [killer, guard];
  }
  if (rival.style === 'face') return [atk, 'hero'];
  if (rival.style === 'control') {
    const threat = [...foe.board].sort((a, b) => b.atk - a.atk)[0];
    if (threat && threat.atk >= 5) return [atk, threat];
    return [atk, 'hero'];
  }
  // trade style: hit hero only with spare attackers, else soften the biggest unit
  const biggest = [...foe.board].sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
  if (biggest && attackers.length === 1 && atk.atk < biggest.hp) return [atk, 'hero'];
  return [atk, biggest || 'hero'];
}

// Perform exactly one AI action; returns true if it acted, false when its turn is done.
export function aiTakeOneAction(state, rival, events) {
  const spell = spellPlay(state, rival);
  const unitIndex = bestUnitToPlay(state, rival);
  // Develop the board first, unless a spell is lethal or clears the way.
  const lethalSpell = spell && state.enemy.hand[spell[0]].effect === 'damage' && spell[1] === 'hero';
  if (unitIndex >= 0 && !lethalSpell) return playUnit(state, state.enemy, unitIndex, events);
  if (spell) return castSpell(state, state.enemy, spell[0], spell[1], events);
  const atk = chooseAttack(state, rival);
  if (atk) return attack(state, state.enemy, atk[0], atk[1], events);
  return false;
}
