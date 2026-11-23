/* ==========================================================================
   ARMOR GT · Configurador v2
   Todo lo editable (textos, colores, referencias, combinaciones, enlaces)
   está en CONFIG. Las imágenes siguen el patrón:
   assets/render/<tapizado>--<estructura>.webp
   ========================================================================== */
(() => {
  'use strict';

  const CONFIG = {
    product: {
      name: 'Remo guiado',
      short: 'Remo guiado',
      code: 'AGT-RG',
      slug: 'remo-guiado',
    },
    renderPath: 'assets/render/',
    renderSize: [1350, 1800],
    contactUrl: 'https://armorgt.es/contacto',
    defaults: { tapizado: 'verde', estructura: 'arena' },

    upholstery: [
      { id: 'negro',         name: 'Negro',         ref: 'T01', hex: '#2b2b2d' },
      { id: 'gris',          name: 'Gris',          ref: 'T02', hex: '#8d8d90' },
      { id: 'blanco',        name: 'Blanco',        ref: 'T03', hex: '#e9e6e0', light: true },
      { id: 'marron-claro',  name: 'Marrón claro',  ref: 'T04', hex: '#a8714a' },
      { id: 'marron-oscuro', name: 'Marrón oscuro', ref: 'T05', hex: '#5b4237' },
      { id: 'burdeos',       name: 'Burdeos',       ref: 'T06', hex: '#74303a' },
      { id: 'rojo',          name: 'Rojo',          ref: 'T07', hex: '#c9372f' },
      { id: 'amarillo',      name: 'Amarillo',      ref: 'T08', hex: '#dcb63c', light: true },
      { id: 'azul',          name: 'Azul',          ref: 'T09', hex: '#33467a' },
      { id: 'verde',         name: 'Verde',         ref: 'T10', hex: '#76845f' },
    ],
    frame: [
      { id: 'negro',  name: 'Negro',  adj: 'negra',  ref: 'E01', hex: '#1f1f20' },
      { id: 'blanco', name: 'Blanco', adj: 'blanca', ref: 'E02', hex: '#e8e6e1' },
      { id: 'arena',  name: 'Arena',  adj: 'arena',  ref: 'E03', hex: '#c2b39a' },
    ],
    presets: [
      { name: 'Stealth',  tapizado: 'negro',         estructura: 'negro'  },
      { name: 'Militar',  tapizado: 'verde',         estructura: 'arena'  },
      { name: 'Heritage', tapizado: 'marron-oscuro', estructura: 'arena'  },
      { name: 'Club',     tapizado: 'burdeos',       estructura: 'negro'  },
      { name: 'Nordic',   tapizado: 'gris',          estructura: 'blanco' },
      { name: 'Racing',   tapizado: 'rojo',          estructura: 'blanco' },
    ],
    // Puntos de la imagen (0–1) desde donde nace la transición de cada pieza
    hotspots: { tapizado: [0.563, 0.417], estructura: [0.704, 0.289] },
    imageFocusY: 0.56, // debe coincidir con --img-y del CSS
    imageScale: 1,     // tamaño del render dentro del recuadro (1 = ocupa todo, sin marco)

    // Origen de la web que incrusta el configurador. Los mensajes solo se envían a este origen.
    // En producción: 'https://armorgt.es'. '*' solo para pruebas en local.
    parentOrigin: '*',
  };

  /* ---------- utilidades ---------- */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const findUp = id => CONFIG.upholstery.find(o => o.id === id);
  const findFr = id => CONFIG.frame.find(o => o.id === id);
  const urlFor = (u, f) => `${CONFIG.renderPath}${u}--${f}.webp`;
  // La referencia usa la máquina que se está pidiendo (TARGET), no la de ejemplo
  const codeFor = s => `${TARGET.code}-${findUp(s.up).ref}-${findFr(s.fr).ref}`;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } },
  };

  const cache = new Map();
  function load(url) {
    if (!cache.has(url)) {
      cache.set(url, new Promise((res, rej) => {
        const img = new Image();
        img.decoding = 'async';
        // decode() puede quedarse esperando con la pestaña en segundo plano: nunca bloquea más de 300 ms
        img.onload = () => Promise.race([
          img.decode ? img.decode().catch(() => {}) : Promise.resolve(),
          new Promise(r => setTimeout(r, 300)),
        ]).then(() => res(img));
        img.onerror = () => { cache.delete(url); rej(new Error('No se pudo cargar ' + url)); };
        img.src = url;
      }));
    }
    return cache.get(url);
  }

  /* ---------- elementos ---------- */
  const root = document.body;
  const stage = $('.stage');
  const frame = $('.stage__frame');
  const zoomEl = $('.stage__zoom');
  let [imgA, imgB] = $$('.stage__img');
  const bgImg = $('.stage__bg');
  frame.style.setProperty('--fit', CONFIG.imageScale);
  const fx = $('.stage__fx');
  const shine = $('.stage__shine');
  const toastEl = $('.toast');

  /* ---------- estado ---------- */
  const params = new URLSearchParams(location.search);
  const state = {
    up: findUp(params.get('tapizado')) ? params.get('tapizado') : CONFIG.defaults.tapizado,
    fr: findFr(params.get('estructura')) ? params.get('estructura') : CONFIG.defaults.estructura,
  };
  let busy = false;
  let pending = null;

  /* Máquina para la que se pide la personalización.
     El render siempre es la máquina de ejemplo (CONFIG.product), pero desde la petición de
     presupuesto se puede indicar otra: ?modelo=Press%20inclinado&ref=AGT-PI */
  const TARGET = {
    name: params.get('modelo') || CONFIG.product.name,
    code: params.get('ref') || CONFIG.product.code,
    id: params.get('id') || null, // id interno de la máquina en la web, se devuelve tal cual
  };
  const EMBED = params.get('embed') === '1';
  if (TARGET.name !== CONFIG.product.name) $('.target-tag').hidden = false;

  // Datos que recibe la web en cada mensaje (formato documentado en docs/INTEGRACION.md)
  function payload() {
    const up = findUp(state.up), fr = findFr(state.fr);
    return {
      code: codeFor(state),
      machine: { id: TARGET.id, name: TARGET.name, code: TARGET.code },
      example: CONFIG.product.name,
      tapizado: { id: up.id, name: up.name, ref: up.ref, hex: up.hex },
      estructura: { id: fr.id, name: fr.name, ref: fr.ref, hex: fr.hex },
      image: new URL(urlFor(up.id, fr.id), location.href).href,
    };
  }
  function send(type) {
    if (!EMBED || parent === window) return;
    parent.postMessage({ type, config: payload() }, CONFIG.parentOrigin);
  }

  /* ---------- construir opciones ---------- */
  const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  $('[data-options="tapizado"]').innerHTML = CONFIG.upholstery.map(o => `
    <label class="opt" data-id="${o.id}">
      <input type="radio" name="tapizado" value="${o.id}">
      <span class="chip${o.light ? ' chip--light' : ''}" style="--c:${o.hex}"></span>
      <span class="opt__ring"></span>
      <span class="opt__check">${check}</span>
      <span class="opt__name">${o.name}</span>
    </label>`).join('');

  $('[data-options="estructura"]').innerHTML = CONFIG.frame.map(o => `
    <label class="fin" data-id="${o.id}">
      <input type="radio" name="estructura" value="${o.id}">
      <span class="fin__box">
        <span class="tube" style="--c:${o.hex}"></span>
        <span class="fin__txt"><span class="fin__name">${o.name}</span><span class="fin__ref">${o.ref}</span></span>
      </span>
    </label>`).join('');

  $('[data-options="presets"]').innerHTML = CONFIG.presets.map((p, i) => `
    <button type="button" class="preset" data-preset="${i}" aria-pressed="false">
      <span class="pair"><i style="--c:${findUp(p.tapizado).hex}"></i><i style="--c:${findFr(p.estructura).hex}"></i></span>
      ${p.name}
    </button>`).join('');

  $$('.reveal').forEach((el, i) => el.style.setProperty('--i', i));

  /* ---------- texto gigante ---------- */
  function splitInto(el, text) {
    el.innerHTML = '';
    el.setAttribute('aria-label', text);
    // cada palabra en un bloque que no se parte; entre palabras sí puede saltar de línea
    let i = 0;
    text.split(' ').forEach((word, w) => {
      if (w) el.appendChild(document.createTextNode(' '));
      const wrap = document.createElement('span');
      wrap.className = 'word';
      [...word].forEach(c => {
        const s = document.createElement('span');
        s.className = 'ch';
        s.style.setProperty('--d', i++);
        s.setAttribute('aria-hidden', 'true');
        s.textContent = c;
        wrap.appendChild(s);
      });
      el.appendChild(wrap);
    });
  }
  function setMega(key, text) {
    const el = $(`[data-mega="${key}"]`);
    if (el.getAttribute('aria-label') === text) return;
    const old = $$('.ch', el);
    if (!old.length || reduced) return splitInto(el, text);
    old.forEach(c => c.classList.add('is-out'));
    setTimeout(() => splitInto(el, text), 260 + old.length * 14);
  }

  /* ---------- pintar estado en la interfaz ---------- */
  function bind(name, fn) { $$(`[data-bind="${name}"]`).forEach(fn); }

  function render() {
    const up = findUp(state.up), fr = findFr(state.fr);
    const code = codeFor(state);
    const ui = CONFIG.upholstery.indexOf(up), fi = CONFIG.frame.indexOf(fr);

    $$('input[name="tapizado"]').forEach(i => { i.checked = i.value === up.id; });
    $$('input[name="estructura"]').forEach(i => { i.checked = i.value === fr.id; });
    $$('.preset').forEach(b => {
      const p = CONFIG.presets[+b.dataset.preset];
      b.setAttribute('aria-pressed', String(p.tapizado === up.id && p.estructura === fr.id));
    });

    bind('product-name', el => { el.textContent = CONFIG.product.name; });
    bind('target-name', el => { el.textContent = TARGET.name; });
    bind('product-short', el => { el.textContent = CONFIG.product.short; });
    bind('up-name', el => { el.textContent = up.name; });
    bind('up-ref', el => { el.textContent = up.ref; });
    bind('fr-name', el => { el.textContent = fr.name; });
    bind('fr-name-lc', el => { el.textContent = fr.adj; });
    bind('fr-ref', el => { el.textContent = fr.ref; });
    bind('up-dot', el => el.style.setProperty('--c', up.hex));
    bind('fr-dot', el => el.style.setProperty('--c', fr.hex));
    bind('code', el => { el.textContent = code; });
    bind('combo-index', el => { el.textContent = String(ui * CONFIG.frame.length + fi + 1).padStart(2, '0'); });
    bind('combo-total', el => { el.textContent = String(CONFIG.upholstery.length * CONFIG.frame.length); });
    bind('download', el => {
      el.href = urlFor(up.id, fr.id);
      el.setAttribute('download', `ARMOR-GT_${CONFIG.product.slug}_${up.id}-${fr.id}.webp`);
    });
    bind('contact', el => {
      const u = new URL(CONFIG.contactUrl, location.href);
      u.searchParams.set('config', code);
      u.searchParams.set('modelo', TARGET.name);
      el.href = u.toString();
    });

    setMega('up', up.name);
    setMega('fr', `Estructura ${fr.adj}`);

    const q = new URLSearchParams(location.search);
    q.set('tapizado', up.id);
    q.set('estructura', fr.id);
    history.replaceState(null, '', `${location.pathname}?${q}`);
    send('agt-config-change');
  }

  /* ---------- geometría: punto de la imagen -> píxel del escenario ---------- */
  // raw = coordenadas dentro del render sin reducir (las usa el lienzo, que se reduce con él)
  function toStage([fx, fy], raw) {
    const W = frame.clientWidth, H = frame.clientHeight;
    const [iw, ih] = CONFIG.renderSize;
    const s = Math.max(W / iw, H / ih);
    const dw = iw * s, dh = ih * s;
    const x = (W - dw) * 0.5 + fx * dw, y = (H - dh) * CONFIG.imageFocusY + fy * dh;
    if (raw) return [x, y];
    const k = CONFIG.imageScale;
    return [W / 2 + (x - W / 2) * k, H / 2 + (y - H / 2) * k];
  }
  function layout() {
    $$('.hotspot').forEach(h => {
      const [x, y] = toStage(CONFIG.hotspots[h.dataset.part]);
      h.style.setProperty('--hx', x + 'px');
      h.style.setProperty('--hy', y + 'px');
    });
  }

  /* ---------- transición: "pintura" orgánica que se extiende desde la pieza ---------- */
  const ease = p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function coverRect() {
    const W = frame.clientWidth, H = frame.clientHeight;
    const [iw, ih] = CONFIG.renderSize;
    const s = Math.max(W / iw, H / ih);
    return { W, H, x: (W - iw * s) * 0.5, y: (H - ih * s) * CONFIG.imageFocusY, w: iw * s, h: ih * s };
  }

  // contorno irregular, como una mancha de pintura que avanza
  function blob(ctx, cx, cy, r, t, ph, p) {
    const amp = 0.16 * (1 - p) + 0.015;
    const N = 72;
    for (let k = 0; k <= N; k++) {
      const a = (k / N) * Math.PI * 2;
      const w = 1 + amp * (Math.sin(3 * a + t * 2.1 + ph) * .55 + Math.sin(5 * a - t * 2.7 + ph * 2) * .3 + Math.sin(11 * a + t * 1.4) * .15);
      const x = cx + Math.cos(a) * r * w, y = cy + Math.sin(a) * r * w;
      k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
  }

  // pinta `img` dentro de las manchas que crecen desde cada origen
  function paint(img, origins, dur = 1250) {
    if (reduced || document.hidden || !img) return Promise.resolve();
    const g = coverRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    fx.width = Math.round(g.W * dpr); fx.height = Math.round(g.H * dpr);
    const ctx = fx.getContext('2d');
    const seeds = origins.map((o, i) => {
      const [x, y] = toStage(CONFIG.hotspots[o.part] || [0.5, 0.5], true);
      const R = Math.hypot(Math.max(x, g.W - x), Math.max(y, g.H - y)) * 1.25;
      return { x, y, R, delay: o.delay || 0, ph: Math.random() * 6.28 + i };
    });
    const total = dur + Math.max(...seeds.map(s => s.delay));
    return new Promise(res => {
      const t0 = performance.now();
      const safety = setTimeout(res, total + 900); // por si rAF se detiene
      function frameStep(now) {
        const el = now - t0;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, g.W, g.H);
        ctx.beginPath();
        let edge = 0;
        seeds.forEach(s => {
          const p = Math.min(1, Math.max(0, (el - s.delay) / dur));
          if (p <= 0) return;
          edge = Math.max(edge, 1 - p);
          blob(ctx, s.x, s.y, ease(p) * s.R + 2, now / 1000, s.ph, p);
        });
        ctx.fillStyle = '#000';
        ctx.fill();
        ctx.globalCompositeOperation = 'source-in';
        ctx.drawImage(img, g.x, g.y, g.w, g.h);
        ctx.globalCompositeOperation = 'source-over';
        // borde húmedo y brillante
        ctx.save();
        ctx.strokeStyle = `rgba(243,241,234,${0.6 * edge})`;
        ctx.lineWidth = 1.6;
        ctx.shadowColor = 'rgba(255,255,255,.9)';
        ctx.shadowBlur = 22;
        ctx.stroke();
        ctx.restore();
        if (el < total) requestAnimationFrame(frameStep);
        else { clearTimeout(safety); res(); }
      }
      requestAnimationFrame(frameStep);
    });
  }

  // la muestra "vuela" desde el panel hasta la pieza de la máquina
  function fly(fromEl, part) {
    if (!fromEl || reduced || document.hidden || stage.classList.contains('is-zoomed')) return Promise.resolve();
    const a = fromEl.getBoundingClientRect();
    const fr = frame.getBoundingClientRect();
    if (fr.bottom < 0 || fr.top > innerHeight) return Promise.resolve();
    const [px, py] = toStage(CONFIG.hotspots[part]);
    const tx = fr.left + px, ty = fr.top + py;
    const size = Math.min(a.width, a.height, 64);
    const ghost = document.createElement('span');
    ghost.className = 'fly ' + (fromEl.classList.contains('tube') ? 'fly--tube' : '');
    ghost.style.cssText = `--c:${getComputedStyle(fromEl).getPropertyValue('--c')};width:${size}px;height:${size}px;left:${a.left + a.width / 2 - size / 2}px;top:${a.top + a.height / 2 - size / 2}px`;
    document.body.appendChild(ghost);
    const dx = tx - (a.left + a.width / 2), dy = ty - (a.top + a.height / 2);
    const lift = Math.min(160, Math.abs(dx) * .35 + 60);
    const anim = ghost.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * .45}px, ${dy * .45 - lift}px) scale(1.15) rotate(-12deg)`, opacity: 1, offset: .45 },
      { transform: `translate(${dx}px, ${dy}px) scale(.35)`, opacity: 1, offset: .92 },
      { transform: `translate(${dx}px, ${dy}px) scale(.1)`, opacity: 0 },
    ], { duration: 620, easing: 'cubic-bezier(.5,0,.3,1)' });
    return anim.finished.catch(() => {}).then(() => ghost.remove());
  }

  function gleam() {
    shine.classList.remove('is-go');
    void shine.offsetWidth;
    shine.classList.add('is-go');
  }

  /* origin: 'tapizado' | 'estructura' | null (ambas piezas) */
  async function apply(next, origin, fromEl) {
    const target = { up: next.up || state.up, fr: next.fr || state.fr };
    if (target.up === state.up && target.fr === state.fr) return;
    if (busy) { pending = { next: target, origin }; return; }

    busy = true;
    stage.classList.add('is-busy');
    Object.assign(state, target);
    render();

    const url = urlFor(state.up, state.fr);
    const [img] = await Promise.all([load(url).catch(e => { console.warn(e); return null; }), fly(fromEl, origin)]);

    const origins = origin
      ? [{ part: origin }]
      : [{ part: 'tapizado' }, { part: 'estructura', delay: 260 }];
    // la imagen final se prepara debajo mientras se pinta, así no parpadea al terminar
    imgB.src = url;
    await Promise.all([paint(img, origins), Promise.race([imgB.decode ? imgB.decode().catch(() => {}) : 0, wait(300)])]);

    imgB.classList.add('is-current');
    bgImg.src = url;
    imgA.classList.remove('is-current', 'is-intro', 'is-raw');
    [imgA, imgB] = [imgB, imgA];
    requestAnimationFrame(() => fx.getContext('2d').clearRect(0, 0, fx.width, fx.height));
    gleam();

    busy = false;
    stage.classList.remove('is-busy');
    warm();
    if (pending) { const p = pending; pending = null; apply(p.next, p.origin); }
  }

  /* precarga: primero lo que está a un clic, luego el resto */
  function warm() {
    const near = [
      ...CONFIG.upholstery.map(u => urlFor(u.id, state.fr)),
      ...CONFIG.frame.map(f => urlFor(state.up, f.id)),
    ];
    near.reduce((p, u) => p.then(() => load(u).catch(() => {})), Promise.resolve());
  }
  function warmAll() {
    const all = [];
    for (const u of CONFIG.upholstery) for (const f of CONFIG.frame) all.push(urlFor(u.id, f.id));
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 400));
    idle(() => all.reduce((p, u) => p.then(() => load(u).catch(() => {})), Promise.resolve()));
  }

  /* ---------- eventos ---------- */
  document.addEventListener('change', e => {
    const t = e.target;
    const src = t.closest('.opt, .fin')?.querySelector('.chip, .tube');
    if (t.name === 'tapizado') apply({ up: t.value }, 'tapizado', src);
    if (t.name === 'estructura') apply({ fr: t.value }, 'estructura', src);
  });

  // precarga al pasar por encima
  document.addEventListener('pointerover', e => {
    const opt = e.target.closest('.opt, .fin, .preset');
    if (!opt) return;
    if (opt.classList.contains('opt')) load(urlFor(opt.dataset.id, state.fr)).catch(() => {});
    else if (opt.classList.contains('fin')) load(urlFor(state.up, opt.dataset.id)).catch(() => {});
    else { const p = CONFIG.presets[+opt.dataset.preset]; load(urlFor(p.tapizado, p.estructura)).catch(() => {}); }
  });

  $('[data-options="presets"]').addEventListener('click', e => {
    const b = e.target.closest('.preset');
    if (!b) return;
    const p = CONFIG.presets[+b.dataset.preset];
    const origin = p.tapizado !== state.up && p.estructura === state.fr ? 'tapizado'
      : p.estructura !== state.fr && p.tapizado === state.up ? 'estructura' : null;
    apply({ up: p.tapizado, fr: p.estructura }, origin);
  });

  $('[data-action="random"]').addEventListener('click', () => {
    let u, f;
    do {
      u = CONFIG.upholstery[Math.floor(Math.random() * CONFIG.upholstery.length)].id;
      f = CONFIG.frame[Math.floor(Math.random() * CONFIG.frame.length)].id;
    } while (u === state.up && f === state.fr);
    apply({ up: u, fr: f }, null);
  });

  // puntos sobre la máquina -> llevan a su grupo
  $$('.hotspot').forEach(h => h.addEventListener('click', e => {
    e.stopPropagation();
    const card = $(`#grupo-${h.dataset.part}`);
    card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    card.classList.add('is-flash');
    setTimeout(() => card.classList.remove('is-flash'), 1200);
    const checked = $('input:checked', card);
    if (checked) checked.focus({ preventScroll: true });
  }));

  // detalle (zoom que sigue al puntero)
  const zoomBtn = $('[data-tool="zoom"]');
  function setZoom(on, x, y) {
    stage.classList.toggle('is-zoomed', on);
    zoomBtn.setAttribute('aria-pressed', String(on));
    if (on && x != null) zoomEl.style.transformOrigin = `${x}% ${y}%`;
    if (!on) setTimeout(() => { if (!stage.classList.contains('is-zoomed')) zoomEl.style.transformOrigin = '50% 50%'; }, 900);
  }
  function pct(e) {
    const r = frame.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
  }
  zoomBtn.addEventListener('click', () => {
    const [sx, sy] = toStage(CONFIG.hotspots.tapizado);
    setZoom(!stage.classList.contains('is-zoomed'), sx / frame.clientWidth * 100, sy / frame.clientHeight * 100);
  });
  zoomEl.addEventListener('click', e => {
    if (stage.classList.contains('is-zoomed')) return setZoom(false);
    setZoom(true, ...pct(e));
  });
  frame.addEventListener('pointermove', e => {
    if (!stage.classList.contains('is-zoomed') || e.pointerType === 'touch') return;
    const [x, y] = pct(e);
    zoomEl.style.transformOrigin = `${x}% ${y}%`;
  });
  // en táctil, arrastrar para mover el detalle
  let drag = null;
  frame.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !stage.classList.contains('is-zoomed')) return;
    const o = getComputedStyle(zoomEl).transformOrigin.split(' ').map(parseFloat);
    drag = { x: e.clientX, y: e.clientY, ox: o[0] / frame.clientWidth * 100, oy: o[1] / frame.clientHeight * 100 };
  });
  frame.addEventListener('pointermove', e => {
    if (!drag) return;
    const nx = Math.min(100, Math.max(0, drag.ox - (e.clientX - drag.x) / frame.clientWidth * 60));
    const ny = Math.min(100, Math.max(0, drag.oy - (e.clientY - drag.y) / frame.clientHeight * 60));
    zoomEl.style.transition = 'none';
    zoomEl.style.transformOrigin = `${nx}% ${ny}%`;
  });
  addEventListener('pointerup', () => { if (drag) { drag = null; zoomEl.style.transition = ''; } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && stage.classList.contains('is-zoomed')) setZoom(false); });

  // presupuesto
  let quote = +(store.get('agt-quote') || 0);
  const quoteBtn = $('.quote-pill');
  bind('quote-count', el => { el.textContent = quote; });
  $$('[data-action="add"]').forEach(b => b.addEventListener('click', () => {
    // Incrustado en la web: la web recibe la configuración y la añade a la petición de presupuesto
    if (EMBED) { send('agt-config-add'); toast(`Personalización añadida · ${codeFor(state)}`); return; }
    quote += 1;
    store.set('agt-quote', quote);
    bind('quote-count', el => { el.textContent = quote; });
    quoteBtn.classList.remove('is-bump'); void quoteBtn.offsetWidth; quoteBtn.classList.add('is-bump');
    toast(`Añadido al presupuesto · ${codeFor(state)}`);
  }));
  $('[data-action="open-quote"]').addEventListener('click', () => toast(quote ? `${quote} configuración${quote > 1 ? 'es' : ''} en tu presupuesto` : 'Tu presupuesto está vacío'));

  // compartir
  $('[data-action="share"]').addEventListener('click', async () => {
    const link = location.href;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: `ARMOR GT · ${CONFIG.product.name}`, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      toast('Enlace copiado');
    } catch { toast('No se pudo copiar el enlace'); }
  });

  let toastTimer;
  function toast(msg) {
    toastEl.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span></span>`;
    toastEl.querySelector('span').textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2400);
  }

  // barra inferior en móvil: visible al empezar a configurar, oculta cuando el resumen está a la vista
  const mbar = $('.mbar');
  let summaryVisible = false;
  const syncBar = () => mbar.classList.toggle('is-on', scrollY > 120 && !summaryVisible);
  new IntersectionObserver(([en]) => { summaryVisible = en.isIntersecting; syncBar(); }, { threshold: 0.2 }).observe($('#resumen'));
  addEventListener('scroll', syncBar, { passive: true });

  addEventListener('resize', layout);
  new ResizeObserver(layout).observe(frame);

  /* ---------- arranque ---------- */
  render();
  layout();
  const first = urlFor(state.up, state.fr);
  // intro: la máquina aparece "en crudo" (sin color) y se pinta desde el tapizado y la estructura
  load(first).catch(() => null).then(async img => {
    imgA.src = first;
    bgImg.src = first;
    bgImg.classList.add('is-on');
    imgA.classList.add('is-current', 'is-intro', 'is-raw');
    root.classList.add('is-ready');
    busy = true;
    stage.classList.add('is-busy', 'is-painting');
    await wait(reduced ? 0 : 1300);
    await paint(img, [{ part: 'tapizado' }, { part: 'estructura', delay: 420 }], 1500);
    imgA.classList.remove('is-raw');
    requestAnimationFrame(() => fx.getContext('2d').clearRect(0, 0, fx.width, fx.height));
    gleam();
    stage.classList.remove('is-busy', 'is-painting');
    busy = false;
    if (pending) { const p = pending; pending = null; apply(p.next, p.origin); }
    warm();
    warmAll();
  });

  /* ---------- modo incrustado (?embed=1): comunicación con la web que lo contiene ----------
     Mensajes que se envían a la página padre (ver docs/INTEGRACION.md):
       agt-config-ready   al cargar
       agt-config-change  cada vez que cambia la configuración
       agt-config-add     al pulsar "Añadir al presupuesto"
       agt-config-close   al pulsar la ✕ o Esc                                   */
  if (EMBED) {
    root.classList.add('is-embed');
    const close = () => send('agt-config-close');
    $('[data-action="close"]').addEventListener('click', close);
    addEventListener('keydown', e => { if (e.key === 'Escape' && !stage.classList.contains('is-zoomed')) close(); });
    send('agt-config-ready');
  }
})();
