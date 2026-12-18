// deck-and-draft.js — seeded randomness, shuffling, drawing, and the draft reward
// offered between campaign matches (pick 1 of 3 cards to grow your deck).

import { CARDS, ALL_CARD_IDS } from './cards-data.js';

// Small deterministic PRNG so screenshot/test seeds replay the same game.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function shuffled(ids, rng) {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let uidCounter = 1;
// A live card instance on a hand/board: printed stats plus current damage and flags.
export function instantiate(cardId) {
  const c = CARDS[cardId];
  return {
    uid: uidCounter++, id: cardId, name: c.name, faction: c.faction, type: c.type,
    cost: c.cost, atk: c.atk, hp: c.hp, maxHp: c.hp, kw: c.kw, text: c.text,
    effect: c.effect, amount: c.amount, target: c.target,
    ready: false, frozen: false, wardUp: c.kw === 'ward', justPlayed: false,
  };
}

export function drawCards(side, n, log) {
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) { // fatigue: empty deck bites its owner
      side.hp -= 1;
      log(`💀 ${side.name} draws from an empty deck — 1 fatigue damage!`);
      continue;
    }
    if (side.hand.length >= 8) { log(`🖐 ${side.name}'s hand is full — a card burns away.`); side.deck.pop(); continue; }
    side.hand.push(instantiate(side.deck.pop()));
  }
}

// Draft pool: favour cards the player does not own many of, across all factions,
// weighted toward the expensive, exciting end as the ladder climbs.
export function draftChoices(playerDeckIds, rung, rng) {
  const owned = {};
  for (const id of playerDeckIds) owned[id] = (owned[id] || 0) + 1;
  const pool = ALL_CARD_IDS.filter((id) => (owned[id] || 0) < 3);
  const scored = pool.map((id) => ({
    id, score: rng() + Math.min(CARDS[id].cost, 8) * 0.06 + rung * 0.05 - (owned[id] || 0) * 0.25,
  })).sort((a, b) => b.score - a.score);
  const picks = [];
  const factionsSeen = new Set();
  for (const { id } of scored) { // one card per faction first, for a real choice
    if (picks.length >= 3) break;
    if (factionsSeen.has(CARDS[id].faction) && picks.length < 2) continue;
    picks.push(id); factionsSeen.add(CARDS[id].faction);
  }
  while (picks.length < 3) picks.push(scored[picks.length].id);
  return picks;
}
