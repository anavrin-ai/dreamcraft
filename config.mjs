// Command-line options and the folders DreamCraft works with. Imported by every server module.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const argv = process.argv.slice(2);
export const has = (flag) => argv.includes(flag);
const opt = (name, def) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : process.env['DREAMCRAFT_' + name.toUpperCase().replace(/-/g, '_')] ?? def;
};

export const HELP = `DreamCraft: a visual editor for websites, with live bridges to VectorCraft and FigCraft.

  node server.mjs --site DIR [options]

  --site DIR       the website to preview: plain HTML, or the output folder of your build     required
  --source DIR     folder with the page sources that Insert / Library may edit                 default: --site
                   (plain HTML sites: the same folder; Markdown sites: see adapters/)
  --public DIR     where DreamCraft writes its files (styles, fonts, art, images), served      default: --site
                   at /dreamcraft/ (use your site's public/static folder so they survive builds)
  --data DIR       where DreamCraft keeps its own data (adjustments, art and component links)  default: .dreamcraft
  --art-dir DIR    where new VectorCraft artworks are created                                  default: art
  --search DIRS    folders searched for .vectorcraft / .figcraft files, separated by ":"      default: Documents, Pictures, Desktop, Downloads
  --elements DIR   the ready-made elements of the Insert tab, one .html file per element     default: elements/ of DreamCraft
  --build CMD      command that rebuilds the site (run on open and after Insert changes)       optional
  --publish CMD    command that publishes the site (Publish button)                           optional
  --lang en|pt-BR  language of the editor                                                      default: from the browser
  --port N         editor port (the preview uses N+1)                                          default: 4777
  --no-open        do not open the browser`;

export const CWD = process.cwd();
export const HERE = path.dirname(new URL(import.meta.url).pathname);
const dir = (v) => path.resolve(CWD, v);
export const SITE = opt('site', '') ? dir(opt('site', '')) : '';
export const SOURCE = dir(opt('source', SITE || '.'));
export const PUBLIC = dir(opt('public', SITE || '.'));
export const DATA = dir(opt('data', '.dreamcraft'));
export const ART_DIR = dir(opt('art-dir', 'art'));
const home = os.homedir();
const defaultSearch = ['Documents', 'Pictures', 'Desktop', 'Downloads', 'Documentos', 'Imagens', 'Área de trabalho'].map((d) => path.join(home, d)).filter((d) => fs.existsSync(d));
export const SEARCH = (opt('search', '') ? String(opt('search', '')).split(':').filter(Boolean).map(dir) : defaultSearch);
export const ELEMENTS = dir(opt('elements', path.join(path.dirname(new URL(import.meta.url).pathname), 'elements')));
export const BUILD = opt('build', '');
export const PUBLISH = opt('publish', '');
export const LANG = opt('lang', '');
export const PORT = Number(opt('port', 4777));
export const PREVIEW_PORT = PORT + 1;
export const ORIGIN = 'http://127.0.0.1:' + PORT;
export const OPEN = !has('--no-open') && !process.env.DREAMCRAFT_NO_OPEN;

// everything DreamCraft publishes lives under /dreamcraft/ in the site
export const OUT = path.join(PUBLIC, 'dreamcraft');
export const OUT_URL = '/dreamcraft/';
export const VISUAL_CSS = path.join(OUT, 'visual.css');
export const FONTS_DIR = path.join(OUT, 'fonts');
export const MODEL = path.join(DATA, 'model.json');
export const CACHE = path.join(process.env.XDG_CACHE_HOME || path.join(home, '.cache'), 'dreamcraft');

// font files taken out of the site in the Fonts tab are moved here, never deleted
export const REMOVED_FONTS = path.join(process.env.XDG_DATA_HOME || path.join(home, '.local/share'), 'dreamcraft', 'removed-fonts');
// files of the user's library: on this computer only, never in the site
export const LIBRARY_DIR = path.join(process.env.XDG_DATA_HOME || path.join(home, '.local/share'), 'dreamcraft', 'library');
// fonts downloaded by the Craft apps (ArtCraft), shared by VectorCraft, FigCraft…
// (inside the Flatpak XDG_DATA_HOME is the app's own folder, so the real one is used)
export const CRAFT_FONTS = path.join(process.env.FLATPAK_ID ? path.join(home, '.local/share') : process.env.XDG_DATA_HOME || path.join(home, '.local/share'), 'craft-fonts');

// a .vectorcraft / .figcraft found in the search folders
export function findFiles(ext) {
  const out = [];
  const walk = (d, depth) => {
    let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (e.name.startsWith('.') || e.name === 'node_modules') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory() && depth < 3) walk(p, depth + 1);
      else if (e.isFile() && e.name.toLowerCase().endsWith(ext)) out.push(p);
      if (out.length > 300) return;
    }
  };
  [...SEARCH, CWD].forEach((r) => walk(r, 0));
  return [...new Set(out)].sort();
}
