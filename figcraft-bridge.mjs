// FigCraft bridge (CraftSuite, `figcraft-cli`), used by the Insert tab.
// - components(file): the components of a .figcraft file, with a thumbnail and the HTML that
//   FigCraft's Dev Mode generates (component.playground). The file is only read, never saved.
// - fromWindow(): HTML of what is selected in the open FigCraft window (inspect.code), through MCP.
// - prepare(): FigCraft class names get the prefix fc-<name>- (no clash with the site's classes);
//   the CSS goes to <data>/figcraft.json → /dreamcraft/components.css; embedded images become files
//   in /dreamcraft/figcraft/. The text stays in the block's HTML, so it can be edited like any text.
// - Live components: when the .figcraft is saved, the CSS of the components that came from it is rebuilt.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { DATA, OUT, OUT_URL, SOURCE, CACHE as CACHE_ROOT, findFiles as find } from './config.mjs';

const REG = path.join(DATA, 'figcraft.json');
const CSS_OUT = path.join(OUT, 'components.css');
const IMG_DIR = path.join(OUT, 'figcraft');
const CACHE = path.join(CACHE_ROOT, 'figcraft');
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);

// ---- registry of the components used in the site ----
export const readRegistry = () => { try { return JSON.parse(fs.readFileSync(REG, 'utf8')); } catch { return { componentes: {} }; } };
function writeRegistry(r) {
  fs.mkdirSync(DATA, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(REG, JSON.stringify(r, null, 1) + '\n');
  const css = Object.entries(r.componentes).map(([n, c]) => '/* ' + n + (c.componente ? ' · ' + c.componente : '') + ' */\n' + c.css).join('\n');
  fs.writeFileSync(CSS_OUT, '/* FigCraft components (DreamCraft). Generated automatically. */\n' + css);
  version++;
}
export function ensureCss() { if (!fs.existsSync(CSS_OUT)) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(CSS_OUT, '/* FigCraft components (DreamCraft). Generated automatically. */\n'); } }

// ---- figcraft-cli run (no window): runs a list of commands on a file, read-only ----
function run(file, steps) {
  fs.mkdirSync(CACHE, { recursive: true });
  const script = path.join(CACHE, '.script-' + process.pid + '-' + Date.now() + '.json');
  fs.writeFileSync(script, JSON.stringify(steps));
  return new Promise((resolve, reject) => execFile('figcraft-cli', ['run', script, '--in', file], { timeout: 180e3, maxBuffer: 200e6 }, (err, out, errOut) => {
    fs.rmSync(script, { force: true });
    const res = String(out).split('\n').filter((l) => l.startsWith('{')).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
    if (!res.length) return reject(new Error(err && err.code === 'ENOENT' ? 'FigCraft was not found on this computer.' : 'FigCraft could not open the file: ' + String(errOut).slice(-300)));
    resolve(res);
  }));
}

// ---- components of a file (cached by the file's modification time) ----
const cache = new Map();
export async function components(file) {
  if (!/\.figcraft$/i.test(file) || !fs.existsSync(file)) throw new Error('.figcraft file not found.');
  const mt = fs.statSync(file).mtimeMs, key = sha(file);
  const c = cache.get(file);
  if (c && c.mt === mt) return c.lista;
  const [lst] = await run(file, [{ command: 'component.list', params: {} }]);
  if (!lst.ok) throw new Error('Could not list the components: ' + JSON.stringify(lst.error || '').slice(0, 200));
  // a variant set appears once (its default variant); loose variants ("Size=L") are left out
  const comps = (lst.result || []).filter((x) => x.type === 'COMPONENT_SET' || (x.type === 'COMPONENT' && !/=/.test(x.name)));
  const dir = path.join(CACHE, key); fs.mkdirSync(dir, { recursive: true });
  const res = comps.length ? await run(file, comps.map((x) => ({ command: 'component.playground', params: { id: x.id, language: 'html', path: path.join(dir, x.id + '.png'), scale: 1 } }))) : [];
  const lista = comps.map((x, i) => {
    const r = res[i] && res[i].ok ? res[i].result : null;
    return { id: x.id, nome: x.name, pasta: (x.folder || []).join(' / '), code: r ? r.code : '', largura: r ? r.width : 0, altura: r ? r.height : 0, thumb: r ? key + '/' + x.id : '' };
  }).filter((x) => x.code);
  cache.set(file, { mt, lista });
  return lista;
}
export function thumbnail(ref) {
  const [k, id] = String(ref).split('/');
  if (!/^[0-9a-f]{12}$/.test(k) || !/^\d+$/.test(id)) return null;
  const f = path.join(CACHE, k, id + '.png');
  return fs.existsSync(f) ? f : null;
}

