// Plain HTML sites: marks the top-level blocks of <main> (or <body>) with data-dc="<file>:<first>:<last>"
// when the preview serves a page straight from the --source folder. Only blocks that sit on their own
// lines are marked (blocks.mjs edits whole lines). No dependencies: a small tag scanner is enough here.
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);

export function annotate(html, rel) {
  const lineAt = (i) => { let n = 1; for (let k = html.indexOf('\n'); k >= 0 && k < i; k = html.indexOf('\n', k + 1)) n++; return n; };
  const root = /<main\b[^>]*>/i.exec(html) || /<body\b[^>]*>/i.exec(html);
  if (!root) return html;
  const tagRe = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)(\/?)>/g;
  tagRe.lastIndex = root.index + root[0].length;
  const blocks = []; let depth = 0, cur = null, m;
  while ((m = tagRe.exec(html))) {
    if (m[0].startsWith('<!--')) continue;
    const [all, close, name0, attrs, slash] = m, name = name0.toLowerCase(), self = !!slash || /\/\s*$/.test(attrs);
    if (close) {
      if (depth === 0) break; // end of <main>/<body>
      depth--;
      if (depth === 0 && cur) { cur.end = m.index + all.length; blocks.push(cur); cur = null; }
      continue;
    }
    if (depth === 0) cur = { start: m.index, tagEnd: m.index + (self ? all.lastIndexOf('/') : all.length - 1), raw: RAW.has(name) || name === 'template' };
    if (VOID.has(name) || self) { if (depth === 0) { cur.end = m.index + all.length; blocks.push(cur); cur = null; } continue; }
    if (RAW.has(name)) { const endRaw = html.toLowerCase().indexOf('</' + name, tagRe.lastIndex); if (endRaw < 0) break; tagRe.lastIndex = endRaw; }
    depth++;
  }
  const own = (b) => !b.raw && /(^|\n)[ \t]*$/.test(html.slice(Math.max(0, b.start - 200), b.start)) && /^[ \t]*(\r?\n|$)/.test(html.slice(b.end, b.end + 200));
  let out = html;
  for (const b of blocks.filter(own).reverse()) out = out.slice(0, b.tagEnd) + ' data-dc="' + rel + ':' + lineAt(b.start) + ':' + lineAt(b.end) + '"' + out.slice(b.tagEnd);
  return out;
}
