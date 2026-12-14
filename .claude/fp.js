// Dev-only helper (not committed): computed-style fingerprints for before/after comparison.
const DB = 'style-fp';
const idb = () => new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('fp');
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const put = async (k, v) => { const db = await idb(); await new Promise((res, rej) => { const t = db.transaction('fp', 'readwrite'); t.objectStore('fp').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); };
const get = async k => { const db = await idb(); return new Promise((res, rej) => { const q = db.transaction('fp').objectStore('fp').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); };
const keys = async () => { const db = await idb(); return new Promise(res => { const q = db.transaction('fp').objectStore('fp').getAllKeys(); q.onsuccess = () => res(q.result); }); };

const raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const PROPS = [...getComputedStyle(document.documentElement)].sort();

const pathOf = (el, root) => {
  const parts = [];
  for (let e = el; e && e !== root.parentElement; e = e.parentElement) {
    const i = e.parentElement ? [...e.parentElement.children].indexOf(e) : 0;
    parts.push(e.tagName.toLowerCase() + ':' + i);
  }
  return parts.reverse().join('/');
};

export async function snapshot(selector = 'body') {
  // Transitions jump to their end state; keyframe animations (often infinite) rewind to t=0.
  document.getAnimations().forEach(a => {
    try {
      if (a instanceof CSSTransition) a.finish();
      else { a.pause(); a.currentTime = 0; }
    } catch { /* ignore */ }
  });
  await raf();
  const root = document.querySelector(selector);
  const els = [root, ...root.querySelectorAll('*')];
  const table = new Map(); const tbl = [];
  const id = v => { let i = table.get(v); if (i === undefined) { i = tbl.length; table.set(v, i); tbl.push(v); } return i; };
  const rows = {};
  for (const el of els) {
    const p = pathOf(el, root);
    for (const pseudo of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, pseudo);
      if (pseudo && (cs.content === 'none' || cs.content === 'normal')) continue;
      rows[p + (pseudo || '')] = PROPS.map(k => id(cs.getPropertyValue(k)));
    }
  }
  return { props: PROPS, table: tbl, rows };
}

export async function save(name, selector) {
  const s = await snapshot(selector);
  await put(name, s);
  return { name, elements: Object.keys(s.rows).length };
}

export async function compare(name, selector, ignore = []) {
  const base = await get(name);
  if (!base) return { error: 'no baseline ' + name };
  const now = await snapshot(selector);
  const bk = Object.keys(base.rows), nk = new Set(Object.keys(now.rows));
  const missing = bk.filter(k => !nk.has(k)); const extra = [...nk].filter(k => !base.rows[k]);
  const diffs = []; const byProp = {};
  for (const k of bk) {
    if (!nk.has(k)) continue;
    const a = base.rows[k], b = now.rows[k];
    base.props.forEach((p, i) => {
      if (ignore.includes(p)) return;
      const va = base.table[a[i]], vb = now.table[b[now.props.indexOf(p)]];
      if (va !== vb) { byProp[p] = (byProp[p] || 0) + 1; if (diffs.length < 40) diffs.push([k.split('/').slice(-3).join('/'), p, va, vb]); }
    });
  }
  return { name, elements: bk.length, missing: missing.length, extra: extra.length, missingSample: missing.slice(0, 5), extraSample: extra.slice(0, 5), diffCount: Object.values(byProp).reduce((x, y) => x + y, 0), byProp, diffs };
}

export const list = keys;
