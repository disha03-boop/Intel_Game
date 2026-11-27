import { t } from './i18n.js';
import { ic, esc, laptopSVG } from './ui.js';
import * as J from './juice.js';
import { sceneHTML } from './scenes.js';
import { createAct, step, route, accepts, drainEvents, summary, ENGINE_ORDER } from './sim.js';

export const TASK_ICONS = {
  open_lecture: 'play', captions: 'chat', summary: 'note', save_notes: 'check', join_call: 'users', blur: 'sparkle',
  noise: 'sound-off', resume: 'file', share_screen: 'laptop', import_clips: 'film', remove_bg: 'sparkle', subtitles: 'chat',
  render: 'film', upscale: 'eye', launch_game: 'gamepad', frames: 'gamepad', voice_noise: 'sound', frame_boost: 'bolt',
  assistant: 'chat', file_search: 'target', translate: 'globe', restyle: 'sparkle',
};
const ENGINE_ICONS = { cloud: 'cloud', cpu: 'chip', gpu: 'gamepad', npu: 'sparkle' };
const SCENE_STATE = { waiting: 'wait', blocked: 'block', queued: 'run', running: 'run', done: 'done', late: 'done', failed: 'fail', impossible: 'block' };
const TITLE_MS = 1700;

export function advice(laptop, engineId, task, wifi) {
  const r = accepts(laptop, engineId, task);
  if (r !== 'ok') return { cls: 'no', text: t('engine_hint.' + r) };
  if (engineId === 'cloud') {
    const text = t('engine_hint.cloud_' + wifi) + (task.private ? ' · ' + t('engine_hint.leaves') : '');
    return { cls: task.private || wifi === 0 ? 'bad' : wifi === 1 ? 'meh' : 'ok', text };
  }
  if (task.best.includes(engineId)) return { cls: 'best', text: t(engineId === 'npu' ? 'engine_hint.npu_ai' : 'engine_hint.best') };
  if (engineId === 'cpu' && task.kind === 'ai') return { cls: 'meh', text: t('engine_hint.cpu_ai') };
  if (engineId === 'gpu' && task.kind === 'ai') return laptop.arc ? { cls: 'ok', text: t('engine_hint.gpu_ai_arc') } : { cls: 'meh', text: t('engine_hint.gpu_ai_basic') };
  if (engineId === 'cpu' && task.kind === 'gfx') return { cls: 'meh', text: t('engine_hint.cpu_gfx') };
  return { cls: 'ok', text: t('engine_hint.ok') };
}

function engineHTML(laptop, id) {
  const e = laptop.engines[id];
  if (!e) {
    return `<div class="engine missing" data-engine="${id}">
      <div class="eng-head">${ic('lock')}<b>${t('engine.npu')}</b></div>
      <p class="eng-missing">${t('engine.not_in_chip')}</p><div class="eng-hint"></div></div>`;
  }
  return `<div class="engine e-${id}" data-engine="${id}">
    <div class="eng-head">${ic(ENGINE_ICONS[id])}<b>${t('engine.' + id)}</b>${id === 'cloud' ? '<span class="wifi-tag"></span>' : `<small>${t('engine.' + id + '_sub')}</small>`}</div>
    <div class="eng-slots">${Array.from({ length: Math.min(e.cap, 3) }, () => '<div class="slot"></div>').join('')}</div>
    <div class="eng-queue"></div>
    <div class="eng-hint"></div>
  </div>`;
}

function cardHTML(task) {
  return `<button class="task k-${task.kind} ${task.state === 'blocked' ? 'blocked' : ''}" data-uid="${task.uid}">
    <svg class="ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="ring-left" cx="20" cy="20" r="17"/></svg>
    <span class="task-ic">${ic(TASK_ICONS[task.id])}</span>
    <span class="task-txt"><b>${t('tasks.' + task.id)}</b><small>${t('kind.' + task.kind)}${task.private ? ` · ${ic('lock')}${t('kind.private')}` : ''}</small></span>
    ${task.state === 'blocked' ? `<span class="block-tag">${ic('lock')}${t(task.local ? 'engine_hint.local' : 'engine_hint.arc')}</span>` : ''}
  </button>`;
}

const heatLabel = (h, throttled) => (throttled ? 'throttle' : h < 50 ? 'cool' : h < 70 ? 'warm' : 'hot');

