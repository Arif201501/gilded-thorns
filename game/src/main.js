// main.js — GILDED THORNS game flow: campaign ladder, match setup, player actions
// (play / cast / attack), the rival's animated turn, draft rewards, win/loss
// screens, screenshot states and a scripted self-test (?autotest=1).
// Rules live in combat-rules.js, the brain in ai-opponent.js, drawing in
// render-table.js / screens.js, feel in animations.js, sound in audio-synth.js.

import { CARDS, RIVALS, STARTER_DECK } from './cards-data.js';
import { makeRng, drawCards, draftChoices } from './deck-and-draft.js';
import {
  newSide, beginTurn, playUnit, castSpell, attack, legalAttackTargets, matchWinner, BOARD_MAX,
} from './combat-rules.js';
import { planIntent, aiTakeOneAction } from './ai-opponent.js';
import { renderTable } from './render-table.js';
import { showOverlay, hideOverlay, overlayShown, titleHtml, howToHtml, draftHtml, endHtml } from './screens.js';
import { floatText, lunge, shake, snapIn, dealFlip, comboBanner, winFlourish, defeatDim } from './animations.js';
import { sfx, setMuted, isMuted } from './audio-synth.js';
import { bindInput } from './input-keyboard-mouse.js';
import { setupCoverShot, setupComboShot, setupEndShot } from './shot-states.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;
let rng = makeRng(seed);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const state = {
  player: null, enemy: null, rung: 0, turn: 1, score: 0, combo: 0,
  wins: 0, losses: 0, playerDeckIds: [...STARTER_DECK], playerHp: 24, log: [],
};
const ui = {
  phase: 'title', selectedHand: -1, selectedAttackerUid: null, targeting: false,
  hint: '', message: '', intent: null, legalTargetUids: new Set(), heroTargetable: false,
};
let draftPicks = [];
let helpReturn = 'title';
let busy = false;

function logLine(text) {
  state.log.push(text);
  if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
  document.getElementById('sr-status').textContent = text;
}

function defaultHint() {
  if (ui.phase === 'enemy') return '👁 Rival is moving — watch the intent come true…';
  if (ui.targeting) return '🎯 Choose a glowing target (Esc to cancel)';
  if (ui.selectedAttackerUid) return '⚔ Choose a glowing target — enemy unit or the rival hero';
  const playable = state.player.hand.some((c) => c.cost <= state.player.mana);
  const ready = state.player.board.some((u) => u.ready);
  if (playable && ready) return 'Your turn — click a glowing card to play, or a ready unit to attack';
  if (playable) return 'Your turn — click a glowing card to play it';
  if (ready) return 'Your turn — click a ready (green) unit, then a target';
  return 'Nothing left to do — press END TURN (Space)';
}

function computeTargets() {
  ui.legalTargetUids = new Set();
  ui.heroTargetable = false;
  if (ui.phase !== 'player') return;
  if (ui.targeting && ui.selectedHand >= 0) {
    const card = state.player.hand[ui.selectedHand];
    if (!card) return;
    if (card.target === 'enemy') state.enemy.board
      .filter((u) => card.effect !== 'steal' || u.atk <= 3)
      .forEach((u) => ui.legalTargetUids.add(u.uid));
    if (card.target === 'ally') state.player.board.forEach((u) => ui.legalTargetUids.add(u.uid));
    if (card.target === 'any') {
      [...state.enemy.board, ...state.player.board].forEach((u) => ui.legalTargetUids.add(u.uid));
      ui.heroTargetable = true;
    }
  } else if (ui.selectedAttackerUid) {
    for (const t of legalAttackTargets(state, state.player)) {
      if (t === 'hero') ui.heroTargetable = true;
      else ui.legalTargetUids.add(t.uid);
    }
  }
}

function render() {
  computeTargets();
  ui.intent = (ui.phase === 'player' || ui.phase === 'enemy') ? planIntent(state, RIVALS[state.rung]) : ui.intent;
  if (!ui.hint) ui.hint = defaultHint();
  renderTable(state, ui);
  ui.hint = '';
}

function elForUid(uid) { return document.querySelector(`[data-uid="${uid}"]`); }
function heroEl(which) { return document.querySelector(`[data-hero="${which}"]`); }

