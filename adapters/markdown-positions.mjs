// Adapter for Markdown sites (Astro 6+ with the Sätteri processor, or any unified/rehype pipeline
// after a small change): marks every top-level block of a Markdown page with
// data-dc="<file relative to --source>:<first line>:<last line>" so DreamCraft knows where to
// insert, move and remove blocks. It only acts when the build runs inside DreamCraft (DREAMCRAFT=1);
// the published site is untouched.
//
//   // astro.config.mjs
//   import { satteri } from '@astrojs/markdown-satteri';
//   import dreamcraftPositions from 'dreamcraft/adapters/markdown-positions.mjs';
//   export default defineConfig({ markdown: { processor: satteri({ hastPlugins: [dreamcraftPositions] }) } });
//
//   node server.mjs --site dist --source src/content --public public --build "npm run build"
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE = path.resolve(process.env.DREAMCRAFT_SOURCE || 'src/content');
export default function dreamcraftPositions(ctx) {
  if (!process.env.DREAMCRAFT || !ctx.fileURL) return null;
  const rel = path.relative(SOURCE, fileURLToPath(ctx.fileURL)).split(path.sep).join('/');
  if (rel.startsWith('..')) return null;
  const top = (node, c) => { const p = c.parent(node); return p && p.type === 'root' && node.position; };
  const mark = (node) => rel + ':' + node.position.start.line + ':' + node.position.end.line;
  return {
    name: 'dreamcraft-positions',
    options: { position: true },
    element: { filter: [], visit(node, c) { if (top(node, c)) c.setProperty(node, 'dataDc', mark(node)); } },
    // HTML blocks written in the Markdown itself (the ones DreamCraft inserts)
    raw(node, c) {
      if (!top(node, c)) return;
      const v = node.value.replace(/^(\s*<[a-zA-Z][\w-]*)/, '$1 data-dc="' + mark(node) + '"');
      if (v !== node.value) c.replaceNode(node, { type: 'raw', value: v });
    },
  };
}
