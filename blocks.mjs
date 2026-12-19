// Blocks added by DreamCraft (Insert tab, Library) to the page sources.
// The preview marks every top-level block of a page with data-dc="<file>:<first line>:<last line>"
// (plain HTML: positions.mjs; Markdown: adapters/). With that DreamCraft knows where to insert,
// move and remove. Only blocks inserted by DreamCraft (HTML whose first tag has class="dc-block …")
// can be moved, edited or removed: the author's own text is never deleted.
// Every change keeps a before/after copy, so the editor can undo and redo it.
import fs from 'node:fs';
import path from 'node:path';
import { SOURCE, VISUAL_CSS } from './config.mjs';

const EXT = /\.(md|mdx|markdown|html?)$/i;
function file(rel) {
  const f = path.join(SOURCE, path.normalize(String(rel)));
  if (!f.startsWith(SOURCE + path.sep) || !EXT.test(f) || !fs.existsSync(f)) throw new Error('Page not found: ' + rel);
  return f;
}
// "en/about.md:12:15" → { rel, ini, fim }
export function position(pos) {
  const m = /^(.+\.(?:md|mdx|markdown|html?)):(\d+):(\d+)$/i.exec(String(pos || ''));
  if (!m) throw new Error('Invalid position.');
  return { rel: m[1], ini: +m[2], fim: +m[3] };
}