// Animate one batch of rule events: logs, floaters, lunges, banners, sounds.
async function playEvents(events, { animateAttack = true } = {}) {
  for (const e of events) if (e.kind === 'log') logLine(e.text);
  const atk = events.find((e) => e.kind === 'attack');
  if (atk && animateAttack) {
    render();
    const targetEl = atk.targetHero ? heroEl('enemy') && atk.targetHero && document.querySelector('[data-hero]') : elForUid(atk.targetUid);
    const heroTarget = atk.targetHero
      ? (state.enemy.board.length >= 0 && events.some((x) => x.kind === 'heroDamage' && x.side === 'enemy') ? heroEl('enemy') : heroEl('player'))
      : targetEl;
    sfx.attack();
    await lunge(elForUid(atk.uid), heroTarget);
  }
  render();
  for (const e of events) {
    if (e.kind === 'damage') { floatText(elForUid(e.uid), `-${e.amount}`, 'floater-damage'); sfx.hit(); shake(elForUid(e.uid)); }
    if (e.kind === 'heroDamage') { floatText(heroEl(e.side), `♥ -${e.amount}`, 'floater-damage'); shake(heroEl(e.side), 8); sfx.hit(); }
    if (e.kind === 'heroHeal') { floatText(heroEl(e.side), `♥ +${e.amount}`, 'floater-heal'); sfx.heal(); }
    if (e.kind === 'buff') { floatText(elForUid(e.uid), '⬆ BUFF', 'floater-buff'); }
    if (e.kind === 'ward') { floatText(elForUid(e.uid), '🛡 WARD', 'floater-info'); }
    if (e.kind === 'freeze') { floatText(elForUid(e.uid), '❄ FROZEN', 'floater-info'); sfx.freeze(); }
    if (e.kind === 'combo') { comboBanner(e.text); sfx.combo(); }
    if (e.kind === 'play') { snapIn(elForUid(e.uid)); sfx.play(); }
    if (e.kind === 'spell') { comboBanner(`✨ ${e.name}`); sfx.spell(); }
    if (e.kind === 'death') { sfx.death(); }
    if (e.kind === 'steal') { floatText(elForUid(e.uid), '★ DEFECTS!', 'floater-buff'); sfx.combo(); }
  }
}

function clearSelection() {
  ui.selectedHand = -1;
  ui.selectedAttackerUid = null;
  ui.targeting = false;
}

function startMatch() {
  const rival = RIVALS[state.rung];
  state.player = newSide('You, the Gardener', state.playerHp, state.playerDeckIds, rng, true);
  state.player.maxHp = 24;
  state.enemy = newSide(rival.name, rival.hp, rival.deck, rng, false);
  state.turn = 1;
  state.log = [];
  const events = [];
  drawCards(state.player, 5, (t) => events.push({ kind: 'log', text: t }));
  // Opening mulligan: turn 1 has 1 mana, so guarantee a cost-1 card in hand —
  // the first turn is never dead. (Every deck keeps its five cost-1 starters.)
  for (let tries = 0; tries < 40 && !state.player.hand.some((c) => c.cost <= 1); tries++) {
    state.player.deck.push(...state.player.hand.map((c) => c.id));
    state.player.hand = [];
    for (let i = state.player.deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [state.player.deck[i], state.player.deck[j]] = [state.player.deck[j], state.player.deck[i]];
    }
    drawCards(state.player, 5, (t) => events.push({ kind: 'log', text: t }));
    if (tries === 0) logLine('🃏 Mulligan — no 1-mana play, redrawn opening hand.');
  }
  drawCards(state.enemy, 5, (t) => events.push({ kind: 'log', text: t }));
  beginTurn(state, state.player, events, { draw: false });
  logLine(`⚔ Match ${state.rung + 1}/5 — ${rival.name} (${rival.title}, ♥${rival.hp}). You move first with 5 cards.`);
  logLine(`👁 Read the rival intent on the right, then counter it. Bond same-faction units for +1/+1!`);
  ui.phase = 'player';
  ui.message = `“${rival.taunt}”`;
  clearSelection();
  hideOverlay();
  render();
  document.querySelectorAll('#my-hand .card').forEach((el, i) => dealFlip(el, i));
  sfx.deal();
}

