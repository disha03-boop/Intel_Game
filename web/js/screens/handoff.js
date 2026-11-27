import { t } from '../i18n.js';
import { S, go, ev, config, resetToAttract } from '../state.js';
import { ic, esc } from '../ui.js';
import * as J from '../juice.js';

// S13 Handoff: show me on shelf (alerts staff), try it for real (Proof Passport).
export default {
  render(root) {
    const s = S.session;
    const hero = s.rec?.hero;
    const cfg = config();
    root.innerHTML = `<div class="wrap handoff">
      <h1 class="title">${t('handoff.title')}</h1>
      <div class="handoff-btns">
        <button class="big-btn shelf">${ic('shelf')}<b>${t('handoff.shelf')}</b>${hero ? `<small>${esc(hero.shelf_location)}</small>` : ''}</button>
        ${cfg.passport_enabled ? `<button class="big-btn passport">${ic('stamp')}<b>${t('handoff.try')}</b><small>${t('handoff.try_sub')}</small></button>` : ''}
      </div>
      <div class="handoff-msg" hidden></div>
      <button class="btn ghost new">${ic('play')}${t('handoff.new')}</button>
      <p class="caption">${t('handoff.auto')}</p>
    </div>`;
    root.addEventListener('click', e => {
      if (e.target.closest('.shelf')) {
        const msg = root.querySelector('.handoff-msg');
        const skus = [s.rec?.hero, s.rec?.value, s.rec?.stretch].filter(Boolean).map(x => x.sku);
        ev('shelf_tap', { persona: s.persona, skus, shelf: hero?.shelf_location });
        msg.hidden = false;
        msg.innerHTML = `${ic('bell')}<span>${t('handoff.staff_coming', { shelf: esc(hero?.shelf_location || '') })}</span>`;
        const badge = document.getElementById('kiosk-badge');
        badge.innerHTML = `${ic('bell')}<span>${t('badge.shelf', { shelf: esc(hero?.shelf_location || '') })}</span>`;
        badge.hidden = false;
        const r = msg.getBoundingClientRect();
        J.burst(r.left + r.width / 2, r.top, J.COLORS.good, 16);
      }
      if (e.target.closest('.passport')) go('passport');
      if (e.target.closest('.new')) resetToAttract();
    });
  },
};