// Plays one act. Resolves with the act summary.
export function playAct(root, opts) {
  const { laptopId, sceneIds, laptop: lap, guided, onEvent = () => {}, player } = opts;
  const act = createAct(laptopId, sceneIds);
  const L = act.laptop;
  let resolve, raf = 0, last = 0, done = false, paused = true, pauseUntil = 0, selected = null, drag = null, coach = null;
  const cards = new Map(), minis = new Map();
  const promise = new Promise(r => { resolve = r; });

  root.innerHTML = `<div class="act act-${laptopId}">
    <header class="act-hud">
      <div class="lap-pill">${laptopSVG(lap.colour)}<span><b>${esc(lap.label)}</b><small>${esc(lap.sub)}</small></span></div>
      <div class="scene-title"><span class="clock"></span><b class="scene-name"></b></div>
      <div class="meters">
        <div class="meter m-battery">${ic('battery')}<div class="bar"><i></i></div><b class="v"></b></div>
        <div class="meter m-heat">${ic('fan', 'fan')}<div class="bar"><i></i></div><b class="v"></b></div>
        <div class="meter m-wifi"><span class="wifi-ic"></span><b class="v"></b></div>
        <div class="meter m-score">${ic('star')}<b class="v">0</b><small class="combo"></small></div>
      </div>
      <div class="day-bar">${act.scenes.map(s => `<i style="flex:${s.ms}"><em></em></i>`).join('')}</div>
      ${opts.cue ? `<div class="cue">${ic('user')}<span>${esc(opts.cue)}</span></div>` : ''}
    </header>
    <div class="act-main">
      <section class="scene-view"></section>
      <section class="inbox"><h3>${ic('bell')}${t('game.inbox')}</h3><div class="cards"></div><p class="inbox-empty">${t('game.inbox_empty')}</p></section>
    </div>
    <section class="chip-bay">
      <div class="cloud-col">${engineHTML(L, 'cloud')}</div>
      <div class="chip-die ${laptopId}">
        <div class="die-label">${t(laptopId === 'aipc' ? 'game.chip_aipc' : 'game.chip_typical')}</div>
        <div class="die-engines">${['cpu', 'gpu', 'npu'].map(id => engineHTML(L, id)).join('')}</div>
      </div>
    </section>
    <div class="title-card" hidden></div>
    <div class="coach" hidden><p></p></div>
    <div class="act-over" hidden></div>
    <button class="skip-chip">${ic('skip')}<span>${t('round.skip')}</span></button>
    <span class="sim-tag">${t('round.simulated')}</span>
  </div>`;

  const el = root.querySelector('.act');
  const q = s => el.querySelector(s);
  const sceneView = q('.scene-view'), cardBox = q('.inbox .cards'), titleCard = q('.title-card'), coachEl = q('.coach');
  const engines = Object.fromEntries(ENGINE_ORDER.map(id => [id, el.querySelector(`[data-engine="${id}"]`)]));
  let sceneEl = null;

  // ---------- coach (guided first moments) ----------
  const steps = guided === 'typical'
    ? [{ when: x => x.id === 'open_lecture', text: 'coach.tap_task' }, { target: 'cpu', text: 'coach.everyday' },
      { when: x => x.kind === 'ai', text: 'coach.ai_task' }, { target: 'bay', text: 'coach.no_engine' }]
    : guided === 'aipc'
      ? [{ when: x => x.kind === 'ai', text: 'coach.ai_task_aipc' }, { target: 'npu', text: 'coach.use_npu' }]
      : [];
  let stepIdx = 0;

  function showCoach(targetEl, key) {
    el.querySelectorAll('.coach-target').forEach(x => x.classList.remove('coach-target'));
    if (!targetEl) { coachEl.hidden = true; coach = null; return; }
    targetEl.classList.add('coach-target');
    coachEl.querySelector('p').innerHTML = t(key);
    coachEl.hidden = false;
    const r = targetEl.getBoundingClientRect(), a = el.getBoundingClientRect();
    const below = r.top - a.top < 170;
    coachEl.className = `coach ${below ? 'below' : 'above'}`;
    coachEl.style.left = `${Math.max(12, Math.min(a.width - 380, r.left - a.left + r.width / 2 - 180))}px`;
    coachEl.style.top = below ? `${r.bottom - a.top + 14}px` : '';
    coachEl.style.bottom = below ? '' : `${a.bottom - r.top + 14}px`;
    coach = key;
  }

  function coachOnSpawn(task) {
    const s = steps[stepIdx];
    if (!s || !s.when || !s.when(task)) return;
    paused = true;
    requestAnimationFrame(() => showCoach(cards.get(task.uid), s.text));
    stepIdx++;
  }
  function coachOnSelect() {
    const s = steps[stepIdx];
    if (!coach || !s || s.when) return;
    showCoach(s.target === 'bay' ? q('.chip-bay') : engines[s.target], s.text);
    stepIdx++;
  }
  function coachOnRoute() {
    if (!coach) return;
    showCoach(null);
    paused = false;
  }

  // ---------- selection and routing ----------
  function select(uid) {
    selected = uid;
    cards.forEach((c, k) => c.classList.toggle('selected', k === uid));
    const task = act.tasks.find(x => x.uid === uid);
    el.classList.toggle('choosing', !!task);
    for (const id of ENGINE_ORDER) {
      const h = engines[id].querySelector('.eng-hint');
      if (!task) { engines[id].dataset.hint = ''; h.textContent = ''; continue; }
      const a = advice(L, id, task, act.wifi);
      const e = L.engines[id];
      const busy = e && act.tasks.filter(x => x.engine === id && x.state === 'running').length >= e.cap && a.cls !== 'no';
      engines[id].dataset.hint = a.cls;
      h.textContent = a.text + (busy ? ` · ${t('engine_hint.busy')}` : '');
    }
    if (task) { J.sfx('tap'); coachOnSelect(); }
  }

  function send(uid, engineId) {
    const task = act.tasks.find(x => x.uid === uid);
    if (!task) return;
    const r = route(act, uid, engineId);
    if (!r.ok) {
      J.shake(engines[engineId]);
      J.vibrate(40);
      J.sfx('miss');
      toast(engines[engineId], t('engine_hint.' + r.reason), 'bad');
      return;
    }
    const card = cards.get(uid);
    const from = card.getBoundingClientRect(), to = engines[engineId].getBoundingClientRect();
    const ghost = card.cloneNode(true);
    ghost.classList.add('ghost-fly');
    Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
    document.body.appendChild(ghost);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
    ghost.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(.8) rotate(${dx > 0 ? 8 : -8}deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.3)`, opacity: 0.2 },
    ], { duration: 520, easing: 'cubic-bezier(.4,.1,.3,1)' }).onfinish = () => {
      ghost.remove();
      engines[engineId].classList.remove('gulp');
      void engines[engineId].offsetWidth;
      engines[engineId].classList.add('gulp');
    };
    card.remove();
    cards.delete(uid);
    select(null);
    J.vibrate(15);
    onEvent('route', { task: task.id, engine: engineId, laptop: laptopId });
    coachOnRoute();
  }

  function toast(anchor, text, kind = 'info') {
    const r = anchor.getBoundingClientRect();
    J.pop(r.left + r.width / 2, r.top + 10, text, kind === 'bad' ? 'miss' : kind === 'good' ? 'ai' : 'typ');
  }

  el.addEventListener('pointerdown', e => {
    if (done) return;
    const card = e.target.closest('.task');
    if (card && !card.classList.contains('blocked')) {
      const uid = +card.dataset.uid;
      select(uid);
      drag = { uid, x: e.clientX, y: e.clientY, ghost: null };
      return;
    }
    const eng = e.target.closest('.engine');
    if (eng && selected != null) send(selected, eng.dataset.engine);
    else if (eng && !eng.classList.contains('missing')) toast(eng, t('game.pick_task_first'));
    else if (eng) toast(eng, t('engine.not_in_chip'), 'bad');
  });
  const move = e => {
    if (!drag) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 14) {
      drag.ghost = cards.get(drag.uid)?.cloneNode(true);
      if (!drag.ghost) { drag = null; return; }
      drag.ghost.classList.add('ghost-drag');
      document.body.appendChild(drag.ghost);
    }
    if (drag.ghost) {
      drag.ghost.style.left = `${e.clientX - 90}px`;
      drag.ghost.style.top = `${e.clientY - 34}px`;
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.engine');
      Object.values(engines).forEach(x => x.classList.toggle('drop-over', x === over));
    }
  };
  const up = e => {
    if (!drag) return;
    const d = drag;
    drag = null;
    Object.values(engines).forEach(x => x.classList.remove('drop-over'));
    if (!d.ghost) return;
    d.ghost.remove();
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.engine');
    if (over) send(d.uid, over.dataset.engine);
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);

  // ---------- rendering ----------
  function sayLine(text, kind = 'info') {
    if (!sceneEl) return;
    const s = sceneEl.querySelector('.say');
    s.textContent = text;
    s.className = `say say-${kind}`;
    s.hidden = false;
    clearTimeout(s._t);
    s._t = setTimeout(() => { s.hidden = true; }, 2600);
  }

  function react(task, state) {
    const key = `react.${task.id}.${state}`;
    const line = t(key);
    if (line !== key) sayLine(line, state === 'done' ? 'good' : 'bad');
  }

  function showScene(scene, index) {
    sceneView.innerHTML = sceneHTML(scene.id);
    sceneEl = sceneView.firstChild;
    q('.clock').textContent = t(`scene.${scene.id}.clock`);
    q('.scene-name').textContent = t(`scene.${scene.id}.title`);
    titleCard.innerHTML = `<span class="tc-clock">${t(`scene.${scene.id}.clock`)}</span><b>${t(`scene.${scene.id}.title`)}</b><small>${t(`scene.${scene.id}.tip`)}</small>`;
    titleCard.hidden = false;
    titleCard.classList.remove('in');
    void titleCard.offsetWidth;
    titleCard.classList.add('in');
    pauseUntil = performance.now() + (index === 0 && guided ? 0 : TITLE_MS);
    setTimeout(() => { titleCard.hidden = true; }, index === 0 && guided ? 1200 : TITLE_MS);
  }

  function updateEngines() {
    for (const id of ENGINE_ORDER) {
      const e = L.engines[id];
      if (!e) continue;
      const box = engines[id];
      const running = act.tasks.filter(x => x.engine === id && x.state === 'running');
      const queued = act.tasks.filter(x => x.engine === id && x.state === 'queued');
      const slots = box.querySelectorAll('.slot');
      running.slice(0, slots.length).forEach((x, i) => {
        let m = minis.get(x.uid);
        if (!m) {
          m = document.createElement('div');
          m.className = `mini k-${x.kind}`;
          m.innerHTML = `${ic(TASK_ICONS[x.id])}<span>${t('tasks.' + x.id)}</span><i></i>`;
          minis.set(x.uid, m);
        }
        if (m.parentNode !== slots[i]) slots[i].appendChild(m);
        m.querySelector('i').style.transform = `scaleX(${Math.min(1, x.progress / (x.work + x.extra))})`;
        m.classList.toggle('stalled', id === 'cloud' && act.wifi === 0);
        m.classList.toggle('late', act.t > x.deadline);
      });
      box.classList.toggle('busy', running.length > 0);
      box.classList.toggle('hot', id !== 'cloud' && running.length > 0 && act.throttled);
      box.querySelector('.eng-queue').textContent = queued.length ? t('game.waiting', { n: queued.length }) : '';
      if (id === 'cloud') {
        box.querySelector('.wifi-tag').textContent = t('wifi.' + act.wifi);
        box.dataset.wifi = act.wifi;
      }
    }
  }

  function updateScene() {
    if (!sceneEl) return;
    const scene = act.scenes[act.sceneIndex];
    for (const x of act.tasks) {
      if (x.scene !== scene.id) continue;
      sceneEl.dataset[x.id] = SCENE_STATE[x.state];
      sceneEl.style.setProperty(`--p-${x.id}`, Math.min(1, x.progress / (x.work + x.extra)));
    }
    sceneEl.dataset.wifi = act.wifi;
    sceneEl.dataset.hot = act.throttled ? '1' : '0';
    if (scene.id === 'game') {
      const fr = act.tasks.filter(x => x.id === 'frames');
      const cur = fr[fr.length - 1];
      let fps = 0;
      if (cur && cur.state === 'running') fps = cur.engine === 'gpu' ? (L.arc ? 60 : 28) : 14;
      else if (cur && (cur.state === 'done' || cur.state === 'late')) fps = L.arc ? 60 : 30;
      else if (cur) fps = 6;
      if (act.throttled) fps = Math.round(fps / 2);
      const boosted = act.tasks.some(x => x.id === 'frame_boost' && x.state === 'done');
      if (boosted && fps) fps = Math.min(120, fps * 2);
      sceneEl.dataset.fps = fps >= 50 ? 'smooth' : fps >= 24 ? 'ok' : fps > 0 ? 'laggy' : 'off';
      sceneEl.dataset.boost = boosted ? '1' : '0';
      const b = sceneEl.querySelector('.fps b');
      if (b) b.textContent = fps;
    }
    if (scene.id === 'future') {
      for (const x of act.tasks) {
        if (x.scene !== 'future') continue;
        const tile = sceneEl.querySelector(`[data-app="${x.id}"] .bar i`);
        if (tile) tile.style.transform = `scaleX(${x.state === 'done' || x.state === 'late' ? 1 : Math.min(1, x.progress / (x.work + x.extra))})`;
      }
    }
  }

  function updateHud() {
    const bat = q('.m-battery'), heat = q('.m-heat'), wifi = q('.m-wifi');
    bat.querySelector('i').style.transform = `scaleX(${act.battery / 100})`;
    bat.querySelector('.v').textContent = `${Math.ceil(act.battery)}%`;
    bat.dataset.level = act.battery < 15 ? 'red' : act.battery < 35 ? 'amber' : 'ok';
    const hl = heatLabel(act.heat, act.throttled);
    heat.querySelector('i').style.transform = `scaleX(${act.heat / 100})`;
    heat.querySelector('.v').textContent = t('heat.' + hl);
    heat.dataset.level = hl;
    wifi.dataset.level = act.wifi;
    wifi.querySelector('.wifi-ic').innerHTML = ic(act.wifi ? 'wifi' : 'wifi-off');
    wifi.querySelector('.v').textContent = t('wifi.' + act.wifi);
    q('.m-score .v').textContent = act.points;
    q('.m-score .combo').textContent = act.combo >= 2 ? `${t('round.combo')} x${act.combo}` : '';
    el.dataset.heat = hl;
    const pct = act.t / act.duration;
    q('.day-bar').style.setProperty('--p', pct);
    let acc = 0;
    q('.day-bar').querySelectorAll('i').forEach((seg, i) => {
      const s = act.scenes[i];
      const k = Math.max(0, Math.min(1, (act.t - acc) / s.ms));
      seg.querySelector('em').style.transform = `scaleX(${k})`;
      acc += s.ms;
    });
    for (const [uid, c] of cards) {
      const x = act.tasks.find(y => y.uid === uid);
      if (!x) continue;
      const left = Math.max(0, (x.deadline - act.t) / (x.deadline - x.spawnAt));
      c.style.setProperty('--left', left);
      c.classList.toggle('urgent', left < 0.3);
      c.classList.toggle('nudge', selected == null && act.t - x.spawnAt > 3000 && x.state === 'waiting');
    }
    q('.inbox-empty').hidden = cards.size > 0;
  }

  function handle(ev) {
    const x = ev.task;
    switch (ev.type) {
      case 'scene': showScene(ev.scene, ev.index); break;
      case 'spawn': {
        cardBox.insertAdjacentHTML('beforeend', cardHTML(x));
        const c = cardBox.lastElementChild;
        cards.set(x.uid, c);
        J.sfx('tap');
        coachOnSpawn(x);
        break;
      }
      case 'leak':
        sayLine(t('react.leak'), 'bad');
        J.flash('typ');
        onEvent('leak', { task: x.id });
        break;
      case 'stall':
        toast(engines.cloud, t('react.stall'), 'bad');
        break;
      case 'throttle':
        if (ev.on) { J.shake(el); J.vibrate([60, 40, 60]); J.sfx('pain'); sayLine(t('react.hot'), 'bad'); onEvent('pain_event', { kind: 'heat', laptop: laptopId }); }
        break;
      case 'done': case 'late': {
        const m = minis.get(x.uid);
        const anchor = m || engines[x.engine];
        const r = anchor.getBoundingClientRect();
        J.pop(r.left + r.width / 2, r.top, state(x) === 'late' ? t('game.late') : `+${x.points}`, state(x) === 'late' ? 'typ' : 'ai');
        J.burst(r.left + r.width / 2, r.top + r.height / 2, state(x) === 'late' ? J.COLORS.typ : J.COLORS.good, 12);
        if (m) { m.classList.add('finished'); setTimeout(() => { m.remove(); minis.delete(x.uid); }, 350); }
        J.sfx(state(x) === 'late' ? 'miss' : 'hit');
        react(x, state(x) === 'late' ? 'late' : 'done');
        break;
      }
      case 'failed': case 'impossible': {
        const c = cards.get(x.uid) || minis.get(x.uid);
        if (c) {
          c.classList.add('dying');
          const r = c.getBoundingClientRect();
          J.pop(r.left + r.width / 2, r.top, t(ev.type === 'impossible' ? 'game.cant' : 'game.missed'), 'miss');
          setTimeout(() => c.remove(), 450);
        }
        cards.delete(x.uid);
        minis.delete(x.uid);
        if (selected === x.uid) select(null);
        react(x, 'fail');
        J.sfx('miss');
        onEvent('task_fail', { task: x.id, laptop: laptopId, impossible: ev.type === 'impossible' });
        break;
      }
      case 'dead':
        onEvent('pain_event', { kind: 'battery', laptop: laptopId });
        break;
      default:
    }
  }
  const state = x => x.state;

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    showCoach(null);
    const s = summary(act);
    const over = q('.act-over');
    over.innerHTML = `<div class="over-card ${act.dead ? 'dead' : ''}">
      ${act.dead ? `<div class="dead-bat">${ic('battery-low')}</div><h2>${t('game.dead')}</h2>` : `<h2>${t('game.day_over')}</h2>`}
      <div class="over-stats">
        <div><b>${s.onTime}/${s.total}</b><span>${t('results.on_time')}</span></div>
        <div><b>${s.battery}%</b><span>${t('results.battery')}</span></div>
        <div><b>${s.overheats}</b><span>${t('results.overheats')}</span></div>
      </div>
      <p class="tap-on">${t('ui.tap_continue')}</p></div>`;
    over.hidden = false;
    J.sfx(act.dead ? 'pain' : 'win');
    if (act.dead) { J.shake(el); J.vibrate([100, 60, 100]); }
    let ended = false;
    const end = () => { if (!ended) { ended = true; resolve(s); } };
    over.addEventListener('click', end);
    setTimeout(end, 4200);
  }

  function loop(now) {
    if (done) return;
    const dt = last ? Math.min(60, now - last) : 16;
    last = now;
    if (!paused && now >= pauseUntil) step(act, dt);
    for (const ev of drainEvents(act)) handle(ev);
    updateEngines();
    updateScene();
    updateHud();
    if (act.done) return finish();
    raf = requestAnimationFrame(loop);
  }

  q('.skip-chip').addEventListener('click', e => {
    e.stopPropagation();
    paused = false;
    pauseUntil = 0;
    while (!act.done) step(act, 100);
    for (const ev of drainEvents(act)) if (ev.type !== 'scene' && ev.type !== 'spawn') { /* skip visuals */ }
    finish();
  });

  // Intro card for the act, then start.
  const intro = q('.act-over');
  intro.innerHTML = `<div class="over-card intro-card">
    ${player ? `<div class="player-tag">${t('duel.player', { n: player })}</div>` : ''}
    <div class="intro-lap">${laptopSVG(lap.colour)}</div>
    <h2>${esc(lap.label)}</h2><p class="sub">${esc(lap.sub)}</p>
    <ul class="intro-engines">
      <li class="on">${ic('chip')}<span>${t('engine.cpu')}</span></li>
      <li class="on">${ic('gamepad')}<span>${t(L.arc ? 'game.gpu_arc' : 'game.gpu_basic')}</span></li>
      <li class="${L.engines.npu ? 'on' : 'off'}">${ic(L.engines.npu ? 'sparkle' : 'lock')}<span>${t(L.engines.npu ? 'engine.npu' : 'game.no_npu')}</span></li>
    </ul>
    <p class="how">${t('game.how')}</p>
    <button class="btn primary big start-day">${ic('play')}${t('game.start_day')}</button></div>`;
  intro.hidden = false;
  intro.querySelector('.start-day').addEventListener('click', e => {
    e.stopPropagation();
    intro.hidden = true;
    paused = false;
    onEvent('act_start', { laptop: laptopId });
  });
  raf = requestAnimationFrame(loop);

  return {
    promise,
    abort: () => {
      done = true;
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      document.querySelectorAll('.ghost-drag, .ghost-fly').forEach(g => g.remove());
    },
  };
}
