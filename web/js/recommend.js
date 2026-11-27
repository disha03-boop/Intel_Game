// Mirror of app/recommend.py so the match works with the server down.
export const BANDS = { u60: [0, 60000], '60_80': [60000, 80000], '80_100': [80000, 100000], '100_130': [100000, 130000], '130p': [130000, 1e7] };
const ROUND_PRIORITY = { R1: 'Price', R2: 'Privacy', R3: 'Speed', R4: 'Gaming', R5: 'Battery' };
const GPU = { arc12: 1, arc4: 0.6, basic: 0.2 };
const PERSONAS = { Privacy: 'vault_keeper', Battery: 'unplugged_nomad', Gaming: 'frame_warrior', Speed: 'reel_machine', Looks: 'aesthetic_creator', Price: 'smart_spender' };
const clamp = x => Math.max(0, Math.min(1, x));

export const persona = pr => (pr && PERSONAS[pr[0]]) || 'all_rounder';

const budgetFit = (price, band) => {
  const hi = BANDS[band][1];
  return price <= hi ? 1 : clamp(1 - ((price - hi) / hi) / 0.25);
};

function cpuClass(name) {
  let m = name.match(/Ultra\s+X?(\d)/);
  if (m) return { 5: 0.6, 7: 0.8, 9: 1 }[m[1]] ?? 0.6;
  m = name.match(/Core\s+(\d)/);
  if (m) return { 3: 0.2, 5: 0.35, 7: 0.5 }[m[1]] ?? 0.3;
  return 0.1;
}

function priorityScore(p, s, [lo, hi]) {
  switch (p) {
    case 'Battery': return clamp((s.battery_wh - 40) / 40);
    case 'Speed': return 0.6 * cpuClass(s.cpu_name) + 0.4 * clamp((s.ram_gb - 8) / 24);
    case 'Gaming': return GPU[s.gpu_class] ?? 0.2;
    case 'Privacy': return clamp(s.npu_tops / 50);
    case 'Looks': return 0.5 * clamp(s.colours.length / 3) + 0.5 * clamp((2 - s.weight_kg) / 0.9);
    case 'Price': return hi === lo ? 1 : 1 - (s.price_inr - lo) / (hi - lo);
    default: return 0.5;
  }
}

function perfPriority(perf) {
  let best = null, gain = 0;
  for (const [rid, r] of Object.entries(perf || {})) {
    const g = (r.ai_points || 0) - (r.looks_points || 0);
    if (ROUND_PRIORITY[rid] && g > gain) { best = ROUND_PRIORITY[rid]; gain = g; }
  }
  return best;
}

const aiTier = s => (s.tier === 'ultra' && s.npu_tops >= 40 ? 1 : s.tier === 'core3' ? 0.5 : 0);
const specScore = s => ((s.ram_gb >= 16) + (s.ssd_gb >= 512) + (s.battery_wh >= 55)) / 3;

function score(s, band, pr, pp, range) {
  const w = pr.slice(0, 2).map((p, i) => [p, [0.5, 0.3][i]]);
  if (pp) w.push([pp, 0.2]);
  const total = w.reduce((a, [, x]) => a + x, 0);
  const pf = total ? w.reduce((a, [p, x]) => a + x * priorityScore(p, s, range), 0) / total : 0.5;
  return 0.35 * budgetFit(s.price_inr, band) + 0.3 * pf + 0.2 * aiTier(s) + 0.15 * specScore(s);
}

function reason(s, top) {
  switch (top) {
    case 'Battery': return { key: 'reason.battery', vars: { wh: Math.round(s.battery_wh) } };
    case 'Speed': return { key: 'reason.speed', vars: { ram: s.ram_gb } };
    case 'Gaming': return { key: 'reason.gaming_' + s.gpu_class, vars: {} };
    case 'Privacy': return { key: 'reason.privacy_' + s.tier, vars: {} };
    case 'Looks': return { key: 'reason.looks', vars: { colours: s.colours.length, kg: s.weight_kg } };
    case 'Price': return { key: 'reason.price', vars: { price: s.price_inr } };
    default: return { key: 'reason.all', vars: { ram: s.ram_gb, wh: Math.round(s.battery_wh) } };
  }
}

const pick = (s, role, label, top, vars = {}) => ({ ...s, role, label, label_vars: vars, reason: reason(s, top) });

export function recommend(catalog, band, priorities = [], performance = {}) {
  const top = priorities[0] || null;
  const out = { hero: null, value: null, stretch: null, no_match: false, message_key: null, persona: persona(priorities) };
  const cands = catalog.filter(s => s.in_stock && (s.tier === 'ultra' || s.tier === 'core3'));
  if (!cands.length) return { ...out, no_match: true, message_key: 'match.empty' };
  const prices = cands.map(s => s.price_inr);
  const range = [Math.min(...prices), Math.max(...prices)];
  const pp = perfPriority(performance);
  const ranked = cands.map(s => [score(s, band, priorities, pp, range), s]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const hi = BANDS[band][1];
  const fits = ranked.filter(s => s.price_inr <= hi);
  const ultraFit = fits.filter(s => s.tier === 'ultra');
  const coreFit = fits.filter(s => s.tier === 'core3');
  const ultraAbove = ranked.filter(s => s.tier === 'ultra' && s.price_inr > hi);

  if (ultraFit.length) {
    const hero = ultraFit[0];
    const cheaper = fits.filter(s => s !== hero && s.price_inr < hero.price_inr);
    const value = cheaper[0] || fits.find(s => s !== hero) || null;
    const stretch = ultraAbove[0] || ultraFit.find(s => s !== hero && s !== value) || null;
    out.hero = pick(hero, 'hero', 'label.full_ai_pc', top);
    if (value) out.value = pick(value, 'value', 'label.value', top);
    if (stretch) out.stretch = pick(stretch, 'stretch', 'label.stretch', top, { more: Math.max(0, stretch.price_inr - hero.price_inr) });
    return out;
  }
  if (coreFit.length) {
    const hero = coreFit[0];
    out.hero = pick(hero, 'hero', 'label.ai_ready_value', top);
    if (coreFit[1]) out.value = pick(coreFit[1], 'value', 'label.ai_ready', top);
    if (ultraAbove.length) {
      const near = ultraAbove.filter(s => s.price_inr <= hi * 1.35);
      const stretch = near[0] || ultraAbove.reduce((a, b) => (b.price_inr < a.price_inr ? b : a));
      out.stretch = pick(stretch, 'stretch', 'label.stretch_full', top, { more: stretch.price_inr - hero.price_inr });
    }
    return out;
  }
  const closest = cands.slice().sort((a, b) => Math.abs(a.price_inr - hi) - Math.abs(b.price_inr - hi));
  ['hero', 'value', 'stretch'].forEach((role, i) => {
    if (closest[i]) out[role] = pick(closest[i], role, closest[i].tier === 'ultra' ? 'label.full_ai_pc' : 'label.ai_ready', top);
  });
  return { ...out, no_match: true, message_key: 'match.closest' };
}
