<p align="center">
  <img src="assets/app-icon/hicolor/256x256/apps/dreamcraft.png" width="128" height="128" alt="DreamCraft icon">
</p>

<h1 align="center">DreamCraft</h1>

<p align="center">
  <a href="https://github.com/anavrin-ai"><img src="assets/anavrin-logo.png" width="72" height="72" alt="Anavrin logo"></a><br>
  by <b>Anavrin</b>
</p>

<p align="center">
  <b>Website design for designers; click on a real website and restyle it like an artboard, with live bridges to VectorCraft and FigCraft.</b>
</p>

<p align="center">
  A free, open-source visual editor that runs on your computer: pick any element of your site and change
  its type, colors, spacing, size and position, insert ready-made elements, icons and live components, and
  keep your own assets in a Library. Every change can be undone. Young, moving fast, and already usable.
</p>

<p align="center">
  <img alt="Status: young and moving fast" src="https://img.shields.io/badge/status-young%20and%20moving%20fast-ff00b7?style=flat-square">
  <img alt="Node.js 20+" src="https://img.shields.io/badge/node-20%2B-b8007f?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="License: MIT OR Apache-2.0" src="https://img.shields.io/badge/license-MIT%20%2F%20Apache--2.0-555?style=flat-square">
  <img alt="Community app" src="https://img.shields.io/badge/Crafting%20Apps-community%20app-555?style=flat-square">
</p>

<p align="center">
  <a href="https://discord.gg/artcraft"><img alt="Join the ArtCraft community on Discord" src="https://img.shields.io/badge/Join%20us%20on%20Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white" height="40"></a>
  <a href="https://ko-fi.com/anavrinart"><img alt="Support Anavrin on Ko-fi" src="https://img.shields.io/badge/Support%20on%20Ko--fi-ff00b7?style=for-the-badge&logo=kofi&logoColor=white" height="40"></a>
</p>

<p align="center">
  <a href="README.pt-BR.md">Leia em português</a> ·
  <a href="https://getartcraft.com/apps">All Crafting Apps</a>
</p>

<br>

<p align="center">
  <img src="docs/images/dreamcraft-hero.png" alt="DreamCraft's main window: the example site in the preview, the vertical tab rail, and the Insert tab with the gallery of ready-made elements drawn in the site's own colors" width="100%">
</p>

> [!NOTE]
> **DreamCraft is a community app**, made by a designer for designers and offered to the ArtCraft
> community. It is not made or endorsed by the ArtCraft Team.

<p align="center">
  <a href="#what-dreamcraft-is">What it is</a> ·
  <a href="#style">Style</a> ·
  <a href="#insert">Insert</a> ·
  <a href="#vectorcraft-and-figcraft">VectorCraft &amp; FigCraft</a> ·
  <a href="#library">Library</a> ·
  <a href="#install-on-linux">Install</a> · <a href="#get-started-from-source">Get started</a> ·
  <a href="#where-it-stands">Status</a> ·
  <a href="#how-its-made">How it's made</a> ·
  <a href="#the-crafting-apps">The Crafting Apps</a> ·
  <a href="#license-and-credits">License</a>
</p>

## What DreamCraft is

People who know Illustrator- or Figma-style tools are often frustrated by website editors. Text editors
and CMSs write content but don't let you *style*, and describing a visual change in words to a developer,
or to an AI, rarely comes out the way you pictured it. DreamCraft gives the designer direct manipulation
back:

- click any element of the real site and change it in a properties panel;
- see the result at once, at desktop, tablet and phone widths;
- drag, resize and nudge elements right on the page;
- bring styles, artwork and components straight from VectorCraft and FigCraft.

It works on any static site: plain HTML, or the output folder of a site generator (Astro, Eleventy,
Hugo…). **Styling never rewrites your pages**: every style change goes into one generated stylesheet,
`/dreamcraft/visual.css`, loaded last. Remove that `<link>` and the site looks as it did before.

The editor comes in **English** and **Brazilian Portuguese** (EN / PT button in the top bar).

## Style

- **Select / Browse.** Hovering shows an outline and a click picks the element. `Esc`, or the path at the
  top of the panel, selects the enclosing block. `Ctrl` + click, or Browse mode (`N`), follows links.
- **Direct manipulation.** The chosen element gets handles: right edge = width, bottom edge = height,
  corner = both (images keep their proportions), with live measurements. Drag the element to move it, or
  nudge it with the arrow keys (`Shift` = 10 px). A block inserted by DreamCraft moves to a new *place* in
  the page instead, with a line showing where it will land.
