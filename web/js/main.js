import { loadAll, setLang, t } from './i18n.js';
import { loadBundle, startFlushing } from './api.js';
import { S, register, go, initIdle } from './state.js';
import { ic } from './ui.js';
import * as J from './juice.js';
import attract from './screens/attract.js';
import start from './screens/start.js';
import intent from './screens/intent.js';
import gut from './screens/gut.js';
import intro from './screens/intro.js';
import act from './screens/act.js';
import swap from './screens/swap.js';
import sniper from './screens/sniper.js';
import results from './screens/results.js';
import reveal from './screens/reveal.js';
import match from './screens/match.js';
import compare from './screens/compare.js';
import finish from './screens/finish.js';
import handoff from './screens/handoff.js';
import passport from './screens/passport.js';
import { initStaffCorner } from './staff/staff.js';

const SCREENS = {
  attract, start, intent, gut, intro, act, swap, sniper, results, reveal, match, compare, finish, handoff, passport,
};

function soundButton() {
  const b = document.getElementById('sound-btn');
  const draw = () => {
    b.innerHTML = ic(J.soundOn() ? 'sound' : 'sound-off');
    b.setAttribute('aria-label', t(J.soundOn() ? 'ui.sound_on' : 'ui.sound_off'));
  };
  b.onclick = e => { e.stopPropagation(); J.setSound(!J.soundOn()); draw(); J.sfx('tap'); };
  draw();
}

async function boot() {
  await loadAll();
  S.bundle = await loadBundle();
  if (!S.bundle) {
    document.getElementById('app').innerHTML = `<div class="wrap"><h1 class="title">${t('ui.no_data')}</h1></div>`;
    return;
  }
  setLang(S.bundle.config.default_language);
  for (const k of ['large-text', 'lefty']) document.documentElement.classList.toggle(k, localStorage.getItem('lvl_' + k) === '1');
  for (const [name, mod] of Object.entries(SCREENS)) register(name, mod);
  soundButton();
  initIdle();
  initStaffCorner();
  startFlushing();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  go('attract');
}

boot();