function startCampaign() {
  state.rung = 0; state.score = 0; state.combo = 0;
  state.wins = 0; state.losses = 0;
  state.playerDeckIds = [...STARTER_DECK];
  state.playerHp = 24;
  document.getElementById('stage').style.filter = '';
  startMatch();
}

// Returns true when the match (or campaign) ended and a screen is showing.
async function checkMatchEnd() {
  const winner = matchWinner(state);
  if (!winner) return false;
  clearSelection();
  if (winner === 'player') {
    state.wins += 1;
    state.playerHp = state.player.hp;
    state.score += 100 + state.player.hp * 5;
    logLine(`🏆 VICTORY over ${RIVALS[state.rung].name}! +${100 + state.player.hp * 5} thorns.`);
    if (state.rung >= RIVALS.length - 1) {
      ui.phase = 'ended';
      render();
      showOverlay(endHtml(state, true));
      winFlourish();
      sfx.win();
    } else {
      ui.phase = 'draft';
      state.player.hp = Math.min(24, state.player.hp + 6);
      state.playerHp = state.player.hp;
      draftPicks = draftChoices(state.playerDeckIds, state.rung, rng);
      render();
      showOverlay(draftHtml(state, draftPicks));
      winFlourish();
      sfx.win();
    }
  } else {
    state.losses += 1;
    logLine(`💀 DEFEAT — ${RIVALS[state.rung].name} takes the garden.`);
    ui.phase = 'ended';
    render();
    showOverlay(endHtml(state, false));
    defeatDim();
    sfx.lose();
  }
  return true;
}

async function afterPlayerAction(events) {
  await playEvents(events);
  if (await checkMatchEnd()) return;
  render();
}

function spellNeedsTarget(card) {
  return card.type === 'spell' && ['enemy', 'ally', 'any'].includes(card.target);
}
function spellHasLegalTarget(card) {
  if (card.target === 'enemy')
    return state.enemy.board.some((u) => card.effect !== 'steal' || (u.atk <= 3 && state.player.board.length < BOARD_MAX));
  if (card.target === 'ally') return state.player.board.length > 0;
  return true;
}

async function confirmHandCard(index) {
  const card = state.player.hand[index];
  if (!card || ui.phase !== 'player' || busy) return;
  if (card.cost > state.player.mana) {
    ui.hint = `◆ Not enough mana — ${card.name} costs ${card.cost}, you have ${state.player.mana}`;
    sfx.error(); render(); return;
  }
  if (card.type === 'unit' && state.player.board.length >= BOARD_MAX) {
    ui.hint = '🌿 Your board is full (5 units) — attack or end turn';
    sfx.error(); render(); return;
  }
  if (spellNeedsTarget(card)) {
    if (!spellHasLegalTarget(card)) {
      ui.hint = `🎯 ${card.name} has no legal target right now`;
      sfx.error(); render(); return;
    }
    ui.selectedHand = index;
    ui.selectedAttackerUid = null;
    ui.targeting = true;
    sfx.select(); render(); return;
  }
  clearSelection();
  const events = [];
  const ok = card.type === 'unit'
    ? playUnit(state, state.player, index, events)
    : castSpell(state, state.player, index, null, events);
  if (ok) await afterPlayerAction(events);
}