- **Smart guides.** While you move or resize, red lines show when an edge or centre lines up with other
  elements (or the viewport), with the distance to the nearest neighbour on each side. The element snaps
  to a guide within 6 px; hold `Alt` to move freely. The guides also flash after an arrow-key nudge.
- **Add a section anywhere.** Hover the boundary between two blocks of the page text: a pink **+** appears.
  Click it and the Insert tab opens on Sections, with that place already chosen.
- **Align bar** (top of the window). One element aligns inside its enclosing block; several align with each
  other (left, center, right, top, middle, bottom), and three or more can be distributed with equal gaps.
- **Multi-selection.** `Shift` + click adds an element to the selection, or removes it. Every adjustment
  applies to the whole group, and the group moves together, each element from its own position. `Esc` goes
  back to a single element.
- **Groups.** `Ctrl+G` (or the right-click menu) keeps the chosen elements together: one click picks the
  whole group, a double click picks one piece, `Esc` comes back out, and `Ctrl+Shift+G` ungroups. A group
  moves, aligns and takes styles as one thing, and can hold other groups. When it only has blocks inserted
  with DreamCraft, it can also be copied, duplicated and deleted.
- **Where it applies.** *Only this one* (the default, remembered between sessions), *everything like this
  on this page*, or *everything like this on every page*. **Phone only** mode applies below 640 px.
- **Text:** font, size, weight, color with opacity, tracking, leading, alignment, case, italic, underline.
- **Background:** color, gradient or VectorCraft artwork. Also border and corners, shadow, inner and outer
  spacing, gap, size and position, max width, opacity, hide.
- **New in CSS:** recent CSS as plain controls: balanced line breaks (`text-wrap`), text without spare space
  (`text-box`), tones of a site color (`oklch(from …)`), automatic text color (`contrast-color()`), edges cut
  as a wave, arc or slant (`shape()`), corner types (`corner-shape`, not in Firefox yet), elements that appear
  on scroll (`animation-timeline`) and one element attached to another (`anchor()`, choose two with `Shift`).
  At the top of the panel, **Narrow space** (`@container`) applies when the element's own space is short, and
  **When** (`:has()`) only if it contains an image, a link, a checked option… The Colors tab has the animated
  page change (`@view-transition`). A browser that doesn't know one of them keeps the original look.
- **Advanced (CSS):** free CSS for the chosen element, one property per line.
- **Colors tab:** the site's `:root` custom properties, as global swatches.
- **Fonts tab:** the free **Fontsource** catalog (Google Fonts and other open-licensed families), the fonts
  you already have in the **ArtCraft** apps (previewed from the file on your computer), or your own
  `.woff2/.woff/.ttf/.otf`. The font file is **copied into the site**, so visitors never call Google. A font
  you take out is moved to `~/.local/share/dreamcraft/removed-fonts/` when you save, never deleted.
- **Changes tab:** every adjustment in a list. Click one to jump to the element, `✕` to remove it.

## Insert

- **A gallery of 81 ready-made elements** in 10 categories (navigation, buttons, sections, cards, pricing, numbers,
  lists, notices, content, dividers), drawn live with *your site's* colors, fonts, corners and current
  adjustments, each at its real size. Search them, filter by category, click to insert or drag onto the page.
- **The elements are plain files** in `elements/<NN Category>/<NN Name>.html` (the number only sets the
  order). Copy one, rename it and change the HTML to make your own; the gallery redraws itself as soon as
  you save. *Open the folder* opens it for you. Use `--elements DIR` to point DreamCraft at your own set.
- **12 menus** (navigation bars): simple, centered, floating, underlined, with submenus, search, two rows,
  shrinking on scroll, icon tabs. No JavaScript: on a short width the links go into a ☰ button. In plain HTML
  sites they go to the top of the page, outside `<main>`; in sites built from templates, to the page text.
- **Icons:** Material Symbols and Font Awesome Free (solid, regular, brands), inlined as SVG. Write
  `{ic:lock}` or `{ic:fa:solid/heart}` in an element file to place one.
- After inserting, click the block to edit its texts, links and icon, move it, replace it or remove it.
  Only blocks inserted by DreamCraft can be rewritten: your own page text is never deleted.

## VectorCraft and FigCraft

- **◆ Style from VectorCraft.** Select an object in VectorCraft and pick an element on the site: its fill,
  gradient, stroke, corners, shadow and type are applied to the element.
- **Live art.** Create a new artwork already sized to the chosen element, or link an existing
  `.vectorcraft` file, as a background or in place of the element (a logo, for example). It is exported
  again each time you save in VectorCraft. Linked files are only read, never modified.
