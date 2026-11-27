import { t, inr } from '../i18n.js';
import { S, go, config } from '../state.js';
import { ic, esc } from '../ui.js';
import { staffLogin, staffApi, staffToken, staffLogout, loadBundle } from '../api.js';
import { mountLive } from './live.js';
import { mountRedeem } from './redeem.js';

const TABS = ['home', 'live', 'redeem', 'objections', 'certify', 'dashboard', 'catalog', 'claims', 'passport', 'settings', 'data'];
const TAB_ICONS = { home: 'home', live: 'bell', redeem: 'ticket', objections: 'chat', certify: 'star', dashboard: 'chart', catalog: 'grid', claims: 'file', passport: 'stamp', settings: 'gear', data: 'download' };
const staffId = () => S.staffId;

export function askPin() {
  return new Promise((resolve, reject) => {
    const m = document.createElement('div');
    m.className = 'modal pin-modal';
    let pin = '';
    const draw = (err = '') => {
      m.innerHTML = `<div class="modal-card pin">
        <h2>${ic('lock')}${t('staff.pin')}</h2>
        <div class="pin-dots">${[0, 1, 2, 3].map(i => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div>
        <p class="pin-err">${err}</p>
        <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, '<'].map(k => `<button data-k="${k}">${k === 'x' ? ic('x') : k === '<' ? ic('back') : k}</button>`).join('')}</div>
      </div>`;
    };
    draw();
    document.body.appendChild(m);
    S.staffOpen = true;
    m.addEventListener('click', async e => {
      const k = e.target.closest('[data-k]')?.dataset.k;
      if (k === undefined) return;
      if (k === 'x') { m.remove(); S.staffOpen = false; reject(new Error('cancel')); return; }
      pin = k === '<' ? pin.slice(0, -1) : (pin + k).slice(0, 4);
      draw();
      if (pin.length === 4) {
        try {
          await staffLogin(pin);
          m.remove();
          S.staffOpen = false;
          resolve();
        } catch (err) {
          pin = '';
          draw(err.message === 'wrong PIN' ? t('staff.pin_wrong') : t('staff.offline'));
        }
      }
    });
  });
}

