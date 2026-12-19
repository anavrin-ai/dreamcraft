// Injected into every page of the DreamCraft preview (editor port + 1). Talks to the editor panel by
// postMessage: outlines what is under the mouse, tells the panel which element was clicked, applies
// the panel's CSS live, resizes and moves the chosen element, and lets elements be dragged into the Library.
(() => {
  const PANEL = 'http://127.0.0.1:' + (Number(location.port) - 1);
  const post = (m) => parent.postMessage(m, PANEL);
  let selecting = true, selected = null, selSel = '';
  let depoisCss = 0; // anchored and animated elements only reach their place on the next frame: the outline follows
  let sels = []; // multi-selection (Shift + click): every chosen element; `selected` is the last one

  // the saved CSS (/dreamcraft/visual.css) is replaced by the panel's live CSS
  document.querySelectorAll('link[href^="/dreamcraft/visual.css"]').forEach((l) => l.remove());
  const live = document.createElement('style'); live.id = '__vis-live'; document.head.appendChild(live);

  // the editor's language: its cookie (same host as the preview) until the panel sends { type: 'lang' }
  let lang = /(?:^|;\s*)dc-lang=pt/.test(document.cookie) ? 'pt' : 'en';
  const T = (en, pt) => lang === 'pt' ? pt : en;
  const ui = document.createElement('div');
  ui.innerHTML = '<div id="__h"></div><div id="__s"><span title="' + T('Drag from here to keep it in the Library', 'Arraste daqui para guardar na biblioteca') + '"></span><i data-h="e" title="' + T('Drag to change the width', 'Arraste para mudar a largura') + '"></i><i data-h="s" title="' + T('Drag to change the height', 'Arraste para mudar a altura') + '"></i><i data-h="se" title="' + T('Drag to change width and height', 'Arraste para mudar largura e altura') + '"></i><b></b></div><div id="__m"></div><div id="__ml"></div><button id="__mais" type="button" title="' + T('Add a section here', 'Adicionar uma seção aqui') + '">+</button>';
  ui.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647';
  const st = document.createElement('style');
  st.textContent = '#__h,#__s,#__m{position:fixed;pointer-events:none;box-sizing:border-box;display:none}' +
    '#__h{outline:1px dashed #ff66d1}#__s{outline:2px solid #ff00b7}' +
    '#__s span{position:absolute;left:-2px;bottom:100%;background:#ff00b7;color:#fff;font:600 11px/1.6 system-ui,sans-serif;padding:0 6px;border-radius:4px 4px 0 0;white-space:nowrap}' +
    '.__same{outline:1px solid rgba(255,0,183,.55)!important;outline-offset:1px}' +
    '#__s span{pointer-events:auto;cursor:grab}' +
    '#__s i{position:absolute;pointer-events:auto;width:12px;height:12px;background:#fff;border:2px solid #ff00b7;border-radius:2px;box-sizing:border-box}' +
    '#__s i[data-h=e]{right:-7px;top:50%;margin-top:-6px;cursor:ew-resize}#__s i[data-h=s]{bottom:-7px;left:50%;margin-left:-6px;cursor:ns-resize}#__s i[data-h=se]{right:-7px;bottom:-7px;cursor:nwse-resize}' +
    '#__s b{position:absolute;right:-2px;top:100%;margin-top:8px;background:#111;color:#fff;font:600 11px/1.6 system-ui,sans-serif;padding:0 6px;border-radius:4px;white-space:nowrap;display:none}' +
    '#__s.op b{display:block}' +
    '.__selmov{cursor:move!important}.__arrastando{opacity:.45!important}' +
    '#__h.linha{outline:0!important;background:#ff66d1!important;height:3px!important}' +
    '.__g{position:fixed;pointer-events:none;box-sizing:border-box;outline:2px solid #ff00b7}' +
    '.__gl{position:fixed;pointer-events:none;background:#ff3355;z-index:1}.__gl.v{width:1px}.__gl.h{height:1px}' +
    '.__gd{position:fixed;pointer-events:none;background:#ff3355;color:#fff;font:600 10px/1.5 system-ui,sans-serif;padding:0 4px;border-radius:3px;transform:translate(-50%,-50%);white-space:nowrap}';
  st.textContent += '#__ml{position:fixed;pointer-events:none;display:none;border-top:2px dashed #ff00b7;height:0}' +
    '#__mais{position:fixed;display:none;pointer-events:auto;width:28px;height:28px;margin:-14px 0 0 -14px;padding:0;border:0;border-radius:50%;background:#ff00b7;color:#fff;font:700 20px/28px system-ui,sans-serif;text-align:center;cursor:pointer}';
  document.head.appendChild(st);
  document.documentElement.appendChild(ui);
  const H = ui.querySelector('#__h'), S = ui.querySelector('#__s');

  const box = (el, b) => {
    if (!el || !el.isConnected) { b.style.display = 'none'; return; }
    const r = el.getBoundingClientRect();
    Object.assign(b.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  };

  const NAMES = {
    en: { h1: 'Main title', h2: 'Title', h3: 'Subtitle', h4: 'Subtitle', p: 'Paragraph', a: 'Link', button: 'Button', img: 'Image', svg: 'Icon', input: 'Field', textarea: 'Text field', select: 'List', label: 'Label', li: 'List item', ul: 'List', ol: 'List', nav: 'Menu', header: 'Header', footer: 'Footer', section: 'Section', article: 'Article', form: 'Form', em: 'Emphasis', strong: 'Bold', span: 'Text', table: 'Table', main: 'Content', body: 'Whole page', figure: 'Figure', blockquote: 'Quote' },
    pt: { h1: 'Título principal', h2: 'Título', h3: 'Subtítulo', h4: 'Subtítulo', p: 'Parágrafo', a: 'Link', button: 'Botão', img: 'Imagem', svg: 'Ícone', input: 'Campo', textarea: 'Campo de texto', select: 'Lista', label: 'Rótulo', li: 'Item de lista', ul: 'Lista', ol: 'Lista', nav: 'Menu', header: 'Cabeçalho', footer: 'Rodapé', section: 'Seção', article: 'Bloco', form: 'Formulário', em: 'Destaque', strong: 'Negrito', span: 'Trecho', table: 'Tabela', main: 'Conteúdo', body: 'Página inteira', figure: 'Figura', blockquote: 'Citação' },
  };
  const KIND = {
    en: { card: 'Card', hero: 'Hero', grid: 'Grid', logo: 'Logo', badge: 'Badge', 'dc-block': 'DreamCraft block' },
    pt: { card: 'Cartão', hero: 'Destaque', grid: 'Grade', logo: 'Logo', badge: 'Selo', 'dc-block': 'Bloco do DreamCraft' },
  };
  const label = (el) => {
    const k = [...el.classList].find((c) => KIND[lang][c]);
    return (k ? KIND[lang][k] : NAMES[lang][el.tagName.toLowerCase()] || el.tagName.toLowerCase()) + ([...el.classList].some((c) => !c.startsWith('__')) ? ' · ' + [...el.classList].filter((c) => !c.startsWith('__')).slice(0, 2).join(' ') : '');
  };
  const okClass = (c) => !/^(__|astro-|is-|active$|open$|on$)/.test(c);
  const simple = (el) => el.tagName.toLowerCase() + [...el.classList].filter(okClass).map((c) => '.' + CSS.escape(c)).join('');
  // "everything like this": the tag and its classes, with the closest ancestor class as context
  function siteSel(el) {
    const me = simple(el);
    let a = el.parentElement, n = 0;
    while (a && a !== document.body && n < 4) {
      const cls = [...a.classList].filter(okClass);
      if (cls.length) return '.' + cls.map(CSS.escape).join('.') + ' ' + me;
      a = a.parentElement; n++;
    }
    return a && a.id ? '#' + CSS.escape(a.id) + ' ' + me : me;
  }
  // "only this one": the exact path from the closest ancestor with an id (or from body)
  function oneSel(el) {
    const parts = [];
    while (el && el !== document.body && !el.id) {
      const p = el.parentElement; if (!p) break;
      // menus put at the top do not count: with or without one, the adjustments of the page stay in place
      const of = p !== document.body ? '' : el.matches('.dc-nav') ? '.dc-nav' : ':not(.dc-nav)';
      parts.unshift(el.tagName.toLowerCase() + ':nth-child(' + ((of ? [...p.children].filter((x) => x.matches(of)) : [...p.children]).indexOf(el) + 1) + (of ? ' of ' + of : '') + ')');
      el = p;
    }
    const base = el && el.id ? '#' + CSS.escape(el.id) : 'body';
    return parts.length ? base + ' > ' + parts.join(' > ') : base; // element has its own id: just "#id"
  }
  const page = document.documentElement.dataset.page || location.pathname;
  const pageSel = (s) => s.split(',').map((x) => 'html[data-page="' + page + '"] ' + x.trim()).join(', ');
  const count = (s) => { try { return document.querySelectorAll(s).length; } catch { return 0; } };

  const PROPS = ['min-height', 'left', 'top', 'position', 'color', 'background-color', 'background-image', 'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'line-height', 'text-align', 'text-transform', 'text-decoration-line',
    'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-bottom', 'border-top-width', 'border-top-style', 'border-top-color', 'border-top-left-radius', 'box-shadow', 'opacity', 'max-width', 'width', 'height', 'display', 'gap', 'text-wrap', 'corner-shape'];

  // the solid color behind an element (its own or the nearest ancestor's); null over a picture or gradient
  const fundoDe = (el) => { for (let a = el; a; a = a.parentElement) { const c = getComputedStyle(a); if (c.backgroundImage !== 'none') { const g = /^linear-gradient\(/.test(c.backgroundImage) && c.backgroundImage.match(/rgba?\([^)]*\)/g); return g && !c.backgroundImage.slice(10).includes('gradient') ? 'color-mix(in oklab, ' + g[0] + ', ' + g[g.length - 1] + ')' : null; } if (!/^transparent$|[,/] ?0\)$/.test(c.backgroundColor)) return c.backgroundColor; } return 'rgb(255, 255, 255)'; };
  // one can be attached to the other (CSS anchor) when its containing block also holds the other
  const prendivel = (a, b) => !a.offsetParent || (a.offsetParent !== b && a.offsetParent.contains(b));
  // "Narrow space" (@container): the nearest level whose elements can become containers without changing size
  function medirEspaco(sel) {
    let els = []; try { els = [...document.querySelectorAll(sel)].slice(0, 60); } catch {}
    if (!els.length) return null;
    const dim = (x) => { const r = x.getBoundingClientRect(); return [r.width, r.height]; };
    for (let up = 1; up <= 8; up++) {
      const pais = els.map((x) => { let a = x; for (let i = 0; i < up && a; i++) a = a.parentElement; return a; });
      if (pais.some((a) => !a || a === document.documentElement)) return null;
      const ok = pais.every((a, i) => {
        const antes = [...dim(a), ...dim(els[i])], v = a.style.getPropertyValue('container-type'), pr = a.style.getPropertyPriority('container-type');
        a.style.setProperty('container-type', 'inline-size', 'important');
        const depois = [...dim(a), ...dim(els[i])];
        if (v) a.style.setProperty('container-type', v, pr); else { a.style.removeProperty('container-type'); if (!a.getAttribute('style')) a.removeAttribute('style'); }
        return antes.every((n, j) => Math.abs(n - depois[j]) < 0.6);
      });
      if (ok) { const a = pais[0], c = getComputedStyle(a); return { up, w: Math.round(a.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight)) }; }
    }
    return null;
  }

  // ---- groups (Ctrl+G): a click picks the whole group, a double click goes inside it, Esc comes back out ----
  // Saved by the panel as { id, itens: [{ sel, t }] }. t is a signature (tag + text), to find the element again when blocks were added or moved.
  let grupos = [];
  const dentro = new Set(); // groups that are open (double click)
  const assin = (el) => el.tagName.toLowerCase() + '|' + (el.textContent.trim().replace(/\s+/g, ' ').slice(0, 60) || el.getAttribute('src') || [...el.classList].filter((c) => !c.startsWith('__')).join(' '));
  function membros(g) {
    const els = []; let certos = 0;
    for (const it of g.itens) {
      const tag = it.t.split('|')[0]; let el = null;
      try { el = document.querySelector(it.sel); } catch {}
      if (el && assin(el) === it.t) certos++;
      else {
        const igual = [...document.getElementsByTagName(tag)].find((x) => !ui.contains(x) && !els.includes(x) && assin(x) === it.t);
        if (igual) { el = igual; certos++; } else if (el && el.tagName.toLowerCase() !== tag) el = null;
      }
      if (el && !els.includes(el)) els.push(el);
    }
    return certos && els.length > 1 ? els : [];
  }
  // the groups that exist on the page, the outer ones first
  function vivos() {
    const l = grupos.map((g) => ({ id: g.id, els: membros(g) })).filter((g) => g.els.length);
    const contem = (a, b) => a !== b && b.els.every((y) => a.els.some((x) => x.contains(y)));
    return l.map((g) => ({ ...g, nivel: l.filter((o) => contem(o, g)).length })).sort((a, b) => a.nivel - b.nivel);
  }
  const gruposDe = (el) => vivos().filter((g) => g.els.some((x) => x.contains(el)));
  // the selection split into units: each whole group counts as one
  function unidades() {
    const falta = new Set(sels), out = [];
    for (const g of grupos.length ? vivos() : []) if (!dentro.has(g.id) && g.els.every((x) => falta.has(x))) { out.push(g); g.els.forEach((x) => falta.delete(x)); }
    return out.concat([...falta].map((x) => ({ els: [x] })));
  }
  function infoGrupo() {
    const un = unidades(), grupo = un.length === 1 && un[0].id || null, ab = selected ? gruposDe(selected).filter((g) => dentro.has(g.id)).pop() : null;
    return { grupo, grupos: un.filter((u) => u.id).map((u) => u.id), aberto: ab ? ab.id : null, unidades: un.length,
      label: grupo ? T('Group', 'Grupo') + ' · ' + sels.length + T(' elements', ' elementos') : sels.length > 1 ? sels.length + T(' elements', ' elementos') : selected ? label(selected) : '' };
  }
  const comum = (els) => { let p = els[0].parentElement; while (p && !els.every((x) => p.contains(x))) p = p.parentElement; return p || document.body; };

  // somar = Shift + click: adds the element to the group (or removes it if it was there)
  function pick(el, arrasto, somar, direto, lista, novoGrupo) {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') el = el.closest('svg');
    const raiz = (x) => x === document.body || x === document.documentElement;
    sels.forEach((x) => x.classList.remove('__selmov'));
    if (!somar && dentro.size) { const gs = gruposDe(el).map((g) => g.id); for (const id of dentro) if (!gs.includes(id)) dentro.delete(id); }
    const g = direto || lista || raiz(el) || !grupos.length ? null : gruposDe(el).find((x) => !dentro.has(x.id)), novos = lista || (g ? g.els : [el]);
    if (somar && sels.length && !raiz(el) && !sels.some(raiz)) {
      if (novos.every((x) => sels.includes(x))) { if (sels.length > novos.length) sels = sels.filter((x) => !novos.includes(x)); }
      else for (const n of novos) sels = sels.filter((x) => !x.contains(n) && !n.contains(x)).concat(n); // never a parent and its child together: the last one stays
    } else sels = novos.slice();
    el = sels[sels.length - 1];
    selected = el;
    sels.forEach((x) => { if (!raiz(x)) x.classList.add('__selmov'); });
    const cs = getComputedStyle(el), computed = {};
    for (const p of PROPS) computed[p] = cs.getPropertyValue(p);
    const multi = sels.length > 1;
    const site = [...new Set(sels.map(siteSel))].join(', '), one = sels.map(oneSel).join(', ');
    const r = uniao(sels);
    const ig = infoGrupo(); S.querySelector('span').textContent = ig.label;
    refresh();
    // path up to the page: picks an enclosing element in one click
    const trilha = []; if (!multi) for (let a = el.parentElement; a && a !== document.documentElement && trilha.length < 6; a = a.parentElement) trilha.push(label(a).split(' · ')[0]);
    post({ type: 'pick', trilha, arrasto: !!arrasto, ...ig, novoGrupo: !!novoGrupo, tag: el.tagName.toLowerCase(), size: [Math.round(r.width), Math.round(r.height)], computed, fundo: fundoDe(el), prende: sels.length === 2 && prendivel(sels[0], sels[1]), bloco: multi ? null : blocoInfo(el),
      multi: multi ? sels.map((x) => { const c = getComputedStyle(x); return { sel: pageSel(oneSel(x)), label: label(x), position: c.position, left: c.left, top: c.top, t: assin(x), bloco: ehBlocoTopo(x) ? { md: x.dataset.dc, label: label(x) } : null }; }) : null,
      options: [{ scope: 'site', sel: site, n: count(site) }, { scope: 'page', sel: pageSel(site), n: count(pageSel(site)) }, { scope: 'one', sel: pageSel(one), n: sels.length }] });
  }
  // rectangle around every chosen element
  function uniao(list) {
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (const x of list) { if (!x.isConnected) continue; const q = x.getBoundingClientRect(); l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); }
    return l === Infinity ? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } : { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t };
  }

  // ---- smart guides: alignment with the other elements of the page (edges and centres), with snapping ----
  const IMA = 6; // distance (px) at which the element snaps to a guide; holding Alt turns snapping off
  const guiasEl = [];
  function candidatos() {
    const fora = sels.slice(), out = [], vw = innerWidth, vh = innerHeight;
    const all = document.body.getElementsByTagName('*');
    for (let i = 0; i < all.length && out.length < 1500; i++) {
      const x = all[i];
      if (ui.contains(x) || /^(script|style|template|br|option)$/i.test(x.tagName) || (x.closest('svg') && x.tagName.toLowerCase() !== 'svg')) continue;
      if (fora.some((s) => s === x || s.contains(x))) continue;
      const q = x.getBoundingClientRect();
      if (q.width < 2 || q.height < 2 || q.bottom < -300 || q.top > vh + 300 || q.right < 0 || q.left > vw) continue;
      out.push({ l: q.left, c: (q.left + q.right) / 2, r: q.right, t: q.top, m: (q.top + q.bottom) / 2, b: q.bottom });
    }
    out.push({ l: 0, c: vw / 2, r: vw, t: 0, m: vh / 2, b: vh, tela: true }); // the viewport itself
    return out;
  }
  // finds, on each axis, the guide closest to the moving points; returns the offset that snaps to it
  function encaixe(cand, xs, ys, ima) {
    let bx = null, by = null;
    for (const c of cand) {
      if (xs) for (const v of [c.l, c.c, c.r]) for (const p of xs) { const d = v - p; if (Math.abs(d) <= ima && (bx === null || Math.abs(d) < Math.abs(bx))) bx = d; }
      if (ys) for (const v of [c.t, c.m, c.b]) for (const p of ys) { const d = v - p; if (Math.abs(d) <= ima && (by === null || Math.abs(d) < Math.abs(by))) by = d; }
    }
    return { dx: bx || 0, dy: by || 0 };
  }
  // draws lines where rectangle r matches (within 0.5 px) edges/centres of other elements
  function desenharGuias(cand, r) {
    const xs = { l: r.left, c: (r.left + r.right) / 2, r: r.right }, ys = { t: r.top, m: (r.top + r.bottom) / 2, b: r.bottom };
    const v = new Map(), h = new Map();
    const juntar = (mp, k, a, b) => { const o = mp.get(k); if (o) { o[0] = Math.min(o[0], a); o[1] = Math.max(o[1], b); } else mp.set(k, [a, b]); };
    for (const c of cand) {
      for (const p of Object.values(xs)) for (const q of [c.l, c.c, c.r]) if (Math.abs(p - q) < 0.5) juntar(v, Math.round(p * 2) / 2, Math.min(r.top, c.t), Math.max(r.bottom, c.b));
      for (const p of Object.values(ys)) for (const q of [c.t, c.m, c.b]) if (Math.abs(p - q) < 0.5) juntar(h, Math.round(p * 2) / 2, Math.min(r.left, c.l), Math.max(r.right, c.r));
    }
    let i = 0;
    const linha = (cls, st) => { let d = guiasEl[i]; if (!d) { d = document.createElement('div'); ui.appendChild(d); guiasEl.push(d); } d.className = cls; d.textContent = ''; d.style.cssText = st; i++; return d; };
    for (const [x, [a, b]] of v) linha('__gl v', 'left:' + x + 'px;top:' + a + 'px;height:' + Math.max(1, b - a) + 'px');
    for (const [y, [a, b]] of h) linha('__gl h', 'top:' + y + 'px;left:' + a + 'px;width:' + Math.max(1, b - a) + 'px');
    // distances to the nearest neighbour on each side (in the same band)
    const viz = { e: null, d: null, c: null, b: null };
    for (const c of cand) {
      if (c.tela) continue;
      const faixaV = c.b > r.top && c.t < r.bottom, faixaH = c.r > r.left && c.l < r.right;
      if (c.l >= r.right - 0.5 && !(c.l <= r.left) && faixaV && (!viz.d || c.l < viz.d.l)) viz.d = c;
      if (c.r <= r.left + 0.5 && faixaV && (!viz.e || c.r > viz.e.r)) viz.e = c;
      if (c.t >= r.bottom - 0.5 && faixaH && (!viz.b || c.t < viz.b.t)) viz.b = c;
      if (c.b <= r.top + 0.5 && faixaH && (!viz.c || c.b > viz.c.b)) viz.c = c;
    }
    const my = (r.top + r.bottom) / 2, mx = (r.left + r.right) / 2;
    const dist = (x1, y1, x2, y2, n) => {
      if (n < 1) return;
      const hor = y1 === y2;
      linha('__gl ' + (hor ? 'h' : 'v'), hor ? 'top:' + y1 + 'px;left:' + x1 + 'px;width:' + (x2 - x1) + 'px;opacity:.6' : 'left:' + x1 + 'px;top:' + y1 + 'px;height:' + (y2 - y1) + 'px;opacity:.6');
      const d = linha('__gd', 'left:' + (x1 + x2) / 2 + 'px;top:' + (y1 + y2) / 2 + 'px'); d.textContent = Math.round(n);
    };
    if (viz.d) dist(r.right, my, viz.d.l, my, viz.d.l - r.right);
    if (viz.e) dist(viz.e.r, my, r.left, my, r.left - viz.e.r);
    if (viz.b) dist(mx, r.bottom, mx, viz.b.t, viz.b.t - r.bottom);
    if (viz.c) dist(mx, viz.c.b, mx, r.top, r.top - viz.c.b);
    for (; i < guiasEl.length; i++) guiasEl[i].style.display = 'none';
  }
  // ---- Align bar: one element aligns inside its enclosing block (content box); several align with each other ----
  function alinhar(modo) {
    const els = sels.filter((x) => x !== document.body && x !== document.documentElement && x.isConnected);
    if (!els.length) return;
    let ref;
    const un = unidades().map((u) => ({ els: u.els.filter((x) => els.includes(x)) })).filter((u) => u.els.length); // a group moves as one thing
    if (un.length === 1) {
      const p = comum(un[0].els); if (!p) return;
      const q = p.getBoundingClientRect(), c = getComputedStyle(p);
      ref = { left: q.left + num(c.borderLeftWidth) + num(c.paddingLeft), right: q.right - num(c.borderRightWidth) - num(c.paddingRight),
        top: q.top + num(c.borderTopWidth) + num(c.paddingTop), bottom: q.bottom - num(c.borderBottomWidth) - num(c.paddingBottom) };
    } else ref = uniao(els);
    const rs = un.map((u) => ({ els: u.els, q: uniao(u.els), dx: 0, dy: 0 }));
    for (const it of rs) {
      const q = it.q;
      if (modo === 'esq') it.dx = ref.left - q.left;
      else if (modo === 'dir') it.dx = ref.right - q.right;
      else if (modo === 'ch') it.dx = (ref.left + ref.right) / 2 - (q.left + q.right) / 2;
      else if (modo === 'topo') it.dy = ref.top - q.top;
      else if (modo === 'base') it.dy = ref.bottom - q.bottom;
      else if (modo === 'cv') it.dy = (ref.top + ref.bottom) / 2 - (q.top + q.bottom) / 2;
    }
    // distribute: the outer ones stay; the ones in between get equal gaps
    if ((modo === 'dh' || modo === 'dv') && rs.length >= 3) {
      const h = modo === 'dh', ini = h ? 'left' : 'top', tam = h ? 'width' : 'height';
      rs.sort((a, b) => (a.q[ini] + a.q[tam] / 2) - (b.q[ini] + b.q[tam] / 2));
      const total = rs.reduce((n, it) => n + it.q[tam], 0);
      const span = (h ? ref.right - ref.left : ref.bottom - ref.top), gap = (span - total) / (rs.length - 1);
      let pos = h ? ref.left : ref.top;
      for (const it of rs) { const d = pos - it.q[ini]; if (h) it.dx = d; else it.dy = d; pos += it.q[tam] + gap; }
    }
    for (const it of rs) { it.dx = Math.round(it.dx); it.dy = Math.round(it.dy); }
    if (!rs.some((it) => it.dx || it.dy)) return;
    if (els.length === 1) { post({ type: 'alinhado', um: { dx: rs[0].dx, dy: rs[0].dy } }); return; }
    post({ type: 'alinhado', itens: rs.flatMap((it) => it.els.map((el) => { const c = getComputedStyle(el); return { sel: pageSel(oneSel(el)), label: label(el), position: c.position, left: c.left, top: c.top, dx: it.dx, dy: it.dy }; })) });
  }
  const apagarGuias = () => guiasEl.forEach((d) => { d.style.display = 'none'; });
  let guiasAte = 0, guiasT = 0;

  // blocks of the page source: data-dc="<file>:<line>:<line>", only in the preview (positions.mjs or adapters/)
  const mdSib = (top, dir) => { let s = top[dir]; while (s && !s.dataset.dc) s = s[dir]; return s && s.dataset.dc.split(':')[0] === top.dataset.dc.split(':')[0] ? s.dataset.dc : null; };
  function blocoInfo(el) {
    const top = el.closest('[data-dc]');
    if (!top) return null;
    return { md: top.dataset.dc, label: label(top), inserido: top.classList.contains('dc-block'), fc: top.dataset.fc || '', antes: mdSib(top, 'previousElementSibling'), depois: mdSib(top, 'nextElementSibling') };
  }
  function textoDaPagina() {
    const all = [...document.querySelectorAll('[data-dc]')].filter((x) => !x.parentElement.closest('[data-dc]') && !x.hasAttribute('data-dc-menu'));
    if (!all.length) return null;
    const file = all[0].dataset.dc.split(':')[0], mine = all.filter((x) => x.dataset.dc.startsWith(file + ':'));
    return { primeiro: mine[0].dataset.dc, ultimo: mine[mine.length - 1].dataset.dc, arquivo: file, topo: document.body.dataset.dcTopo || '' };
  }
  // returns to the same scroll position when the preview reloads
  try { const k = '__scroll' + location.pathname, y = sessionStorage.getItem(k); if (y) { sessionStorage.removeItem(k); scrollTo(0, +y); } } catch {}
  addEventListener('pagehide', () => { try { sessionStorage.setItem('__scroll' + location.pathname, String(scrollY)); } catch {} });

  const isUi = (t) => ui.contains(t);

  // ---- + between the sections of the page text: the panel opens the Insert tab with the place marked ----
  const MAIS = ui.querySelector('#__mais'), ML = ui.querySelector('#__ml');
  let maisAlvo = null;
  const blocosTopo = () => { const t = textoDaPagina(); if (!t) return []; return [...document.querySelectorAll('[data-dc]')].filter((x) => !x.parentElement.closest('[data-dc]') && x.dataset.dc.startsWith(t.arquivo + ':') && x.getClientRects().length); };
  function esconderMais() { maisAlvo = null; MAIS.style.display = ML.style.display = 'none'; }
  function verMais(x, y) {
    const bs = blocosTopo(); if (!bs.length) return esconderMais();
    const rs = bs.map((b) => b.getBoundingClientRect());
    const esq = Math.min(...rs.map((r) => r.left)), dir = Math.max(...rs.map((r) => r.right));
    if (x < esq - 40 || x > dir + 40) return esconderMais();
    const Z = 14; // band around the boundary where the + shows
    let achou = null;
    for (let i = 0; i <= bs.length; i++) {
      const a = rs[i - 1], b = rs[i];
      const linha = !a ? b.top - 6 : !b ? a.bottom + 6 : (a.bottom + b.top) / 2;
      const de = (a ? a.bottom : linha - 2 * Z) - Z, ate = (b ? b.top : linha + 2 * Z) + Z;
      if (y >= de && y <= ate && Math.abs(y - linha) <= Math.max(Z, (ate - de) / 2)) { achou = { linha, md: (a ? bs[i - 1] : bs[i]).dataset.dc, onde: a ? 'depois' : 'antes', nome: label(a ? bs[i - 1] : bs[i]).split(' · ')[0] }; break; }
    }
    if (!achou) return esconderMais();
    maisAlvo = achou;
    Object.assign(ML.style, { display: 'block', left: esq + 'px', width: (dir - esq) + 'px', top: achou.linha + 'px' });
    Object.assign(MAIS.style, { display: 'block', left: (esq + dir) / 2 + 'px', top: achou.linha + 'px' });
  }

  // ---- drag to the Library: the element goes with all its properties (computed styles inlined) ----
  const HERDA = ['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'word-spacing', 'text-align', 'text-transform', 'white-space', 'list-style-type'];
  const INICIAL = { 'background-color': 'rgba(0, 0, 0, 0)', 'background-image': 'none', 'box-shadow': 'none', 'text-shadow': 'none', opacity: '1', transform: 'none', filter: 'none', 'backdrop-filter': 'none', 'text-decoration-line': 'none', overflow: 'visible', 'max-width': 'none', 'object-fit': 'fill' };
  const LADOS = ['top', 'right', 'bottom', 'left'], CANTOS = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];
  function estilos(o, cs, pcs, raiz) {
    const st = [];
    for (const p of HERDA) { const v = cs.getPropertyValue(p); if (!pcs || pcs.getPropertyValue(p) !== v) st.push([p, v]); }
    for (const [p, ini] of Object.entries(INICIAL)) { const v = cs.getPropertyValue(p); if (v && v !== ini) st.push([p, v]); }
    if (cs.backgroundImage !== 'none') for (const p of ['background-size', 'background-position', 'background-repeat']) st.push([p, cs.getPropertyValue(p)]);
    for (const l of LADOS) {
      if (cs.getPropertyValue('border-' + l + '-style') !== 'none') for (const k of ['width', 'style', 'color']) st.push(['border-' + l + '-' + k, cs.getPropertyValue('border-' + l + '-' + k)]);
      const pd = cs.getPropertyValue('padding-' + l); if (pd !== '0px') st.push(['padding-' + l, pd]);
      // inner margins only (the outer one depends on where the item is dropped); side margins only in flex rows, otherwise they freeze centering
      const mg = cs.getPropertyValue('margin-' + l);
      if (!raiz && mg !== '0px' && (l === 'top' || l === 'bottom' || (pcs && /flex/.test(pcs.display)))) st.push(['margin-' + l, mg]);
    }
    for (const c of CANTOS) { const v = cs.getPropertyValue('border-' + c + '-radius'); if (v !== '0px') st.push(['border-' + c + '-radius', v]); }
    const d = cs.display;
    if (/flex|grid|inline-block|none/.test(d)) st.push(['display', d]);
    if (d.includes('flex')) for (const p of ['flex-direction', 'flex-wrap', 'align-items', 'justify-content']) st.push([p, cs.getPropertyValue(p)]);
    if (d.includes('grid')) { const t = cs.gridTemplateColumns.split(' ').filter(Boolean); st.push(['grid-template-columns', t.length > 1 && t.every((x) => x === t[0]) ? 'repeat(' + t.length + ', minmax(0, 1fr))' : cs.gridTemplateColumns]); st.push(['align-items', cs.alignItems]); }
    if (/flex|grid/.test(d) && cs.gap !== 'normal') st.push(['gap', cs.gap]);
    if (pcs && /flex/.test(pcs.display)) { if (cs.flexGrow !== '0') st.push(['flex-grow', cs.flexGrow]); if (cs.flexBasis !== 'auto') st.push(['flex-basis', cs.flexBasis]); }
    const tag = o.tagName.toLowerCase();
    if (/^(img|svg|video|picture|canvas)$/.test(tag)) { const r = o.getBoundingClientRect(); st.push(['width', Math.round(r.width) + 'px'], ['height', tag === 'svg' ? Math.round(r.height) + 'px' : 'auto'], ['max-width', '100%']); }
    if (tag === 'svg') st.push(['fill', cs.fill]);
    return st.map(([k, v]) => k + ': ' + v.split(location.origin).join('').replace(/"/g, "'")).join('; ');
  }
  function paraBiblioteca(el) {
    const c = el.cloneNode(true), orig = [el, ...el.querySelectorAll('*')], copia = [c, ...c.querySelectorAll('*')];
    orig.forEach((o, i) => {
      const k = copia[i];
      for (const a of ['data-dc', 'data-fc', 'contenteditable', 'draggable']) k.removeAttribute(a);
      k.classList.remove('__same', '__selmov', '__arrastando'); if (k.getAttribute('class') === '') k.removeAttribute('class');
      if (o.closest('svg') && o.tagName.toLowerCase() !== 'svg') return;
      if (/^(script|style|template)$/i.test(o.tagName)) { k.remove(); return; }
      const st = estilos(o, getComputedStyle(o), o === el ? null : getComputedStyle(o.parentElement), o === el);
      if (st) k.setAttribute('style', st); else k.removeAttribute('style');
    });
    return c.outerHTML.replace(/\n\s*\n/g, '\n');
  }
  const nomeDe = (el) => { const t = (el.innerText || el.getAttribute('alt') || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' '); return t ? t.slice(0, 40) + (t.length > 40 ? '…' : '') : label(el).split(' · ')[0]; };
  let arr = null;
  const etiqueta = S.querySelector('span');
  addEventListener('pointerdown', (e) => { if (selecting && e.button === 0 && e.target === etiqueta && selected) { e.preventDefault(); arr = { x: e.clientX, y: e.clientY, alvo: selected, id: e.pointerId, on: false }; } }, true);
  addEventListener('pointermove', (e) => {
    if (!arr || arr.fim) return;
    if (!arr.on) {
      if (Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < 8) return;
      const alvo = arr.alvo;
      arr.on = true; H.style.display = 'none';
      try { document.documentElement.setPointerCapture(arr.id); } catch {}
      const varios = sels.length > 1 ? sels.slice().sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)) : null;
      if (!varios) pick(alvo, true);
      let html = varios ? '<div>\n' + varios.map(paraBiblioteca).join('\n') + '\n</div>' : paraBiblioteca(alvo); if (html.length > 3e6) html = '';
      post({ type: 'arrasto', fase: 'inicio', x: e.clientX, y: e.clientY, item: html ? { html, nome: nomeDe(varios ? varios[0] : alvo) } : null });
      return;
    }
    post({ type: 'arrasto', fase: 'move', x: e.clientX, y: e.clientY });
  }, true);
  const fimArrasto = (e, cancelou) => { if (arr && arr.on) { post({ type: 'arrasto', fase: 'fim', x: e.clientX, y: e.clientY, cancelou }); arr.fim = true; setTimeout(() => { arr = null; }, 0); } else arr = null; };
  // ---- direct manipulation of the chosen element: size handles, drag to move, arrow keys to nudge ----
  // While dragging, the element changes at once (inline style); on release the panel saves the adjustment in
  // the chosen "Where" scope, and the inline style goes away when the new CSS arrives.
  let op = null, engolirClique = false, emLinha = null;
  const num = (v) => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
  const limparEmLinha = () => { if (emLinha) { for (const [el, ps] of emLinha) { for (const p of ps) el.style.removeProperty(p); el.classList.remove('__arrastando'); } emLinha = null; } };
  const emLinhaSet = (el, props) => { if (!emLinha) emLinha = new Map(); if (!emLinha.has(el)) emLinha.set(el, new Set()); const ps = emLinha.get(el); for (const [k, v] of Object.entries(props)) { ps.add(k); el.style.setProperty(k, v, 'important'); } };
  const ehBlocoTopo = (el) => el && el.matches && el.matches('[data-dc].dc-block') && !el.parentElement.closest('[data-dc]');
  const medida = (t) => { const b = S.querySelector('b'); b.textContent = t; S.classList.add('op'); };
  S.querySelectorAll('i[data-h]').forEach((h) => h.addEventListener('pointerdown', (e) => {
    if (!selected || e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    const r = selected.getBoundingClientRect(), cs = getComputedStyle(selected);
    const caixa = cs.boxSizing === 'border-box';
    op = { tipo: 'tamanho', h: h.dataset.h, x: e.clientX, y: e.clientY, w: r.width, a: r.height, razao: r.width / Math.max(1, r.height), r0: r, sy: scrollY, cand: candidatos(),
      img: /^(img|svg|video|picture|canvas)$/i.test(selected.tagName),
      // a centered element (auto margins) grows on both sides: the edge follows the mouse at double the rate
      dobro: Math.abs(num(cs.marginLeft) - num(cs.marginRight)) < 1 && num(cs.marginLeft) > 0 ? 2 : 1,
      extraW: caixa ? 0 : num(cs.paddingLeft) + num(cs.paddingRight) + num(cs.borderLeftWidth) + num(cs.borderRightWidth),
      extraA: caixa ? 0 : num(cs.paddingTop) + num(cs.paddingBottom) + num(cs.borderTopWidth) + num(cs.borderBottomWidth) };
    try { document.documentElement.setPointerCapture(e.pointerId); } catch {}
  }, true));
  addEventListener('pointerdown', (e) => {
    if (!selecting || e.button !== 0 || op || !selected || isUi(e.target) || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (selected === document.body || !sels.some((x) => x.contains(e.target))) return;
    op = { tipo: 'quase', x: e.clientX, y: e.clientY, id: e.pointerId };
  }, true);
  addEventListener('pointermove', (e) => {
    if (!op) return;
    const dx = e.clientX - op.x, dy = e.clientY - op.y;
    if (op.tipo === 'quase') {
      if (Math.hypot(dx, dy) < 5) return;
      try { document.documentElement.setPointerCapture(op.id); } catch {}
      H.style.display = 'none';
      if (sels.length === 1 && ehBlocoTopo(selected)) { op = { tipo: 'ordem', x: op.x, y: op.y }; selected.classList.add('__arrastando'); }
      else {
        const itens = sels.map((el) => { const cs = getComputedStyle(el), est = cs.position === 'static'; return { el, l: est ? 0 : num(cs.left), t: est ? 0 : num(cs.top), estatico: est }; });
        op = { tipo: 'mover', x: op.x, y: op.y, itens, r0: uniao(sels), sy: scrollY, cand: candidatos() };
      }
    }
    if (op.tipo === 'tamanho') {
      const p = {};
      let w = Math.max(8, Math.round(op.w + dx * op.dobro)), a = Math.max(4, Math.round(op.a + dy));
      // the moving edge snaps to the other elements' guides
      const rol = scrollY - op.sy, L = op.r0.left, T = op.r0.top - rol, cx = (op.r0.left + op.r0.right) / 2;
      const direita = () => op.dobro === 2 ? cx + w / 2 : L + w;
      if (!e.altKey) {
        const g = encaixe(op.cand, op.h !== 's' ? [direita()] : null, op.h !== 'e' && !(op.img && op.h === 'se') ? [T + a] : null, IMA);
        if (g.dx) w = Math.round(op.dobro === 2 ? 2 * (direita() + g.dx - cx) : w + g.dx);
        if (g.dy) a = Math.round(a + g.dy);
      }
      if (op.img && op.h === 'se') a = Math.round(w / op.razao);
      if (op.h !== 's') { p.width = (w - op.extraW) + 'px'; p['max-width'] = (w - op.extraW) + 'px'; }
      if (op.h !== 'e') { if (op.img) p.height = op.h === 'se' ? 'auto' : (a - op.extraA) + 'px'; else p['min-height'] = (a - op.extraA) + 'px'; }
      if (op.img && op.h === 'se') p.height = 'auto';
      op.props = p; sels.forEach((x) => emLinhaSet(x, p));
      medida((op.h !== 's' ? w : Math.round(op.w)) + ' × ' + (op.h !== 'e' ? a : Math.round(op.a)));
      refresh();
      const fw = op.h !== 's' ? w : op.w, fa = op.h !== 'e' ? a : op.a, fl = op.dobro === 2 ? cx - fw / 2 : L;
      desenharGuias(op.cand, { left: fl, top: T, right: fl + fw, bottom: T + fa });
    } else if (op.tipo === 'mover') {
      const rol = scrollY - op.sy;
      let ddx = Math.round(dx), ddy = Math.round(dy + rol);
      const r = (ex, ey) => ({ left: op.r0.left + ex, right: op.r0.right + ex, top: op.r0.top - rol + ey, bottom: op.r0.bottom - rol + ey });
      if (!e.altKey) {
        const q = r(ddx, ddy), g = encaixe(op.cand, [q.left, (q.left + q.right) / 2, q.right], [q.top, (q.top + q.bottom) / 2, q.bottom], IMA);
        ddx += Math.round(g.dx); ddy += Math.round(g.dy);
      }
      for (const it of op.itens) {
        const p = { left: Math.round(it.l + ddx) + 'px', top: Math.round(it.t + ddy) + 'px' };
        if (it.estatico) p.position = 'relative';
        emLinhaSet(it.el, p);
      }
      op.dx = ddx; op.dy = ddy;
      medida('↔ ' + op.dx + '  ↕ ' + op.dy);
      refresh();
      desenharGuias(op.cand, r(ddx, ddy));
    } else if (op.tipo === 'ordem') {
      // near the top/bottom edge the page scrolls by itself, so a block can travel far
      op.my = e.clientY; op.mx = e.clientX;
      if (!op.rolar) { const passo = () => { if (!op || op.tipo !== 'ordem') return; const m = 70, y = op.my, v = y < m ? -(m - y) / 3 : y > innerHeight - m ? (y - innerHeight + m) / 3 : 0; if (v) scrollBy({ top: v, behavior: 'instant' }); op.rolar = requestAnimationFrame(passo); }; op.rolar = requestAnimationFrame(passo); }
      // a line where the block will go (before or after the block under the mouse)
      const b = blocoNoPonto(e.clientX, e.clientY);
      op.alvo = null;
      if (b && b !== selected && b.dataset.dc && b.dataset.dc.split(':')[0] === selected.dataset.dc.split(':')[0]) {
        const r = b.getBoundingClientRect(), antes = e.clientY < r.top + r.height / 2;
        op.alvo = b.dataset.dc; op.onde = antes ? 'before' : 'after';
        H.classList.add('linha'); Object.assign(H.style, { display: 'block', left: r.left + 'px', width: r.width + 'px', top: (antes ? r.top - 2 : r.bottom - 1) + 'px', height: '3px' });
      } else { H.classList.remove('linha'); H.style.display = 'none'; }
    }
  }, true);
  const fimOp = (cancelou) => {
    if (!op) return;
    const o = op; op = null; S.classList.remove('op');
    if (o.tipo === 'quase') return; // it was just a click
    engolirClique = true; setTimeout(() => { engolirClique = false; }, 0);
    H.classList.remove('linha'); H.style.display = 'none'; apagarGuias();
    if (cancelou) { limparEmLinha(); refresh(); return; }
    if (o.tipo === 'tamanho' && o.props) post({ type: 'props', props: o.props, rotulo: 'Tamanho' });
    else if (o.tipo === 'mover' && (o.dx || o.dy)) post({ type: 'deslocar', dx: o.dx, dy: o.dy });
    else if (o.tipo === 'ordem') { selected.classList.remove('__arrastando'); if (o.alvo) post({ type: 'ordenar', md: selected.dataset.dc, alvo: o.alvo, onde: o.onde }); }
    else limparEmLinha();
  };
  addEventListener('pointerup', () => fimOp(false), true);
  addEventListener('pointercancel', () => fimOp(true), true);
  addEventListener('keydown', (e) => {
    if (!selecting || !selected || selected === document.body) return;
    if (/^(input|textarea|select)$/i.test((document.activeElement || {}).tagName || '')) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const k = e.shiftKey ? 10 : 1;
    post({ type: 'deslocar', dx: d[0] * k, dy: d[1] * k });
  });
  addEventListener('pointerup', (e) => fimArrasto(e, false), true);
  addEventListener('pointercancel', (e) => fimArrasto(e, true), true);
  // dropping a Library item on the page: shows where it goes (after the block under the mouse)
  const blocoNoPonto = (x, y) => { const t = document.elementFromPoint(x, y); if (!t) return null; let b = t.closest('[data-dc]'); while (b && b.parentElement && b.parentElement.closest('[data-dc]')) b = b.parentElement.closest('[data-dc]'); return b; };
  let hovAlvo = null, hovPend = false;
  addEventListener('mousemove', (e) => {
    if (op && op.tipo !== 'quase') return;
    if (e.target !== MAIS) { if (selecting && !(op && op.tipo !== 'quase') && !arr) verMais(e.clientX, e.clientY); else esconderMais(); }
    hovAlvo = !selecting || isUi(e.target) ? null : (e.target.closest('svg') || e.target);
    if (hovPend) return; hovPend = true;
    requestAnimationFrame(() => { hovPend = false; if (hovAlvo) box(hovAlvo, H); else H.style.display = 'none'; });
  }, true);
  addEventListener('mouseleave', () => { H.style.display = 'none'; esconderMais(); });
  const segueLink = (e) => (e.ctrlKey || e.metaKey) && e.target.closest && e.target.closest('a[href]');
  for (const ev of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'submit', 'dblclick']) addEventListener(ev, (e) => { if (selecting && !segueLink(e) && !isUi(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
  addEventListener('click', (e) => {
    if (e.target === MAIS && maisAlvo) { e.preventDefault(); e.stopPropagation(); post({ type: 'mais', md: maisAlvo.md, onde: maisAlvo.onde, nome: maisAlvo.nome }); esconderMais(); return; }
    if ((arr && arr.fim) || engolirClique || isUi(e.target)) { e.preventDefault(); e.stopPropagation(); return; }
    if (!selecting) return;
    const lk = segueLink(e);
    if (lk) { e.preventDefault(); e.stopPropagation(); if (lk.origin === location.origin) location.href = lk.href; return; } // Ctrl+click: opens the page in the preview
    e.preventDefault(); e.stopPropagation();
    pick(e.target, false, e.shiftKey);
  }, true);
  // right click: selects the element and asks the panel for the command menu
  addEventListener('contextmenu', (e) => {
    if (isUi(e.target) || e.shiftKey) return; // Shift + right click: the browser's own menu
    e.preventDefault(); e.stopPropagation();
    if (!(sels.length > 1 && sels.some((x) => x.contains(e.target)))) pick(e.target); // inside the group: keeps the group
    post({ type: 'menu', x: e.clientX, y: e.clientY });
  }, true);
  // double click: goes inside the group and picks the piece under the mouse
  addEventListener('dblclick', (e) => {
    if (!selecting || isUi(e.target) || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const g = gruposDe(e.target).find((x) => !dentro.has(x.id)); if (g) { dentro.add(g.id); pick(e.target); }
  }, true);
  // keyboard shortcuts pressed in the preview go to the panel (copy, paste, duplicate, delete, undo…)
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (/^(input|textarea|select)$/i.test((document.activeElement || {}).tagName || '')) return;
    if ((mod && /^[cxvdzysg]$/.test(k)) || k === 'delete' || (!mod && !e.altKey && /^[vn]$/.test(k)) || (!mod && e.altKey && /^[adhwsv]$/.test(k))) {
      e.preventDefault();
      post({ type: 'key', key: e.key, ctrl: mod, shift: e.shiftKey, alt: e.altKey });
    }
  });
  addEventListener('click', () => post({ type: 'menu-close' }), true);
  // Esc: climbs to the enclosing element
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && selected && dentro.size) { dentro.delete([...dentro].pop()); pick(selected); } else if (e.key === 'Escape' && sels.length > 1) { const um = unidades().length === 1; pick(um ? comum(sels) : selected, false, false, um); } else if (e.key === 'Escape' && selected && selected.parentElement && selected.parentElement !== document.documentElement) pick(selected.parentElement); else if (e.key === 'Escape') post({ type: 'key', key: 'Escape' }); });
  let refPend = false;
  const grupoEl = [];
  const refresh = () => { if (refPend) return; refPend = true; requestAnimationFrame(() => {
    refPend = false;
    if (sels.length > 1) { const u = uniao(sels); Object.assign(S.style, { display: 'block', left: u.left + 'px', top: u.top + 'px', width: u.width + 'px', height: u.height + 'px', outlineStyle: 'dashed' }); }
    else { S.style.outlineStyle = ''; box(selected, S); }
    let i = 0;
    if (sels.length > 1) for (const x of sels) { let d = grupoEl[i++]; if (!d) { d = document.createElement('div'); d.className = '__g'; ui.appendChild(d); grupoEl.push(d); } box(x, d); }
    for (; i < grupoEl.length; i++) grupoEl[i].style.display = 'none';
    // arrow keys: guides for a moment after a nudge
    if (!op && Date.now() < guiasAte && selected) { desenharGuias(candidatos(), uniao(sels)); clearTimeout(guiasT); guiasT = setTimeout(apagarGuias, guiasAte - Date.now() + 50); }
  }); };
  // while scrolling the hover outline would lag behind: hide it until the mouse moves
  addEventListener('scroll', () => { H.style.display = 'none'; hovAlvo = null; esconderMais(); refresh(); clearTimeout(depoisCss); depoisCss = setTimeout(refresh, 160); }, { capture: true, passive: true }); addEventListener('resize', refresh);

  const markSame = (sel) => {
    document.querySelectorAll('.__same').forEach((x) => x.classList.remove('__same'));
    selSel = sel || '';
    if (sel) try { document.querySelectorAll(sel).forEach((x) => !sels.includes(x) && x.classList.add('__same')); } catch {}
  };

  addEventListener('message', (e) => {
    if (e.origin !== PANEL) return;
    const m = e.data || {};
    if (m.type === 'css') { live.textContent = m.css; limparEmLinha(); requestAnimationFrame(refresh); clearTimeout(depoisCss); depoisCss = setTimeout(refresh, 160); }
    if (m.type === 'mode') { selecting = m.selecting; H.style.display = 'none'; if (!selecting) sels.forEach((x) => x.classList.remove('__selmov')); else sels.forEach((x) => x !== document.body && x.classList.add('__selmov')); }
    if (m.type === 'scope') markSame(m.sel);
    if (m.type === 'grupos') {
      grupos = m.lista; for (const id of dentro) if (!grupos.some((g) => g.id === id)) dentro.delete(id);
      const ig = infoGrupo(); if (selected) S.querySelector('span').textContent = ig.label;
      post({ type: 'grupoAgora', ...ig, vivos: vivos().map((g) => g.id) });
    }
    if (m.type === 'escolhe') { const els = m.sels.map((x) => document.querySelector(x)).filter(Boolean); if (els.length) { els[0].scrollIntoView({ block: 'center', behavior: 'instant' }); setTimeout(() => pick(els[0], false, false, true, els, m.agrupar), 30); } }
    if (m.type === 'espaco') post({ type: 'espaco', sel: m.sel, r: medirEspaco(m.sel) });
    if (m.type === 'select') { try { const el = document.querySelector(m.sel); if (el) { el.scrollIntoView({ block: 'center', behavior: m.instant ? 'instant' : 'smooth' }); setTimeout(() => pick(el), m.instant ? 30 : 350); } } catch {} }
    if (m.type === 'up' && selected) { let a = selected; for (let i = 0; i < m.n && a.parentElement && a.parentElement !== document.documentElement; i++) a = a.parentElement; if (a !== selected) pick(a, false, false, true); }
    if (m.type === 'parent' && selected && selected.parentElement && selected.parentElement !== document.documentElement) pick(selected.parentElement, false, false, true);
    if (m.type === 'alvo') { const b = m.x == null ? null : blocoNoPonto(m.x, m.y); if (b) { box(b, H); H.style.outline = '2px solid #ff66d1'; } else { H.style.display = 'none'; H.style.outline = ''; } }
    if (m.type === 'solta') { H.style.display = 'none'; H.style.outline = ''; const b = blocoNoPonto(m.x, m.y); post({ type: 'solta', id: m.id, bloco: b ? blocoInfo(b) : null }); }
    if (m.type === 'lang') lang = m.lang === 'pt' ? 'pt' : 'en';
    if (m.type === 'deselect') { sels.forEach((x) => x.classList.remove('__selmov')); sels = []; selected = null; S.style.display = 'none'; refresh(); markSame(''); }
    if (m.type === 'guias') guiasAte = Date.now() + 900;
    if (m.type === 'alinhar') alinhar(m.modo);
    if (m.type === 'reloadCss') document.querySelectorAll('link[href^="/dreamcraft/components.css"]').forEach((l) => { l.href = '/dreamcraft/components.css?t=' + Date.now(); });
    if (m.type === 'reloadImages') document.querySelectorAll('img[src*="/dreamcraft/art/"]').forEach((i) => { i.src = i.src.replace(/\?.*$/, '') + '?t=' + Date.now(); });
  });

  // site colors: the :root custom properties, with their current values
  const vars = {};
  for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; } for (const r of rules) if (r.selectorText === ':root') for (const p of r.style) if (p.startsWith('--')) vars[p] = r.style.getPropertyValue(p).trim(); }
  post({ type: 'ready', path: location.pathname + location.search, title: document.title, page, vars, lang: document.documentElement.lang, texto: textoDaPagina(), css: [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href) });
})();
