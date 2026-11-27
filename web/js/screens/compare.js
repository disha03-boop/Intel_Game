import { t } from '../i18n.js';
import { S, go, ev } from '../state.js';
import { ic, esc } from '../ui.js';

// S11 Compare (opt-in, behind compare_enabled). Every row comes from claim C11.
export default {
  render(root) {
    const rows = t('compare.rows');
    const apps = S.bundle.app_compat.apps.filter(a => a.verified);
    ev('compare_open');
    root.innerHTML = `<div class="wrap compare">
      <h1 class="title">${t('compare.title')}</h1>
      <div class="cmp-rows">${rows.map(r => `<div class="cmp-row">
        <b>${r.k}</b><span class="other">${r.other}</span><span class="intel">${ic('chip')}${r.intel}</span></div>`).join('')}
        <div class="cmp-row closing">${ic('check')}<b>${t('compare.closing')}</b></div>
      </div>
      <h2>${t('compare.apps')}</h2>
      <div class="app-chips">${apps.map(a => `<button class="chip" data-app="${esc(a.id)}">${ic(a.kind === 'game' ? 'gamepad' : 'grid')}${esc(a.name)}</button>`).join('')}</div>
      <p class="caption">${t('compare.note')}</p>
      <div class="actions">
        <button class="btn ghost back">${t('ui.back')}</button>
        <button class="btn primary next">${t('ui.next')}${ic('arrow')}</button>
      </div></div>`;
    root.addEventListener('click', e => {
      const a = e.target.closest('[data-app]');
      if (a && !a.classList.contains('on')) { a.classList.add('on'); a.insertAdjacentHTML('beforeend', `<em>${ic('check')}${t('compare.runs')}</em>`); }
      if (e.target.closest('.back')) go('match');
      if (e.target.closest('.next')) go('finish');
    });
  },
};
