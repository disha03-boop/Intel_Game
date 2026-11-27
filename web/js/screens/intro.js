import { t } from '../i18n.js';
import { S, go } from '../state.js';
import { ic } from '../ui.js';
import { SCENES, QUICK_SCENES } from '../sim.js';

const SCENE_ICONS = { lecture: 'book', interview: 'users', reel: 'film', game: 'gamepad', future: 'calendar' };

// S4 Your day: the moments the shopper will live twice, once per laptop.
export default {
  render(root) {
    const s = S.session;
    const scenes = SCENES.filter(x => s.mode !== 'quick' || QUICK_SCENES.includes(x.id));
    root.innerHTML = `<div class="wrap intro">
      <p class="swap-kicker">${t('intro.kicker')}</p>
      <h1 class="title">${t('intro.title')}</h1>
      <div class="day-cards">${scenes.map((x, i) => `<div class="day-card" style="animation-delay:${i * 160}ms">
        <span class="dc-clock">${t(`scene.${x.id}.clock`)}</span>${ic(SCENE_ICONS[x.id])}<b>${t(`scene.${x.id}.title`)}</b></div>`).join('')}</div>
      <div class="two-laps">
        <div><span class="n">1</span>${t('intro.first')}</div>
        <div><span class="n">2</span>${t('intro.second')}</div>
      </div>
      <button class="btn primary big go">${ic('play')}${t('intro.go')}</button>
    </div>`;
    root.querySelector('.go').addEventListener('click', () => go('act', { n: 1 }));
  },
};
