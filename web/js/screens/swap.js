import { t } from '../i18n.js';
import { S, go, ev } from '../state.js';
import { ic } from '../ui.js';
import * as J from '../juice.js';

const chip = (cls, label, engines) => `<div class="chip3d ${cls}">
  <div class="chip-top"><span class="chip-brand">${label}</span>
    <div class="chip-cores">${engines.map(([icon, name, on]) => `<div class="core ${on ? 'on' : 'off'}">${ic(icon)}<span>${name}</span></div>`).join('')}</div>
  </div></div>`;

// The swap: same day, same tasks, the chip inside changes.
export default {
  idleMs: 60000,
  render(root) {
    const s = S.session;
    const a = s.acts[0];
    root.innerHTML = `<div class="wrap swap-screen">
      <p class="swap-kicker">${t('swap.kicker', { done: a.onTime, total: a.total })}</p>
      <h1 class="title">${t('swap.title')}</h1>
      <div class="chip-stage">
        <div class="pcb"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        ${chip('old', t('swap.old_chip'), [['chip', t('engine.cpu'), true], ['gamepad', t('game.gpu_basic'), true], ['lock', t('game.no_npu'), false]])}
        ${chip('new', t('swap.new_chip'), [['chip', t('engine.cpu'), true], ['gamepad', t('game.gpu_arc'), true], ['sparkle', t('engine.npu'), true]])}
      </div>
      <button class="swap-big pulse-ring">${ic('swap')}<span>${t('round.swap')}</span></button>
      <ul class="engine-lines">
        <li>${ic('chip')}<span><b>${t('engine.cpu')}</b>${t('swap.cpu_line')}</span></li>
        <li>${ic('gamepad')}<span><b>${t('game.gpu_arc')}</b>${t('swap.gpu_line')}</span></li>
        <li>${ic('sparkle')}<span><b>${t('engine.npu')}</b>${t('swap.npu_line')}</span></li>
      </ul>
      <button class="btn primary big replay" hidden>${ic('play')}${t('swap.go')}</button>
      ${s.duel ? `<p class="sub">${t('swap.duel_next')}</p>` : ''}
    </div>`;
    const stage = root.querySelector('.chip-stage');
    const btn = root.querySelector('.swap-big');
    let swapped = false;
    const doSwap = kind => {
      if (swapped) return;
      swapped = true;
      ev(kind === 'tap' ? 'swap_tap' : 'swap_auto');
      btn.hidden = true;
      stage.classList.add('swapping');
      J.sfx('swap');
      J.vibrate([30, 40, 80]);
      setTimeout(() => {
        J.flash('ai');
        const r = stage.getBoundingClientRect();
        J.burst(r.left + r.width / 2, r.top + r.height / 2, J.COLORS.ai, 40);
        J.burst(r.left + r.width / 2, r.top + r.height / 2, J.COLORS.gold, 20);
      }, 1100);
      root.querySelectorAll('.engine-lines li').forEach((li, i) => setTimeout(() => { li.classList.add('in'); J.sfx('hit'); }, 1700 + i * 650));
      setTimeout(() => { root.querySelector('.replay').hidden = false; }, 1700 + 3 * 650);
    };
    btn.addEventListener('click', () => doSwap('tap'));
    root.querySelector('.replay').addEventListener('click', () => go('act', { n: 2 }));
    const auto = setTimeout(() => doSwap('auto'), 9000);
    return () => clearTimeout(auto);
  },
};
