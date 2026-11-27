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
  const id = 'l' + Math.random().toString(36).slice(2, 7);
  return `<svg class="laptop ${cls}" viewBox="0 0 220 140" aria-hidden="true">
    <defs>
      <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".75"/></linearGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1a2e"/><stop offset=".55" stop-color="#0a2540"/><stop offset="1" stop-color="#05101d"/></linearGradient>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    </defs>
    <rect x="34" y="6" width="152" height="100" rx="7" fill="#0d1017"/>
    <rect x="36.5" y="8.5" width="147" height="95" rx="5" fill="url(#${id}s)"/>
    <rect x="46" y="20" width="54" height="5" rx="2" fill="#00c7fd" opacity=".55"/>
    <rect x="46" y="31" width="80" height="3" rx="1.5" fill="#fff" opacity=".18"/>
    <rect x="46" y="38" width="64" height="3" rx="1.5" fill="#fff" opacity=".12"/>
    <rect x="46" y="52" width="40" height="34" rx="3" fill="#fff" opacity=".06"/>
    <rect x="92" y="52" width="40" height="34" rx="3" fill="#fff" opacity=".06"/>
    <rect x="138" y="52" width="36" height="34" rx="3" fill="#00c7fd" opacity=".1"/>
    <path d="M36.5 8.5 h60 l-40 95 h-20 z" fill="url(#${id}g)"/>
    <circle cx="110" cy="7.4" r="1" fill="#333"/>
    <path d="M14 108 h192 a3 3 0 0 1 2.6 4.5 l-3.2 5.2 a6 6 0 0 1-5.1 2.8 H19.7 a6 6 0 0 1-5.1-2.8 l-3.2-5.2 A3 3 0 0 1 14 108 z" fill="url(#${id}b)"/>
    <rect x="92" y="108" width="36" height="3" rx="1.5" fill="#000" opacity=".25"/>
    <rect x="14" y="108" width="192" height="1.2" fill="#fff" opacity=".35"/>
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
    `<button class="face-btn ${selected === n ? 'on' : ''}" data-face="${n}" aria-label="${n}"><span class="num">${n}</span></button>`).join('')}</div>`;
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
