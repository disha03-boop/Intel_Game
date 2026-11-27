// Pure simulation of one act: a student's day on one laptop. No DOM, fully deterministic.
// Engines mirror a real chip: cpu = processor (fast response), gpu = graphics (throughput),
// npu = AI engine (sustained AI at low power), cloud = remote AI that needs Wi-Fi.

const CLOUD = { cap: 6, speed: { ai: 1 }, heat: {}, drain: { ai: 0.12 }, upload: 1.2 };

export const LAPTOPS = {
  typical: {
    id: 'typical', baseDrain: 0.5, cooling: 7, arc: false,
    engines: {
      cloud: CLOUD,
      cpu: { cap: 2, speed: { cpu: 1, ai: 0.35, gfx: 0.45 }, heat: { cpu: 3, ai: 10, gfx: 8 }, drain: { cpu: 0.2, ai: 0.75, gfx: 0.6 } },
      gpu: { cap: 1, speed: { gfx: 0.7, ai: 0.4 }, heat: { gfx: 6, ai: 7 }, drain: { gfx: 0.6, ai: 0.6 } },
      npu: null,
    },
  },
  aipc: {
    id: 'aipc', baseDrain: 0.22, cooling: 9, arc: true,
    engines: {
      cloud: CLOUD,
      cpu: { cap: 2, speed: { cpu: 1.5, ai: 0.5, gfx: 0.6 }, heat: { cpu: 1.5, ai: 5, gfx: 4 }, drain: { cpu: 0.1, ai: 0.4, gfx: 0.35 } },
      gpu: { cap: 2, speed: { gfx: 1.5, ai: 1.2 }, heat: { gfx: 3, ai: 3 }, drain: { gfx: 0.35, ai: 0.3 } },
      npu: { cap: 3, speed: { ai: 1.3 }, heat: { ai: 0.5 }, drain: { ai: 0.05 } },
    },
  },
};

export const ENGINE_ORDER = ['cloud', 'cpu', 'gpu', 'npu'];

// kind: cpu (everyday), ai, gfx. best: engines that suit the task. private: personal data.
// local: designed to run on the laptop's AI engine. arc: needs Intel Arc graphics.
export const TASKS = {
  open_lecture: { kind: 'cpu', work: 1.4, best: ['cpu'] },
  captions: { kind: 'ai', work: 3, best: ['npu'] },
  summary: { kind: 'ai', work: 3.4, best: ['npu', 'gpu'] },
  save_notes: { kind: 'cpu', work: 1, best: ['cpu'] },
  join_call: { kind: 'cpu', work: 1.4, best: ['cpu'] },
  blur: { kind: 'ai', work: 3, best: ['npu'] },
  noise: { kind: 'ai', work: 3, best: ['npu'] },
  resume: { kind: 'ai', work: 3, best: ['npu', 'gpu'], private: true },
  share_screen: { kind: 'cpu', work: 1.2, best: ['cpu'] },
  import_clips: { kind: 'cpu', work: 1, best: ['cpu'] },
  remove_bg: { kind: 'ai', work: 3, best: ['npu', 'gpu'] },
  subtitles: { kind: 'ai', work: 3, best: ['npu'] },
  render: { kind: 'gfx', work: 4, best: ['gpu'] },
  upscale: { kind: 'gfx', work: 2.5, best: ['gpu'] },
  launch_game: { kind: 'cpu', work: 1.4, best: ['cpu'] },
  frames: { kind: 'gfx', work: 4.5, best: ['gpu'] },
  voice_noise: { kind: 'ai', work: 3, best: ['npu'] },
  frame_boost: { kind: 'gfx', work: 2.5, best: ['gpu'], arc: true },
  assistant: { kind: 'ai', work: 2.5, best: ['npu'], local: true },
  file_search: { kind: 'ai', work: 2.5, best: ['npu'], local: true, private: true },
  translate: { kind: 'ai', work: 3, best: ['npu'], local: true },
  restyle: { kind: 'ai', work: 2.5, best: ['gpu', 'npu'] },
};

// wifi: [ms, level] steps, level 0 none, 1 weak, 2 good.
export const SCENES = [
  { id: 'lecture', ms: 13000, wifi: [[0, 0], [7500, 1]], tasks: [[400, 'open_lecture'], [1800, 'captions'], [4600, 'summary'], [8200, 'save_notes']] },
  { id: 'interview', ms: 14000, wifi: [[0, 2], [6500, 1]], tasks: [[300, 'join_call'], [1500, 'blur'], [3000, 'noise'], [5800, 'resume'], [9200, 'share_screen']] },
  { id: 'reel', ms: 14000, wifi: [[0, 1], [5000, 0], [9000, 1]], tasks: [[300, 'import_clips'], [1600, 'remove_bg'], [4000, 'subtitles'], [6500, 'render'], [9600, 'upscale']] },
  { id: 'game', ms: 14000, wifi: [[0, 2]], tasks: [[300, 'launch_game'], [1500, 'frames'], [3200, 'voice_noise'], [6200, 'frame_boost'], [8600, 'frames']] },
  { id: 'future', ms: 11000, wifi: [[0, 2]], tasks: [[300, 'assistant'], [2200, 'file_search'], [4200, 'translate'], [6200, 'restyle']] },
];

