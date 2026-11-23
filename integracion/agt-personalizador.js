/* ==========================================================================
   ARMOR GT · Personalizador — script para la WEB (lado anfitrión)

   Abre el configurador en una capa a pantalla completa (iframe) y devuelve
   la configuración elegida. Es lo único que la web necesita para usarlo.

   Uso mínimo:
     <link rel="stylesheet" href="/configurador/integracion/agt-personalizador.css">
     <script src="/configurador/integracion/agt-personalizador.js" defer></script>

     AGTPersonalizador.open({
       modelo: 'Press inclinado',     // nombre de la máquina que se pide (opcional)
       ref: 'AGT-PI',                 // código de la máquina (opcional)
       id: '123',                     // id interno en la web, se devuelve tal cual (opcional)
       tapizado: 'burdeos',           // configuración inicial (opcional)
       estructura: 'negro',
       from: botonPulsado,            // elemento desde el que se expande la capa (opcional)
       onAdd(config) { ... },         // el usuario pulsó "Añadir al presupuesto"
       onChange(config) { ... },      // cada cambio de color (opcional)
       onClose(config) { ... },       // se cerró la capa (opcional)
     });

   Formato de `config`: ver docs/INTEGRACION.md.
   No depende de ninguna librería. No modifica nada fuera de su propia capa.
   ========================================================================== */
(function () {
  'use strict';

  // Ruta pública de index.html del configurador. Se puede sobrescribir antes de abrir:
  //   AGTPersonalizador.url = '/configurador/index.html';
  var script = document.currentScript;
  var DEFAULT_URL = script ? new URL('../index.html', script.src).href : '/configurador/index.html';

  var layer = null, frame = null, opts = null, lastFocus = null, configOrigin = null;

  function build() {
    layer = document.createElement('div');
    layer.className = 'agtp-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', 'Personaliza tu máquina');
    document.body.appendChild(layer);
  }

  function open(options) {
    opts = options || {};
    if (!layer) build();
    lastFocus = document.activeElement;

    var url = new URL(api.url || DEFAULT_URL, location.href);
    configOrigin = url.origin;
    url.searchParams.set('embed', '1');
    ['modelo', 'ref', 'id', 'tapizado', 'estructura'].forEach(function (k) {
      if (opts[k]) url.searchParams.set(k, opts[k]);
    });

    // punto desde el que crece el círculo
    var from = opts.from && opts.from.getBoundingClientRect ? opts.from.getBoundingClientRect() : null;
    layer.style.setProperty('--x', from ? from.left + from.width / 2 + 'px' : '50%');
    layer.style.setProperty('--y', from ? from.top + from.height / 2 + 'px' : '50%');

    // un iframe nuevo en cada apertura para que la máquina y los datos sean los pedidos
    layer.innerHTML = '';
    frame = document.createElement('iframe');
    frame.title = 'Personalizador ARMOR GT';
    frame.src = url.href;
    frame.allow = 'clipboard-write';
    layer.appendChild(frame);

    document.documentElement.classList.add('agtp-locked');
    requestAnimationFrame(function () { layer.classList.add('is-open'); });
    setTimeout(function () { try { frame.focus(); } catch (e) { /* nada */ } }, 600);
  }

  function close(config) {
    if (!layer || !layer.classList.contains('is-open')) return;
    layer.classList.remove('is-open');
    document.documentElement.classList.remove('agtp-locked');
    var o = opts;
    setTimeout(function () { if (!layer.classList.contains('is-open')) layer.innerHTML = ''; }, 950);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    if (o && typeof o.onClose === 'function') o.onClose(config || null);
  }

  // Mensajes del configurador. Solo se aceptan del iframe abierto y de su origen.
  window.addEventListener('message', function (e) {
    if (!frame || e.source !== frame.contentWindow || e.origin !== configOrigin) return;
    var d = e.data || {};
    if (typeof d.type !== 'string' || d.type.indexOf('agt-config-') !== 0) return;
    if (d.type === 'agt-config-change' && opts && opts.onChange) opts.onChange(d.config);
    if (d.type === 'agt-config-add') {
      if (opts && opts.onAdd) opts.onAdd(d.config);
      if (!opts || opts.closeOnAdd !== false) setTimeout(function () { close(d.config); }, 700);
    }
    if (d.type === 'agt-config-close') close(d.config);
  });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && layer && layer.classList.contains('is-open')) close(null);
  });

  var api = { open: open, close: close, url: null };
  window.AGTPersonalizador = api;
})();
