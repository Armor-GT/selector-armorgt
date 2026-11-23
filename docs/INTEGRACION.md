# Guía de integración en armorgt.es

Objetivo: que en la **petición de presupuesto** cada máquina tenga un botón **Personalizar** que abra esta ventana. Lo que el cliente elige (tapizado + estructura + referencia) se guarda junto a esa máquina en la petición.

Demo funcionando: `presupuesto-demo.html`.

---

## 1. Cómo funciona (resumen)

```
Web (armorgt.es)                                   Personalizador (iframe)
─────────────────                                  ───────────────────────
botón "Personalizar"
  └─ AGTPersonalizador.open({modelo, ref, id}) ──▶ index.html?embed=1&modelo=…&ref=…&id=…
                                                     el cliente elige colores
                         onChange(config)  ◀────── postMessage 'agt-config-change'
                         onAdd(config)     ◀────── postMessage 'agt-config-add'   (botón "Añadir al presupuesto")
                         onClose(config)   ◀────── postMessage 'agt-config-close' (✕ o Esc)
guardar config en el presupuesto
```

- El personalizador vive **aislado en un iframe**: sus estilos y su JS no afectan a la web y viceversa.
- La web solo necesita **un script y una hoja de estilos** (`integracion/`). No hay que copiar HTML.
- No hay backend nuevo: la configuración llega a la web como un objeto JS y la web la envía con el resto de la petición, como ya haga hoy.

## 2. Pasos

### 2.1 Publicar los archivos
Copiar **la carpeta completa** del repositorio a una ruta pública de la web, por ejemplo `/configurador/` (en Next.js: `public/configurador/`).
No hace falta `presupuesto-demo.html`, `ficha-demo.html` ni `docs/` en producción, pero tampoco molestan.

### 2.2 Ajustar dos valores
En `configurador.js`, objeto `CONFIG`:
- `parentOrigin`: poner `'https://armorgt.es'` (ahora está en `'*'` para pruebas). Así los mensajes solo los recibe vuestra web.
- `contactUrl`: solo se usa en modo independiente; en modo incrustado ese botón está oculto.

### 2.3 Cargar el script en la página del presupuesto
```html
<link rel="stylesheet" href="/configurador/integracion/agt-personalizador.css">
<script src="/configurador/integracion/agt-personalizador.js" defer></script>
```
Si se sirve desde otra ruta: `AGTPersonalizador.url = '/ruta/index.html'` antes de llamar a `open`.

### 2.4 Botón "Personalizar" en cada máquina del presupuesto
```js
AGTPersonalizador.open({
  modelo: 'Press inclinado',  // nombre visible de la máquina pedida
  ref: 'AGT-PI',              // código de la máquina → prefijo de la referencia
  id: 'press-inclinado',      // id interno; vuelve en config.machine.id
  tapizado: prev?.tapizado.id,     // opcional: reabrir con lo elegido antes
  estructura: prev?.estructura.id,
  from: botonPulsado,         // opcional: la capa crece desde este elemento
  onAdd(config) {
    // guardar `config` en la línea de esa máquina del presupuesto
  },
});
```
La capa se cierra sola 0,7 s después de `onAdd` (pasar `closeOnAdd: false` para evitarlo).

En React/Next: llamar a `window.AGTPersonalizador.open(...)` dentro del `onClick`, después de que el script haya cargado (`next/script` con `strategy="afterInteractive"`).

### 2.5 Guardar y enviar
Guardar por máquina al menos `config.code`, `config.tapizado.ref/name` y `config.estructura.ref/name`, y mostrarlo en la línea del presupuesto (ver la demo). Al enviar la petición, incluirlo en el email o en el registro que ya se genere.

## 3. Formato de `config`

```json
{
  "code": "AGT-PI-T06-E03",
  "machine":    { "id": "press-inclinado", "name": "Press inclinado", "code": "AGT-PI" },
  "example":    "Remo guiado",
  "tapizado":   { "id": "burdeos", "name": "Burdeos", "ref": "T06", "hex": "#74303a" },
  "estructura": { "id": "arena",   "name": "Arena",   "ref": "E03", "hex": "#c2b39a" },
  "image": "https://armorgt.es/configurador/assets/render/burdeos--arena.webp"
}
```
- `machine`: lo que la web pasó en `open()`. Si no se pasó nada, es el Remo guiado.
- `example`: la máquina que se ve en el render (siempre la de ejemplo).
- `image`: render de la combinación **sobre la máquina de ejemplo**; útil como miniatura en el email.

## 4. Parámetros de URL de `index.html`

| Parámetro | Ejemplo | Efecto |
|---|---|---|
| `embed` | `1` | Modo incrustado: oculta la cabecera y "Solicitar propuesta", muestra la ✕ y activa los mensajes |
| `modelo` | `Press inclinado` | Máquina que se personaliza (se muestra "Personalizando: …") |
| `ref` | `AGT-PI` | Prefijo de la referencia |
| `id` | `press-inclinado` | Se devuelve en `config.machine.id` |
| `tapizado` | `burdeos` | Tapizado inicial (ids en `CONFIG.upholstery`) |
| `estructura` | `arena` | Estructura inicial (`negro`, `blanco`, `arena`) |

## 5. Seguridad

- `agt-personalizador.js` solo acepta mensajes del iframe que ha abierto y de su mismo origen.
- `configurador.js` envía los mensajes solo a `CONFIG.parentOrigin`: hay que ponerlo a `https://armorgt.es` en producción.
- Los textos que vienen por URL se pintan con `textContent` (sin HTML), así que no se puede inyectar código.

## 6. Rendimiento

- 30 renders WebP de ~80 KB (2,3 MB en total). Se carga primero el visible, luego los que están a un clic y, en reposo, el resto.
- El iframe solo se crea al pulsar "Personalizar": no pesa en la página del presupuesto hasta entonces.

## 7. Decisiones pendientes (para el equipo)

- Código real de cada máquina para `ref` (ahora `AGT-RG` para el Remo guiado es provisional).
- Si "Sin personalizar" debe guardar un acabado estándar explícito (p. ej. Negro/Negro) o dejarlo vacío.
- Si se quiere también el botón en la ficha de producto (`ficha-demo.html`) además de en el presupuesto.
