import { recommend as localRecommend } from './recommend.js';

const QKEY = 'lvl_queue';
const BKEY = 'lvl_bundle';
const LBKEY = 'lvl_lb';
let flushing = false;

async function withTimeout(promise, ms) {
  let id;
  const timer = new Promise((_, rej) => { id = setTimeout(() => rej(new Error('timeout')), ms); });
  try { return await Promise.race([promise, timer]); } finally { clearTimeout(id); }
}

export async function getJSON(url, opts = {}) {
  const r = await withTimeout(fetch(url, { cache: 'no-store', ...opts }), opts.timeout || 4000);
  if (!r.ok) {
    const body = await r.json().catch(() => ({}));
    throw new Error(body.detail || String(r.status));
  }
  return r.json();
}

export const postJSON = (url, body, headers = {}) =>
  getJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

export async function loadBundle() {
  try {
    const b = await getJSON('/api/bundle');
    localStorage.setItem(BKEY, JSON.stringify(b));
    return b;
  } catch {
    return JSON.parse(localStorage.getItem(BKEY) || 'null');
  }
}

const queue = () => JSON.parse(localStorage.getItem(QKEY) || '[]');

export function track(sessionId, name, payload = {}) {
  if (!sessionId) return;
  const q = queue();
  q.push({ session_id: sessionId, ts: Date.now(), name, payload });
  localStorage.setItem(QKEY, JSON.stringify(q.slice(-2000)));
  setTimeout(flush, 300);
}

export async function flush() {
  const q = queue();
  if (flushing || !q.length) return;
  flushing = true;
  try {
    await postJSON('/api/events', q);
    localStorage.setItem(QKEY, JSON.stringify(queue().slice(q.length)));
  } catch {
    // stays queued until the server is back
  } finally {
    flushing = false;
  }
}

export async function recommend(bundle, band, priorities, performance) {
  try {
    return await postJSON('/api/recommend', { budget_band: band, priorities, performance });
  } catch {
    return localRecommend(bundle.catalog, band, priorities, performance);
  }
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function localBoard() {
  const lb = JSON.parse(localStorage.getItem(LBKEY) || 'null');
  return lb && lb.day === today() ? lb.list : [];
}

export async function getLeaderboard() {
  try {
    const list = await getJSON('/api/leaderboard', { timeout: 2000 });
    localStorage.setItem(LBKEY, JSON.stringify({ day: today(), list }));
    return list;
  } catch {
    return localBoard();
  }
}

export async function postScore(initials, points) {
  const list = [...localBoard(), { initials, ai_points: points }].sort((a, b) => b.ai_points - a.ai_points).slice(0, 10);
  localStorage.setItem(LBKEY, JSON.stringify({ day: today(), list }));
  try { return await postJSON('/api/leaderboard', { initials, ai_points: points }); } catch { return list; }
}

export const postLead = body => postJSON('/api/leads', body);

export const staffToken = () => sessionStorage.getItem('lvl_staff_token');

export async function staffLogin(pin) {
  const r = await postJSON('/api/staff/login', { pin });
  sessionStorage.setItem('lvl_staff_token', r.token);
  return r;
}

export function staffLogout() {
  sessionStorage.removeItem('lvl_staff_token');
}

export function staffApi(path, body) {
  const headers = { 'X-Staff-Token': staffToken() || '' };
  if (body === undefined) return getJSON('/api/staff' + path, { headers });
  if (typeof body === 'string') {
    return getJSON('/api/staff' + path, { method: 'POST', headers: { ...headers, 'Content-Type': 'text/csv' }, body });
  }
  return postJSON('/api/staff' + path, body, headers);
}

export function startFlushing() {
  setInterval(flush, 5000);
  addEventListener('online', flush);
  flush();
}