export const QUICK_SCENES = ['interview', 'game', 'future'];

const THROTTLE_ON = 85, THROTTLE_OFF = 60, THROTTLE_SPEED = 0.55, BLOCKED_MS = 3200;
const WIFI_SPEED = [0, 0.4, 1];

export function deadlineFor(work) { return (work * 1.7 + 5) * 1000; }

export function accepts(laptop, engineId, task) {
  const e = laptop.engines[engineId];
  if (!e) return 'missing';
  if (task.local && engineId !== 'npu') return 'local';
  if (task.arc && !(engineId === 'gpu' && laptop.arc)) return 'arc';
  if (!(task.kind in e.speed)) return 'kind';
  return 'ok';
}

export function canRunAnywhere(laptop, task) {
  return ENGINE_ORDER.some(id => accepts(laptop, id, task) === 'ok');
}

export function createAct(laptopId, sceneIds) {
  const scenes = sceneIds ? SCENES.filter(s => sceneIds.includes(s.id)) : SCENES;
  let start = 0;
  const plan = [];
  const sceneStarts = [];
  for (const s of scenes) {
    sceneStarts.push(start);
    for (const [at, id] of s.tasks) plan.push({ at: start + at, id, scene: s.id });
    start += s.ms;
  }
  return {
    laptop: LAPTOPS[laptopId], scenes, sceneStarts, plan, duration: start,
    t: 0, sceneIndex: -1, next: 0, uid: 0, tasks: [], battery: 100, heat: 20, throttled: false, wifi: 2,
    done: false, dead: false, points: 0, combo: 0, events: [],
    stats: {
      total: plan.length, onTime: 0, late: 0, failed: 0, impossible: 0, leaks: 0, wifiFails: 0, overheats: 0,
      throttleMs: 0, peakHeat: 20, battery: 100, deadAt: null, best: 0, localDone: 0, localTotal: 0, framesOk: 0, framesTotal: 0,
    },
  };
}

const wifiAt = (scene, ms) => scene.wifi.reduce((lvl, [at, l]) => (ms >= at ? l : lvl), 2);
const final = s => ['done', 'late', 'failed', 'impossible'].includes(s);

export function sceneAt(act) {
  return act.scenes[Math.max(0, act.sceneIndex)];
}

export function route(act, uid, engineId) {
  const task = act.tasks.find(x => x.uid === uid);
  if (!task || task.state !== 'waiting') return { ok: false, reason: 'gone' };
  const r = accepts(act.laptop, engineId, task);
  if (r !== 'ok') return { ok: false, reason: r };
  task.engine = engineId;
  task.state = 'queued';
  task.routedAt = act.t;
  if (task.best.includes(engineId)) { act.stats.best++; act.points += 40; }
  if (act.t - task.spawnAt < 1500) act.points += 20;
  if (engineId === 'cloud') {
    task.extra = act.laptop.engines.cloud.upload;
    if (task.private) { act.stats.leaks++; act.events.push({ type: 'leak', task }); }
  }
  act.events.push({ type: 'route', task, engine: engineId, best: task.best.includes(engineId) });
  return { ok: true };
}

function finishTask(act, task, state) {
  task.state = state;
  task.endedAt = act.t;
  const st = act.stats;
  if (state === 'done') {
    act.combo++;
    task.points = Math.round(100 * (1 + 0.1 * Math.min(act.combo, 10)));
    act.points += task.points;
    st.onTime++;
  } else if (state === 'late') {
    act.combo = 0;
    task.points = 30;
    act.points += 30;
    st.late++;
  } else {
    act.combo = 0;
    task.points = 0;
    if (state === 'impossible') st.impossible++; else st.failed++;
  }
  if (task.local && state === 'done') st.localDone++;
  // Smooth means about 60 FPS: game frames rendered on Intel Arc graphics.
  if (task.id === 'frames' && state === 'done' && task.engine === 'gpu' && act.laptop.arc) st.framesOk++;
  act.events.push({ type: state, task });
}

