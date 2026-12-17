// Injected into every page of the DreamCraft preview (editor port + 1). Talks to the editor panel by
// postMessage: outlines what is under the mouse, tells the panel which element was clicked, applies
// the panel's CSS live, resizes and moves the chosen element, and lets elements be dragged into the Library.
(() => {
  const PANEL = 'http://127.0.0.1:' + (Number(location.port) - 1);
  const post = (m) => parent.postMessage(m, PANEL);
  let selecting = true, selected = null, selSel = '';

  // the saved CSS (/dreamcraft/visual.css) is replaced by the panel's live CSS
  document.querySelectorAll('link[href^="/dreamcraft/visual.css"]').forEach((l) => l.remove());
  const live = document.createElement('style'); live.id = '__vis-live'; document.head.appendChild(live);

  // the editor's language: its cookie (same host as the preview) until the panel sends { type: 'lang' }
  let lang = /(?:^|;\s*)dc-lang=pt/.test(document.cookie) ? 'pt' : 'en';
  const T = (en, pt) => lang === 'pt' ? pt : en;
  const ui = document.createElement('div');
  ui.innerHTML = '<div id="__h"></div><div id="__s"><span title="' + T('Drag from here to keep it in the Library', 'Arraste daqui para guardar na biblioteca') + '"></span><i data-h="e" title="' + T('Drag to change the width', 'Arraste para mudar a largura') + '"></i><i data-h="s" title="' + T('Drag to change the height', 'Arraste para mudar a altura') + '"></i><i data-h="se" title="' + T('Drag to change width and height', 'Arraste para mudar largura e altura') + '"></i><b></b></div><div id="__m"></div>';
  ui.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647';
  const st = document.createElement('style');
  st.textContent = '#__h,#__s,#__m{position:fixed;pointer-events:none;box-sizing:border-box;display:none}' +
    '#__h{outline:1px dashed #e6a9b6;background:rgba(210,125,142,.06)}#__s{outline:2px solid #d27d8e}' +
    '#__s span{position:absolute;left:-2px;bottom:100%;background:#d27d8e;color:#fff;font:600 11px/1.6 system-ui,sans-serif;padding:0 6px;border-radius:4px 4px 0 0;white-space:nowrap}' +
    '.__same{outline:1px solid rgba(210,125,142,.55)!important;outline-offset:1px}' +
    '#__s span{pointer-events:auto;cursor:grab}' +
    '#__s i{position:absolute;pointer-events:auto;width:12px;height:12px;background:#fff;border:2px solid #d27d8e;border-radius:2px;box-sizing:border-box}' +
    '#__s i[data-h=e]{right:-7px;top:50%;margin-top:-6px;cursor:ew-resize}#__s i[data-h=s]{bottom:-7px;left:50%;margin-left:-6px;cursor:ns-resize}#__s i[data-h=se]{right:-7px;bottom:-7px;cursor:nwse-resize}' +
    '#__s b{position:absolute;right:-2px;top:100%;margin-top:8px;background:#111;color:#fff;font:600 11px/1.6 system-ui,sans-serif;padding:0 6px;border-radius:4px;white-space:nowrap;display:none}' +
    '#__s.op b{display:block}' +
    '.__selmov{cursor:move!important}.__arrastando{opacity:.45!important}' +
    '#__h.linha{outline:0!important;background:#e6a9b6!important;height:3px!important}';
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
      parts.unshift(el.tagName.toLowerCase() + ':nth-child(' + ([...p.children].indexOf(el) + 1) + ')');
      el = p;
    }
    const base = el && el.id ? '#' + CSS.escape(el.id) : 'body';
    return parts.length ? base + ' > ' + parts.join(' > ') : base; // element has its own id: just "#id"
  }
  const page = document.documentElement.dataset.page || location.pathname;
  const pageSel = (s) => s.split(',').map((x) => 'html[data-page="' + page + '"] ' + x.trim()).join(', ');
  const count = (s) => { try { return document.querySelectorAll(s).length; } catch { return 0; } };

  const PROPS = ['min-height', 'left', 'top', 'position', 'color', 'background-color', 'background-image', 'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'line-height', 'text-align', 'text-transform', 'text-decoration-line',
    'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-bottom', 'border-top-width', 'border-top-style', 'border-top-color', 'border-top-left-radius', 'box-shadow', 'opacity', 'max-width', 'width', 'height', 'display', 'gap'];

  function pick(el, arrasto) {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') el = el.closest('svg');
    if (selected && selected !== el) selected.classList.remove('__selmov');
    selected = el;
    if (el !== document.body && el !== document.documentElement) el.classList.add('__selmov');
    const cs = getComputedStyle(el), computed = {};
    for (const p of PROPS) computed[p] = cs.getPropertyValue(p);
    const site = siteSel(el), one = oneSel(el);
    const r = el.getBoundingClientRect();
    S.querySelector('span').textContent = label(el);
    box(el, S);
    // path up to the page: picks an enclosing element in one click
    const trilha = []; for (let a = el.parentElement; a && a !== document.documentElement && trilha.length < 6; a = a.parentElement) trilha.push(label(a).split(' · ')[0]);
    post({ type: 'pick', trilha, arrasto: !!arrasto, label: label(el), tag: el.tagName.toLowerCase(), size: [Math.round(r.width), Math.round(r.height)], computed, bloco: blocoInfo(el),
      options: [{ scope: 'site', sel: site, n: count(site) }, { scope: 'page', sel: pageSel(site), n: count(pageSel(site)) }, { scope: 'one', sel: pageSel(one), n: 1 }] });
  }

  // blocks of the page source: data-dc="<file>:<line>:<line>", only in the preview (positions.mjs or adapters/)
  const mdSib = (top, dir) => { let s = top[dir]; while (s && !s.dataset.dc) s = s[dir]; return s && s.dataset.dc.split(':')[0] === top.dataset.dc.split(':')[0] ? s.dataset.dc : null; };
  function blocoInfo(el) {
    const top = el.closest('[data-dc]');
    if (!top) return null;
    return { md: top.dataset.dc, label: label(top), inserido: top.classList.contains('dc-block'), fc: top.dataset.fc || '', antes: mdSib(top, 'previousElementSibling'), depois: mdSib(top, 'nextElementSibling') };
  }
  function textoDaPagina() {
    const all = [...document.querySelectorAll('[data-dc]')].filter((x) => !x.parentElement.closest('[data-dc]'));
    if (!all.length) return null;
    const file = all[0].dataset.dc.split(':')[0], mine = all.filter((x) => x.dataset.dc.startsWith(file + ':'));
    return { primeiro: mine[0].dataset.dc, ultimo: mine[mine.length - 1].dataset.dc, arquivo: file };
  }
  // returns to the same scroll position when the preview reloads
  try { const k = '__scroll' + location.pathname, y = sessionStorage.getItem(k); if (y) { sessionStorage.removeItem(k); scrollTo(0, +y); } } catch {}
  addEventListener('pagehide', () => { try { sessionStorage.setItem('__scroll' + location.pathname, String(scrollY)); } catch {} });

  const isUi = (t) => ui.contains(t);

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
      pick(alvo, true);
      let html = paraBiblioteca(alvo); if (html.length > 3e6) html = '';
      post({ type: 'arrasto', fase: 'inicio', x: e.clientX, y: e.clientY, item: html ? { html, nome: nomeDe(alvo) } : null });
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
  const limparEmLinha = () => { if (emLinha) { for (const p of emLinha.props) emLinha.el.style.removeProperty(p); emLinha.el.classList.remove('__arrastando'); emLinha = null; } };
  const emLinhaSet = (el, props) => { if (!emLinha || emLinha.el !== el) { limparEmLinha(); emLinha = { el, props: new Set() }; } for (const [k, v] of Object.entries(props)) { emLinha.props.add(k); el.style.setProperty(k, v, 'important'); } };
  const ehBlocoTopo = (el) => el && el.matches && el.matches('[data-dc].dc-block') && !el.parentElement.closest('[data-dc]');
  const medida = (t) => { const b = S.querySelector('b'); b.textContent = t; S.classList.add('op'); };
  S.querySelectorAll('i[data-h]').forEach((h) => h.addEventListener('pointerdown', (e) => {
    if (!selected || e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    const r = selected.getBoundingClientRect(), cs = getComputedStyle(selected);
    const caixa = cs.boxSizing === 'border-box';
    op = { tipo: 'tamanho', h: h.dataset.h, x: e.clientX, y: e.clientY, w: r.width, a: r.height, razao: r.width / Math.max(1, r.height),
      img: /^(img|svg|video|picture|canvas)$/i.test(selected.tagName),
      // a centered element (auto margins) grows on both sides: the edge follows the mouse at double the rate
      dobro: Math.abs(num(cs.marginLeft) - num(cs.marginRight)) < 1 && num(cs.marginLeft) > 0 ? 2 : 1,
      extraW: caixa ? 0 : num(cs.paddingLeft) + num(cs.paddingRight) + num(cs.borderLeftWidth) + num(cs.borderRightWidth),
      extraA: caixa ? 0 : num(cs.paddingTop) + num(cs.paddingBottom) + num(cs.borderTopWidth) + num(cs.borderBottomWidth) };
    try { document.documentElement.setPointerCapture(e.pointerId); } catch {}
  }, true));
  addEventListener('pointerdown', (e) => {
    if (!selecting || e.button !== 0 || op || !selected || isUi(e.target) || e.ctrlKey || e.metaKey) return;
    if (selected === document.body || !selected.contains(e.target)) return;
    op = { tipo: 'quase', x: e.clientX, y: e.clientY, id: e.pointerId };
  }, true);
  addEventListener('pointermove', (e) => {
    if (!op) return;
    const dx = e.clientX - op.x, dy = e.clientY - op.y;
    if (op.tipo === 'quase') {
      if (Math.hypot(dx, dy) < 5) return;
      try { document.documentElement.setPointerCapture(op.id); } catch {}
      H.style.display = 'none';
      if (ehBlocoTopo(selected)) { op = { tipo: 'ordem', x: op.x, y: op.y }; selected.classList.add('__arrastando'); }
      else { const cs = getComputedStyle(selected); op = { tipo: 'mover', x: op.x, y: op.y, l: cs.position === 'static' ? 0 : num(cs.left), t: cs.position === 'static' ? 0 : num(cs.top), estatico: cs.position === 'static' }; }
    }
    if (op.tipo === 'tamanho') {
      const p = {};
      let w = Math.max(8, Math.round(op.w + dx * op.dobro)), a = Math.max(4, Math.round(op.a + dy));
      if (op.img && op.h === 'se') a = Math.round(w / op.razao);
      if (op.h !== 's') { p.width = (w - op.extraW) + 'px'; p['max-width'] = (w - op.extraW) + 'px'; }
      if (op.h !== 'e') { if (op.img) p.height = op.h === 'se' ? 'auto' : (a - op.extraA) + 'px'; else p['min-height'] = (a - op.extraA) + 'px'; }
      if (op.img && op.h === 'se') p.height = 'auto';
      op.props = p; emLinhaSet(selected, p);
      medida((op.h !== 's' ? w : Math.round(op.w)) + ' × ' + (op.h !== 'e' ? a : Math.round(op.a)));
      refresh();
    } else if (op.tipo === 'mover') {
      const p = { left: Math.round(op.l + dx) + 'px', top: Math.round(op.t + dy) + 'px' };
      if (op.estatico) p.position = 'relative';
      op.dx = Math.round(dx); op.dy = Math.round(dy); emLinhaSet(selected, p);
      medida('↔ ' + op.dx + '  ↕ ' + op.dy);
      refresh();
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
    H.classList.remove('linha'); H.style.display = 'none';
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
    hovAlvo = !selecting || isUi(e.target) ? null : (e.target.closest('svg') || e.target);
    if (hovPend) return; hovPend = true;
    requestAnimationFrame(() => { hovPend = false; if (hovAlvo) box(hovAlvo, H); else H.style.display = 'none'; });
  }, true);
  addEventListener('mouseleave', () => { H.style.display = 'none'; });
  const segueLink = (e) => (e.ctrlKey || e.metaKey) && e.target.closest && e.target.closest('a[href]');
  for (const ev of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'submit', 'dblclick']) addEventListener(ev, (e) => { if (selecting && !segueLink(e) && !isUi(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
  addEventListener('click', (e) => {
    if ((arr && arr.fim) || engolirClique || isUi(e.target)) { e.preventDefault(); e.stopPropagation(); return; }
    if (!selecting) return;
    const lk = segueLink(e);
    if (lk) { e.preventDefault(); e.stopPropagation(); if (lk.origin === location.origin) location.href = lk.href; return; } // Ctrl+click: opens the page in the preview
    e.preventDefault(); e.stopPropagation();
    pick(e.target);
  }, true);
  // right click: selects the element and asks the panel for the command menu
  addEventListener('contextmenu', (e) => {
    if (isUi(e.target) || e.shiftKey) return; // Shift + right click: the browser's own menu
    e.preventDefault(); e.stopPropagation();
    pick(e.target);
    post({ type: 'menu', x: e.clientX, y: e.clientY });
  }, true);
  // keyboard shortcuts pressed in the preview go to the panel (copy, paste, duplicate, delete, undo…)
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (/^(input|textarea|select)$/i.test((document.activeElement || {}).tagName || '')) return;
    if ((mod && /^[cxvdzys]$/.test(k)) || k === 'delete' || (!mod && !e.altKey && /^[vn]$/.test(k))) {
      e.preventDefault();
      post({ type: 'key', key: e.key, ctrl: mod, shift: e.shiftKey, alt: e.altKey });
    }
  });
  addEventListener('click', () => post({ type: 'menu-close' }), true);
  // Esc: climbs to the enclosing element
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && selected && selected.parentElement && selected.parentElement !== document.documentElement) pick(selected.parentElement); else if (e.key === 'Escape') post({ type: 'key', key: 'Escape' }); });
  let refPend = false;
  const refresh = () => { if (refPend) return; refPend = true; requestAnimationFrame(() => { refPend = false; box(selected, S); }); };
  // while scrolling the hover outline would lag behind: hide it until the mouse moves
  addEventListener('scroll', () => { H.style.display = 'none'; hovAlvo = null; refresh(); }, { capture: true, passive: true }); addEventListener('resize', refresh);

  const markSame = (sel) => {
    document.querySelectorAll('.__same').forEach((x) => x.classList.remove('__same'));
    selSel = sel || '';
    if (sel) try { document.querySelectorAll(sel).forEach((x) => x !== selected && x.classList.add('__same')); } catch {}
  };

  addEventListener('message', (e) => {
    if (e.origin !== PANEL) return;
    const m = e.data || {};
    if (m.type === 'css') { live.textContent = m.css; limparEmLinha(); requestAnimationFrame(refresh); }
    if (m.type === 'mode') { selecting = m.selecting; H.style.display = 'none'; if (!selecting && selected) selected.classList.remove('__selmov'); else if (selected && selected !== document.body) selected.classList.add('__selmov'); }
    if (m.type === 'scope') markSame(m.sel);
    if (m.type === 'select') { try { const el = document.querySelector(m.sel); if (el) { el.scrollIntoView({ block: 'center', behavior: m.instant ? 'instant' : 'smooth' }); setTimeout(() => pick(el), m.instant ? 30 : 350); } } catch {} }
    if (m.type === 'up' && selected) { let a = selected; for (let i = 0; i < m.n && a.parentElement && a.parentElement !== document.documentElement; i++) a = a.parentElement; if (a !== selected) pick(a); }
    if (m.type === 'parent' && selected && selected.parentElement && selected.parentElement !== document.documentElement) pick(selected.parentElement);
    if (m.type === 'alvo') { const b = m.x == null ? null : blocoNoPonto(m.x, m.y); if (b) { box(b, H); H.style.outline = '2px solid #e6a9b6'; } else { H.style.display = 'none'; H.style.outline = ''; } }
    if (m.type === 'solta') { H.style.display = 'none'; H.style.outline = ''; const b = blocoNoPonto(m.x, m.y); post({ type: 'solta', id: m.id, bloco: b ? blocoInfo(b) : null }); }
    if (m.type === 'lang') lang = m.lang === 'pt' ? 'pt' : 'en';
    if (m.type === 'deselect') { if (selected) selected.classList.remove('__selmov'); selected = null; S.style.display = 'none'; markSame(''); }
    if (m.type === 'reloadCss') document.querySelectorAll('link[href^="/dreamcraft/components.css"]').forEach((l) => { l.href = '/dreamcraft/components.css?t=' + Date.now(); });
    if (m.type === 'reloadImages') document.querySelectorAll('img[src*="/dreamcraft/art/"]').forEach((i) => { i.src = i.src.replace(/\?.*$/, '') + '?t=' + Date.now(); });
  });

  // site colors: the :root custom properties, with their current values
  const vars = {};
  for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; } for (const r of rules) if (r.selectorText === ':root') for (const p of r.style) if (p.startsWith('--')) vars[p] = r.style.getPropertyValue(p).trim(); }
  post({ type: 'ready', path: location.pathname + location.search, title: document.title, page, vars, lang: document.documentElement.lang, texto: textoDaPagina(), css: [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href) });
})();