const handlers = {
  async onHand(index) {
    if (ui.phase !== 'player' || busy || overlayShown()) return;
    if (index >= state.player.hand.length) return;
    if (ui.selectedHand === index && !ui.targeting) { await confirmHandCard(index); return; }
    // Mouse-first: a fresh click plays/casts at once (targeted spells arm targeting).
    await confirmHandCard(index);
  },
  async onUnit(uid, side) {
    if (ui.phase !== 'player' || busy || overlayShown()) return;
    const unit = [...state.player.board, ...state.enemy.board].find((u) => u.uid === uid);
    if (!unit) return;
    if (ui.targeting) {
      computeTargets();
      if (!ui.legalTargetUids.has(uid)) { ui.hint = '🎯 That is not a legal target for this spell'; sfx.error(); render(); return; }
      const index = ui.selectedHand;
      clearSelection();
      const events = [];
      if (castSpell(state, state.player, index, unit, events)) await afterPlayerAction(events);
      return;
    }
    if (ui.selectedAttackerUid && side === 'enemy') {
      const attacker = state.player.board.find((u) => u.uid === ui.selectedAttackerUid);
      computeTargets();
      if (!ui.legalTargetUids.has(uid)) {
        ui.hint = state.enemy.board.some((u) => u.kw === 'guard')
          ? '🛡 A GUARD blocks the way — attack the Guard first!' : '⚔ Illegal target';
        sfx.error(); render(); return;
      }
      clearSelection();
      const events = [];
      if (attack(state, state.player, attacker, unit, events)) await afterPlayerAction(events);
      return;
    }
    if (side === 'player') {
      if (unit.ready && !unit.frozen) {
        ui.selectedAttackerUid = ui.selectedAttackerUid === uid ? null : uid;
        ui.selectedHand = -1; ui.targeting = false;
        sfx.select(); render();
      } else {
        ui.hint = unit.frozen ? `❄ ${unit.name} is frozen this turn`
          : `💤 ${unit.name} cannot attack yet — units wake next turn (⚡ SWIFT attacks at once)`;
        render();
      }
    } else {
      ui.hint = `${unit.name}: ${unit.atk}/${unit.hp}${unit.kw !== 'none' ? ' · ' + unit.kw.toUpperCase() : ''} — ${unit.text}`;
      render();
    }
  },
  async onHero(which) {
    if (ui.phase !== 'player' || busy || overlayShown()) return;
    if (ui.targeting && which === 'enemy') {
      computeTargets();
      if (!ui.heroTargetable) return;
      const index = ui.selectedHand;
      clearSelection();
      const events = [];
      if (castSpell(state, state.player, index, 'hero', events)) await afterPlayerAction(events);
      return;
    }
    if (ui.selectedAttackerUid && which === 'enemy') {
      computeTargets();
      if (!ui.heroTargetable) {
        ui.hint = '🛡 A GUARD blocks the hero — attack the Guard first!';
        sfx.error(); render(); return;
      }
      const attacker = state.player.board.find((u) => u.uid === ui.selectedAttackerUid);
      clearSelection();
      const events = [];
      if (attack(state, state.player, attacker, 'hero', events)) await afterPlayerAction(events);
    }
  },
  async onEndTurn() {
    if (ui.phase !== 'player' || busy || overlayShown()) return;
    busy = true;
    clearSelection();
    ui.phase = 'enemy';
    ui.message = '';
    logLine(`⏎ You end your turn. ${RIVALS[state.rung].name} moves…`);
    sfx.turn();
    render();
    await sleep(520);
    const beginEvents = [];
    beginTurn(state, state.enemy, beginEvents);
    await playEvents(beginEvents);
    if (await checkMatchEnd()) { busy = false; return; }
    for (let step = 0; step < 24; step++) {
      const events = [];
      if (!aiTakeOneAction(state, RIVALS[state.rung], events)) break;
      await playEvents(events);
      if (await checkMatchEnd()) { busy = false; return; }
      await sleep(560);
    }
    state.turn += 1;
    const myEvents = [];
    beginTurn(state, state.player, myEvents);
    ui.phase = 'player';
    ui.message = '';
    await playEvents(myEvents);
    if (await checkMatchEnd()) { busy = false; return; }
    logLine(`🌿 Your turn ${state.turn} — ${state.player.mana} mana. Intent updated: read it, counter it.`);
    sfx.turn();
    busy = false;
    render();
  },
  onDraft(index) {
    if (ui.phase !== 'draft' || !draftPicks[index]) return;
    const id = draftPicks[index];
    state.playerDeckIds.push(id);
    logLine(`🎁 Drafted ${CARDS[id].name} into your deck (${state.playerDeckIds.length} cards).`);
    sfx.combo();
    state.rung += 1;
    startMatch();
  },
  onAction(action) {
    if (action === 'start-campaign') { sfx.turn(); startCampaign(); }
    else if (action === 'how-to') {
      helpReturn = ui.phase === 'player' || ui.phase === 'enemy' ? 'battle' : 'title';
      showOverlay(howToHtml());
    } else if (action === 'back-title') {
      if (helpReturn === 'battle' && (ui.phase === 'player' || ui.phase === 'enemy')) hideOverlay();
      else { ui.phase = 'title'; showOverlay(titleHtml()); }
    } else if (action === 'mute') {
      const nowMuted = setMuted(!isMuted());
      document.getElementById('mute-btn').textContent = nowMuted ? '🔇 Muted' : '🔊 Sound';
      if (!nowMuted) sfx.select();
    }
  },
  onPreview(index) {
    if (ui.phase !== 'player' || busy || overlayShown()) return;
    const card = state.player.hand[index];
    if (!card) return;
    if (ui.selectedHand === index && !ui.targeting) { confirmHandCard(index); return; }
    ui.selectedHand = index;
    ui.selectedAttackerUid = null;
    ui.targeting = false;
    ui.hint = `${card.cost}◆ ${card.name}${card.type === 'unit' ? ` ${card.atk}/${card.hp}` : ' (spell)'} — ${card.text} · Enter/click to play`;
    sfx.select();
    render();
  },
  onConfirm() {
    if (overlayShown()) {
      if (ui.phase === 'title' || ui.phase === 'ended') handlers.onAction('start-campaign');
      return;
    }
    if (ui.selectedHand >= 0 && !ui.targeting) confirmHandCard(ui.selectedHand);
  },
  onCancel() {
    clearSelection();
    render();
  },
  onEmptyClick() {
    if (ui.phase === 'player' && !overlayShown()) { clearSelection(); render(); }
  },
};

