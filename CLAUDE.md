# Instrucciones para asistentes de IA (Claude, etc.)

Este repositorio es el **personalizador de acabados de ARMOR GT**, terminado y validado visualmente por el cliente. La tarea esperada es **integrarlo en la web armorgt.es**, no rediseñarlo.

Lee primero `docs/INTEGRACION.md`: describe el único método de integración previsto.

## Qué SÍ hacer
- Copiar esta carpeta tal cual a una ruta pública de la web (p. ej. `public/configurador/`).
- Cargar `integracion/agt-personalizador.js` y `integracion/agt-personalizador.css` en la página de petición de presupuesto.
- Añadir en cada línea de máquina del presupuesto un botón "Personalizar" que llame a `AGTPersonalizador.open({...})` y guardar el `config` recibido en `onAdd` junto a esa máquina.
- Incluir la personalización (`config.code`, tapizado y estructura) en lo que ya envíe la petición (email, base de datos, etc.).
- Cambiar `CONFIG.parentOrigin` en `configurador.js` a `'https://armorgt.es'`.
- Rellenar los códigos reales de máquina (`ref`) si el equipo los facilita.

## Qué NO hacer (sin permiso explícito del equipo)
- **No modificar** `index.html`, `configurador.css` ni la lógica de `configurador.js` (animaciones, transiciones, textos, diseño, colores). El diseño está aprobado. Lo único editable en `configurador.js` es el objeto `CONFIG`.
- **No renombrar, recomprimir ni mover** `assets/render/`. Los nombres `<tapizado>--<estructura>.webp` los usa el código.
- **No copiar** el HTML/CSS del personalizador dentro de los componentes de la web ni reescribirlo en React: se usa siempre dentro de su iframe, así sus estilos no chocan con los de la web.
- **No cambiar** los nombres de los mensajes `agt-config-*` ni el formato de `config`; si hace falta otro dato, añadir campos nuevos sin quitar los existentes.
- **No tocar** partes de la web que no tengan que ver con el presupuesto (cabecera, home, catálogo, estilos globales) salvo para cargar los dos archivos de `integracion/`.
- No añadir dependencias, frameworks ni pasos de compilación a este repositorio.
- No usar `'*'` como `parentOrigin` en producción.

## Mapa rápido
- `configurador.js` → objeto `CONFIG` (datos), `payload()` (formato de `config`), `send()` (mensajes al padre), `apply()`/`paint()`/`fly()` (animación, no tocar).
- `integracion/agt-personalizador.js` → API pública `AGTPersonalizador.open / close / url`.
- `presupuesto-demo.html` → ejemplo de referencia de cómo debe quedar la integración.

## Probar
`npx serve .` y abrir `/presupuesto-demo.html`. Pulsar "Personalizar", elegir colores, "Añadir al presupuesto": la línea debe mostrar los colores y la referencia, y "Ver datos que se enviarían" debe listar la selección.
