import { t, inr } from '../i18n.js';
import { ic, esc } from '../ui.js';
import { staffApi } from '../api.js';

const claim = (bundle, id) => bundle.claims.find(c => c.id === id)?.text || '';

export function assistHTML(l, bundle) {
  const points = [
    t('staff.assist.battery', { wh: Math.round(l.battery_wh) }),
    t('staff.assist.memory', { ram: l.ram_gb }),
    l.tier === 'ultra' ? t('staff.assist.ultra', { c1: claim(bundle, 'C1'), c6: claim(bundle, 'C6') })
      : t('staff.assist.core3', { c7: claim(bundle, 'C7') }),
  ];
  return `<div class="assist">
    <h3>${esc(l.brand)} ${esc(l.model)} <small>${esc(l.cpu_name)} · ${inr(l.price_inr)} · ${esc(l.shelf_location)}</small></h3>
    <h4>${t('staff.assist.say')}</h4><ol>${points.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
    <h4>${t('staff.assist.close')}</h4><ol>${t('staff.assist.close_steps').map(p => `<li>${esc(p)}</li>`).join('')}</ol>
    <h4>${t('staff.assist.compare')}</h4><p>${esc(claim(bundle, 'C11'))}</p>
    <p class="caption">${t('staff.assist.never')}</p>
  </div>`;
}

const ago = ms => {
  const s = Math.round((Date.now() - ms) / 1000);
  return s < 60 ? t('staff.live.sec', { n: s }) : t('staff.live.min', { n: Math.round(s / 60) });
};

export function mountLive(el, bundle, staffId) {
  let open = null;
  let alerts = [];
  const draw = () => {
    el.innerHTML = `<div class="live">
      <h2>${ic('bell')}${t('staff.live.title')}</h2>
      <p class="caption">${t('staff.live.sub')}</p>
      ${alerts.length ? '' : `<p class="empty">${t('staff.live.none')}</p>`}
      ${alerts.map(a => `<div class="alert-card ${a.claimed_by ? 'claimed' : 'new'}">
        <div class="a-top"><b>${t('persona.' + (a.persona || 'all_rounder'))}</b><span>${ago(a.created_at)}</span>
          <span class="a-why">${t(a.reason === 'shelf' ? 'staff.live.why_shelf' : 'staff.live.why_intent')}</span></div>
        <p class="a-shelf">${ic('shelf')}${esc(a.shelf_location || '-')}</p>
        <p class="a-laptops">${a.laptops.map(l => `${esc(l.brand)} ${esc(l.model)} (${inr(l.price_inr)})`).join(' · ')}</p>
        <div class="a-actions">
          ${a.claimed_by ? `<span class="claimed-by">${ic('check')}${t('staff.live.claimed', { who: esc(a.claimed_by) })}</span>`
            : `<button class="btn small go-btn" data-id="${a.id}">${ic('run')}${t('staff.live.going')}</button>`}
          ${a.laptops[0] ? `<button class="btn small ghost card-btn" data-id="${a.id}">${t('staff.live.card')}</button>` : ''}
        </div>
        ${open === a.id && a.laptops[0] ? assistHTML(a.laptops[0], bundle) : ''}
      </div>`).join('')}
    </div>`;
  };
  const poll = async () => {
    try {
      alerts = await staffApi('/live');
      draw();
    } catch (e) {
      el.innerHTML = `<p class="notice">${t('staff.live.offline')}</p>`;
    }
  };
  el.onclick = async e => {
    const go = e.target.closest('.go-btn');
    if (go) {
      try { await staffApi(`/alerts/${go.dataset.id}/claim`, { staff_id: staffId() || 'staff' }); } catch { /* already claimed */ }
      poll();
    }
    const c = e.target.closest('.card-btn');
    if (c) { open = open === +c.dataset.id ? null : +c.dataset.id; draw(); }
  };
  poll();
  const timer = setInterval(poll, 5000);
  return () => clearInterval(timer);
}
