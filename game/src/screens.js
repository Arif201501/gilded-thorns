// screens.js — full-table screens over the board: title + campaign ladder,
// how-to-play, the draft reward between matches, and the Two Fates end screen
// (VICTORY and DEFEAT panels side by side, the earned one lit gold).

import { CARDS, RIVALS } from './cards-data.js';
import { cardHtml } from './render-table.js';

export function showOverlay(html) {
  const el = document.getElementById('overlay');
  el.innerHTML = html;
  el.classList.add('show');
}
export function hideOverlay() {
  const el = document.getElementById('overlay');
  el.classList.remove('show');
  el.innerHTML = '';
}
export function overlayShown() {
  return document.getElementById('overlay').classList.contains('show');
}

function ladderCards() {
  return RIVALS.map((r, i) => `<div class="title-rival">
      <div class="title-rival-face">${r.face}</div>
      <div class="title-rival-name">${r.name}</div>
      <div class="title-rival-sub">${r.title} · ♥${r.hp}</div>
    </div>`).join('');
}

export function titleHtml() {
  return `<div class="screen title-screen">
    <div class="title-shapes"><span class="c-thorn">▲</span><span class="c-ember">◆</span><span class="c-tide">●</span><span class="c-gilt">★</span></div>
    <h1 class="game-title">GILDED<br>THORNS</h1>
    <p class="title-tag">A 44-card duelling game of four gardens. Bond your factions into combos,
      read the rival's telegraphed intent, draft a stronger deck after every win,
      and climb five rivals to the throne.</p>
    <div class="title-ladder">${ladderCards()}</div>
    <div class="title-rules">
      <span>🃏 44 unique cards</span><span>▲◆●★ 4 factions</span><span>🌸 bond combos</span>
      <span>👁 readable AI intent</span><span>🎁 draft rewards</span><span>⌨ keyboard + mouse</span>
    </div>
    <div class="screen-buttons">
      <button class="big-btn gold" data-action="start-campaign">⚔ START CAMPAIGN</button>
      <button class="big-btn" data-action="how-to">📖 HOW TO PLAY</button>
    </div>
    <p class="title-foot">Click a glowing card to play it · click a ready unit, then a target, to attack · Space ends turn</p>
  </div>`;
}

export function howToHtml() {
  return `<div class="screen help-screen">
    <h2>📖 HOW TO PLAY</h2>
    <div class="help-grid">
      <div><b>🎯 Goal</b><p>Reduce the rival hero's ♥ to 0 before yours falls. Win all 5 ladder matches to take the throne. Lose a match and the campaign ends — retry from Rival 1 with a fresh deck.</p></div>
      <div><b>◆ Mana</b><p>You gain +1 max mana each turn (up to 8) and refill. Card cost is the blue gem. Play units onto your board (max 5) and cast spells.</p></div>
      <div><b>⚔ Combat</b><p>Units attack from the turn after they are played (⚡ SWIFT attacks at once). Click a glowing ready unit, then an enemy unit or the rival hero. Attacker and defender deal their ⚔ to each other. 🛡 GUARD must be attacked first.</p></div>
      <div><b>🌸 Faction Bond combos</b><p>Play a unit beside a same-faction ally (▲ Thorn, ◆ Ember, ● Tide, ★ Gilt) and it gains +1/+1. Three of a faction = FULL BLOOM: draw a card and heal 2.</p></div>
      <div><b>👁 Read the intent</b><p>The rival's next-turn plan is shown in the Intent box, with its counter. Guard up before a hero strike, spread out before area damage, freeze the big summon.</p></div>
      <div><b>🎁 Draft</b><p>After each win, heal 6 and draft 1 of 3 cards into your deck. Your deck grows stronger as rivals do.</p></div>
      <div><b>⌨ Keys</b><p>1–8 select a hand card · click again / Enter to play · Space or E ends turn · Esc cancels · H help · M mute.</p></div>
      <div><b>🌵 Score</b><p>Thorns: damage to the rival, kills, bonds and full blooms all score. Chase a bigger number next run.</p></div>
    </div>
    <div class="screen-buttons"><button class="big-btn gold" data-action="back-title">← BACK</button>
    <button class="big-btn" data-action="start-campaign">⚔ START CAMPAIGN</button></div>
  </div>`;
}

