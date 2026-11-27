import { t, inr } from '../i18n.js';
import { S, go, ev } from '../state.js';
import { laptopSVG, colourName, esc, ic } from '../ui.js';
import * as J from '../juice.js';

// S3 Gut Pick: only colour, price and thickness are visible.
export default {
  render(root) {
    const cards = S.bundle.gut_cards;
    root.innerHTML = `<div class="wrap">
      <div class="countdown"><b>5</b></div>
      <h1 class="title">${t('gut.title')}</h1>
      <div class="gut-grid">${cards.map(c => `<button class="gut-card" data-id="${c.id}">
        ${laptopSVG(c.colour)}
        <span class="g-colour">${esc(colourName(c.colour))}</span>
        <b class="g-price">${inr(c.price_inr)}</b>
        <span class="g-thin">${ic('ruler')}${c.thickness_mm} mm</span>
      </button>`).join('')}</div>
    </div>`;
    const cd = root.querySelector('.countdown b');
    let left = 5, picked = false;
    const timer = setInterval(() => {
      left--;
      if (left > 0) cd.textContent = left;
      else { cd.textContent = t('gut.pick_one'); root.querySelector('.countdown').classList.add('late'); clearInterval(timer); }
    }, 1000);
    root.addEventListener('click', e => {
      const b = e.target.closest('.gut-card');
      if (!b || picked) return;
      picked = true;
      S.session.gut = b.dataset.id;
      b.classList.add('picked');
      const r = b.getBoundingClientRect();
      J.burst(r.left + r.width / 2, r.top + r.height / 2, J.COLORS.gold, 16);
      J.sfx('tap');
      ev('gut_pick', { card: b.dataset.id, seconds: 5 - left });
      const card = S.bundle.gut_cards.find(c => c.id === b.dataset.id);
      b.insertAdjacentHTML('beforeend', `<span class="looks-stamp">${t('gut.looks')}</span>`);
      root.querySelector('.countdown').innerHTML = `<b class="gut-says">${t(card.engine === 'none' ? 'gut.now_legs' : 'gut.good_eye')}</b>`;
      root.querySelectorAll('.gut-card:not(.picked)').forEach(c => c.classList.add('dim'));
      setTimeout(() => go('intro'), 2200);
    });
    return () => clearInterval(timer);
  },
};