// Scale the fixed 1280×720 stage to fit any desktop window.
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);

// Scripted self-test (fixed seed 7, deterministic): a greedy bot plays through
// the real rules and AI, must WIN match 1, draft a card, then finish match 2,
// with a playable 1-mana opening card in both matches — otherwise ok=false.
// Result lands in #autotest-result + document.title.
async function runSelfTest() {
  rng = makeRng(7);
  const report = { seed: 7, steps: [] };
  try {
    startCampaign();
    report.openings = [];
    for (let match = 0; match < 2; match++) {
      report.openings.push({
        match: match + 1, mana: state.player.mana,
        minHandCost: Math.min(...state.player.hand.map((c) => c.cost)),
        hand: state.player.hand.map((c) => `${c.name}(${c.cost})`),
      });
      let guard = 0;
      while (!matchWinner(state) && guard++ < 80) {
        // play every affordable unit, cast simple spells, attack with everything
        let acted = true;
        while (acted && !matchWinner(state)) {
          acted = false;
          // 1) targeted spells: removal, freeze the biggest, buff a ready unit, steal
          for (let i = 0; i < state.player.hand.length && !acted; i++) {
            const c = state.player.hand[i];
            if (c.type !== 'spell' || c.cost > state.player.mana || !spellHasLegalTarget(c)) continue;
            let target = null;
            if (c.effect === 'damage') {
              target = state.enemy.hp <= c.amount ? 'hero'
                : state.enemy.board.filter((u) => u.hp <= c.amount && !u.wardUp).sort((a, b) => b.atk - a.atk)[0] || null;
              if (!target) continue;
            } else if (c.effect === 'freeze') {
              target = [...state.enemy.board].sort((a, b) => b.atk - a.atk)[0];
              if (!target || target.atk < 4) continue;
            } else if (c.effect === 'buff') {
              target = state.player.board.filter((u) => u.ready).sort((a, b) => b.hp - a.hp)[0];
              if (!target) continue;
            } else if (c.effect === 'steal') {
              target = state.enemy.board.filter((u) => u.atk <= 3).sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
              if (!target) continue;
            } else if (c.effect === 'heal' && state.player.hp > 16) continue;
            else if (c.effect === 'aoe' && state.enemy.board.filter((u) => u.hp <= c.amount).length < 2) continue;
            else if (c.effect === 'freezeall' && state.enemy.board.length < 2) continue;
            else if (c.effect === 'buffall' && state.player.board.length < 2) continue;
            const events = [];
            if (castSpell(state, state.player, i, target, events)) {
              await playEvents(events, { animateAttack: false }); acted = true;
            }
          }
          if (acted) continue;
          // 2) play the most expensive affordable unit (bond-chasing)
          const unitIdx = state.player.hand
            .map((c, i) => [c, i])
            .filter(([c]) => c.type === 'unit' && c.cost <= state.player.mana && state.player.board.length < BOARD_MAX)
            .sort((a, b) => (b[0].cost + (state.player.board.some((u) => u.faction === b[0].faction) ? 2 : 0))
                          - (a[0].cost + (state.player.board.some((u) => u.faction === a[0].faction) ? 2 : 0)))[0]?.[1] ?? -1;
          if (unitIdx >= 0) {
            const events = [];
            if (playUnit(state, state.player, unitIdx, events)) {
              await playEvents(events, { animateAttack: false }); acted = true; continue;
            }
          }
          // 3) attack: favourable trade first, else the hero (Guards force themselves)
          const ready = state.player.board.filter((u) => u.ready && !u.frozen);
          for (const attacker of ready) {
            const targets = legalAttackTargets(state, state.player);
            const trade = targets.filter((t) => t !== 'hero' && attacker.atk >= t.hp && t.atk < attacker.hp)
              .sort((a, b) => b.atk - a.atk)[0];
            const target = trade || (targets.includes('hero') ? 'hero' : targets[0]);
            const events = [];
            if (attack(state, state.player, attacker, target, events)) {
              await playEvents(events, { animateAttack: false }); acted = true; break;
            }
          }
        }
        if (matchWinner(state)) break;
        ui.phase = 'player';
        await handlers.onEndTurn();
        if (ui.phase === 'draft' || ui.phase === 'ended') break;
      }
      await checkMatchEnd();
      report.steps.push({
        match: match + 1, winner: matchWinner(state), phase: ui.phase,
        playerHp: state.player.hp, enemyHp: state.enemy.hp, turn: state.turn, score: state.score,
      });
      if (ui.phase === 'draft') { handlers.onDraft(0); report.steps.push({ drafted: state.playerDeckIds.length, rung: state.rung }); }
      else break;
    }
    report.ok =
      report.steps.some((x) => x.match === 1 && x.winner === 'player') &&
      report.steps.some((x) => x.drafted === 31) &&
      report.steps.some((x) => x.match === 2 && x.winner !== null) &&
      report.openings.length === 2 &&
      report.openings.every((o) => o.minHandCost <= o.mana);
  } catch (err) {
    report.ok = false;
    report.error = String(err && err.stack || err);
  }
  const el = document.createElement('div');
  el.id = 'autotest-result';
  el.textContent = JSON.stringify(report);
  document.body.appendChild(el);
  document.title = 'AUTOTEST ' + (report.ok ? 'OK' : 'FAIL');
}

// Boot: a live table behind the title, or a deterministic screenshot state.
function boot() {
  bindInput(handlers);
  fitStage();
  startCampaign(); // real table behind every overlay
  const shot = params.get('shot');
  if (shot === 'cover' || shot === 'combo' || shot === 'end' || shot === 'title') {
    const setup = shot === 'cover' ? setupCoverShot(state)
      : shot === 'combo' ? setupComboShot(state)
      : shot === 'end' ? setupEndShot(state) : setupCoverShot(state);
    ui.phase = 'player';
    ui.message = setup.message || '';
    clearSelection();
    if (setup.selectAttacker) {
      const attacker = state.player.board.find((u) => u.id === setup.selectAttacker);
      if (attacker) ui.selectedAttackerUid = attacker.uid;
    }
    render();
    if (setup.banner && shot !== 'title') comboBanner(setup.banner, true);
    if (shot === 'title') { ui.phase = 'title'; showOverlay(titleHtml()); }
    if (shot === 'end') { ui.phase = 'ended'; showOverlay(endHtml(state, true)); winFlourish(); }
  } else if (params.get('autotest')) {
    runSelfTest();
  } else {
    ui.phase = 'title';
    showOverlay(titleHtml());
    render();
  }
}

boot();
