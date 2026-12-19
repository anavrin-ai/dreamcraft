#!/usr/bin/env node
// DreamCraft: click on your website and design it visually, with live bridges to VectorCraft and FigCraft.
// Runs only on this computer (127.0.0.1). See README.md.
//
//   node server.mjs --site ./dist --source ./src/content --public ./public [--build "npm run build"]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import * as C from './config.mjs';
import * as blocks from './blocks.mjs';
import * as fc from './figcraft-bridge.mjs';
import * as vc from './vectorcraft-bridge.mjs';
import * as fonts from './fonts.mjs';
import * as lib from './library.mjs';
import * as elements from './elements.mjs';
import { annotate } from './positions.mjs';

if (C.has('--help') || C.has('-h')) { console.log(C.HELP); process.exit(0); }
if (!C.SITE || !fs.existsSync(C.SITE)) { console.error('Use --site DIR to point at your website (see --help).'); process.exit(1); }
const { SITE, SOURCE, OUT, PORT, PREVIEW_PORT, ORIGIN, HERE } = C;
const FONT_TYPES = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf' };
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };

// the files the site links to: /dreamcraft/blocks.css, /dreamcraft/components.css, /dreamcraft/visual.css
fs.mkdirSync(OUT, { recursive: true });
fs.copyFileSync(path.join(HERE, 'dreamcraft-blocks.css'), path.join(OUT, 'blocks.css'));
fc.ensureCss();
if (!fs.existsSync(C.VISUAL_CSS)) fs.writeFileSync(C.VISUAL_CSS, '');

// icon sets (npm packages): Material Symbols (rounded) and Font Awesome Free
const require = createRequire(import.meta.url);
const pkgDir = (p) => { try { return path.dirname(require.resolve(p + '/package.json')); } catch { return ''; } };
const ICON_DIR = path.join(pkgDir('@material-symbols/svg-400'), 'rounded');
const FA_DIR = path.join(pkgDir('@fortawesome/fontawesome-free'), 'svgs');
let iconList = null, faList = null;
const icons = () => iconList || (iconList = (() => { try { return fs.readdirSync(ICON_DIR).filter((f) => f.endsWith('.svg') && !f.endsWith('-fill.svg')).map((f) => f.slice(0, -4)).sort(); } catch { return []; } })());
const iconsFA = () => faList || (faList = ['solid', 'regular', 'brands'].flatMap((d) => { try { return fs.readdirSync(path.join(FA_DIR, d)).filter((f) => f.endsWith('.svg')).map((f) => d + '/' + f.slice(0, -4)); } catch { return []; } }));

