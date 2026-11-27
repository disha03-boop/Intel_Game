import { t } from './i18n.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ic = (name, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="/assets/icons.svg#${name}"/></svg>`;

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const wait = ms => new Promise(r => setTimeout(r, ms));

const HEX = {
  Silver: '#c3c9d4', Graphite: '#4b515c', Black: '#26282d', Grey: '#8a909b', Blue: '#4f7fe0', Pink: '#f3a6c8',
  Lilac: '#c6a4ec', Mint: '#9fe3c7', Green: '#6cc49a', White: '#f2f2f2', Gold: '#e0c27a',
};
export const colourHex = name => HEX[name] || '#9aa3b5';

export function colourName(name) {
  const v = t(`colours.${name}`);
  return v.startsWith('colours.') ? name : v;
}

export function laptopSVG(colour, cls = '') {
  const c = colourHex(colour);
  return `<svg class="laptop ${cls}" viewBox="0 0 200 130" aria-hidden="true">
    <rect x="30" y="8" width="140" height="92" rx="8" fill="${c}"/>
    <rect x="38" y="16" width="124" height="76" rx="3" fill="#0b0f1a"/>
    <rect x="38" y="16" width="124" height="76" rx="3" fill="url(#scr)" opacity=".5"/>
    <path d="M10 104 h180 l-10 14 H20 z" fill="${c}"/>
    <rect x="86" y="104" width="28" height="4" rx="2" fill="#000" opacity=".25"/>
    <defs><linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22e4ff"/><stop offset="1" stop-color="#7c5cff"/></linearGradient></defs>
  </svg>`;
}

const MOUTHS = ['M8 17 q4 -4 8 0', 'M8 16.5 q4 -2 8 0', 'M8 16 h8', 'M8 15.5 q4 2 8 0', 'M7 15 q5 5 10 0'];
export function face(n) {
  return `<svg class="face" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <circle cx="8.5" cy="10" r="1.3" fill="currentColor"/><circle cx="15.5" cy="10" r="1.3" fill="currentColor"/>
    <path d="${MOUTHS[n - 1]}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
}

export function faceScale(selected) {
  return `<div class="faces">${[1, 2, 3, 4, 5].map(n =>
    `<button class="face-btn ${selected === n ? 'on' : ''}" data-face="${n}" aria-label="${n}">${face(n)}<small>${n}</small></button>`).join('')}</div>`;
}

export function modal(html, onClose) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<div class="modal-card">${html}<button class="btn ghost modal-close">${ic('x')}${t('ui.close')}</button></div>`;
  document.body.appendChild(m);
  const close = () => { m.remove(); onClose?.(); };
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('.modal-close')) close(); });
  return { el: m, close };
}

export const PRIORITY_ICONS = { Looks: 'eye', Price: 'rupee', Battery: 'battery', Speed: 'bolt', Privacy: 'lock', Gaming: 'gamepad' };
export const BADGE_ICONS = { offline: 'wifi-off', private: 'lock', cool: 'fan', smooth: 'gamepad', allday: 'battery', future: 'tower', spotter: 'target' };
