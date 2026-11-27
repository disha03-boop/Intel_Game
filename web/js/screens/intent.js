import { t } from '../i18n.js';
import { S, go, ev, tuning } from '../state.js';
import { ic, faceScale, PRIORITY_ICONS } from '../ui.js';
import * as J from '../juice.js';

const PRIORITIES = ['Looks', 'Price', 'Battery', 'Speed', 'Privacy', 'Gaming'];

// S2 Intent face scale, pick 2 priorities, budget band.
export default {
  render(root) {
    const s = S.session;
    const steps = s.duel ? ['intent', 'pri', 'pri2', 'budget'] : ['intent', 'pri', 'budget'];
    let step = 0;
    let picks = [];

    const dots = () => `<div class="dots">${steps.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>`;
    const draw = () => {
      const k = steps[step];
      let body = '';
      if (k === 'intent') {
        body = `<h1 class="title">${t('intent.title')}</h1>${faceScale(s.intent_before)}
          <div class="scale-labels"><span>${t('intent.low')}</span><span>${t('intent.high')}</span></div>`;
      } else if (k === 'pri' || k === 'pri2') {
        const who = s.duel ? `<div class="player-tag">${t('duel.player', { n: k === 'pri' ? 1 : 2 })}</div>` : '';
        body = `${who}<h1 class="title">${t('intent.pick2')}</h1>
          <div class="pri-grid">${PRIORITIES.map(p => `<button class="pri ${picks.includes(p) ? 'on' : ''}" data-p="${p}">
            ${ic(PRIORITY_ICONS[p])}<b>${t('priority.' + p)}</b>${picks.includes(p) ? `<i class="rank">${picks.indexOf(p) + 1}</i>` : ''}</button>`).join('')}</div>`;
      } else {
        body = `<h1 class="title">${t('intent.budget')}</h1>
          <div class="budget-grid">${tuning().budget_bands.map(b => `<button class="chip big-chip" data-b="${b}">${t('budget.' + b)}</button>`).join('')}</div>`;
      }
      root.innerHTML = `<div class="wrap">${dots()}${body}</div>`;
    };
    const next = () => {
      step++;
      picks = [];
      if (step < steps.length) draw();
      else {
        go('gut');
      }
    };
    draw();

    root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      J.sfx('tap');
      const k = steps[step];
      if (b.dataset.face) {
        s.intent_before = +b.dataset.face;
        ev('intent_before', { value: s.intent_before });
        draw();
        setTimeout(next, 300);
      } else if (b.dataset.p) {
        const p = b.dataset.p;
        picks = picks.includes(p) ? picks.filter(x => x !== p) : [...picks, p].slice(-2);
        draw();
        if (picks.length === 2) {
          if (k === 'pri') s.priorities = picks.slice();
          else s.priorities2 = picks.slice();
          if (k === 'pri2' || !s.duel) ev('priorities', { value: s.priorities, p2: s.priorities2 });
          setTimeout(next, 450);
        }
      } else if (b.dataset.b) {
        s.budget = b.dataset.b;
        ev('budget', { value: s.budget });
        next();
      }
    });
  },
};
