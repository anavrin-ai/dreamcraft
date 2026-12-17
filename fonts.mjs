// Fonts tab: a free web-font catalog and the fonts of ArtCraft.
// - catalog(): the Fontsource list (Google Fonts and more, all under free licenses: OFL, Apache, MIT…),
//   cached for 7 days (offline, the last list is used).
// - artcraft(): families downloaded by the Craft apps (~/.local/share/craft-fonts), the same ones used
//   in FigCraft and VectorCraft.
// - add(id): downloads the .woff2 files (latin subset) to /dreamcraft/fonts/. The site serves the font
//   itself, without calling Google: visitors are not tracked. A variable font = one file, every weight.
import fs from 'node:fs';
import path from 'node:path';
import { FONTS_DIR, OUT_URL, CACHE as CACHE_ROOT, CRAFT_FONTS } from './config.mjs';

const CACHE = path.join(CACHE_ROOT, 'fonts');
const API = 'https://api.fontsource.org/v1';
const CDN = 'https://cdn.jsdelivr.net/fontsource/fonts/';

async function download(url, kind = 'json') {
  const r = await fetch(url, { signal: AbortSignal.timeout(30e3), headers: { 'user-agent': 'dreamcraft-site-editor' } });
  if (!r.ok) throw new Error('Download failed (' + r.status + '): ' + url.replace(/^https:\/\//, ''));
  return kind === 'json' ? r.json() : Buffer.from(await r.arrayBuffer());
}

let list = null;
export async function catalog() {
  if (list) return list;
  const f = path.join(CACHE, 'catalog.json');
  let d = null;
  try { if (Date.now() - fs.statSync(f).mtimeMs < 7 * 864e5) d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch {}
  if (!d) {
    try { d = await download(API + '/fonts'); fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(f, JSON.stringify(d)); }
    catch (e) { try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { throw new Error('No internet connection to fetch the font catalog. ' + e.message); } }
  }
  list = d.filter((x) => x.category !== 'icons' && x.subsets.includes('latin'))
    .map((x) => ({ id: x.id, family: x.family, cat: x.category, variable: x.variable, weights: x.weights, italic: x.styles.includes('italic'), google: x.type === 'google', license: x.license }))
    .sort((a, b) => a.family.localeCompare(b.family));
  return list;
}

export async function artcraft() {
  let m; try { m = JSON.parse(fs.readFileSync(path.join(CRAFT_FONTS, 'manifest.json'), 'utf8')); } catch { return []; }
  const cat = await catalog().catch(() => []);
  const byName = new Map(cat.map((x) => [x.family.toLowerCase(), x]));
  return (m.families || []).filter((f) => f.available_to_all !== false).map((f) => {
    const c = byName.get(String(f.family).toLowerCase());
    return { family: f.family, license: f.license, id: c ? c.id : null, cat: c ? c.cat : '', variable: c ? c.variable : false, weights: c ? c.weights : [], italic: c ? c.italic : false, dir: f.dir };
  });
}

const save = (name, buf) => { fs.mkdirSync(FONTS_DIR, { recursive: true }); fs.writeFileSync(path.join(FONTS_DIR, name), buf); return OUT_URL + 'fonts/' + name; };
const safe = (id) => { if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Invalid font.'); return id; };

// downloads the font; returns the entries for the editor's model: [{ family, file, weight, style }]
export async function add({ id, family, dir }) {
  if (id) {
    safe(id);
    const c = (await catalog()).find((x) => x.id === id);
    if (!c) throw new Error('Font not found in the catalog.');
    const out = [];
    if (c.variable) {
      let wmin = Math.min(...c.weights), wmax = Math.max(...c.weights);
      try { const v = await download(API + '/variable/' + id); if (v.axes && v.axes.wght) { wmin = +v.axes.wght.min; wmax = +v.axes.wght.max; } } catch {}
      for (const st of c.italic ? ['normal', 'italic'] : ['normal']) {
        try { out.push({ family: c.family, file: save(id + '-variable' + (st === 'italic' ? '-italic' : '') + '.woff2', await download(CDN + id + ':vf@latest/latin-wght-' + st + '.woff2', 'buf')), weight: wmin + ' ' + wmax, style: st }); } catch {}
      }
    }
    if (!out.length) { // static font: regular (400) and bold (700), or the closest weights that exist
      const ws = [...new Set([400, 700].map((w) => c.weights.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a)))];
      for (const w of ws) out.push({ family: c.family, file: save(id + '-' + w + '.woff2', await download(CDN + id + '@latest/latin-' + w + '-normal.woff2', 'buf')), weight: String(w), style: 'normal' });
      if (c.italic && c.weights.includes(400)) { try { out.push({ family: c.family, file: save(id + '-400-italic.woff2', await download(CDN + id + '@latest/latin-400-italic.woff2', 'buf')), weight: '400', style: 'italic' }); } catch {} }
    }
    return out;
  }
  // an ArtCraft font that is not in the catalog: copies the .ttf/.otf files from the Craft fonts folder
  if (!dir || !/^[a-z0-9-]+$/.test(dir)) throw new Error('Invalid font.');
  const src = path.join(CRAFT_FONTS, dir);
  const files = fs.readdirSync(src).filter((f) => /\.(ttf|otf)$/i.test(f));
  if (!files.length) throw new Error('Font files not found in the ArtCraft fonts folder.');
  return files.slice(0, 6).map((f) => {
    const n = f.toLowerCase();
    const weight = /variablefont|\[wght\]/i.test(f) ? '100 900' : /black|heavy/.test(n) ? '900' : /extrabold/.test(n) ? '800' : /semibold/.test(n) ? '600' : /bold/.test(n) ? '700' : /medium/.test(n) ? '500' : /extralight/.test(n) ? '200' : /light/.test(n) ? '300' : /thin/.test(n) ? '100' : '400';
    return { family, file: save(dir + '-' + f.replace(/[^\w.-]+/g, ''), fs.readFileSync(path.join(src, f))), weight, style: /italic/.test(n) ? 'italic' : 'normal' };
  });
}

// the regular file of an ArtCraft family, for the preview of the Fonts tab (read in place, never copied)
export function previewFile(dir) {
  if (!dir || !/^[a-z0-9-]+$/.test(dir)) return null;
  const src = path.join(CRAFT_FONTS, dir);
  let files; try { files = fs.readdirSync(src).filter((f) => /\.(ttf|otf|woff2?)$/i.test(f)); } catch { return null; }
  if (!files.length) return null;
  const f = files.find((x) => /regular|variablefont|\[wght\]/i.test(x) && !/italic/i.test(x)) || files.find((x) => !/italic/i.test(x)) || files[0];
  return path.join(src, f);
}
