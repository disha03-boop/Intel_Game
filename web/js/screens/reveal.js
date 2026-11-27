import { t, inr } from '../i18n.js';
import { S, go, ev } from '../state.js';
import { ic, laptopSVG, colourName, esc } from '../ui.js';

// S9 Reveal: Gut Pick cards flip to show what was inside.
export default {
  render(root) {
    const picked = S.session.gut;
    root.innerHTML = `<div class="wrap">
      <h1 class="title">${t('reveal.title')}</h1>
      <div class="gut-grid reveal">${S.bundle.gut_cards.map((c, i) => `<div class="flip ${c.id === picked ? 'mine' : ''}" style="--d:${400 + i * 350}ms">
        <div class="flip-in">
          <div class="face front">${laptopSVG(c.colour)}<span>${esc(colourName(c.colour))}</span><b>${inr(c.price_inr)}</b></div>
          <div class="face back eng-${c.engine}">
            ${c.id === picked ? `<span class="mine-tag">${t('reveal.your_pick')}</span>` : ''}
            <b class="r-price">${inr(c.price_inr)}</b>
            <span>${ic('chip')}${esc(c.chip_key ? t(c.chip_key) : c.chip)}</span>
            <span class="engine">${ic('sparkle')}${t('engine.' + c.engine)}</span>
            <span>${ic('memory')}${c.ram_gb} GB ${t('r7.memory')}</span>
            <span>${ic('battery')}${c.battery_wh} Wh</span>
          </div>
        </div></div>`).join('')}</div>
      <p class="sub">${t('reveal.note')}</p>
      <button class="btn primary next">${t('reveal.next')}${ic('arrow')}</button>
    </div>`;
    requestAnimationFrame(() => root.querySelectorAll('.flip').forEach(f => f.classList.add('flipped')));
    ev('reveal_view', { picked });
    root.addEventListener('click', e => { if (e.target.closest('.next')) go('match'); });
  },
};
