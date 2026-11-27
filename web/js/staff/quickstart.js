import { t } from '../i18n.js';
import { ic } from '../ui.js';

// One-page printable quick-start card, learnable in 60 seconds.
export function quickstartHTML() {
  const sections = t('staff.qs.sections');
  return `<div class="quickstart">
    <h1>${t('staff.qs.title')}</h1>
    <p class="caption">${t('staff.qs.sub')}</p>
    ${sections.map((s, i) => `<section><h2><span class="n">${i + 1}</span>${s.h}</h2><ul>${s.items.map(x => `<li>${x}</li>`).join('')}</ul></section>`).join('')}
    <button class="btn small print no-print">${ic('print')}${t('staff.qs.print')}</button>
  </div>`;
}

export function mountQuickstart(el) {
  el.innerHTML = quickstartHTML();
  el.querySelector('.print').onclick = () => print();
}