- **FigCraft components** picked from a `.figcraft` file stay *live*: saving in FigCraft updates the site.
  You can also bring the current selection of the open FigCraft window. Auto layout becomes flex.

The bridges use `vectorcraft-cli` and `figcraft-cli`, and need *ArtCraft Launcher › Settings › AI agents*
to allow agents.

## Library

- Groups you can collapse, comfortable thumbnails, rename by clicking the name.
- **Drag any element of the site into a group** by its pink name tag: it keeps all its properties.
  Ready-made elements, icons and images from your computer can go in too.
- Drag an item onto the page, or double-click it, to insert it.
- **Stored on your computer only** (`~/.local/share/dreamcraft/library`), never in the site. A file is
  copied into the site only when you insert it.

**Everywhere:** a right-click menu with the usual design-tool commands (cut, copy, paste, duplicate, fill,
text color, stroke, shadow presets, copy/paste style, replace, move, hide, hide on phones, clear), a
resizable side panel, and notices in the corner that never switch tabs.

| Action | Shortcut |
|---|---|
| Undo / redo | `Ctrl+Z` / `Ctrl+Shift+Z` |
| Save | `Ctrl+S` |
| Duplicate | `Ctrl+D` |
| Group / ungroup | `Ctrl+G` / `Ctrl+Shift+G` |
| Copy / cut / paste block | `Ctrl+C` / `Ctrl+X` / `Ctrl+V` |
| Copy / paste style | `Ctrl+Alt+C` / `Ctrl+Alt+V` |
| Delete | `Delete` |
| Nudge | arrow keys (`Shift` = 10 px) |
| Add to / remove from selection | `Shift` + click |
| Move without snapping | hold `Alt` while dragging |
| Align left / center / right | `Alt+A` / `Alt+H` / `Alt+D` |
| Align top / middle / bottom | `Alt+W` / `Alt+V` / `Alt+S` |
| Distribute horizontally / vertically | `Alt+Shift+H` / `Alt+Shift+V` |
| Select / Browse mode | `V` / `N` |

## Install on Linux

