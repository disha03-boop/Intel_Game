import { t, inr } from '../i18n.js';
import { ic, esc } from '../ui.js';
import { staffApi } from '../api.js';

// Claim-code redemption at billing: enter code, pick SKU sold or mark no sale.
export function mountRedeem(el, bundle, staffId) {
  el.innerHTML = `<div class="redeem">
    <h2>${ic('ticket')}${t('staff.redeem.title')}</h2>
    <div class="row"><input class="code" maxlength="4" placeholder="${t('staff.redeem.code')}" autocapitalize="characters">
    <button class="btn small find">${t('staff.redeem.find')}</button></div>
    <div class="result"></div></div>`;
  const result = el.querySelector('.result');
  el.onclick = async e => {
    const code = el.querySelector('.code').value.trim().toUpperCase();
    if (e.target.closest('.find')) {
      try {
        const s = await staffApi('/session/' + encodeURIComponent(code));
        const opts = bundle.catalog.map(l => `<option value="${esc(l.sku)}" ${l.sku === s.hero_sku ? 'selected' : ''}>${esc(l.brand)} ${esc(l.model)} - ${inr(l.price_inr)}</option>`).join('');
        result.innerHTML = `<p>${t('staff.redeem.found', { persona: t('persona.' + (s.persona || 'all_rounder')) })}</p>
          <select class="sku">${opts}</select>
          <div class="row"><button class="btn small sold">${ic('check')}${t('staff.redeem.sold')}</button>
          <button class="btn small ghost nosale">${t('staff.redeem.no_sale')}</button></div>`;
      } catch {
        result.innerHTML = `<p class="notice">${t('staff.redeem.not_found')}</p>`;
      }
    }
    const sold = e.target.closest('.sold'), no = e.target.closest('.nosale');
    if (sold || no) {
      try {
        await staffApi('/redeem', { claim_code: code, sku: sold ? el.querySelector('.sku').value : null, sold: !!sold, staff_id: staffId() });
        result.innerHTML = `<p class="good">${ic('check')}${t(sold ? 'staff.redeem.done_sold' : 'staff.redeem.done_no')}</p>`;
        el.querySelector('.code').value = '';
      } catch (err) {
        result.innerHTML = `<p class="notice">${esc(err.message)}</p>`;
      }
    }
  };
}
