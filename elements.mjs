// The ready-made elements of the Insert tab: elements/<NN Category>/<NN Name>.html (--elements DIR).
// The gallery shows a live demo of every file; when one is chosen, the server reads the file from here,
// replaces {ic:name} with the icon's SVG and inserts it in the page source.
// To add your own element, copy a similar file, rename it and change the HTML: the first tag needs
// class="dc-block …" (that is how DreamCraft recognizes the block to move, edit and remove it).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ELEMENTS as DIR } from './config.mjs';

export { DIR };
const require = createRequire(import.meta.url);
const pkgDir = (p) => { try { return path.dirname(require.resolve(p + '/package.json')); } catch { return ''; } };
const MAT = path.join(pkgDir('@material-symbols/svg-400'), 'rounded');
const FA = path.join(pkgDir('@fortawesome/fontawesome-free'), 'svgs');

const noNumber = (s) => s.replace(/^\d+\s*[-_.]?\s*/, '');
const order = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const isBlock = (html) => /^<[a-z][\w-]*[^>]*\bclass="dc-block\b/i.test(html);

// list for the gallery: [{ cat, nome, arquivo, html }], in the order of the numbers in the names
export function list() {
  let cats = [];
  try { cats = fs.readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('.')).map((d) => d.name).sort(order); } catch { return []; }
  const out = [];
  for (const c of cats) {
    let files = [];
    try { files = fs.readdirSync(path.join(DIR, c)).filter((f) => f.toLowerCase().endsWith('.html')).sort(order); } catch { continue; }
    for (const f of files) {
      const html = fs.readFileSync(path.join(DIR, c, f), 'utf8').trim();
      if (!isBlock(html)) continue; // without class="dc-block" on the first tag DreamCraft could not edit it later
      out.push({ cat: noNumber(c), nome: noNumber(f.slice(0, -5)), arquivo: c + '/' + f, html });
    }
  }
  return out;
}

// version of the folder (changes when a file is created, deleted or saved): the gallery redraws itself
export function version() {
  let v = 0;
  const see = (p) => { try { const s = fs.statSync(p); v = Math.max(v, s.mtimeMs); return s; } catch { return null; } };
  see(DIR);
  try { for (const c of fs.readdirSync(DIR)) { const s = see(path.join(DIR, c)); if (s && s.isDirectory()) for (const f of fs.readdirSync(path.join(DIR, c))) see(path.join(DIR, c, f)); } } catch {}
  return v;
}

function icon(n) {
  let f;
  if (n.startsWith('fa:')) { const r = n.slice(3); if (!/^(solid|regular|brands)\/[a-z0-9-]+$/.test(r)) return null; f = path.join(FA, r + '.svg'); }
  else { if (!/^[a-z0-9_]+(-fill)?$/.test(n)) return null; f = path.join(MAT, n + '.svg'); }
  let svg; try { svg = fs.readFileSync(f, 'utf8'); } catch { return null; }
  // the same markup the editor uses (class dc-ic, data-ic to swap it later); Font Awesome's license comment stays inside
  return svg.replace(/<svg([^>]*)>/, (m, at) => '<svg class="dc-ic" data-ic="' + n + '" viewBox="' + ((/viewBox="([^"]+)"/.exec(at) || [, '0 -960 960 960'])[1]) + '" aria-hidden="true">');
}

// the chosen element, read from the folder, with its icons drawn
export function read(file) {
  const f = path.join(DIR, path.normalize(String(file || '')));
  if (!f.startsWith(DIR + path.sep) || !f.toLowerCase().endsWith('.html') || !fs.existsSync(f)) throw new Error('Element not found: ' + file);
  const html = fs.readFileSync(f, 'utf8').trim();
  return html.replace(/\{ic:([a-z0-9_:/-]+)\}/g, (m, n) => icon(n) || m);
}