export function step(act, dtMs) {
  if (act.done) return act;
  const dt = dtMs / 1000;
  act.t += dtMs;
  const st = act.stats;

  let idx = 0;
  while (idx + 1 < act.sceneStarts.length && act.t >= act.sceneStarts[idx + 1]) idx++;
  if (idx !== act.sceneIndex) { act.sceneIndex = idx; act.events.push({ type: 'scene', scene: act.scenes[idx], index: idx }); }
  const scene = act.scenes[idx];
  const wifi = wifiAt(scene, act.t - act.sceneStarts[idx]);
  if (wifi !== act.wifi) { act.wifi = wifi; act.events.push({ type: 'wifi', level: wifi }); }

  while (act.next < act.plan.length && act.plan[act.next].at <= act.t) {
    const p = act.plan[act.next++];
    const def = TASKS[p.id];
    const task = {
      uid: ++act.uid, id: p.id, scene: p.scene, ...def, spawnAt: act.t, deadline: act.t + deadlineFor(def.work),
      progress: 0, extra: 0, engine: null, state: 'waiting', stalled: false,
    };
    if (task.local) st.localTotal++;
    if (task.id === 'frames') st.framesTotal++;
    if (!canRunAnywhere(act.laptop, task)) { task.state = 'blocked'; task.deadline = act.t + BLOCKED_MS; }
    act.tasks.push(task);
    act.events.push({ type: 'spawn', task });
  }

  const mult = act.throttled ? THROTTLE_SPEED : 1;
  let drain = act.laptop.baseDrain;
  let heat = 0;
  for (const id of ENGINE_ORDER) {
    const e = act.laptop.engines[id];
    if (!e) continue;
    const mine = act.tasks.filter(x => x.engine === id && (x.state === 'queued' || x.state === 'running'));
    let running = mine.filter(x => x.state === 'running').length;
    for (const x of mine) {
      if (x.state === 'queued' && running < e.cap) { x.state = 'running'; x.startedAt = act.t; running++; act.events.push({ type: 'start', task: x }); }
    }
    for (const x of mine) {
      if (x.state !== 'running') continue;
      let rate = e.speed[x.kind] * mult;
      if (id === 'cloud') {
        rate = e.speed[x.kind] * WIFI_SPEED[wifi];
        if (wifi === 0 && !x.stalled) { x.stalled = true; st.wifiFails++; act.events.push({ type: 'stall', task: x }); }
        if (wifi > 0) x.stalled = false;
      }
      x.progress += rate * dt;
      heat += (e.heat[x.kind] || 0) * dt;
      drain += e.drain[x.kind] || 0;
      if (x.progress >= x.work + x.extra) finishTask(act, x, act.t <= x.deadline ? 'done' : 'late');
    }
  }

  act.heat = Math.max(15, Math.min(100, act.heat + heat - act.laptop.cooling * dt));
  st.peakHeat = Math.max(st.peakHeat, act.heat);
  if (!act.throttled && act.heat >= THROTTLE_ON) { act.throttled = true; st.overheats++; act.events.push({ type: 'throttle', on: true }); }
  if (act.throttled && act.heat <= THROTTLE_OFF) { act.throttled = false; act.events.push({ type: 'throttle', on: false }); }
  if (act.throttled) st.throttleMs += dtMs;

  act.battery = Math.max(0, act.battery - drain * dt);
  st.battery = act.battery;

  for (const x of act.tasks) {
    if ((x.state === 'waiting' || x.state === 'queued') && act.t > x.deadline) finishTask(act, x, 'failed');
    if (x.state === 'blocked' && act.t > x.deadline) finishTask(act, x, 'impossible');
  }

  if (act.battery <= 0) {
    act.dead = true;
    st.deadAt = act.t;
    for (const x of act.tasks) if (!final(x.state)) finishTask(act, x, 'failed');
    st.failed += act.plan.length - act.next;
    act.next = act.plan.length;
    act.events.push({ type: 'dead' });
    act.done = true;
  } else if (act.t >= act.duration) {
    for (const x of act.tasks) if (!final(x.state)) finishTask(act, x, 'failed');
    act.done = true;
    act.events.push({ type: 'end' });
  }
  return act;
}

export function drainEvents(act) {
  const e = act.events;
  act.events = [];
  return e;
}

// Reference player used by tests and the attract demo: sends each task to the best engine it can.
export function botRoute(act) {
  for (const x of act.tasks) {
    if (x.state !== 'waiting') continue;
    const order = [...x.best, 'npu', 'gpu', 'cpu', 'cloud'];
    const ok = order.filter((id, i) => order.indexOf(id) === i && accepts(act.laptop, id, x) === 'ok');
    const pick = act.laptop.id === 'typical' && x.kind === 'ai' && !x.private && act.wifi === 2 && ok.includes('cloud') ? 'cloud' : ok[0];
    if (pick) route(act, x.uid, pick);
  }
}

export function summary(act) {
  const s = act.stats;
  return {
    laptop: act.laptop.id, points: act.points, total: s.total, onTime: s.onTime, late: s.late, failed: s.failed,
    impossible: s.impossible, leaks: s.leaks, wifiFails: s.wifiFails, overheats: s.overheats,
    battery: Math.round(s.battery), deadAt: s.deadAt, best: s.best, peakHeat: Math.round(s.peakHeat),
    localDone: s.localDone, localTotal: s.localTotal, framesOk: s.framesOk, framesTotal: s.framesTotal,
  };
}
