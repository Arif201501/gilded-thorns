// input-keyboard-mouse.js — mouse clicks (hand cards, board units, heroes,
// buttons, draft picks) and keyboard play (1–8 select, Enter play, Space/E end
// turn, Esc cancel, H help, M mute). One delegated listener; handlers live in main.

export function bindInput(handlers) {
  const stage = document.getElementById('stage');

  stage.addEventListener('click', (event) => {
    const draft = event.target.closest('[data-draft]');
    if (draft) { handlers.onDraft(Number(draft.dataset.draft)); return; }
    const action = event.target.closest('[data-action]');
    if (action) { handlers.onAction(action.dataset.action); return; }
    if (event.target.closest('#end-turn-btn')) { handlers.onEndTurn(); return; }
    if (event.target.closest('#mute-btn')) { handlers.onAction('mute'); return; }
    if (event.target.closest('#help-btn')) { handlers.onAction('how-to'); return; }
    const hero = event.target.closest('[data-hero]');
    if (hero) { handlers.onHero(hero.dataset.hero); return; }
    const unit = event.target.closest('[data-uid]');
    if (unit) { handlers.onUnit(Number(unit.dataset.uid), unit.dataset.side); return; }
    const hand = event.target.closest('[data-hand]');
    if (hand) { handlers.onHand(Number(hand.dataset.hand)); return; }
    handlers.onEmptyClick();
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '8') handlers.onPreview(Number(key) - 1);
    else if (key === 'enter') handlers.onConfirm();
    else if (key === ' ' || key === 'e') { event.preventDefault(); handlers.onEndTurn(); }
    else if (key === 'escape') handlers.onCancel();
    else if (key === 'h') handlers.onAction('how-to');
    else if (key === 'm') handlers.onAction('mute');
  });
}
