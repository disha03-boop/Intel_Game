import { t, inr } from '../i18n.js';
import { S, go, ev, tuning } from '../state.js';
import { ic, esc, colourHex, colourName } from '../ui.js';
import { makeRng } from '../seed.js';
import { recommend } from '../api.js';
import * as J from '../juice.js';

const tag = (x, correct) => ({
  colour: x.colour || (x.colours || ['Silver'])[0], price_inr: x.price_inr, cpu_name: x.cpu_name, ram_gb: x.ram_gb, correct, sku: x.sku || null,
});

// Q1 older chip vs Core Ultra Series 3, Q2 Core Series 3 vs Core Ultra Series 3, Q3 pastel decoy vs plain Core Ultra with 16 GB.
export function buildQuestions(bundle, rng) {
  const st = bundle.sniper_tags;
  const stock = bundle.catalog.filter(s => s.in_stock);
  const ultras = stock.filter(s => s.tier === 'ultra');
  const core3 = stock.filter(s => s.tier === 'core3');
  const ultra = () => (ultras.length ? rng.pick(ultras) : st.ultra[0]);
  const older = rng.shuffle(st.older);
  const plain = ultras.filter(s => s.ram_gb >= 16 && !s.colours.some(c => st.pastel.includes(c)));
  const u3 = plain.length ? rng.pick(plain) : ultra();
  const pastel = older.find(o => st.pastel.includes(o.colour)) || older[2];
  const other = core3.find(s => s.colours.some(c => st.pastel.includes(c)));
  const q = [
    [tag(ultra(), true), tag(older[0], false), tag(older[1], false)],
    [tag(ultra(), true), tag(core3.length ? rng.pick(core3) : st.core3[0], false), tag(st.core3[1], false)],
    [tag({ ...u3, colour: (u3.colours || []).find(c => !st.pastel.includes(c)) || u3.colour }, true), tag(pastel, false),
      other ? tag({ ...other, colour: other.colours.find(c => st.pastel.includes(c)) }, false) : tag(older.find(o => o !== pastel), false)],
  ];
  return q.map(opts => rng.shuffle(opts));
}

function playSniper(root, player, seed) {
  return new Promise(resolve => {
    const qs = buildQuestions(S.bundle, makeRng(seed));
    const limit = tuning().sniper.seconds_per_question * 1000;
    let qi = 0, start = 0, answered = false, raf = 0, results = [];
    root.innerHTML = `<div class="wrap sniper-screen">
      ${player ? `<div class="player-tag">${t('duel.player', { n: player })}</div>` : ''}
      <div class="sniper-head"><span class="r7-q"></span><h1 class="title">${ic('target')}${t('r7.title')}</h1>
      <p class="sub">${t('r7.scenario')}</p><div class="r7-timer"><i></i></div></div>
      <div class="tags"></div><p class="r7-why" hidden></p></div>`;
    const box = root.querySelector('.tags'), bar = root.querySelector('.r7-timer i'), why = root.querySelector('.r7-why');
    const show = () => {
      answered = false;
      start = performance.now();
      why.hidden = true;
      root.querySelector('.r7-q').textContent = t('r7.q', { n: qi + 1 });
      box.innerHTML = qs[qi].map((o, i) => `<button class="shelf-tag" data-i="${i}" style="animation-delay:${i * 90}ms">
        <span class="swatch" style="background:${colourHex(o.colour)}"></span>
        <span class="t-colour">${esc(colourName(o.colour))}</span>
        <b class="t-price">${inr(o.price_inr)}</b>
        <span class="t-chip">${esc(o.cpu_name)}</span>
        <span class="t-ram">${o.ram_gb} GB ${t('r7.memory')}</span></button>`).join('');
    };
    const answer = i => {
      if (answered) return;
      answered = true;
      const opts = qs[qi];
      const ok = i != null && opts[i].correct;
      results.push(ok);
      ev('sniper_answer', { q: qi + 1, correct: ok, sku: opts.find(o => o.correct).sku, player: player || 1 });
      const btns = [...box.querySelectorAll('.shelf-tag')];
      btns.forEach((b, k) => {
        if (opts[k].correct) { b.classList.add('right'); b.insertAdjacentHTML('beforeend', `<span class="mark">${ic('check')}</span>`); }
        else if (k === i) { b.classList.add('wrong'); b.insertAdjacentHTML('beforeend', `<span class="mark">${ic('x')}</span>`); }
      });
      why.textContent = `${ok ? t('r7.right') : i == null ? t('r7.timeout') : t('r7.wrong')} ${t(`r7.why${qi + 1}`)}`;
      why.hidden = false;
      if (ok) {
        const r = btns[i].getBoundingClientRect();
        J.burst(r.left + r.width / 2, r.top + 20, J.COLORS.good, 20);
        J.pop(r.left + r.width / 2, r.top, `+${tuning().sniper.bonus_per_correct}`, 'ai');
        J.sfx('win');
      } else { J.shake(box); J.sfx('miss'); }
      setTimeout(() => {
        qi++;
        if (qi < qs.length) show();
        else { cancelAnimationFrame(raf); resolve(results.filter(Boolean).length); }
      }, 2600);
    };
    box.addEventListener('click', e => { const b = e.target.closest('.shelf-tag'); if (b) answer(+b.dataset.i); });
    const loop = now => {
      if (!answered) {
        const k = (now - start) / limit;
        bar.style.transform = `scaleX(${Math.max(0, 1 - k)})`;
        if (k >= 1) answer(null);
      }
      if (root.isConnected) raf = requestAnimationFrame(loop);
    };
    show();
    raf = requestAnimationFrame(loop);
  });
}

// S7 Shelf Sniper: now you know what is inside, spot it on a shelf.
export default {
  render(root) {
    const s = S.session;
    (async () => {
      s.sniper = await playSniper(root, s.duel ? 1 : null, s.seed ^ 0x68e31da4);
      if (s.duel) s.sniper2 = await playSniper(root, 2, (s.seed ^ 0x68e31da4) + 2);
      if (!root.isConnected) return;
      s.recPromise = recommend(S.bundle, s.budget, s.priorities, {});
      go('results');
    })();
  },
};
