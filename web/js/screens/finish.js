import { t, inr } from '../i18n.js';
import { S, go, ev, config } from '../state.js';
import { ic, esc, faceScale } from '../ui.js';
import { postScore, postLead } from '../api.js';
import { emiPerMonth } from '../scoring.js';
import * as J from '../juice.js';

export function cardText(kind) {
  const s = S.session, cfg = config(), l = s.rec?.hero;
  const emi = l ? t('wa.emi', { amount: inr(emiPerMonth(l.price_inr, cfg.emi_months)), months: cfg.emi_months }) : '';
  const lines = kind === 'parent'
    ? [t('wa.parent_header'), l && `${l.brand} ${l.model} (${l.cpu_name})`, ...t('wa.parent_lines').map(x => '- ' + x),
      l && t('wa.price', { price: inr(l.price_inr) }), emi, t('wa.store', { store: cfg.store_name }), t('wa.code', { code: s.claim })]
    : [t('wa.header', { store: cfg.store_name }), t('wa.persona', { persona: t('persona.' + (s.persona || 'all_rounder')) }),
      l && `${l.brand} ${l.model} - ${inr(l.price_inr)}`, emi, l && t('wa.shelf', { shelf: l.shelf_location }),
      t('wa.ticks'), ...t('sticker.short').map(x => '- ' + x), t('wa.code', { code: s.claim })];
  return lines.filter(Boolean).join('\n');
}

export const waLink = text => 'https://wa.me/?text=' + encodeURIComponent(text);

function shareStep(root, s) {
  root.innerHTML = `<div class="wrap finish">
    <div class="claim">${ic('ticket')}<span>${t('finish.code')}</span><b>${s.claim}</b><small>${t('finish.code_hint')}</small></div>
    <div class="share">
      <button class="btn share-btn" data-card="me">${ic('chat')}<span>${t('finish.my_card')}</span></button>
      <button class="btn share-btn" data-card="parent">${ic('users')}<span>${t('finish.parent_card')}</span></button>
    </div>
    <div class="qr-box" hidden></div>
    <div class="initials">
      <span>${t('finish.initials', { score: s.score })}</span>
      <input maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${t('finish.initials_label')}">
      <button class="btn small save-score">${ic('trophy')}${t('finish.save')}</button>
    </div>
    <button class="chip lead-toggle">${ic('phone')}${t('lead.toggle')}</button>
    <div class="lead" hidden></div>
    <div class="actions">
      <button class="btn primary done">${t('finish.done')}${ic('arrow')}</button>
    </div></div>`;

  const qr = root.querySelector('.qr-box');
  const lead = root.querySelector('.lead');
  root.onclick = async e => {
    const share = e.target.closest('.share-btn');
    if (share) {
      const kind = share.dataset.card;
      ev(kind === 'parent' ? 'parent_card_tap' : 'whatsapp_tap');
      const link = waLink(cardText(kind));
      qr.hidden = false;
      qr.innerHTML = `<img alt="QR" src="/api/qr?text=${encodeURIComponent(link)}"><p>${t(kind === 'parent' ? 'finish.scan_parent' : 'finish.scan_me')}</p>`;
      qr.querySelector('img').onerror = () => { qr.innerHTML = `<p class="notice">${t('finish.qr_offline', { code: s.claim })}</p>`; };
    }
    if (e.target.closest('.save-score')) {
      const input = root.querySelector('.initials input');
      const ini = input.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
      if (!ini) { input.focus(); return; }
      const list = await postScore(ini, s.score);
      const rank = list.findIndex(x => x.initials === ini && x.ai_points === s.score) + 1;
      root.querySelector('.initials').innerHTML = `${ic('trophy')}<b>${rank ? t('finish.rank', { rank }) : t('finish.saved')}</b>`;
      J.sfx('win');
    }
    if (e.target.closest('.lead-toggle')) {
      lead.hidden = false;
      e.target.closest('.lead-toggle').remove();
      lead.innerHTML = `<label class="check"><input type="checkbox" class="age"> ${t('lead.age')}</label><div class="lead-form" hidden>
        <input class="l-name" placeholder="${t('lead.name')}" maxlength="60">
        <input class="l-phone" placeholder="${t('lead.phone')}" inputmode="tel" maxlength="14">
        <label class="check"><input type="checkbox" class="consent"> ${t('lead.consent', { store: esc(config().store_name) })}</label>
        <button class="btn small send">${t('lead.send')}</button><p class="lead-msg"></p></div>`;
      lead.querySelector('.age').onchange = ev2 => { lead.querySelector('.lead-form').hidden = !ev2.target.checked; };
    }
    if (e.target.closest('.send')) {
      const msg = lead.querySelector('.lead-msg');
      if (!lead.querySelector('.consent').checked) { msg.textContent = t('lead.need_consent'); return; }
      try {
        await postLead({ session_id: s.id, name: lead.querySelector('.l-name').value, phone: lead.querySelector('.l-phone').value,
          age_ok: true, consent: true, consent_text_version: config().consent_text_version || 'v1' });
        lead.innerHTML = `<p class="good">${ic('check')}${t('lead.thanks')}</p>`;
      } catch { msg.textContent = t('lead.error'); }
    }
    if (e.target.closest('.done')) go('handoff');
  };
}

// S12 Finish: fun thumbs, intent again, claim code, WhatsApp cards, initials, optional lead.
export default {
  render(root) {
    const s = S.session;
    if (!s.finishLogged) {
      s.finishLogged = true;
      ev('finish', { claim_code: s.claim, ai_points: s.score, typical_points: s.typical_score });
    }
    if (s.fun != null && s.intent_after != null) return shareStep(root, s);
    root.innerHTML = `<div class="wrap">
      <h1 class="title">${t('finish.fun')}</h1>
      <div class="thumbs">
        <button class="thumb" data-fun="1">${ic('thumb-up')}</button>
        <button class="thumb" data-fun="-1">${ic('thumb-down')}</button>
      </div>
      <h2>${t('finish.intent')}</h2>
      ${faceScale(null)}
      <div class="scale-labels"><span>${t('intent.low')}</span><span>${t('intent.high')}</span></div>
    </div>`;
    root.onclick = e => {
      const th = e.target.closest('.thumb');
      if (th) {
        s.fun = +th.dataset.fun;
        root.querySelectorAll('.thumb').forEach(x => x.classList.toggle('on', x === th));
        ev('fun_rating', { value: s.fun });
      }
      const f = e.target.closest('[data-face]');
      if (f) {
        s.intent_after = +f.dataset.face;
        root.querySelectorAll('.face-btn').forEach(x => x.classList.toggle('on', x === f));
        ev('intent_after', { value: s.intent_after });
      }
      if (s.fun != null && s.intent_after != null) setTimeout(() => S.screen === 'finish' && shareStep(root, s), 400);
    };
    return () => { root.onclick = null; };
  },
};

