// VectorCraft bridge (CraftSuite, `vectorcraft-cli`).
// - styleFromSelection(): CSS of what is selected in the open VectorCraft window (css.selection).
// - Live art: .vectorcraft files linked to the site; when an artwork is saved in VectorCraft it is
//   exported again to /dreamcraft/art/<name>.svg (or .webp when the SVG would be heavy).
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { DATA, OUT, OUT_URL, ART_DIR, findFiles as find } from './config.mjs';

const OUT_DIR = path.join(OUT, 'art');
const REG = path.join(DATA, 'art.json');           // name → .vectorcraft file (in any folder)
const SVG_MAX = 400 * 1024;                         // above this, WebP

// ---- talks to VectorCraft through its MCP server (stdio, JSON-RPC) ----
function mcpCall(tool, args, { windowOnly = true, timeout = 30e3 } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn('vectorcraft-cli', ['mcp', '--when-closed', windowOnly ? 'error' : 'headless'], { stdio: ['pipe', 'pipe', 'ignore'] });
    let buf = '', done = false;
    const finish = (err, val) => { if (done) return; done = true; clearTimeout(t); try { p.kill(); } catch {} err ? reject(err) : resolve(val); };
    const t = setTimeout(() => finish(new Error('VectorCraft did not answer.')), timeout);
    const send = (o) => { if (!done) p.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\n'); };
    p.stdin.on('error', () => {});
    p.on('error', () => finish(new Error('VectorCraft was not found on this computer.')));
    p.on('close', () => finish(new Error('VectorCraft closed the connection.')));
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

export async function styleFromSelection() {
  // makes sure it is the open window (without a window, ui_inspect fails)
  try { await mcpCall('ui_inspect', {}); } catch {
    throw new Error('VectorCraft is not open. Open VectorCraft and, in ArtCraft Launcher › Settings › AI agents, allow agents to use VectorCraft. Then try again.');
  }
  const r = await mcpCall('run_command', { command: 'css.selection', params: { dimensions: false, units: 'px' } });
  const css = (r && r.css) || '';
  if (!css.trim()) throw new Error('Nothing is selected in VectorCraft. Select the object (button, card, text…) and try again.');
  // merges the declarations of every rule; the last one wins (front object)
  const props = {};
  for (const m of css.matchAll(/\{([^}]*)\}/g)) for (const d of m[1].split(';')) {
    const k = d.slice(0, d.indexOf(':')).trim().toLowerCase(), v = d.slice(d.indexOf(':') + 1).trim();
    if (k && v && d.includes(':') && !/^(position|left|top|width|height)$/.test(k)) props[k] = v;
  }
  return { css, props };
}

// ---- live art ----
export const readArt = () => { try { return JSON.parse(fs.readFileSync(REG, 'utf8')); } catch { return {}; } };
const writeArt = (a) => { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(REG, JSON.stringify(a, null, 2) + '\n'); };
const validName = (n) => /^[a-z0-9][a-z0-9-]{0,40}$/.test(n);
const BAD_NAME = 'Invalid name: use lowercase letters, numbers and hyphens.';
const run = (args) => new Promise((resolve) => execFile('vectorcraft-cli', args, { timeout: 120e3, maxBuffer: 20e6 }, (err, out, errOut) => resolve({ ok: !err, out: String(out) + String(errOut) })));

// exports the artwork for the site; returns its public address
export async function exportArt(nome) {
  const a = readArt()[nome];
  if (!a) throw new Error('Unknown artwork: ' + nome);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const svg = path.join(OUT_DIR, nome + '.svg'), webp = path.join(OUT_DIR, nome + '.webp');
  const r = await run(['convert', a.arquivo, svg, '--outline-text', '--decimals', '2']);
  if (!r.ok || !fs.existsSync(svg)) throw new Error('VectorCraft could not export the artwork: ' + r.out.slice(-300));
  let file = svg;
  if (fs.statSync(svg).size > SVG_MAX) { // too heavy (photos, effects): 2x PNG from VectorCraft → compressed WebP (needs sharp)
    const png = path.join(OUT_DIR, '.' + nome + '.png');
    const w = await run(['convert', a.arquivo, png, '--scale', '2']);
    let sharp = null; try { sharp = (await import('sharp')).default; } catch {}
    if (w.ok && fs.existsSync(png) && sharp) {
      await sharp(png).webp({ quality: 85, alphaQuality: 90, effort: 5 }).toFile(webp);
      fs.rmSync(svg); file = webp;
    }
    fs.rmSync(png, { force: true });
  } else if (fs.existsSync(webp)) fs.rmSync(webp);
  const all = readArt();
  all[nome] = { ...all[nome], url: OUT_URL + 'art/' + path.basename(file), exportada: Date.now() };
  writeArt(all);
  return all[nome].url;
}

// new blank artwork of the requested size, in --art-dir
export async function newArt(nome, largura, altura) {
  if (!validName(nome)) throw new Error(BAD_NAME);
  const all = readArt();
  if (all[nome]) throw new Error('There is already an artwork with that name.');
  fs.mkdirSync(ART_DIR, { recursive: true });
  const w = Math.max(16, Math.min(4000, Math.round(largura) || 1200)), h = Math.max(16, Math.min(4000, Math.round(altura) || 400));
  const tmp = path.join(ART_DIR, '.' + nome + '.svg'), dest = path.join(ART_DIR, nome + '.vectorcraft');
  fs.writeFileSync(tmp, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"></svg>`);
  const r = await run(['convert', tmp, dest]);
  fs.rmSync(tmp, { force: true });
  if (!r.ok || !fs.existsSync(dest)) throw new Error('Could not create the file in VectorCraft: ' + r.out.slice(-300));
  all[nome] = { arquivo: dest };
  writeArt(all);
  watch(nome);
  return all[nome];
}

// links an existing .vectorcraft (the file is never copied or modified)
export async function linkArt(nome, arquivo) {
  if (!validName(nome)) throw new Error(BAD_NAME);
  if (!/\.vectorcraft$/i.test(arquivo) || !fs.existsSync(arquivo)) throw new Error('File not found.');
  const all = readArt();
  if (all[nome]) throw new Error('There is already an artwork with that name.');
  all[nome] = { arquivo };
  writeArt(all);
  watch(nome);
  return exportArt(nome);
}

export function unlinkArt(nome) {
  const all = readArt();
  const a = all[nome]; if (!a) return;
  fs.unwatchFile(a.arquivo);
  delete all[nome];
  writeArt(all);
  for (const ext of ['.svg', '.webp']) fs.rmSync(path.join(OUT_DIR, nome + ext), { force: true }); // only the exported copy; the .vectorcraft stays
}

export const openInVectorCraft = (nome) => {
  const a = readArt()[nome]; if (!a) throw new Error('Unknown artwork.');
  spawn('vectorcraft', [a.arquivo], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
};
export const findFiles = () => find('.vectorcraft');

// watches the files: saved in VectorCraft → export again
let version = 0;
export const artVersion = () => version;
const timers = {};
export function watch(nome) {
  const a = readArt()[nome]; if (!a) return;
  fs.unwatchFile(a.arquivo);
  fs.watchFile(a.arquivo, { interval: 1500 }, (cur, prev) => {
    if (cur.mtimeMs === prev.mtimeMs) return;
    clearTimeout(timers[nome]);
    timers[nome] = setTimeout(() => exportArt(nome).then(() => { version++; }, (e) => console.log('art ' + nome + ': ' + e.message)), 1200);
  });
}
export const watchAll = () => Object.keys(readArt()).forEach(watch);
