// animations.js — feel: deal flips, play snaps, attack lunges, floating damage
// numbers, screen shake, combo banners and the golden petal win flourish.
// All motion is CSS/WAAPI on the real DOM cards; nothing is faked in screenshots.

export function floatText(anchorEl, text, className) {
  if (!anchorEl) return;
  const stage = document.getElementById('stage');
  const a = anchorEl.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'floater ' + className;
  el.textContent = text;
  el.style.left = (a.left - s.left + a.width / 2) + 'px';
  el.style.top = (a.top - s.top + a.height / 3) + 'px';
  stage.appendChild(el);
  el.animate([
    { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
    { transform: 'translate(-50%,-90%) scale(1.25)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%,-190%) scale(1)', opacity: 0 },
  ], { duration: 1150, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => el.remove();
}

export function lunge(attackerEl, targetEl) {
  if (!attackerEl || !targetEl) return Promise.resolve();
  const a = attackerEl.getBoundingClientRect();
  const b = targetEl.getBoundingClientRect();
  const dx = (b.left + b.width / 2) - (a.left + a.width / 2);
  const dy = (b.top + b.height / 2) - (a.top + a.height / 2);
  attackerEl.style.zIndex = 60;
  const anim = attackerEl.animate([
    { transform: 'translate(0,0) scale(1)' },
    { transform: `translate(${dx * 0.72}px,${dy * 0.72}px) scale(1.12) rotate(${dx > 0 ? 4 : -4}deg)`, offset: 0.42 },
    { transform: `translate(${dx * 0.6}px,${dy * 0.6}px) scale(1.05)`, offset: 0.58 },
    { transform: 'translate(0,0) scale(1)' },
  ], { duration: 460, easing: 'cubic-bezier(.3,.7,.3,1)' });
  const timeout = new Promise((r) => setTimeout(r, 540));
  return Promise.race([anim.finished.catch(() => {}), timeout])
    .then(() => { attackerEl.style.zIndex = ''; });
}

export function shake(el, strength = 6) {
  if (!el) return;
  el.animate([
    { transform: 'translate(0,0)' },
    { transform: `translate(${-strength}px,${strength / 2}px)` },
    { transform: `translate(${strength}px,${-strength / 2}px)` },
    { transform: `translate(${-strength / 2}px,0)` },
    { transform: 'translate(0,0)' },
  ], { duration: 300, easing: 'ease-out' });
}

export function snapIn(el) {
  if (!el) return;
  el.animate([
    { transform: 'translateY(46px) scale(1.18) rotate(-3deg)', opacity: 0.4 },
    { transform: 'translateY(-6px) scale(1.04)', opacity: 1, offset: 0.65 },
    { transform: 'translateY(0) scale(1)' },
  ], { duration: 340, easing: 'cubic-bezier(.2,1.4,.4,1)' });
}

export function dealFlip(el, index) {
  if (!el) return;
  el.animate([
    { transform: 'translateY(-70px) rotateY(90deg) scale(.8)', opacity: 0 },
    { transform: 'translateY(0) rotateY(0) scale(1)', opacity: 1 },
  ], { duration: 420, delay: index * 90, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' });
}

let bannerTimer = null;
export function comboBanner(text, sticky = false) {
  const el = document.getElementById('combo-banner');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(bannerTimer);
  if (!sticky) bannerTimer = setTimeout(() => el.classList.remove('show'), 1900);
}

// Golden petals + faction shapes rain over the victory screen.
export function winFlourish() {
  const stage = document.getElementById('stage');
  const shapes = ['▲', '◆', '●', '★', '🌸', '✦'];
  const colors = ['#46c46a', '#ff7a3c', '#3fa9e0', '#f2c14e', '#ffd97a'];
  for (let i = 0; i < 90; i++) {
    const p = document.createElement('div');
    p.className = 'petal';
    p.textContent = shapes[i % shapes.length];
    p.style.left = (Math.random() * 100) + '%';
    p.style.color = colors[i % colors.length];
    p.style.fontSize = (13 + Math.random() * 22) + 'px';
    stage.appendChild(p);
    p.animate([
      { transform: 'translateY(-40px) rotate(0deg)', opacity: 1 },
      { transform: `translateY(760px) translateX(${(Math.random() - 0.5) * 220}px) rotate(${360 + Math.random() * 540}deg)`, opacity: 0.9 },
    ], { duration: 2600 + Math.random() * 2200, delay: Math.random() * 900, easing: 'cubic-bezier(.3,.6,.6,1)', fill: 'backwards' })
      .onfinish = () => p.remove();
  }
}

export function defeatDim() {
  const stage = document.getElementById('stage');
  stage.animate([{ filter: 'saturate(1)' }, { filter: 'saturate(.25) brightness(.75)' }], { duration: 900, fill: 'forwards' });
}