**[Install DreamCraft](https://anavrin-ai.github.io/dreamcraft/DreamCraft.flatpakref)**: the link opens your app
store (Discover, GNOME Software…), which installs DreamCraft from its own signed repository, together with
the GNOME runtime from Flathub, and keeps it up to date. Or in a terminal:

```sh
flatpak install --user https://anavrin-ai.github.io/dreamcraft/DreamCraft.flatpakref
```

There is also a single-file installer, **DreamCraft.flatpak**, in the
[latest release](https://github.com/anavrin-ai/dreamcraft/releases/latest).

DreamCraft then opens in its own window from the applications menu. The first time, choose your website's
folder, or try the example site; the folder button at the top left switches sites later.

A site with a build step tells DreamCraft how to use it with a `dreamcraft.json` in its folder (paths relative
to it; the same options as below). Build and publish commands run on your computer, outside the sandbox:

```json
{ "site": "dist", "source": "src/pages", "public": "public", "build": "npm run build", "publish": "npm run deploy" }
```

A site with its own customized DreamCraft server can have the window open that editor instead; the command
runs in the site folder on your computer when the address does not answer yet:

```json
{ "server": "node admin/server.mjs", "url": "http://127.0.0.1:4777/design/" }
```

The VectorCraft and FigCraft bridges use the CraftSuite programs installed on your computer.
To build the Flatpak yourself: `packaging/flatpak/build-bundle.sh`. Maintainers publish the repository and
the installer with `packaging/flatpak/publish.sh`.

## Get started (from source)

You need **Node.js 20 or newer**. For the bridges: VectorCraft and FigCraft installed (their
`vectorcraft-cli` / `figcraft-cli` on the PATH). Optional: `sharp`, for smaller WebP exports.

```sh
npm install
npm run example          # the editor on the bundled example site, at http://127.0.0.1:4777
npm run example:pt       # the same, with the editor in Portuguese
python3 desktop/dreamcraft-window.py   # in its own window (needs PyGObject, GTK 4, libadwaita, WebKitGTK 6)
```

On your own plain HTML site:

```sh
node server.mjs --site ./my-site
```

On a site with a build step:

```sh
node server.mjs --site ./dist --source ./src/pages --public ./public \
  --build "npm run build" --publish "npm run deploy"
```

| Option | Meaning | Default |
|---|---|---|
| `--site DIR` | the website to preview: plain HTML, or the output folder of your build | required |
| `--source DIR` | the page sources that Insert and Library may edit | `--site` |
| `--public DIR` | where DreamCraft writes `/dreamcraft/…`; use your public/static folder so the files survive rebuilds | `--site` |
| `--data DIR` | DreamCraft's own data (adjustments, art and component links) | `.dreamcraft` |
| `--elements DIR` | the ready-made elements of the Insert tab | `elements/` |
| `--art-dir DIR` | where new VectorCraft artworks are created | `art` |
| `--search DIRS` | folders searched for `.vectorcraft` / `.figcraft` files, `:`-separated | Documents, Pictures, Desktop, Downloads |
| `--build CMD` | rebuilds the site (on open and after Insert changes) | none |
| `--publish CMD` | publishes the site (the Publish button appears only when this is set) | none |
| `--lang en\|pt-BR` | editor language | from the browser |
| `--port N` | editor port; the preview uses N+1 | 4777 |
| `--no-open` | do not open the browser | |

Every option can also be an environment variable: `DREAMCRAFT_SITE`, `DREAMCRAFT_PORT`, and so on.

**What your site needs.** Put these lines last in `<head>`:

```html
<link rel="stylesheet" href="/dreamcraft/blocks.css">       <!-- ready-made elements -->
<link rel="stylesheet" href="/dreamcraft/components.css">   <!-- live FigCraft components -->
<link rel="stylesheet" href="/dreamcraft/visual.css">       <!-- your adjustments -->
```

For *this page only* changes, `<html>` also needs `data-page="/current/path/"`.

**Markdown sites.** For Insert to know where blocks go in Markdown pages, add
`adapters/markdown-positions.mjs` to your Markdown pipeline (a hast plugin; usage at the top of the file).
It acts only when DreamCraft runs the build (`DREAMCRAFT=1`), so the published site stays clean.

## Where it stands

DreamCraft is used every day on a real multilingual site, where it was born. What works today: everything
above, in English and Portuguese, on Linux. Not done yet:

- tested mostly on Linux; macOS and Windows should work (plain Node.js) but are not tried regularly;
- no packaged builds: run it from the source with Node.js;
- layout tools beyond size and position (flex and grid controls) are still to come.

If something is broken or missing, tell us on Discord or open an issue.

## How it's made

- **No build step, no framework.** Plain Node.js on the server, one HTML file per language for the editor,
  one script injected into the preview. Two runtime dependencies, both icon sets.
- **The app only has to work; the site is what should look good.** A flat, neutral, high-contrast
  interface with one pink accent: no shadows, glows, gradients or animations in the editor itself.
- **Your files are safe.** Both servers listen only on `127.0.0.1` and accept changes only from the
  editor's own page. Page edits touch only whole lines that DreamCraft can identify; blocks it did not
  insert can be styled but never rewritten. Saving from a second window never silently overwrites the
  first. Linked `.vectorcraft` / `.figcraft` files are only read. Fonts are moved aside, never deleted.
- **Private by default.** No telemetry. The network is used only for the Fontsource catalog, when you open
  the Fonts tab.
- **Clean room.** Everything here is original work; no code, icons or artwork are copied from other
  editors. The rules for contributors and agents are in [AGENTS.md](AGENTS.md).

```
studio.html (editor, port 4777) ──postMessage── preview of your site (port 4778)
      │                                             └ inspector.js injected into every page
      └── server.mjs
            ├ blocks.mjs            inserts / moves / removes whole-line blocks in the page sources
            ├ elements.mjs          the ready-made elements (elements/)
            ├ positions.mjs         marks the top-level blocks of plain HTML pages (data-dc)
            ├ vectorcraft-bridge    vectorcraft-cli (mcp, convert)
            ├ figcraft-bridge       figcraft-cli (run, mcp)
            ├ fonts.mjs             Fontsource catalog + ArtCraft fonts
            └ library.mjs           ~/.local/share/dreamcraft/library
```

## The Crafting Apps

DreamCraft is a community app for the **Crafting Apps**, the free, open-source creative tools from the
[ArtCraft](https://getartcraft.com/) team, and is happiest next to
[VectorCraft](https://github.com/storytold/vectorcraft) and [FigCraft](https://github.com/storytold/figcraft).
See [all the Crafting Apps](https://getartcraft.com/apps).

## License and credits

DreamCraft is licensed under either of the [MIT License](LICENSE-MIT) or the
[Apache License, Version 2.0](LICENSE-APACHE), at your option. Material Symbols is under Apache 2.0, Font
Awesome Free icons under CC BY 4.0, and Fontsource fonts under their own open licenses (mostly OFL), shown
in the Fonts tab. Details in [NOTICE](NOTICE) and [ATTRIBUTION.md](ATTRIBUTION.md).

Unless you say otherwise, any contribution you submit is dual-licensed as above, without additional terms.
