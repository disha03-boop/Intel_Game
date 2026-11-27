const fx = document.getElementById('fx');
const g = fx.getContext('2d');
let parts = [];
let running = false;
let audio = null;

export const COLORS = { ai: '#00c7fd', typ: '#f05252', good: '#2fd18a', gold: '#e9c46a' };

function resize() {
  const d = devicePixelRatio || 1;
  fx.width = innerWidth * d;
  fx.height = innerHeight * d;
  g.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', resize);
resize();

function tick() {
  g.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => (p.life -= 16) > 0);
  for (const p of parts) {
    p.x += p.vx; p.y += p.vy; p.vx *= 0.95; p.vy = p.vy * 0.95 + 0.08;
    const a = Math.max(0, p.life / p.max);
    g.globalAlpha = a;
    g.fillStyle = p.c;
    g.shadowColor = p.c;
    g.shadowBlur = 12;
    g.beginPath();
    g.arc(p.x, p.y, p.s * (0.5 + a * 0.5), 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  if (parts.length) requestAnimationFrame(tick); else running = false;
}

export function burst(x, y, color = COLORS.ai, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 5;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, s: 1.5 + Math.random() * 2.5, c: color, life: 500 + Math.random() * 300, max: 800 });
  }
  if (!running) { running = true; requestAnimationFrame(tick); }
}

export function pop(x, y, text, kind = 'ai') {
  const el = document.createElement('div');
  el.className = `pop pop-${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

export function shake(el) {
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

export function flash(color = 'ai') {
  const el = document.createElement('div');
  el.className = `flash flash-${color}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 600);
}

export function vibrate(pattern) {
  if (navigator.vibrate) navigator.vibrate(pattern);
}

export const soundOn = () => localStorage.getItem('lvl_sound') === '1';
export const setSound = on => localStorage.setItem('lvl_sound', on ? '1' : '0');

const TONES = {
  hit: [660, 0.05, 'triangle'], miss: [160, 0.08, 'sawtooth'], swap: [880, 0.25, 'square'],
  pain: [110, 0.3, 'sawtooth'], boost: [990, 0.2, 'triangle'], win: [740, 0.3, 'triangle'], tap: [520, 0.04, 'sine'],
};

export function sfx(name) {
  if (!soundOn()) return;
  audio = audio || new AudioContext();
  const [f, d, type] = TONES[name] || TONES.tap;
  const o = audio.createOscillator(), v = audio.createGain();
  o.type = type;
  o.frequency.value = f;
  if (name === 'swap' || name === 'win') o.frequency.linearRampToValueAtTime(f * 1.5, audio.currentTime + d);
  v.gain.setValueAtTime(0.12, audio.currentTime);
  v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + d);
  o.connect(v).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + d);
}