export function draftHtml(state, choices) {
  const beaten = RIVALS[state.rung];
  const cards = choices.map((id, i) =>
    `<div class="draft-choice" data-draft="${i}">${cardHtml({ ...CARDS[id], hp: CARDS[id].hp, maxHp: CARDS[id].hp, wardUp: false }, {})}
      <button class="big-btn gold draft-btn" data-draft="${i}">DRAFT ${CARDS[id].name}</button></div>`).join('');
  const next = RIVALS[state.rung + 1];
  return `<div class="screen draft-screen">
    <h2 class="draft-title">🏆 VICTORY over ${beaten.name}!</h2>
    <p class="draft-sub">“${beaten.lose}” · You heal ♥6 (now ${state.player.hp}) · 🌵 ${state.score} thorns · combo ×${state.combo}</p>
    <p class="draft-sub">🎁 <b>Draft 1 of 3</b> into your deck (${state.playerDeckIds.length} cards), then face ${next.face} <b>${next.name}</b> (♥${next.hp}).</p>
    <div class="draft-row">${cards}</div>
  </div>`;
}

// The end screen always shows both fates; the one you earned burns gold,
// the other stays readable beneath — victory and defeat on one ledger.
export function endHtml(state, victory) {
  const rival = RIVALS[state.rung];
  const cleared = victory ? 5 : state.rung;
  return `<div class="screen end-screen">
    <h2 class="end-headline ${victory ? 'win' : 'lose'}">${victory ? '🏆 VICTORY — THE THRONE IS YOURS' : '💀 DEFEAT — THE THORNS CLAIM YOU'}</h2>
    <p class="end-sub">${victory
      ? '“The thorns… choose you?!” — Veskar, dethroned. Four gardens bloom under one gardener.'
      : `${rival.face} ${rival.name} stands over your fallen garden. “${rival.taunt}”`}</p>
    <div class="two-fates">
      <div class="fate fate-win ${victory ? 'earned' : 'dim'}">
        <div class="fate-title">🏆 VICTORY</div>
        <div class="fate-big">♥ ${Math.max(state.player.hp, 0)} &nbsp;·&nbsp; 🌵 ${state.score}</div>
        <div class="fate-lines">Ladder cleared ${cleared}/5 rivals<br>
        Matches won ${state.wins} · best combo ×${state.combo}<br>
        Final deck ${state.playerDeckIds.length} cards · ${state.turn} turns in the last duel</div>
      </div>
      <div class="fate fate-lose ${victory ? 'dim' : 'earned'}">
        <div class="fate-title">💀 DEFEAT</div>
        <div class="fate-big">♥ 0 &nbsp;·&nbsp; ${rival.face} ${rival.name}</div>
        <div class="fate-lines">${victory
          ? `Matches lost ${state.losses} · undefeated run<br>The fate you dodged — this time.`
          : `Matches lost ${state.losses} · fell at Rival ${state.rung + 1}/5<br>Draft earlier, guard the intent, try again.`}<br>
        Every defeat teaches the garden.</div>
      </div>
    </div>
    <div class="screen-buttons">
      <button class="big-btn gold" data-action="start-campaign">↻ ${victory ? 'PLAY AGAIN' : 'RETRY CAMPAIGN'}</button>
      <button class="big-btn" data-action="back-title">TITLE</button>
    </div>
  </div>`;
}

export function matchBannerHtml(text, sub) {
  return `<div class="match-banner"><div class="match-banner-text">${text}</div><div class="match-banner-sub">${sub}</div></div>`;
}
