import { t } from '../i18n.js';
import { S, config, resetToAttract } from '../state.js';
import { ic, esc, modal } from '../ui.js';
import { staffApi, staffToken } from '../api.js';
import { askPin } from '../staff/staff.js';
import * as J from '../juice.js';

const ICONS = { offline: 'wifi-off', cool: 'fan', sticker: 'tag' };

function recorded(id) {
  const frames = t(`passport.${id}.demo`);
  const m = modal(`<div class="recorded"><span class="rec-label">${ic('film')}${t('passport.recorded')}</span>
    <div class="rec-screen">${ic(ICONS[id], 'rec-ic')}<p class="rec-text"></p><div class="rec-bar"><i></i></div></div></div>`);
  const text = m.el.querySelector('.rec-text');
  let i = 0;
  const tick = () => { text.textContent = frames[i % frames.length]; i++; };
  tick();
  const timer = setInterval(tick, 8000 / frames.length);
  m.el.addEventListener('click', () => clearInterval(timer));
}

// Proof Passport: three hands-on stamps on the real demo laptop, stamped by staff.
export default {
  idleMs: 180000,
  render(root) {
    const s = S.session;
    const cfg = config();
    const live = cfg.live_proof_enabled && Object.values(cfg.demo_checklist || {}).every(Boolean);
    const stamps = S.bundle.proof_cards.stamps;
    s.stamps = s.stamps || {};
    const draw = () => {
      root.innerHTML = `<div class="wrap passport">
        <h1 class="title">${t('passport.title')}</h1>
        <span class="live-label ${live ? 'live' : 'rec'}">${ic(live ? 'chip' : 'film')}${t(live ? 'passport.live' : 'passport.recorded')}</span>
        <div class="stamps">${stamps.map(st => `<div class="stamp-card ${s.stamps[st.id] ? 'done' : ''}">
          <div class="stamp-ic">${ic(s.stamps[st.id] ? 'check' : ICONS[st.id])}</div>
          <h3>${t(`passport.${st.id}.title`)}</h3>
          <ol>${t(`passport.${st.id}.steps`).map(x => `<li>${x}</li>`).join('')}</ol>
          ${s.stamps[st.id] ? `<b class="stamped">${t('passport.stamped')}</b>` : `
            ${live ? '' : `<button class="chip play-rec" data-id="${st.id}">${ic('play')}${t('passport.watch')}</button>`}
            <button class="btn small stamp-btn" data-id="${st.id}">${ic('stamp')}${t('passport.stamp_btn')}</button>`}
        </div>`).join('')}</div>
        ${cfg.reward_text ? `<p class="reward">${ic('gift')}${esc(cfg.reward_text)}</p>` : ''}
        <p class="msg"></p>
        <button class="btn primary done">${t('passport.done')}</button>
      </div>`;
    };
    draw();
    root.addEventListener('click', async e => {
      const rec = e.target.closest('.play-rec');
      if (rec) recorded(rec.dataset.id);
      const b = e.target.closest('.stamp-btn');
      if (b) {
        const id = b.dataset.id;
        try {
          if (!staffToken()) await askPin();
          await staffApi('/stamp', { session_id: s.id, stamp: id, staff_id: S.staffId });
          s.stamps[id] = true;
          draw();
          J.sfx('win');
          J.flash('gold');
        } catch (err) {
          root.querySelector('.msg').textContent = t('passport.error');
        }
      }
      if (e.target.closest('.done')) resetToAttract();
    });
  },
};