export function initStaffCorner() {
  const corner = document.getElementById('staff-corner');
  let timer = 0;
  const cancel = () => { clearTimeout(timer); corner.classList.remove('arming'); };
  corner.addEventListener('pointerdown', e => {
    e.stopPropagation();
    corner.classList.add('arming');
    timer = setTimeout(async () => {
      cancel();
      try {
        if (!staffToken()) await askPin();
        openPanel('home');
      } catch { /* cancelled */ }
    }, 2000);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => corner.addEventListener(n, cancel));
  document.getElementById('kiosk-badge').addEventListener('click', e => {
    e.currentTarget.hidden = true;
  });
}

let panelCleanup = null;

export function openPanel(tab) {
  closePanel();
  S.staffOpen = true;
  const p = document.createElement('div');
  p.id = 'staff-panel';
  p.innerHTML = `<nav>${TABS.map(k => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${ic(TAB_ICONS[k])}<span>${t('staff.tabs.' + k)}</span></button>`).join('')}
    <button class="close-panel">${ic('x')}<span>${t('staff.close')}</span></button></nav><main></main>`;
  document.body.appendChild(p);
  const main = p.querySelector('main');
  p.querySelector('nav').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('close-panel')) return closePanel();
    p.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x === b));
    show(main, b.dataset.tab);
  };
  show(main, tab);
}

export function closePanel() {
  panelCleanup?.();
  panelCleanup = null;
  document.getElementById('staff-panel')?.remove();
  S.staffOpen = false;
}

function show(main, tab) {
  panelCleanup?.();
  panelCleanup = null;
  main.onclick = null;
  main.onchange = null;
  main.innerHTML = '';
  const r = VIEWS[tab](main);
  if (typeof r === 'function') panelCleanup = r;
}

const VIEWS = {
  home(main) {
    const mode = localStorage.getItem('lvl_mode_override') || config().default_mode;
    const liveUrl = `${location.origin}/staff/live`;
    main.innerHTML = `<h1>${t('staff.home.title')}</h1>
      <div class="field"><label>${t('staff.home.who')}</label><input class="who" value="${esc(S.staffId || '')}" placeholder="${t('staff.home.who_ph')}"></div>
      <label class="check big"><input type="checkbox" class="assist" ${S.assisted ? 'checked' : ''}> ${t('staff.home.assisted')}</label>
      <div class="field"><label>${t('staff.home.mode')}</label>
        <div class="row">${['standard', 'quick'].map(m => `<button class="chip ${mode === m ? 'on' : ''}" data-mode="${m}">${t('staff.home.mode_' + m)}</button>`).join('')}</div></div>
      <div class="row">
        <button class="btn primary start-game">${ic('play')}${t('staff.home.start')}</button>
        <a class="btn ghost" href="/staff/quickstart" target="_blank">${ic('print')}${t('staff.home.quickstart')}</a>
        <button class="btn ghost logout">${ic('lock')}${t('staff.home.logout')}</button>
      </div>
      <div class="phone-link"><img src="/api/qr?text=${encodeURIComponent(liveUrl)}" alt="QR"><p>${t('staff.home.phone')}<br><b>${esc(liveUrl)}</b></p></div>`;
    main.onchange = e => {
      if (e.target.classList.contains('assist')) { S.assisted = e.target.checked; sessionStorage.setItem('lvl_assisted', S.assisted ? '1' : '0'); }
      if (e.target.classList.contains('who')) { S.staffId = e.target.value.trim() || null; sessionStorage.setItem('lvl_staff_id', S.staffId || ''); }
    };
    main.onclick = e => {
      const m = e.target.closest('[data-mode]');
      if (m) { localStorage.setItem('lvl_mode_override', m.dataset.mode); VIEWS.home(main); }
      if (e.target.closest('.start-game')) { closePanel(); go('start'); }
      if (e.target.closest('.logout')) { staffLogout(); closePanel(); }
    };
  },
  live(main) { return mountLive(main, S.bundle, staffId); },
  redeem(main) { mountRedeem(main, S.bundle, staffId); },
  objections(main) {
    main.innerHTML = `<h1>${t('staff.tabs.objections')}</h1><div class="objections">${S.bundle.objections.map(o => `<details>
      <summary>${ic('chat')}${esc(o.q)}</summary><ul>${o.a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}</div>`;
  },
  certify(main) {
    const quiz = t('staff.quiz');
    let i = 0, score = 0;
    const intro = () => {
      main.innerHTML = `<h1>${t('staff.cert.title')}</h1><p>${t('staff.cert.sub')}</p>
        <div class="row"><button class="btn ghost play-tips">${ic('play')}${t('staff.cert.play')}</button>
        <button class="btn primary quiz">${ic('star')}${t('staff.cert.quiz')}</button></div>`;
    };
    const q = () => {
      const x = quiz[i];
      main.innerHTML = `<h2>${t('staff.cert.q', { n: i + 1, total: quiz.length })}</h2><p class="q">${esc(x.q)}</p>
        <div class="answers">${x.options.map((o, k) => `<button class="btn ghost ans" data-k="${k}">${esc(o)}</button>`).join('')}</div>`;
    };
    const end = () => {
      const pass = score >= 4;
      main.innerHTML = `<h1>${pass ? ic('star') + t('staff.cert.pass') : t('staff.cert.fail')}</h1><p>${t('staff.cert.score', { score, total: quiz.length })}</p>
        ${pass ? `<div class="field"><label>${t('staff.home.who')}</label><input class="name" value="${esc(S.staffId || '')}"></div>
        <button class="btn primary save">${t('staff.cert.save')}</button>` : `<button class="btn primary retry">${t('staff.cert.retry')}</button>`}<p class="msg"></p>`;
    };
    intro();
    main.onclick = async e => {
      if (e.target.closest('.play-tips')) {
        S.assisted = true;
        sessionStorage.setItem('lvl_assisted', '1');
        closePanel();
        go('start');
      }
      if (e.target.closest('.quiz') || e.target.closest('.retry')) { i = 0; score = 0; q(); }
      const a = e.target.closest('.ans');
      if (a) {
        const ok = +a.dataset.k === quiz[i].answer;
        if (ok) score++;
        a.classList.add(ok ? 'right' : 'wrong');
        main.querySelectorAll('.ans').forEach(b => { b.disabled = true; });
        main.insertAdjacentHTML('beforeend', `<p class="explain">${esc(quiz[i].why)}</p>`);
        setTimeout(() => { i++; if (i < quiz.length) q(); else end(); }, 1800);
      }
      if (e.target.closest('.save')) {
        const name = main.querySelector('.name').value.trim();
        if (!name) return;
        try {
          const r = await staffApi('/certify', { name, score });
          S.staffId = r.staff_id;
          sessionStorage.setItem('lvl_staff_id', r.staff_id);
          main.querySelector('.msg').innerHTML = `<span class="cert-badge">${ic('star')}${t('staff.cert.badge')}</span> ${esc(r.staff_id)}`;
        } catch (err) { main.querySelector('.msg').textContent = err.message; }
      }
    };
  },
  async dashboard(main) {
    main.innerHTML = `<h1>${t('staff.tabs.dashboard')}</h1><p>${ic('chip', 'spin')}</p>`;
    try {
      const d = await staffApi('/dashboard');
      const fmt = (v, suf = '') => (v == null ? '-' : `${v}${suf}`);
      const tiles = [
        ['started', d.started], ['completed', d.completed], ['completion', fmt(d.completion_rate, '%')],
        ['median', d.median_seconds == null ? '-' : `${Math.floor(d.median_seconds / 60)}:${String(Math.round(d.median_seconds % 60)).padStart(2, '0')}`],
        ['fun', fmt(d.fun_up_pct, '%')], ['lift', fmt(d.intent_lift)], ['comprehension', fmt(d.comprehension_pct, '%')],
        ['not_looks', fmt(d.not_looks_pct, '%')], ['shelf', d.shelf_taps], ['shares', d.whatsapp_shares], ['share_pct', fmt(d.share_pct, '%')],
        ['leads', d.leads], ['alerts', `${d.alerts_handled}/${d.alerts}`], ['alerts_2min', fmt(d.alerts_2min_pct, '%')],
        ['response', fmt(d.avg_response_s, ' s')], ['passport', fmt(d.passport_hot_pct, '%')], ['redemptions', d.redemptions], ['sales', d.sales],
      ];
      const name = sku => { const l = S.bundle.catalog.find(x => x.sku === sku); return l ? `${l.brand} ${l.model}` : sku; };
      main.innerHTML = `<h1>${t('staff.tabs.dashboard')} <small>${esc(d.day)}</small></h1>
        <div class="tiles">${tiles.map(([k, v]) => `<div class="tile"><b>${esc(v)}</b><span>${t('staff.dash.' + k)}</span></div>`).join('')}</div>
        <h2>${t('staff.dash.top')}</h2><ol>${d.top_skus.map(([s, n]) => `<li>${esc(name(s))} <b>${n}</b></li>`).join('') || '<li>-</li>'}</ol>
        <h2>${t('staff.dash.team')}</h2>
        <table><tr><th>${t('staff.dash.name')}</th><th>${t('staff.dash.cert')}</th><th>${t('staff.dash.assisted')}</th><th>${t('staff.dash.handled')}</th><th>${t('staff.dash.redeemed')}</th><th>${t('staff.dash.sold')}</th></tr>
        ${d.team.map(m => `<tr><td>${esc(m.name)}</td><td>${m.certified_at ? ic('check') : '-'}</td><td>${m.assisted}</td><td>${m.alerts_handled}</td><td>${m.redeemed}</td><td>${m.sold}</td></tr>`).join('')}</table>`;
    } catch { main.innerHTML = `<p class="notice">${t('staff.offline')}</p>`; }
  },
  catalog(main) {
    const rows = S.bundle.catalog;
    main.innerHTML = `<h1>${t('staff.tabs.catalog')}</h1>
      <div class="row"><label class="btn ghost">${ic('upload')}${t('staff.catalog.import')}<input type="file" accept=".csv,text/csv" hidden></label>
      <a class="btn ghost" href="/api/staff/catalog.csv?token=${staffToken()}">${ic('download')}${t('staff.catalog.export')}</a></div><p class="msg"></p>
      <div class="table-wrap"><table><tr><th>SKU</th><th>${t('staff.catalog.model')}</th><th>${t('staff.catalog.price')}</th><th>${t('staff.catalog.tier')}</th><th>RAM</th><th>Wh</th><th>${t('staff.catalog.shelf')}</th><th>${t('staff.catalog.stock')}</th><th>${t('staff.catalog.verified')}</th></tr>
      ${rows.map(l => `<tr class="${l.in_stock ? '' : 'dim'}"><td>${esc(l.sku)}</td><td>${esc(l.brand)} ${esc(l.model)}<br><small>${esc(l.cpu_name)}</small></td><td>${inr(l.price_inr)}</td><td>${esc(l.tier)}</td><td>${l.ram_gb}</td><td>${l.battery_wh}</td><td>${esc(l.shelf_location)}</td><td>${l.in_stock ? ic('check') : '-'}</td><td>${l.staff_verified ? ic('check') : '-'}</td></tr>`).join('')}</table></div>`;
    main.onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const r = await staffApi('/catalog', await f.text());
        S.bundle = await loadBundle();
        VIEWS.catalog(main);
        main.querySelector('.msg').textContent = t('staff.catalog.done', { n: r.count });
      } catch (err) { main.querySelector('.msg').textContent = err.message; }
    };
  },
  claims(main) {
    main.innerHTML = `<h1>${t('staff.tabs.claims')}</h1><p class="caption">${t('staff.claims.sub')}</p>
      <div class="claims">${S.bundle.claims.map(c => `<div class="claim-row ${esc(c.status)}"><b>${esc(c.id)}</b><p>${esc(c.text)}</p>
      <small>${esc(c.source_type)} · ${t('staff.claims.verified')} ${esc(c.verified_on)} · ${esc(c.status)} · <a href="${esc(c.source_url)}" target="_blank" rel="noopener">${t('staff.claims.source')}</a></small></div>`).join('')}</div>`;
  },
  async passport(main) {
    const cl = S.bundle.proof_cards.checklist;
    let cfg;
    try { cfg = await staffApi('/settings'); } catch { main.innerHTML = `<p class="notice">${t('staff.offline')}</p>`; return; }
    main.innerHTML = `<h1>${t('staff.tabs.passport')}</h1><p>${t('staff.passport.sub')}</p>
      ${cl.map(c => `<label class="check big"><input type="checkbox" data-id="${c.id}" ${cfg.demo_checklist?.[c.id] ? 'checked' : ''}> ${esc(c.text)}</label>`).join('')}
      <h2>${t('staff.passport.steps')}</h2>
      ${S.bundle.proof_cards.stamps.map(s => `<h3>${t(`passport.${s.id}.title`)}</h3><ol>${s.staff_steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`).join('')}`;
    main.onchange = async e => {
      const id = e.target.dataset.id;
      if (!id) return;
      cfg.demo_checklist = { ...cfg.demo_checklist, [id]: e.target.checked };
      await staffApi('/settings', { demo_checklist: cfg.demo_checklist });
      S.bundle = await loadBundle();
    };
  },
  async settings(main) {
    let cfg;
    try { cfg = await staffApi('/settings'); } catch { main.innerHTML = `<p class="notice">${t('staff.offline')}</p>`; return; }
    const text = ['store_name', 'reward_text', 'emi_note', 'header_logo'];
    const nums = ['emi_months', 'staff_score', 'lead_retention_days'];
    const flags = ['compare_enabled', 'live_proof_enabled', 'passport_enabled'];
    main.innerHTML = `<h1>${t('staff.tabs.settings')}</h1>
      ${text.map(k => `<div class="field"><label>${t('staff.set.' + k)}</label><input data-k="${k}" value="${esc(cfg[k] ?? '')}"></div>`).join('')}
      ${nums.map(k => `<div class="field"><label>${t('staff.set.' + k)}</label><input type="number" data-k="${k}" value="${esc(cfg[k])}"></div>`).join('')}
      <div class="field"><label>${t('staff.set.default_language')}</label><select data-k="default_language">${['en', 'hinglish', 'hi', 'kn'].map(l => `<option ${cfg.default_language === l ? 'selected' : ''} value="${l}">${t('langs.' + l)}</option>`).join('')}</select></div>
      <div class="field"><label>${t('staff.set.default_mode')}</label><select data-k="default_mode">${['standard', 'quick'].map(m => `<option ${cfg.default_mode === m ? 'selected' : ''} value="${m}">${t('staff.home.mode_' + m)}</option>`).join('')}</select></div>
      ${flags.map(k => `<label class="check big"><input type="checkbox" data-k="${k}" ${cfg[k] ? 'checked' : ''}> ${t('staff.set.' + k)}</label>`).join('')}
      <div class="field"><label>${t('staff.set.staff_pin')}</label><input data-k="staff_pin" maxlength="4" inputmode="numeric" value="${esc(cfg.staff_pin)}"></div>
      <button class="btn primary save">${t('staff.set.save')}</button><p class="msg"></p>`;
    main.onclick = async e => {
      if (!e.target.closest('.save')) return;
      const body = {};
      main.querySelectorAll('[data-k]').forEach(el => {
        const k = el.dataset.k;
        body[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value;
      });
      try {
        await staffApi('/settings', body);
        S.bundle = await loadBundle();
        main.querySelector('.msg').textContent = t('staff.set.saved');
      } catch (err) { main.querySelector('.msg').textContent = err.message; }
    };
  },
  data(main) {
    const tok = staffToken();
    main.innerHTML = `<h1>${t('staff.tabs.data')}</h1>
      <div class="row">${['events', 'leads', 'redemptions', 'sessions'].map(k => `<a class="btn ghost" href="/api/staff/export?kind=${k}&token=${tok}">${ic('download')}${t('staff.data.' + k)}</a>`).join('')}</div>
      <h2>${t('staff.data.lb')}</h2><button class="btn ghost reset">${ic('trash')}${t('staff.data.reset')}</button><p class="msg"></p>
      <h2>${t('staff.data.privacy')}</h2><p class="caption">${t('staff.data.privacy_text')}</p>`;
    main.onclick = async e => {
      if (!e.target.closest('.reset')) return;
      if (!confirm(t('staff.data.confirm'))) return;
      await staffApi('/leaderboard/reset', {});
      localStorage.removeItem('lvl_lb');
      main.querySelector('.msg').textContent = t('staff.data.reset_done');
    };
  },
};