// ---- the selection of the open window, through FigCraft's MCP server ----
function mcpCall(tool, args, timeout = 30e3) {
  return new Promise((resolve, reject) => {
    const home = os.homedir();
    const p = spawn('figcraft-cli', ['mcp', '--when-closed', 'error', '--automation-read-root', home, '--automation-write-root', home], { stdio: ['pipe', 'pipe', 'pipe'] });
    let buf = '', errBuf = '', done = false;
    const finish = (err, val) => { if (done) return; done = true; clearTimeout(t); try { p.kill(); } catch {} err ? reject(err) : resolve(val); };
    const t = setTimeout(() => finish(new Error('FigCraft did not answer.')), timeout);
    const send = (o) => { if (!done) p.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\n'); };
    p.stdin.on('error', () => {}); // FigCraft may close before reading everything
    p.on('error', () => finish(new Error('FigCraft was not found on this computer.')));
    p.on('close', () => finish(new Error('FigCraft closed the connection.')));
    p.stderr.on('data', (c) => { errBuf += c; if (/headless|no window/i.test(errBuf)) finish(new Error('NO_WINDOW')); });
    p.stdout.on('data', (c) => {
      buf += c;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1);
        let m; try { m = JSON.parse(line); } catch { continue; }
        if (m.id === 1) { send({ method: 'notifications/initialized' }); send({ id: 2, method: 'tools/call', params: { name: tool, arguments: args } }); }
        else if (m.id === 2) {
          if (m.error) return finish(new Error(m.error.message || 'error'));
          const text = (m.result?.content || []).map((x) => x.text || '').join('');
          if (m.result?.isError) return finish(new Error(text || 'error'));
          let val = text; try { val = JSON.parse(text); } catch {}
          finish(null, val);
        }
      }
    });
    send({ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'dreamcraft', version: '1' } } });
  });
}
const NOTHING = 'Nothing is selected in FigCraft. Select the component or frame and try again.';
export async function fromWindow() {
  let r;
  try { r = await mcpCall('run_command', { command: 'inspect.code', params: { language: 'html' } }); }
  catch (e) {
    if (e.message === 'NO_WINDOW') throw new Error('FigCraft is not open. Open FigCraft and, in ArtCraft Launcher › Settings › AI agents, allow agents to use FigCraft. Then try again.');
    if (/select|nothing|no layer|empty/i.test(e.message)) throw new Error(NOTHING);
    throw e;
  }
  const code = (r && r.code) || '';
  if (!code.trim()) throw new Error(NOTHING);
  return { code, nome: (/class="([\w-]+)/.exec(code) || [, 'selection'])[1] };
}

// ---- FigCraft HTML + CSS → site block ----
const MIME_EXT = { 'image/svg+xml': 'svg', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
function extractImages(s) {
  return s.replace(/data:(image\/[\w+.-]+);base64,([A-Za-z0-9+/=]+)/g, (m, mime, b64) => {
    const ext = MIME_EXT[mime]; if (!ext) return m;
    const buf = Buffer.from(b64, 'base64');
    const name = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16) + '.' + ext;
    fs.mkdirSync(IMG_DIR, { recursive: true });
    const f = path.join(IMG_DIR, name);
    if (!fs.existsSync(f)) fs.writeFileSync(f, buf);
    return OUT_URL + 'figcraft/' + name;
  });
}
export const slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'component';

function prefixCss(css, pre) {
  return css.split('}').map((rule) => {
    const i = rule.indexOf('{'); if (i < 0) return rule;
    let sel = rule.slice(0, i); const body = rule.slice(i).replace(/font-family:\s*([^;]+);/g, (m, f) => /system-ui|sans-serif|serif|monospace/.test(f) ? m : 'font-family: ' + f.trim() + ', system-ui, sans-serif;');
    if (!sel.trim().startsWith('@')) sel = sel.replace(/\.(-?[_a-zA-Z][\w-]*)/g, (m, c) => '.' + pre + c);
    return sel + body;
  }).join('}');
}
// returns the block's HTML (prefixed classes) and registers the component's CSS
export function prepare({ code, nome, arquivo, componente }) {
  const [htmlPart, ...rest] = String(code).split(/<style[^>]*>/i);
  const css = rest.join('').replace(/<\/style>[\s\S]*$/i, '');
  const reg = readRegistry();
  let n = slug(nome), k = 2;
  while (reg.componentes[n] && !(arquivo && reg.componentes[n].arquivo === arquivo && reg.componentes[n].componente === componente)) n = slug(nome).slice(0, 26) + '-' + k++;
  const pre = 'fc-' + n + '-';
  let html = extractImages(htmlPart.trim()).replace(/\sclass="([^"]*)"/g, (m, cl) => ' class="' + cl.split(/\s+/).filter(Boolean).map((c) => pre + c).join(' ') + '"');
  // the block's root: marked as a DreamCraft block and as a FigCraft component
  html = html.replace(/^<([a-zA-Z][\w-]*)([^>]*)>/, (all, tag, attrs) => {
    let cls = '';
    attrs = attrs.replace(/\sclass="([^"]*)"/, (m, c) => { cls = c; return ''; });
    return '<' + tag + ' class="dc-block dc-fc' + (cls ? ' ' + cls : '') + '" data-fc="' + n + '"' + attrs + '>';
  });
  reg.componentes[n] = { ...(arquivo ? { arquivo, componente } : {}), css: extractImages(prefixCss(css, pre)).trim() + '\n', atualizado: Date.now() };
  writeRegistry(reg);
  if (arquivo) watch(arquivo);
  return { html, nome: n };
}

