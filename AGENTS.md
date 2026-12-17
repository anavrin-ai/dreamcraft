# Rules for contributors and AI agents

DreamCraft is a local visual editor for static websites (Node.js 20+, no build step, no framework).
Read the README first; this file is the short list of rules that keep it working.

## Layout

- `server.mjs`: the editor (port N) and the preview (port N+1). `config.mjs`: options and folders.
- `studio.html` (English) and `studio.pt-BR.html` (Portuguese) are the same editor, line for line.
  **Every change goes into both files**, with the visible text translated.
- `inspector.js` runs inside the preview; it talks to the editor only through `postMessage`.
- `blocks.mjs` / `positions.mjs` / `adapters/`: line-based editing of page sources. `elements.mjs` +
  `elements/`: the ready-made elements. `dreamcraft-blocks.css`: their styles (`/dreamcraft/blocks.css`).
- `vectorcraft-bridge.mjs`, `figcraft-bridge.mjs`: only through `vectorcraft-cli` / `figcraft-cli` and
  their MCP servers.

## Rules

1. **Never rewrite the user's site to style it.** Styles go into `/dreamcraft/visual.css` only. Page sources
   are changed only for blocks DreamCraft inserted (first tag with `class="dc-block …"`), on whole lines,
   with undo.
2. **Never delete the user's files.** Linked `.vectorcraft` / `.figcraft` files are read-only. Removed fonts
   are moved to `~/.local/share/dreamcraft/removed-fonts/`. Saving checks the model version (HTTP 409 on a
   conflict) and never overwrites silently.
3. **Local only.** Both servers listen on `127.0.0.1`; POST requests must come from the editor's origin.
   No telemetry, no third-party scripts, no CDN. Fonts are copied into the site.
4. **The app only has to work.** The editor UI is flat, in VectorCraft's blue-greys (`#101117`, `#181b22`, `#282d37`, `#2c323e`, text `#dfe4ec`), with one pink
   accent (`#ff00b7`, the author's pink) and no other accent colors. No shadows, glows, gradients,
   animations or transforms in the editor, and do not reuse another Crafting App's brand color.
5. **Elements** live in `elements/<NN Category>/<NN Name>.html`; class names start with `dc-`; colors
   come from the site's `:root` variables with neutral fallbacks; `{ic:name}` places an icon.
6. **Clean room.** Original work only: no code, icons, artwork, names or brand elements copied from other
   products or editors. Placeholder texts must not use real brands.
7. Code comments and identifiers of new code in English; user-facing text in both languages.

## Checks before sending a change

```sh
node --check server.mjs && node --check inspector.js
npm run example            # click around in both languages (EN / PT button); no console errors
```
