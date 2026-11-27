import { t } from '../i18n.js';
import { S, go, tuning, config } from '../state.js';
import { ic, modal, laptopSVG, esc, BADGE_ICONS } from '../ui.js';
import { powers, leaderboardScore } from '../scoring.js';
import { typicalLaptop, AIPC } from './act.js';
import * as J from '../juice.js';

// metric, value getter, higher is better, priority it speaks to
const ROWS = [
  ['on_time', a => a.onTime, a => `${a.onTime}/${a.total}`, true, 'Speed'],
  ['battery', a => a.battery, a => (a.deadAt ? t('results.dead') : `${a.battery}%`), true, 'Battery'],
  ['overheats', a => a.overheats, a => a.overheats, false, null],
  ['wifi_fails', a => a.wifiFails, a => a.wifiFails, false, null],
  ['leaks', a => a.leaks, a => a.leaks, false, 'Privacy'],
  ['games', a => a.framesOk, a => `${a.framesOk}/${a.framesTotal}`, true, 'Gaming'],
  ['future', a => a.localDone, a => `${a.localDone}/${a.localTotal}`, true, null],
  ['score', a => a.points, a => a.points, true, null],
];

function rigged() {
  modal(`<h2>${t('rigged.title')}</h2><ul class="rigged">${t('rigged.lines').map(l => `<li>${ic('check')}<span>${l}</span></li>`).join('')}</ul>`);
}

function compareHTML(s, a, b) {
  const pr = s.priorities || [];
  const L = typicalLaptop(), R = AIPC();
  const nameA = s.duel ? `${t('duel.player', { n: 1 })} · ${L.label}` : L.label;
  const nameB = s.duel ? `${t('duel.player', { n: 2 })} · ${R.label}` : R.label;
  return `<div class="wrap results">
    <h1 class="title">${t('results.title')}</h1>
    <div class="vs-head">
      <div class="vs-lap typ">${laptopSVG(L.colour)}<b>${esc(nameA)}</b><small>${esc(L.sub)}</small></div>
      <div class="vs-badge">VS</div>
      <div class="vs-lap ai">${laptopSVG(R.colour)}<b>${esc(nameB)}</b><small>${esc(R.sub)}</small></div>
    </div>
    <div class="res-rows">${ROWS.map(([k, get, fmt, hi, p], i) => {
      const va = get(a), vb = get(b);
      const win = va === vb ? '' : (vb > va) === hi ? 'b' : 'a';
      const max = Math.max(va, vb, 1);
      return `<div class="res-row ${pr.includes(p) ? 'mine' : ''}" style="animation-delay:${i * 120}ms">
        <span class="cell a ${win === 'a' ? 'win' : ''}"><b>${fmt(a)}</b><i style="--w:${va / max}"></i></span>
        <span class="metric">${t('results.' + k)}${pr.includes(p) ? `<em>${ic('star')}${t('results.you_said')}</em>` : ''}</span>
        <span class="cell b ${win === 'b' ? 'win' : ''}"><i style="--w:${vb / max}"></i><b>${fmt(b)}</b></span>
      </div>`;
    }).join('')}</div>
    <p class="verdict">${b.onTime > a.onTime ? t('results.verdict', { n: b.onTime - a.onTime }) : t('results.verdict_even')}</p>
    <p class="caption">${t('results.caption')}</p>
    <div class="actions">
      <button class="chip rigged-chip">${ic('help')}${t('rigged.chip')}</button>
      <button class="btn primary next">${t('results.why')}${ic('arrow')}</button>
    </div></div>`;
}

function insideHTML(s, b) {
  const p = s.powers;
  const staff = config().staff_score;
  return `<div class="wrap results inside">
    <h1 class="title">${t('results.inside_title')}</h1>
    <div class="inside-cards">${['cpu', 'gpu', 'npu', 'cloud'].map((k, i) => `<div class="in-card in-${k}" style="animation-delay:${i * 150}ms">
      <div class="in-ic">${ic({ cpu: 'chip', gpu: 'gamepad', npu: 'sparkle', cloud: 'cloud' }[k])}</div>
      <b>${t('results.in_' + k + '_t')}</b><p>${t('results.in_' + k)}</p></div>`).join('')}</div>
    <div class="total">${t('score.total')} <b class="count">0</b>
      <small>${s.score >= staff ? t('score.beat_staff') : t('score.staff', { score: staff })}</small></div>
    <h2>${t('score.powers')}</h2>
    <div class="badges">${Object.entries(p).map(([k, v], i) => `<div class="badge ${v}" style="animation-delay:${i * 90}ms">
      ${ic(BADGE_ICONS[k])}<b>${t('badge.' + k)}</b><small>${t('powers.' + k)}</small></div>`).join('')}</div>
    <div class="actions"><button class="btn primary next">${t('reveal.next_inside')}${ic('arrow')}</button></div>
  </div>`;
}

// S8 Results: real numbers from both days, then what happened inside the chip and the powers unlocked.
export default {
  render(root) {
    const s = S.session;
    const [a, b] = s.acts;
    s.powers = powers(b, s.sniper ?? null, tuning());
    s.score = leaderboardScore(s.acts, s.sniper, tuning());
    s.typical_score = a.points;
    let page = 0, raf = 0;
    const draw = () => {
      root.innerHTML = page === 0 ? compareHTML(s, a, b) : insideHTML(s, b);
      if (page === 1) {
        const count = root.querySelector('.count');
        const t0 = performance.now();
        const stepFn = now => {
          const k = Math.min(1, (now - t0) / 1200);
          count.textContent = Math.round(s.score * k);
          if (k < 1) raf = requestAnimationFrame(stepFn);
          else { const r = count.getBoundingClientRect(); J.burst(r.left + r.width / 2, r.top + r.height / 2, J.COLORS.gold, 26); J.sfx('win'); }
        };
        raf = requestAnimationFrame(stepFn);
      } else {
        setTimeout(() => {
          const v = root.querySelector('.verdict');
          if (!v) return;
          const r = v.getBoundingClientRect();
          J.burst(r.left + r.width / 2, r.top, J.COLORS.ai, 24);
          J.sfx('win');
        }, 1100);
      }
    };
    draw();
    root.addEventListener('click', e => {
      if (e.target.closest('.rigged-chip')) rigged();
      if (e.target.closest('.next')) {
        if (page === 0) { page = 1; draw(); } else go('reveal');
      }
    });
    return () => cancelAnimationFrame(raf);
  },
};
