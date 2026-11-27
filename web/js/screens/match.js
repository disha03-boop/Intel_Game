import { t, inr } from '../i18n.js';
import { S, go, ev, config } from '../state.js';
import { ic, esc, laptopSVG, colourName, colourHex, modal } from '../ui.js';
import { emiPerMonth } from '../scoring.js';

export function emiLine(price) {
  const cfg = config();
  const line = t('match.emi', { amount: inr(emiPerMonth(price, cfg.emi_months)).replace('Rs ', ''), months: cfg.emi_months });
  return cfg.emi_note ? `${line} ${esc(cfg.emi_note)}` : line;
}

export function ticks(l) {
  const t1 = l.tier === 'ultra' ? ['ok', t('tick.ultra')] : ['amber', t('tick.core3')];
  const t2 = l.staff_verified ? ['ok', t('tick.verified')] : ['amber', t('tick.ask_verify')];
  const t3 = l.ram_gb >= 16 && l.battery_wh ? ['ok', t('tick.specs', { ram: l.ram_gb, wh: Math.round(l.battery_wh) })] : ['amber', t('tick.specs_low', { ram: l.ram_gb })];
  return [t1, t2, t3];
}

export const reasonText = l => t(l.reason.key, { ...l.reason.vars, price: l.reason.vars.price ? inr(l.reason.vars.price) : '' });
export const labelText = l => t(l.label, { more: inr(l.label_vars?.more || 0) });

function stickerTest() {
  const items = t('sticker.items');
  modal(`<h2>${ic('tag')}${t('sticker.title')}</h2><ol class="sticker">${items.map(i => `<li>${i}</li>`).join('')}</ol>`);
}

function heroHTML(l) {
  return `<div class="hero-card ${l.tier}">
    <div class="hero-img">${laptopSVG(l.colours[0])}<div class="colour-dots">${l.colours.map(c => `<i title="${esc(colourName(c))}" style="background:${colourHex(c)}"></i>`).join('')}</div></div>
    <div class="hero-info">
      <span class="tier-label ${l.tier}">${ic(l.tier === 'ultra' ? 'chip' : 'sparkle')}${labelText(l)}</span>
      <h2>${esc(l.brand)} ${esc(l.model)}</h2>
      <p class="chipname">${esc(l.cpu_name)}</p>
      <p class="why">${ic('star')}${reasonText(l)}</p>
      <div class="price-row"><b>${inr(l.price_inr)}</b><span>${emiLine(l.price_inr)}</span></div>
      <p class="shelf">${ic('shelf')}${t('match.shelf', { shelf: esc(l.shelf_location) })}</p>
      <ul class="ticks">${ticks(l).map(([k, txt]) => `<li class="${k}">${ic(k === 'ok' ? 'check' : 'help')}${txt}</li>`).join('')}</ul>
    </div></div>`;
}

function smallHTML(l) {
  return `<button class="small-card" data-sku="${esc(l.sku)}">
    ${laptopSVG(l.colours[0])}
    <span class="tier-label ${l.tier}">${labelText(l)}</span>
    <b>${esc(l.brand)} ${esc(l.model)}</b><span>${inr(l.price_inr)}</span></button>`;
}

// S10 Your Match: persona, hero laptop, EMI, shelf, Sticker Test.
export default {
  render(root) {
    const s = S.session;
    root.innerHTML = `<div class="wrap"><div class="loading">${ic('chip', 'spin')}</div></div>`;
    let alive = true;
    (s.rec ? Promise.resolve(s.rec) : s.recPromise).then(rec => {
      if (!alive) return;
      s.rec = rec;
      s.persona = rec.persona;
      let featured = rec.hero;
      const others = () => [rec.hero, rec.value, rec.stretch].filter(x => x && x !== featured);
      const draw = () => {
        root.innerHTML = `<div class="wrap match">
          <div class="persona">${ic('user')}<span>${t('match.your_match')}</span><b>${t('persona.' + rec.persona)}</b></div>
          ${rec.message_key ? `<p class="notice">${t(rec.message_key)}</p>` : ''}
          ${featured ? heroHTML(featured) : ''}
          <div class="small-row">${others().map(smallHTML).join('')}</div>
          <div class="actions">
            <button class="chip sticker-btn">${ic('tag')}${t('sticker.button')}</button>
            ${config().compare_enabled || S.assisted ? `<button class="chip compare-btn">${ic('scale')}${t('match.compare')}</button>` : ''}
            <button class="btn primary next">${t('ui.next')}${ic('arrow')}</button>
          </div></div>`;
      };
      draw();
      if (!s.matchLogged && rec.hero) {
        s.matchLogged = true;
        const skus = [rec.hero, rec.value, rec.stretch].filter(Boolean).map(x => x.sku);
        ev('match_view', { persona: rec.persona, skus, shelf: rec.hero.shelf_location, intent: s.intent_before });
        if (s.intent_before >= 4) {
          const b = document.getElementById('kiosk-badge');
          b.innerHTML = `${ic('bell')}<span>${t('badge.hot', { shelf: rec.hero.shelf_location })}</span>`;
          b.hidden = false;
        }
      }
      root.onclick = e => {
        const sc = e.target.closest('.small-card');
        if (sc) { featured = [rec.hero, rec.value, rec.stretch].find(x => x && x.sku === sc.dataset.sku); draw(); return; }
        if (e.target.closest('.sticker-btn')) stickerTest();
        if (e.target.closest('.compare-btn')) go('compare');
        if (e.target.closest('.next')) go('finish');
      };
    });
    return () => { alive = false; root.onclick = null; };
  },
};
