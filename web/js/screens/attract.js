import { t } from '../i18n.js';
import { S, go, config } from '../state.js';
import { ic, esc, laptopSVG } from '../ui.js';
import { getLeaderboard } from '../api.js';

const LINE_ICONS = ['wifi-off', 'battery-low', 'clock', 'skull'];

// S0 Attract loop: a laptop dying, today's best survivor, pulsing Start.
export default {
  render(root) {
    const cfg = config();
    const lines = t('attract.lines');
    root.innerHTML = `<div class="attract">
      ${cfg.header_logo ? `<img class="logo" src="${esc(cfg.header_logo)}" alt="">` : ''}
      <div class="att-stage">
        <div class="att-laptop">${laptopSVG('Graphite')}<div class="att-glitch"></div></div>
        <div class="att-line"><span class="att-ic"></span><b></b></div>
      </div>
      <h1 class="brand">${t('app.looks')} <em>${t('app.vs')}</em> ${t('app.legs')}</h1>
      <p class="tagline">${t('app.tagline')}</p>
      <button class="btn primary start-btn pulse">${ic('play')}<span>${t('attract.start')}</span></button>
      <div class="att-best">${ic('trophy')}<span>${t('attract.best_none')}</span></div>
      <div class="att-staff">${ic('target')}<span>${t('attract.staff', { score: cfg.staff_score })}</span></div>
      ${cfg.reward_text ? `<div class="att-reward">${ic('gift')}<span>${esc(cfg.reward_text)}</span></div>` : ''}
    </div>`;
    const line = root.querySelector('.att-line');
    const lap = root.querySelector('.att-laptop');
    let i = 0;
    const show = () => {
      line.querySelector('.att-ic').innerHTML = ic(LINE_ICONS[i % LINE_ICONS.length]);
      line.querySelector('b').textContent = lines[i % lines.length];
      line.classList.remove('in');
      void line.offsetWidth;
      line.classList.add('in');
      lap.dataset.stage = i % lines.length;
      i++;
    };
    show();
    const timer = setInterval(show, 1500);
    getLeaderboard().then(list => {
      if (list[0] && S.screen === 'attract') {
        root.querySelector('.att-best span').textContent = t('attract.best', { initials: list[0].initials, score: list[0].ai_points });
      }
    });
    root.addEventListener('click', () => go('start'));
    return () => clearInterval(timer);
  },
};