// ---- live components: saved in FigCraft → rebuild the CSS ----
let version = 0;
export const cssVersion = () => version;
const watched = new Set(), timers = {};
export function watch(file) {
  if (watched.has(file) || !fs.existsSync(file)) return;
  watched.add(file);
  fs.watchFile(file, { interval: 1500 }, (cur, prev) => {
    if (cur.mtimeMs === prev.mtimeMs) return;
    clearTimeout(timers[file]);
    timers[file] = setTimeout(() => update(file).catch((e) => console.log('figcraft ' + file + ': ' + e.message)), 1200);
  });
}
async function update(file) {
  const lista = await components(file);
  const reg = readRegistry();
  let changed = false;
  for (const [n, c] of Object.entries(reg.componentes)) {
    if (c.arquivo !== file) continue;
    const x = lista.find((q) => q.nome === c.componente);
    if (!x) continue;
    const css = x.code.split(/<style[^>]*>/i).slice(1).join('').replace(/<\/style>[\s\S]*$/i, '');
    const fresh = extractImages(prefixCss(css, 'fc-' + n + '-')).trim() + '\n';
    if (fresh !== c.css) { c.css = fresh; c.atualizado = Date.now(); changed = true; }
  }
  if (changed) writeRegistry(reg);
}
export const watchAll = () => Object.values(readRegistry().componentes).forEach((c) => c.arquivo && watch(c.arquivo));

// drops from the registry the components no page uses any more
export function pruneUnused() {
  const reg = readRegistry(), used = new Set();
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name.startsWith('.') || e.name === 'node_modules') continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(md|mdx|markdown|html?)$/i.test(e.name)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/data-fc="([\w-]+)"/g)) used.add(m[1]); } };
  walk(SOURCE);
  let changed = false;
  for (const n of Object.keys(reg.componentes)) if (!used.has(n)) { delete reg.componentes[n]; changed = true; }
  if (changed) writeRegistry(reg);
}

export const findFiles = () => find('.figcraft');
