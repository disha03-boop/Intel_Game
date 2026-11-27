import { t, setLang, getLang, LANGS } from '../i18n.js';
import { go, newSession, config } from '../state.js';
import { ic } from '../ui.js';
import * as J from '../juice.js';

const pref = (k, on) => { document.documentElement.classList.toggle(k, on); localStorage.setItem('lvl_' + k, on ? '1' : '0'); };

// S1 Start: language, Solo or Duel, one tap Start.
export default {
  render(root) {
    let duel = false;
    let quick = (localStorage.getItem('lvl_mode_override') || config().default_mode) === 'quick';
    const draw = () => {
      root.innerHTML = `<div class="wrap">
        <div class="lang-row">${LANGS.map(c => `<button class="chip ${getLang() === c ? 'on' : ''}" data-lang="${c}">${t('langs.' + c)}</button>`).join('')}</div>
        <h1 class="title">${t('start.title')}</h1>
        <div class="mode-cards">
          <button class="mode-card ${duel ? '' : 'on'}" data-duel="0">${ic('user')}<b>${t('start.solo')}</b><small>${t('start.solo_sub')}</small></button>
          <button class="mode-card ${duel ? 'on' : ''}" data-duel="1">${ic('users')}<b>${t('start.duel')}</b><small>${t('start.duel_sub')}</small></button>
        </div>
        ${duel ? '' : `<button class="chip quick ${quick ? 'on' : ''}" data-quick>${ic('clock')}${t('start.quick')}</button>`}
        <button class="btn primary big go">${ic('play')}<span>${t('start.go')}</span></button>
        <div class="a11y-row">
          <button class="chip small" data-pref="large-text">${ic('text-size')}${t('start.bigger_text')}</button>
          <button class="chip small" data-pref="lefty">${ic('hand')}${t('start.left_hand')}</button>
        </div>
      </div>`;
      root.querySelectorAll('[data-pref]').forEach(b => b.classList.toggle('on', document.documentElement.classList.contains(b.dataset.pref)));
    };
    draw();
    root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      J.sfx('tap');
      if (b.dataset.lang) { setLang(b.dataset.lang); draw(); }
      else if (b.dataset.duel) { duel = b.dataset.duel === '1'; draw(); }
      else if (b.hasAttribute('data-quick')) { quick = !quick; draw(); }
      else if (b.dataset.pref) { pref(b.dataset.pref, !document.documentElement.classList.contains(b.dataset.pref)); draw(); }
      else if (b.classList.contains('go')) {
        newSession({ mode: quick ? 'quick' : 'standard', duel, lang: getLang() });
        go('intent');
      }
    });
  },
};
