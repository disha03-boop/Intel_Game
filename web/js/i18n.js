const cache = {};
let lang = 'en';

export const LANGS = ['en', 'hinglish', 'hi', 'kn'];

export async function loadAll() {
  await Promise.all(LANGS.map(async c => {
    try { cache[c] = await (await fetch(`/i18n/${c}.json`)).json(); } catch { cache[c] = {}; }
  }));
}

export function setLang(c) {
  lang = LANGS.includes(c) ? c : 'en';
  document.documentElement.lang = lang === 'hinglish' ? 'en-IN' : lang;
}

export const getLang = () => lang;

const lookup = (d, key) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), d);

export function t(key, vars) {
  let v = lookup(cache[lang], key);
  if (v === undefined) v = lookup(cache.en, key);
  if (v === undefined) return key;
  if (typeof v === 'string' && vars) v = v.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return v;
}

export const inr = n => 'Rs ' + Math.round(n).toLocaleString('en-IN');