// HTML accepted in a block: no scripts, no event handlers, no javascript: links and no blank lines
// (in Markdown a blank line would end the HTML block).
export function cleanHtml(html) {
  let h = String(html || '').replace(/\r/g, '');
  h = h.replace(/<\s*(script|iframe|object|embed|style|link|meta)\b[\s\S]*?(<\/\s*\1\s*>|\/?>)/gi, '');
  h = h.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  h = h.replace(/(href|src)\s*=\s*(["'])\s*(javascript|vbscript):[^"']*\2/gi, '$1="#"');
  h = h.split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim()).join('\n');
  if (!/^<[a-z]/i.test(h)) throw new Error('Invalid block.');
  return h;
}

const history = new Map(); let seq = 0;
function write(f, before, after) {
  fs.writeFileSync(f, after);
  const id = ++seq;
  history.set(id, { f, before, after });
  if (history.size > 300) history.delete(history.keys().next().value);
  return id;
}
const isBlock = (l) => /^\s*<[a-z][\w-]*[^>]*\bclass="dc-block\b/i.test(l || '');

// A menu at the top shifts the rest of the page inside <body>. "Only this one" adjustments saved before
// counted every element; from now on they skip the menus (without a menu the result is the same).
function skipMenus() {
  if (!fs.existsSync(VISUAL_CSS)) return;
  const css = fs.readFileSync(VISUAL_CSS, 'utf8'), out = css.replace(/(\bbody > [\w-]+:nth-child\(\d+)\)/g, '$1 of :not(.dc-nav))');
  if (out !== css) fs.writeFileSync(VISUAL_CSS, out);
}

// inserts the block before or after a block of the page (where: 'before' | 'after'),
// or at the start / end of the page text (where: 'start' | 'end', with md = first / last block)
// the editor may also send the Portuguese names of the places
const WHERE = { antes: 'before', depois: 'after', inicio: 'start', fim: 'end' };
export function insert({ md, onde, html }) {
  onde = WHERE[onde] || onde;
  const { rel, ini, fim } = position(md);
  const f = file(rel);
  const before = fs.readFileSync(f, 'utf8');
  const L = before.split('\n');
  const block = cleanHtml(html).split('\n');
  if (/^<[^>]*\bdc-nav\b/.test(block[0])) skipMenus();
  const at = (onde === 'before' || onde === 'start') ? ini - 1 : fim; // index (0-based) where it goes
  if (at < 0 || at > L.length) throw new Error('The page has changed; reload the preview.');
  const add = [...block];
  if (at > 0 && L[at - 1].trim() !== '') add.unshift('');
  if (at >= L.length || L[at].trim() !== '') add.push('');
  L.splice(at, 0, ...add);
  const line = at + 1 + (add[0] === '' ? 1 : 0);
  return { op: write(f, before, L.join('\n')), sel: rel + ':' + line + ':' };
}

function piece(md) {
  const { rel, ini, fim } = position(md);
  const f = file(rel);
  const L = fs.readFileSync(f, 'utf8').split('\n');
  if (!isBlock(L[ini - 1])) throw new Error('Only blocks inserted by DreamCraft can be changed this way.');
  return { rel, ini, fim, f, L };
}
export function read(md) { const { ini, fim, L } = piece(md); return { html: L.slice(ini - 1, fim).join('\n') }; }

export function replace({ md, html, original }) {
  const { rel, ini, fim, f, L } = piece(md);
  if (original !== undefined && L.slice(ini - 1, fim).join('\n') !== original) throw new Error('The block was changed outside the editor; reload the preview.');
  const before = L.join('\n');
  L.splice(ini - 1, fim - ini + 1, ...cleanHtml(html).split('\n'));
  return { op: write(f, before, L.join('\n')), sel: rel + ':' + ini + ':' };
}

export function remove({ md }) {
  const { ini, fim, f, L } = piece(md);
  const before = L.join('\n');
  const a = ini - 1; let n = fim - ini + 1;
  if (L[a + n] !== undefined && L[a + n].trim() === '' && (a === 0 || L[a - 1].trim() === '')) n++; // drop the blank line left behind
  L.splice(a, n);
  return { op: write(f, before, L.join('\n')) };
}

// several blocks at once (a group): one change, one undo
export function insertMany({ md, onde, htmls }) {
  onde = WHERE[onde] || onde;
  if (!Array.isArray(htmls) || !htmls.length || htmls.length > 100) throw new Error('Invalid block.');
  const { rel, ini, fim } = position(md);
  const f = file(rel);
  const before = fs.readFileSync(f, 'utf8');
  const L = before.split('\n');
  const at = (onde === 'before' || onde === 'start') ? ini - 1 : fim;
  if (at < 0 || at > L.length) throw new Error('The page has changed; reload the preview.');
  const add = at > 0 && L[at - 1].trim() !== '' ? [''] : [], sels = [];
  htmls.forEach((h, i) => {
    const b = cleanHtml(h).split('\n');
    if (!isBlock(b[0])) throw new Error('Invalid block.');
    if (/^<[^>]*\bdc-nav\b/.test(b[0])) skipMenus();
    if (i) add.push('');
    sels.push(rel + ':' + (at + add.length + 1) + ':'); add.push(...b);
  });
  if (at >= L.length || L[at].trim() !== '') add.push('');
  L.splice(at, 0, ...add);
  return { op: write(f, before, L.join('\n')), sels };
}
export function removeMany({ mds }) {
  if (!Array.isArray(mds) || !mds.length) throw new Error('Invalid position.');
  const ps = mds.map(piece).sort((a, b) => b.ini - a.ini), { f, L, rel } = ps[0];
  if (ps.some((p, i) => p.rel !== rel || (i && p.fim >= ps[i - 1].ini))) throw new Error('Invalid position.');
  const before = L.join('\n');
  for (const { ini, fim } of ps) {
    const a = ini - 1; let n = fim - ini + 1;
    if (L[a + n] !== undefined && L[a + n].trim() === '' && (a === 0 || L[a - 1].trim() === '')) n++;
    L.splice(a, n);
  }
  return { op: write(f, before, L.join('\n')) };
}

// swaps the block with its neighbour (outro: data-dc of the block above or below)
export function move({ md, outro }) {
  const a = piece(md), b = position(outro);
  if (b.rel !== a.rel) throw new Error('A block cannot move to another page.');
  const L = a.L, before = L.join('\n');
  const [p, q] = a.ini < b.ini ? [{ ini: a.ini, fim: a.fim }, b] : [b, { ini: a.ini, fim: a.fim }];
  if (p.fim >= q.ini) throw new Error('Invalid position.');
  const P = L.slice(p.ini - 1, p.fim), mid = L.slice(p.fim, q.ini - 1), Q = L.slice(q.ini - 1, q.fim);
  L.splice(p.ini - 1, q.fim - p.ini + 1, ...Q, ...mid, ...P);
  const line = a.ini < b.ini ? p.ini + Q.length + mid.length : p.ini;
  return { op: write(a.f, before, L.join('\n')), sel: a.rel + ':' + line + ':' };
}

// takes the block to before or after any other block of the same page (dragging it in the preview)
export function moveTo({ md, alvo, onde }) {
  onde = WHERE[onde] || onde;
  const a = piece(md), b = position(alvo);
  if (b.rel !== a.rel) throw new Error('A block cannot move to another page.');
  if (b.ini >= a.ini && b.fim <= a.fim) throw new Error('Drop it outside the block itself.');
  const L = a.L, before = L.join('\n');
  const block = L.slice(a.ini - 1, a.fim);
  let n = a.fim - a.ini + 1;
  if (L[a.fim] !== undefined && L[a.fim].trim() === '') n++; // takes the blank line after it along
  L.splice(a.ini - 1, n);
  const d = b.ini > a.fim ? n : 0; // the target moved up if it was after the removed block
  const at = onde === 'before' ? b.ini - 1 - d : b.fim - d;
  if (at < 0 || at > L.length) throw new Error('The page has changed; reload the preview.');
  const add = [...block];
  if (at > 0 && L[at - 1].trim() !== '') add.unshift('');
  if (at >= L.length || L[at].trim() !== '') add.push('');
  L.splice(at, 0, ...add);
  const line = at + 1 + (add[0] === '' ? 1 : 0);
  return { op: write(a.f, before, L.join('\n')), sel: a.rel + ':' + line + ':' };
}

export function undo(op, redo = false) {
  const h = history.get(op);
  if (!h) throw new Error('Nothing more to undo on this page.');
  const now = fs.readFileSync(h.f, 'utf8');
  const [from, to] = redo ? [h.before, h.after] : [h.after, h.before];
  if (now !== from) throw new Error('The page was changed outside the editor; it cannot be undone automatically.');
  fs.writeFileSync(h.f, to);
  return { ok: true };
}
