import { track } from './api.js';
import { setLang } from './i18n.js';
import { newSeed, makeRng } from './seed.js';
import { claimCode } from './scoring.js';

// S0 attract, S1 start, S2 intent, S3 gut, S4 intro (your day), S5 act 1 (typical laptop), S6 swap,
// S7 act 2 (Intel AI PC), S8 sniper, S9 results, S10 reveal, S11 match, S12 compare, S13 finish, S14 handoff (+ passport)
export const S = {
  bundle: null,
  session: null,
  screen: null,
  assisted: sessionStorage.getItem('lvl_assisted') === '1',
  staffId: sessionStorage.getItem('lvl_staff_id') || null,
  staffOpen: false,
};

const screens = {};
let cleanup = null;
let lastTouch = Date.now();
let pointers = 0;

export const register = (name, mod) => { screens[name] = mod; };
export const tuning = () => S.bundle.tuning;
export const config = () => S.bundle.config;

export function go(name, params = {}) {
  if (cleanup) cleanup();
  cleanup = null;
  // A fresh element per screen drops every listener the previous screen attached.
  const old = document.getElementById('app');
  const root = old.cloneNode(false);
  old.replaceWith(root);
  root.className = `screen s-${name}`;
  S.screen = name;
  lastTouch = Date.now();
  cleanup = screens[name].render(root, params) || null;
}

export function ev(name, payload = {}) {
  track(S.session?.id, name, payload);
}

export function newSession({ mode, duel, lang }) {
  const seed = newSeed();
  const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${seed}`;
  S.session = {
    id, seed, mode: duel ? 'duel' : mode, duel, lang, startedAt: Date.now(),
    intent_before: null, intent_after: null, priorities: [], priorities2: [], budget: null, gut: null,
    acts: [], sniper: null, sniper2: null, powers: {},
    rec: null, recPromise: null, claim: claimCode(makeRng(seed ^ 0x5bd1e995)), fun: null,
  };
  document.getElementById('kiosk-badge').hidden = true;
  ev('start', { language: lang, mode: S.session.mode, staff_id: S.assisted ? S.staffId : null });
  return S.session;
}

export function resetToAttract(reason) {
  if (S.session && reason) ev('idle_reset', { screen: S.screen });
  S.session = null;
  setLang(config().default_language);
  go('attract');
}

export function initIdle() {
  const touch = () => { lastTouch = Date.now(); };
  addEventListener('pointerdown', () => { pointers++; touch(); }, true);
  addEventListener('pointerup', () => { pointers = Math.max(0, pointers - 1); touch(); }, true);
  addEventListener('pointercancel', () => { pointers = 0; }, true);
  addEventListener('keydown', touch, true);
  setInterval(() => {
    if (S.screen === 'attract' || S.staffOpen || pointers > 0) return;
    const limit = screens[S.screen]?.idleMs || tuning().idle_reset_ms;
    if (Date.now() - lastTouch > limit) resetToAttract('idle');
  }, 1000);
}
