# ARMOR GT · Personalizador de acabados

Ventana para elegir el **tapizado** y el **color de la estructura** de una máquina ARMOR GT y verlo al instante sobre renders reales.

Todas las máquinas se pueden personalizar, pero solo hay renders de una: el **Remo guiado** (tres asas para variar el agarre). Por eso el personalizador enseña siempre esa máquina **como ejemplo**, y la personalización elegida se aplica a la máquina que el cliente está pidiendo.

HTML, CSS y JavaScript puros. Sin dependencias, sin compilación, sin backend.

## Probarlo en local

Hay que servirlo por http (no funciona abriendo el archivo con doble clic):

```bash
npx serve .
```

Y abrir:

| Página | Qué es |
|---|---|
| `index.html` | El personalizador a pantalla completa (versión independiente) |
| `presupuesto-demo.html` | **Uso propuesto:** paso "Tu presupuesto" con un botón *Personalizar* en cada máquina |
| `ficha-demo.html` | Alternativa: botón *Personalízala* en la ficha de producto |

## Estructura

```
index.html                 Personalizador (la cabecera solo se ve en modo independiente)
configurador.css           Estilos del personalizador
configurador.js            Lógica. Todo lo editable está en el objeto CONFIG del principio
assets/render/             30 renders WebP 1350×1800: <tapizado>--<estructura>.webp
integracion/
  agt-personalizador.js    Script para la WEB: abre la ventana y devuelve la elección
  agt-personalizador.css   Estilos de la capa (clases .agtp-*)
presupuesto-demo.html      Demo de integración en la petición de presupuesto
ficha-demo.html            Demo de integración en la ficha de producto
docs/INTEGRACION.md        Guía técnica de integración (leer antes de tocar la web)
CLAUDE.md                  Instrucciones para asistentes de IA que trabajen en la integración
```

## Opciones disponibles

- **Tapizados (10):** Negro T01, Gris T02, Blanco T03, Marrón claro T04, Marrón oscuro T05, Burdeos T06, Rojo T07, Amarillo T08, Azul T09, Verde T10.
- **Estructura (3):** Negro E01, Blanco E02, Arena E03.
- **Referencia:** `<código máquina>-<tapizado>-<estructura>`, p. ej. `AGT-RG-T06-E03`.

## Qué hace

- Intro: la máquina aparece sin color y se "pinta" desde el tapizado y la estructura.
- Al elegir una muestra, esta vuela hasta la pieza y el color se extiende como una mancha de pintura; al acabar pasa un destello.
- Combinaciones predefinidas y botón "Sorpréndeme".
- Modo Detalle (zoom que sigue al ratón; en móvil se arrastra).
- Resumen con la referencia, "Añadir al presupuesto", copiar enlace y descargar el render.
- En móvil el render queda fijo arriba mientras se eligen opciones.
- Respeta `prefers-reduced-motion`.

## Añadir un color o un acabado

1. Renderizar con **la misma cámara y encuadre** y exportar `assets/render/<tapizado>--<estructura>.webp` a 1350×1800 (todas las combinaciones con las opciones existentes).
2. Añadir la entrada en `CONFIG.upholstery` o `CONFIG.frame` de `configurador.js`.

Integración en la web: ver [docs/INTEGRACION.md](docs/INTEGRACION.md).
