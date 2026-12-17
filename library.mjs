// Library: the user's own assets (groups, blocks with all their properties, images).
// Kept on this computer only (~/.local/share/dreamcraft/library), outside the site: a file goes to the
// site (/dreamcraft/library/) only when an item is inserted into a page.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { LIBRARY_DIR, OUT, OUT_URL } from './config.mjs';

const FILES = path.join(LIBRARY_DIR, 'files');
const JSON_F = path.join(LIBRARY_DIR, 'library.json');
export const TYPES = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif' };

export function read() {
  try { const d = JSON.parse(fs.readFileSync(JSON_F, 'utf8')); if (Array.isArray(d.grupos)) return d; } catch {}
  return { grupos: [{ id: 'g' + Date.now().toString(36), nome: 'My assets', aberto: true, itens: [] }] };
}

export function write(d) {
  if (!d || !Array.isArray(d.grupos)) throw new Error('Invalid library.');
  const txt = JSON.stringify({ grupos: d.grupos }, null, 1);
  if (txt.length > 40e6) throw new Error('The library is over 40 MB.');
  fs.mkdirSync(FILES, { recursive: true });
  try { fs.copyFileSync(JSON_F, JSON_F + '.previous'); } catch {} // previous version, just in case
  fs.writeFileSync(JSON_F + '.tmp', txt); fs.renameSync(JSON_F + '.tmp', JSON_F);
  return { ok: true };
}

// files no item uses any more: removed only when the editor starts (so "Undo" after a delete works)
export function prune() {
  const used = new Set(); for (const g of read().grupos) for (const i of g.itens || []) if (i.arquivo) used.add(i.arquivo);
  try { for (const f of fs.readdirSync(FILES)) if (!used.has(f)) fs.rmSync(path.join(FILES, f), { force: true }); } catch {}
}

export function upload(name, data) {
  const ext = path.extname(name).toLowerCase();
  if (!TYPES[ext]) throw new Error('Use .svg, .png, .jpg, .webp, .gif or .avif images.');
  if (ext === '.svg' && !/<svg[\s>]/i.test(data.toString('utf8').slice(0, 200000))) throw new Error('That .svg does not look like an SVG image.');
  fs.mkdirSync(FILES, { recursive: true });
  const f = crypto.createHash('sha256').update(data).digest('hex').slice(0, 16) + (ext === '.jpeg' ? '.jpg' : ext);
  fs.writeFileSync(path.join(FILES, f), data);
  return { arquivo: f, nome: path.basename(name, path.extname(name)).replace(/[-_]+/g, ' ').trim().slice(0, 60) || 'Image' };
}

const nameOk = (f) => /^[0-9a-f]{16}\.(svg|png|jpg|webp|gif|avif)$/.test(f);
export function filePath(f) { return nameOk(f) && fs.existsSync(path.join(FILES, f)) ? path.join(FILES, f) : null; }

// copies the file into the site, only when it is inserted
export function use(f) {
  const src = filePath(f); if (!src) throw new Error('Library file not found.');
  const dst = path.join(OUT, 'library');
  fs.mkdirSync(dst, { recursive: true });
  if (!fs.existsSync(path.join(dst, f))) fs.copyFileSync(src, path.join(dst, f));
  return { src: OUT_URL + 'library/' + f };
}
