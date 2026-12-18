// render-table.js — draws the whole table from state: both hands, both boards,
// hero panels with big life totals, mana pips, the campaign ladder, the readable
// AI intent, score, hint bar and battle log. Cards carry cost / attack / health
// as large corner badges and their faction as colour + shape, readable at thumbnail.

import { FACTIONS, KEYWORDS, RIVALS } from './cards-data.js';

const KW_ICON = {
  guard: '🛡', swift: '⚡', pierce: '🗡', thorns: '🌵', ward: '🔮', bloom: '🌸',
  surge: '🌊', chill: '❄', frenzy: '😤', gild: '★', none: '✨',
};
const SPELL_ICON = {
  damage: '🔥', aoe: '🌧', heal: '💚', draw: '🃏', mana: '💎',
  freeze: '❄', freezeall: '🧊', buff: '🔥', buffall: '🌿', steal: '★',
};

// Procedural card art: layered faction-colour SVG silhouettes, seeded by card id,
// so every one of the 44 cards has its own face without any image files.
function artSvg(card) {
  const f = FACTIONS[card.faction];
  let h = 0;
  for (const ch of card.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const variant = h % 6;
  const cx = 50 + (h % 17) - 8;
  const shapes = [
    `<circle cx="${cx}" cy="34" r="17" fill="${f.color}"/><path d="M14 74 L50 30 L86 74 Z" fill="${f.dark}" opacity=".85"/><circle cx="${cx - 6}" cy="31" r="3" fill="#fff"/><circle cx="${cx + 6}" cy="31" r="3" fill="#fff"/>`,
    `<path d="M50 8 L74 46 L50 78 L26 46 Z" fill="${f.color}"/><path d="M50 22 L63 46 L50 66 L37 46 Z" fill="${f.dark}" opacity=".8"/><circle cx="50" cy="42" r="4" fill="#fff"/>`,
    `<ellipse cx="50" cy="52" rx="30" ry="20" fill="${f.color}"/><circle cx="50" cy="30" r="14" fill="${f.color}"/><path d="M36 20 L28 6 L44 14 Z M64 20 L72 6 L56 14 Z" fill="${f.dark}"/><circle cx="45" cy="29" r="3" fill="#14202b"/><circle cx="55" cy="29" r="3" fill="#14202b"/>`,
    `<path d="M12 78 Q30 26 50 44 Q70 26 88 78 Z" fill="${f.color}"/><circle cx="50" cy="34" r="11" fill="${f.dark}"/><circle cx="46" cy="33" r="2.6" fill="#fff"/><circle cx="54" cy="33" r="2.6" fill="#fff"/>`,
    `<rect x="30" y="18" width="40" height="52" rx="12" fill="${f.color}"/><path d="M30 30 L16 14 L38 20 Z M70 30 L84 14 L62 20 Z" fill="${f.dark}"/><circle cx="42" cy="40" r="3.4" fill="#14202b"/><circle cx="58" cy="40" r="3.4" fill="#14202b"/><path d="M40 56 Q50 63 60 56" stroke="#14202b" stroke-width="3" fill="none"/>`,
    `<path d="M50 6 L60 34 L90 36 L66 54 L74 84 L50 66 L26 84 L34 54 L10 36 L40 34 Z" fill="${f.color}"/><circle cx="50" cy="46" r="9" fill="${f.dark}"/><circle cx="50" cy="46" r="3.4" fill="#fff"/>`,
  ];
  return `<svg viewBox="0 0 100 86" class="card-art" aria-hidden="true">
    <rect width="100" height="86" fill="${f.dark}"/>
    <circle cx="82" cy="14" r="20" fill="${f.color}" opacity=".28"/>
    <circle cx="12" cy="76" r="16" fill="${f.color}" opacity=".2"/>
    ${shapes[variant]}
    <text x="88" y="80" font-size="17" fill="${f.color}" text-anchor="middle" font-weight="bold">${f.shape}</text>
  </svg>`;
}

export function cardHtml(card, opts = {}) {
  const f = FACTIONS[card.faction];
  const classes = ['card', 'faction-' + card.faction];
  if (card.type === 'spell') classes.push('spell-card');
  if (opts.playable) classes.push('playable');
  if (opts.selected) classes.push('selected');
  if (opts.ready) classes.push('ready');
  if (opts.targetable) classes.push('targetable');
  if (opts.frozen) classes.push('frozen');
  if (opts.exhausted) classes.push('exhausted');
  if (opts.small) classes.push('card-small');
  const kw = card.type === 'spell'
    ? `<div class="card-kw">${SPELL_ICON[card.effect] || '✨'} SPELL</div>`
    : (card.kw !== 'none' ? `<div class="card-kw" title="${KEYWORDS[card.kw]}">${KW_ICON[card.kw]} ${card.kw.toUpperCase()}</div>` : '<div class="card-kw dim">—</div>');
  const stats = card.type === 'spell'
    ? `<div class="stat-badge spell-badge">${card.amount || SPELL_ICON[card.effect] || '✨'}</div>`
    : `<div class="stat-badge atk-badge" title="Attack">⚔${card.atk}</div>
       <div class="stat-badge hp-badge ${card.hp < card.maxHp ? 'hurt' : ''}" title="Health">♥${card.hp}</div>`;
  const ward = card.wardUp ? '<div class="ward-ring" title="Ward up">🔮</div>' : '';
  const frozenTag = card.frozen ? '<div class="frozen-tag">❄ FROZEN</div>' : '';
  return `<div class="${classes.join(' ')}" ${opts.attrs || ''} role="button" tabindex="-1"
      aria-label="${card.name}, cost ${card.cost}${card.type === 'unit' ? `, ${card.atk} attack, ${card.hp} health` : ''}">
    <div class="cost-gem" title="Mana cost">${card.cost}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-faction" style="color:${f.color}">${f.shape} ${f.name.toUpperCase()}</div>
    ${artSvg(card)}
    ${kw}
    <div class="card-text">${card.text}</div>
    ${stats}${ward}${frozenTag}
  </div>`;
}

function heroHtml(side, rivalFace, targetable, isTurn) {
  const pct = Math.max(0, Math.min(100, (side.hp / side.maxHp) * 100));
  return `<div class="hero ${side.isPlayer ? 'hero-player' : 'hero-enemy'} ${targetable ? 'targetable' : ''} ${isTurn ? 'hero-turn' : ''}"
      data-hero="${side.isPlayer ? 'player' : 'enemy'}">
    <div class="hero-face">${rivalFace}</div>
    <div class="hero-main">
      <div class="hero-name">${side.name}</div>
      <div class="hp-bar"><div class="hp-fill" style="width:${pct}%"></div></div>
      <div class="hero-sub">🃏 deck ${side.deck.length} · hand ${side.hand.length}</div>
    </div>
    <div class="hero-hp" title="Life total">♥ ${Math.max(side.hp, 0)}</div>
  </div>`;
}

function manaHtml(side) {
  let pips = '';
  for (let i = 0; i < 8; i++)
    pips += `<span class="mana-pip ${i < side.mana ? 'full' : i < side.maxMana ? 'spent' : 'locked'}">◆</span>`;
  return `<div class="mana-row" title="Mana">${pips}<span class="mana-num">${side.mana}/${side.maxMana}</span></div>`;
}

function ladderHtml(rung, wins, losses) {
  return RIVALS.map((r, i) => {
    const state = i < rung ? 'cleared' : i === rung ? 'current' : 'locked';
    const mark = i < rung ? '✔' : i === rung ? '⚔' : '🔒';
    return `<div class="ladder-row ${state}"><span class="ladder-mark">${mark}</span>
      <span class="ladder-face">${r.face}</span>
      <span class="ladder-name">${r.name}</span><span class="ladder-hp">♥${r.hp}</span></div>`;
  }).join('') + `<div class="ladder-record">Matches won ${wins} · lost ${losses}</div>`;
}

// ui: { selectedHand, selectedAttackerUid, spellTargeting, legalTargetUids:Set,
//       heroTargetable, hint, phase, intent, message }
export function renderTable(state, ui) {
  const $ = (id) => document.getElementById(id);
  const rival = RIVALS[state.rung];

  $('opp-hand').innerHTML = state.enemy.hand.map((_, i) =>
    `<div class="card-back" style="--i:${i}"><span>▲◆●★</span></div>`).join('')
    || '<div class="empty-note">no cards</div>';

  const boardCard = (u, mine) => cardHtml(u, {
    attrs: `data-uid="${u.uid}" data-side="${mine ? 'player' : 'enemy'}"`,
    ready: mine && u.ready && ui.phase === 'player',
    selected: ui.selectedAttackerUid === u.uid,
    targetable: ui.legalTargetUids.has(u.uid),
    frozen: u.frozen,
    exhausted: mine && !u.ready && ui.phase === 'player',
  });
  $('opp-board').innerHTML = state.enemy.board.map((u) => boardCard(u, false)).join('')
    || '<div class="board-empty">— enemy board empty: strike the hero! —</div>';
  $('my-board').innerHTML = state.player.board.map((u) => boardCard(u, true)).join('')
    || '<div class="board-empty">— your board is empty: play a unit (keys 1–8, then click) —</div>';

  $('my-hand').innerHTML = state.player.hand.map((c, i) => cardHtml(c, {
    attrs: `data-hand="${i}"`,
    playable: ui.phase === 'player' && c.cost <= state.player.mana &&
      (c.type === 'spell' || state.player.board.length < 5),
    selected: ui.selectedHand === i,
  })).join('') || '<div class="empty-note">hand empty</div>';

  $('enemy-hero-slot').innerHTML = heroHtml(state.enemy, rival.face, ui.heroTargetable, ui.phase === 'enemy');
  $('player-hero-slot').innerHTML = heroHtml(state.player, '🌿', false, ui.phase === 'player');
  $('enemy-mana').innerHTML = manaHtml(state.enemy);
  $('player-mana').innerHTML = manaHtml(state.player);

  $('intent-box').innerHTML = ui.intent
    ? `<div class="intent-title">${ui.intent.icon} ${ui.intent.title}</div><div class="intent-counter">${ui.intent.counter}</div>`
    : '';
  $('ladder').innerHTML = ladderHtml(state.rung, state.wins, state.losses);
  $('score-box').innerHTML =
    `<div class="score-big">🌵 ${state.score}</div><div class="score-sub">thorns · combo ×${state.combo} · turn ${state.turn}</div>
     <div class="score-sub">deck ${state.playerDeckIds.length} cards · match ${state.rung + 1}/5</div>`;
  $('hint-bar').textContent = ui.hint;
  $('log').innerHTML = state.log.slice(-9).map((l) => `<div class="log-line">${l}</div>`).join('');
  $('log').scrollTop = $('log').scrollHeight;

  const endBtn = $('end-turn-btn');
  endBtn.disabled = ui.phase !== 'player';
  endBtn.textContent = ui.phase === 'player' ? 'END TURN ⏎' : ui.phase === 'enemy' ? 'RIVAL THINKING…' : '—';
  $('rival-taunt').textContent = ui.message || '';
}