// ---------- helpers ----------
const readBody = (req, max = 2e6) => new Promise((resolve, reject) => {
  const chunks = []; let n = 0;
  req.on('data', (c) => { n += c.length; if (n > max) { reject(new Error('Too large.')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => resolve(Buffer.concat(chunks)));
});
const sh = (cmd, env = {}) => new Promise((resolve) => {
  let out = '';
  // inside the Flatpak the site's build tools live on the computer, not in the sandbox: run them there
  const p = process.env.FLATPAK_ID
    ? spawn('flatpak-spawn', ['--host', '--directory=' + C.CWD, ...Object.entries(env).map(([k, v]) => '--env=' + k + '=' + v), 'bash', '-lc', cmd])
    : spawn(cmd, { cwd: C.CWD, shell: true, env: { ...process.env, ...env } });
  p.stdout.on('data', (c) => { out += c; }); p.stderr.on('data', (c) => { out += c; });
  p.on('close', (code) => resolve({ ok: code === 0, output: out.split('\n').slice(-15).join('\n') }));
});
// the preview build carries DREAMCRAFT=1, so source adapters can mark block positions (see adapters/)
let building = null, publishing = false;
const build = () => building || (building = (C.BUILD ? sh(C.BUILD, { DREAMCRAFT: '1' }) : Promise.resolve({ ok: true, output: '' })).finally(() => { building = null; }));
const modelVersion = () => { try { return fs.statSync(C.MODEL).mtimeMs; } catch { return 0; } };
// a font file taken out of the site is moved to REMOVED_FONTS, never deleted
function keepFont(name) {
  const from = path.join(C.FONTS_DIR, name);
  if (!FONT_TYPES[path.extname(name).toLowerCase()] || !fs.existsSync(from)) return;
  try { fs.mkdirSync(C.REMOVED_FONTS, { recursive: true }); fs.renameSync(from, path.join(C.REMOVED_FONTS, name)); }
  catch { try { fs.copyFileSync(from, path.join(C.REMOVED_FONTS, name)); fs.rmSync(from); } catch {} }
}
const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
const serveFile = (res, f, type, extra = {}) => { res.writeHead(200, { 'content-type': type, ...extra }); fs.createReadStream(f).on('error', () => res.end()).pipe(res); };

function editorLanguage(req) {
  const q = new URL(req.url, ORIGIN).searchParams.get('lang');
  if (q) return q.startsWith('pt') ? 'pt-BR' : 'en';
  const ck = /(?:^|;\s*)dc-lang=([\w-]+)/.exec(req.headers.cookie || '');
  if (ck) return ck[1];
  if (C.LANG) return C.LANG.startsWith('pt') ? 'pt-BR' : 'en';
  return /^pt\b/i.test(req.headers['accept-language'] || '') ? 'pt-BR' : 'en';
}

// ---------- editor (panel + API) ----------
http.createServer(async (req, res) => {
  const host = req.headers.host;
  if (host !== '127.0.0.1:' + PORT && host !== 'localhost:' + PORT) { res.writeHead(403).end(); return; }
  // only pages of this editor may change things
  if (req.method === 'POST' && req.headers.origin !== ORIGIN && req.headers.origin !== 'http://localhost:' + PORT) { res.writeHead(403).end('origin refused'); return; }
  const send = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
  const url = req.url.split('?')[0];
  const json = async () => JSON.parse((await readBody(req)).toString('utf8'));
  const query = (k) => new URL(req.url, ORIGIN).searchParams.get(k);
  try {
    if (req.method === 'GET' && (url === '/' || url === '/index.html')) {
      const lang = editorLanguage(req);
      res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store', 'set-cookie': 'dc-lang=' + lang + '; Path=/; SameSite=Strict; Max-Age=31536000' });
      fs.createReadStream(path.join(HERE, lang === 'pt-BR' ? 'studio.pt-BR.html' : 'studio.html')).pipe(res); return;
    }
    if (req.method === 'GET' && url === '/favicon.png') return serveFile(res, path.join(HERE, 'assets/dreamcraft_icon.png'), 'image/png', { 'cache-control': 'max-age=86400' });
    if (url === '/ping') { res.writeHead(204).end(); return; }
    if (req.method === 'GET' && url === '/api/model') {
      let model = { vars: {}, rules: [], fonts: [] };
      try { model = JSON.parse(fs.readFileSync(C.MODEL, 'utf8')); } catch {}
      return send(200, { model, versao: modelVersion(), artes: vc.readArt(), previewPort: PREVIEW_PORT, canPublish: !!C.PUBLISH });
    }
    if (req.method === 'POST' && url === '/api/build') return send(200, await build());
    if (req.method === 'POST' && url === '/api/save') {
      const { model, css, versao, forcar } = await json();
      if (!model || !Array.isArray(model.rules) || typeof css !== 'string' || /<\/?style|<script/i.test(css)) return send(400, { error: 'Invalid data.' });
      // another window saved after this one opened: never overwrite without asking
      if (!forcar && versao !== undefined && versao !== modelVersion()) return send(409, { error: 'The design was saved in another window after this one opened.', conflito: true });
      let before = { fonts: [] };
      try { before = JSON.parse(fs.readFileSync(C.MODEL, 'utf8')); } catch {}
      fs.mkdirSync(C.DATA, { recursive: true });
      fs.writeFileSync(C.MODEL, JSON.stringify(model, null, 1) + '\n');
      fs.writeFileSync(C.VISUAL_CSS, css);
      // only a font that was in the saved design and was taken out in the Fonts tab leaves the site folder
      // (so Ctrl+Z works until saving); a file DreamCraft never registered is never touched
      const used = new Set((model.fonts || []).map((f) => path.basename(String(f.file || ''))));
      for (const f of new Set((before.fonts || []).map((x) => path.basename(String(x.file || ''))))) if (f && !used.has(f)) keepFont(f);
      return send(200, { ok: true, versao: modelVersion() });
    }
    if (req.method === 'POST' && url === '/api/publish') {
      if (!C.PUBLISH) return send(400, { error: 'No --publish command was given.' });
      if (publishing) return send(409, { error: 'Already publishing.' });
      publishing = true;
      try { const r = await sh(C.PUBLISH); return send(r.ok ? 200 : 500, r); } finally { publishing = false; }
    }
    if (req.method === 'POST' && url === '/api/font') {
      const name = decodeURIComponent(req.headers['x-name'] || '');
      const ext = path.extname(name).toLowerCase();
      if (!FONT_TYPES[ext]) return send(400, { error: 'Use a .woff2, .woff, .ttf or .otf font file.' });
      const base = path.basename(name, ext).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9-]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'font';
      fs.mkdirSync(C.FONTS_DIR, { recursive: true });
      fs.writeFileSync(path.join(C.FONTS_DIR, base + ext), await readBody(req, 20e6));
      return send(200, { file: C.OUT_URL + 'fonts/' + base + ext, family: base.replace(/-/g, ' ') });
    }
    if (req.method === 'POST' && url === '/api/font-remove') {
      const { file } = await json();
      const f = path.join(C.PUBLIC, path.normalize(String(file)));
      if (f.startsWith(C.FONTS_DIR + path.sep)) keepFont(path.basename(f));
      return send(200, { ok: true });
    }
    // VectorCraft
    if (req.method === 'POST' && url === '/api/vc/style') return send(200, await vc.styleFromSelection());
    if (req.method === 'GET' && url === '/api/vc/status') return send(200, { versao: vc.artVersion(), artes: vc.readArt() });
    if (req.method === 'GET' && url === '/api/vc/files') return send(200, { files: vc.findFiles() });
    if (req.method === 'POST' && url === '/api/vc/new') { const { nome, largura, altura } = await json(); await vc.newArt(nome, largura, altura); await vc.exportArt(nome); vc.openInVectorCraft(nome); return send(200, { artes: vc.readArt() }); }
    if (req.method === 'POST' && url === '/api/vc/link') { const { nome, arquivo } = await json(); await vc.linkArt(nome, arquivo); return send(200, { artes: vc.readArt() }); }
    if (req.method === 'POST' && url === '/api/vc/open') { const { nome } = await json(); vc.openInVectorCraft(nome); return send(200, { ok: true }); }
    if (req.method === 'POST' && url === '/api/vc/export') { const { nome } = await json(); await vc.exportArt(nome); return send(200, { artes: vc.readArt() }); }
    if (req.method === 'POST' && url === '/api/vc/remove') { const { nome } = await json(); vc.unlinkArt(nome); return send(200, { artes: vc.readArt() }); }
    // icons
    if (req.method === 'GET' && url === '/api/icons') return send(200, { nomes: query('lib') === 'fa' ? iconsFA() : icons() });
    if (req.method === 'GET' && url.startsWith('/api/icon/')) {
      const n = url.slice(10).replace(/\.svg$/, ''), f = path.join(ICON_DIR, n + '.svg');
      if (!/^[a-z0-9_]+(-fill)?$/.test(n) || !fs.existsSync(f)) { res.writeHead(404).end(); return; }
      return serveFile(res, f, 'image/svg+xml', { 'cache-control': 'max-age=86400' });
    }
    if (req.method === 'GET' && url.startsWith('/api/icon-fa/')) {
      const n = url.slice(13).replace(/\.svg$/, ''), f = path.join(FA_DIR, n + '.svg');
      if (!/^(solid|regular|brands)\/[a-z0-9-]+$/.test(n) || !fs.existsSync(f)) { res.writeHead(404).end(); return; }
      return serveFile(res, f, 'image/svg+xml', { 'cache-control': 'max-age=86400' });
    }
    // fonts: free catalog (Fontsource) and ArtCraft's fonts, downloaded into the site
    if (req.method === 'GET' && url === '/api/fonts/catalog') return send(200, { lista: await fonts.catalog() });
    if (req.method === 'GET' && url === '/api/fonts/artcraft') return send(200, { lista: await fonts.artcraft() });
    if (req.method === 'GET' && url.startsWith('/api/fonts/preview/')) {
      const f = fonts.previewFile(url.slice(19));
      if (!f) { res.writeHead(404).end(); return; }
      return serveFile(res, f, FONT_TYPES[path.extname(f).toLowerCase()], { 'cache-control': 'max-age=86400' });
    }
    // ready-made elements of the Insert tab (a demo in the gallery; the file is read on insert)
    if (req.method === 'GET' && url === '/api/elements') return send(200, { lista: elements.list(), versao: elements.version() });
    if (req.method === 'GET' && url === '/api/elements/version') return send(200, { versao: elements.version() });
    if (req.method === 'POST' && url === '/api/elements/open') { spawn(opener, [elements.DIR], { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); return send(200, { ok: true }); }
    if (req.method === 'POST' && url === '/api/fonts/add') return send(200, { entradas: await fonts.add(await json()) });
    // library (on this computer, outside the site)
    if (req.method === 'GET' && url === '/api/library') return send(200, lib.read());
    if (req.method === 'POST' && url === '/api/library') return send(200, lib.write(JSON.parse((await readBody(req, 45e6)).toString('utf8'))));
    if (req.method === 'POST' && url === '/api/library/upload') return send(200, lib.upload(decodeURIComponent(req.headers['x-name'] || ''), await readBody(req, 25e6)));
    if (req.method === 'POST' && url === '/api/library/use') { const { arquivo } = await json(); return send(200, lib.use(arquivo)); }
    if (req.method === 'GET' && url.startsWith('/api/library/file/')) {
      const f = lib.filePath(url.slice(18));
      if (!f) { res.writeHead(404).end(); return; }
      return serveFile(res, f, lib.TYPES[path.extname(f)], { 'cache-control': 'max-age=31536000, immutable', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" });
    }
    // FigCraft
    if (req.method === 'GET' && url === '/api/fc/files') return send(200, { files: fc.findFiles() });
    if (req.method === 'GET' && url === '/api/fc/status') return send(200, { versao: fc.cssVersion() });
    if (req.method === 'GET' && url === '/api/fc/thumb') {
      const f = fc.thumbnail(query('r'));
      if (!f) { res.writeHead(404).end(); return; }
      return serveFile(res, f, 'image/png', { 'cache-control': 'no-store' });
    }
    if (req.method === 'POST' && url === '/api/fc/open') { const { arquivo } = await json(); if (!/\.figcraft$/i.test(arquivo) || !fs.existsSync(arquivo)) throw new Error('File not found.'); spawn('figcraft', [arquivo], { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); return send(200, { ok: true }); }
    if (req.method === 'POST' && url === '/api/fc/components') { const { arquivo } = await json(); return send(200, { lista: (await fc.components(arquivo)).map(({ code, ...x }) => x) }); }
    // blocks in the page sources (Insert tab, Library, right-click menu)
    if (req.method === 'POST' && url.startsWith('/api/blocks/')) {
      if (publishing) return send(409, { error: 'Wait for the publication to finish.' });
      const b = await json(), action = url.slice(12);
      let r;
      if (action === 'read') return send(200, blocks.read(b.md));
      else if (action === 'insert') r = blocks.insert(b.elemento ? { md: b.md, onde: b.onde, html: elements.read(b.elemento) } : b);
      else if (action === 'replace') r = blocks.replace(b.elemento ? { ...b, html: elements.read(b.elemento) } : b);
      else if (action === 'remove') { r = blocks.remove(b); fc.pruneUnused(); }
      else if (action === 'insertMany') r = blocks.insertMany(b);
      else if (action === 'removeMany') { r = blocks.removeMany(b); fc.pruneUnused(); }
      else if (action === 'move') r = blocks.move(b);
      else if (action === 'moveTo') r = blocks.moveTo(b);
      else if (action === 'undo') r = blocks.undo(b.op, !!b.refazer);
      else if (action === 'figcraft' || action === 'window') {
        let src;
        if (action === 'window') src = await fc.fromWindow();
        else { const x = (await fc.components(b.arquivo)).find((q) => q.id === b.id); if (!x) throw new Error('Component not found in the file.'); src = { code: x.code, nome: x.nome, arquivo: b.arquivo, componente: x.nome }; }
        r = blocks.insert({ md: b.md, onde: b.onde, html: fc.prepare(src).html });
      } else { res.writeHead(404).end(); return; }
      return send(200, { ...r, build: await build() });
    }
  } catch (e) { return send(400, { error: e.message }); }
  res.writeHead(404).end();
}).listen(PORT, '127.0.0.1', () => {
  console.log('DreamCraft: ' + ORIGIN + '  (Ctrl+C to quit)');
  if (C.OPEN) {
    spawn(opener, [ORIGIN], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  }
});

// ---------- preview: the site, with the inspector injected ----------
// DreamCraft's own files (/dreamcraft/…) come live from --public; everything else from --site.
// Plain HTML pages served from --source get their block positions (positions.mjs).
const plainHtml = SOURCE === SITE;
http.createServer(async (req, res) => {
  const host = req.headers.host;
  if (req.method !== 'GET' || (host !== '127.0.0.1:' + PREVIEW_PORT && host !== 'localhost:' + PREVIEW_PORT)) { res.writeHead(403).end(); return; }
  if (building) await building; // while building, the output folder is incomplete
  try { preview(req, res); } catch { if (!res.headersSent) res.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' }); res.end('The preview is being built. Reload in a moment.'); }
}).listen(PREVIEW_PORT, '127.0.0.1');

function preview(req, res) {
  let u; try { u = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400).end(); return; }
  if (u === '/__dreamcraft-inspector.js') return serveFile(res, path.join(HERE, 'inspector.js'), MIME['.js'], { 'cache-control': 'no-store' });
  const live = u.startsWith(C.OUT_URL);
  const base = live ? C.PUBLIC : SITE;
  let f = path.join(base, path.normalize(u));
  if (!f.startsWith(base)) { res.writeHead(403).end(); return; }
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch {}
  let code = 200;
  if (!fs.existsSync(f)) {
    if (!path.extname(u) && fs.existsSync(path.join(base, u, 'index.html'))) { res.writeHead(301, { location: u + '/' }).end(); return; }
    if (!path.extname(u) && fs.existsSync(f + '.html')) f += '.html';
    else { f = path.join(SITE, '404.html'); code = 404; if (!fs.existsSync(f)) { res.writeHead(404).end('Not found'); return; } }
  }
  const type = MIME[path.extname(f).toLowerCase()] || 'application/octet-stream';
  const headers = { 'content-type': type, 'cache-control': 'no-store', ...(type.startsWith('font/') ? { 'access-control-allow-origin': ORIGIN } : {}) };
  if (type.startsWith('text/html')) {
    let html = fs.readFileSync(f, 'utf8');
    if (plainHtml && code === 200 && f.startsWith(SOURCE + path.sep)) html = annotate(html, path.relative(SOURCE, f).split(path.sep).join('/'));
    const tag = '<script src="/__dreamcraft-inspector.js"></script>';
    html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, tag + '</body>') : html + tag;
    res.writeHead(code, headers); res.end(html); return;
  }
  res.writeHead(code, headers); fs.createReadStream(f).on('error', () => res.end()).pipe(res);
}

vc.watchAll();
lib.prune();
fc.watchAll();
