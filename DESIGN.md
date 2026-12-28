---
name: "Turbo POS"
description: "Sistema de diseño táctil y de alto contraste para puntos de venta de bebidas y suministros."
---

## Overview

Turbo POS (**TurboPOS**) está diseñado para mostradores de alto volumen en depósitos y tiendas de suministros de bebidas (refrescos, agua purificada, isotónicos y ventas por caja o unidad). Opera como una **estación táctil fija en tablet (`768px`–`1024px`, `100dvh`) sin teclado físico**, priorizando la velocidad táctil, la legibilidad inmediata de precios, stock y totales numéricos, y la separación clara entre el catálogo de productos y el ticket de cobro. La marca unificada del producto es **TurboPOS** (sustituye el nombre previo *HidraMax POS*).

El estilo visual combina un **Moderno Corporativo Limpio** con **Capas Tonales Suaves**: superficies frías y nítidas inspiradas en cámara fría, un azul glaciar saturado para acciones de cobro y un rojo carmesí reservado para alertas de inventario agotado, cancelaciones, anulaciones y diferencias en caja.

## Colors

La paleta parte de una superficie fría (`#F7FAFD`) que evita el deslumbramiento en turnos largos de mostrador, acompañada de **Azul Glaciar** (`#00507D` / `#0369A1`) para el flujo principal de venta y **Carmesí** (`#9D000D` / `#C7121A`) como acento de alerta y acción destructiva. Los estados operativos (`success` y `warning`) comunican disponibilidad de inventario y cuadre de caja en ambos temas.

La **fuente única de verdad (SSOT)** de tokens compartidos entre web (`frontend`) y app móvil (`mobile`) vive en `packages/design-tokens/src/tokens.js` (`@turbopos/design-tokens`). Al ejecutar `npm run tokens:sync` se generan `packages/design-tokens/src/tokens.css` (para Tailwind v4 en web) y `mobile/theme/generatedTokens.js` (para mantener `mobile/` autocontenido en Metro/EAS sin depender de módulos externos), ambos validados con `npm run tokens:check`.

```yaml
colors:
  success: "#0F6B4E"
  on-success: "#FFFFFF"
  success-container: "#D1FAE5"
  on-success-container: "#064E3B"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#00507D"
    on-primary: "#FFFFFF"
    primary-container: "#0369A1"
    on-primary-container: "#CBE4FF"
    primary-tint: "rgba(0, 80, 125, 0.06)"
    secondary: "#486178"
    on-secondary: "#FFFFFF"
    secondary-container: "#C9E2FE"
    on-secondary-container: "#4C657C"
    tertiary: "#9D000D"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#C7121A"
    on-tertiary-container: "#FFD8D4"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7FAFD"
    on-background: "#181C1E"
    surface: "#F7FAFD"
    surface-dim: "#D7DADD"
    surface-bright: "#F7FAFD"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F4F7"
    surface-container: "#EBEEF1"
    surface-container-high: "#E5E8EB"
    surface-container-highest: "#E0E3E6"
    on-surface: "#181C1E"
    surface-variant: "#DCE3ED"
    on-surface-variant: "#40474F"
    outline: "#707881"
    outline-variant: "#C0C7D1"
    inverse-surface: "#2D3133"
    inverse-on-surface: "#EEF1F4"
    inverse-primary: "#94CCFF"
    scrim: "rgba(16, 24, 32, 0.36)"
  dark:
    success: "#0F6B4E"
    on-success: "#FFFFFF"
    success-container: "#0A3B2C"
    on-success-container: "#A7F3D0"
    warning: "#B45309"
    on-warning: "#FFFFFF"
    warning-container: "#452806"
    on-warning-container: "#FDE68A"
    primary: "#94CCFF"
    on-primary: "#003352"
    primary-container: "#0369A1"
    on-primary-container: "#CBE4FF"
    primary-tint: "rgba(148, 204, 255, 0.09)"
    secondary: "#B0C9E4"
    on-secondary: "#193348"
    secondary-container: "#334B62"
    on-secondary-container: "#A2BBD5"
    tertiary: "#FFB4AB"
    on-tertiary: "#690005"
    tertiary-container: "#C7121A"
    on-tertiary-container: "#FFD8D4"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101416"
    on-background: "#E0E3E6"
    surface: "#101416"
    surface-dim: "#101416"
    surface-bright: "#363A3C"
    surface-container-lowest: "#0B0F11"
    surface-container-low: "#181C1E"
    surface-container: "#1C2023"
    surface-container-high: "#262B2D"
    surface-container-highest: "#313538"
    on-surface: "#E0E3E6"
    surface-variant: "#40474F"
    on-surface-variant: "#C0C7D1"
    outline: "#8A919A"
    outline-variant: "#40474F"
    inverse-surface: "#E0E3E6"
    inverse-on-surface: "#2D3133"
    inverse-primary: "#006399"
    scrim: "rgba(0, 0, 0, 0.55)"
```

## Typography

Se utiliza una familia tripartita optimizada para lectura rápida en mostrador: **Manrope** aporta claridad geométrica en encabezados y totales de cobro; **Instrument Sans** ofrece máxima legibilidad en nombres de productos, etiquetas y tablas; y **Source Code Pro** garantiza alineación tabular exacta en códigos SKU, folios de ticket y montos monetarios.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 40px
    fontWeight: 800
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 30px
    fontWeight: 800
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.1px
  title-lg:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

El sistema usa una **estación fija de `100dvh`** en tablet landscape y escritorio (`≥840px`), con encabezado fijo y desplazamiento interno independiente por panel para mantener siempre visibles las acciones críticas de cobro y cierre. En pantallas menores a `840px` apila los paneles manteniendo navegación accesible. Las zonas de cobro mantienen objetivos táctiles amplios (mínimo `44px × 44px`) y una escala estricta de `4px` / `8px` para que tarjetas de producto, filas de ticket y paneles de arqueo se alineen sin ruido visual.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 20px
```

### App Shell & Vistas

- **Header compartido (`62px`):**
  - Izquierda: logotipo **TurboPOS** con indicador de estado de turno en vivo (punto `success` cuando está abierto, `warning` cuando está cerrado) y subtítulo `Caja 01 · Turno 08:00 · <usuario>`.
  - Centro: navegación segmentada (`min-h-[44px]`) entre **Cobro**, **Resumen** y **Cierre de caja**.
  - Derecha: selector de tema claro/oscuro (`ThemeToggle`, `44×44px`) y avatar circular con iniciales (`UserMenu` con `id="user-btn"`, `44×44px`) que despliega datos de sesión y cierre de sesión.
- **Vista `Cobro` (60% / 40%):**
  - Izquierda (catálogo): barra de categorías táctiles con conteo de productos en vivo y disparador compacto `Buscar` que despliega un cajón de búsqueda/SKU bajo demanda; cuadrícula de 3 columnas (`≥1024px`) o 2 columnas (`768px`–`1023px`) con scroll interno.
  - Derecha (ticket activo en 3 zonas fijas): cabecera (`Ticket actual`, folio `#T-XXXX`, piezas/líneas y `Vaciar`), lista scrollable de partidas y pie de pago anclado abajo (selector de método, sección de efectivo, resumen fiscal compacto, total y botón `Cobrar` de `54px`).
- **Vista `Resumen`:**
  - Franja superior de 4 métricas clave separadas por líneas de `1px` (sin tarjetas anidadas): *Ventas del turno*, *Ticket promedio*, *Cobros por método* (con barra proporcional horizontal) y *Alertas de stock*.
  - Cuerpo en 2 columnas: *Historial de tickets* con filtros rápidos y drawer lateral de detalle (`Reimprimir` y `Anular ticket` en dos toques); columna derecha con *Más vendidos del turno* y *Reposición recomendada*.
- **Vista `Cierre de caja`:**
  - Reconciliación guiada en 2 columnas en una sola pantalla: conteo de efectivo (**Por denominación** con fila ancha `Monedas ($1 c/u)` o **Monto directo**) con `Total contado` fijo abajo; panel derecho con desglose de efectivo esperado, validación de lotes digitales (`Tarjeta` y `Transferencia`), banner de cuadre (*Caja cuadrada*, *Sobrante* o *Faltante* con chips rápidos de motivo) y acciones `Exportar corte` / `Confirmar cierre`.

## Elevation & Depth

La jerarquía visual se construye mediante **capas tonales suaves** (`surface` → `surface-container-low` → `surface-container-lowest`) combinadas con bordes sutiles de `1px` en `outline-variant`. Se evitan sombras pesadas; únicamente los paneles flotantes de cobro (`panel`), modales/drawers (`overlay`), toasts (`toast`) y el tab activo de controles segmentados (`segmentedActive`) usan elevación definida en `ELEVATION` dentro de `@turbopos/design-tokens` con valores diferenciados para modo claro y oscuro.

## Shapes

El lenguaje de formas es **redondeado moderno**: las tarjetas principales y paneles de resumen usan radios amplios (`20px`) para transmitir cercanía y orden táctil, mientras que los botones, campos de búsqueda y selectores de cantidad mantienen `12px` para anidar limpiamente dentro de sus contenedores. Las etiquetas de categoría y estado utilizan formato píldora (`9999px`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 12px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Las transiciones son rápidas y precisas para no frenar el ritmo de caja. Los toques en productos, incrementos de cantidad y cambios de pestaña responden en `100ms`, mientras que los paneles laterales o confirmaciones de pago entran con desaceleración suave en `220ms`. No hay animaciones decorativas en bucle.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Tactile Interaction Patterns & Craft Rules

- **Acoplamiento vivo Catálogo ↔ Ticket (movimiento firma):** las tarjetas presentes en el ticket activo muestran un tinte tonal sutil (`primary-tint`), bahía de producto contrastada, badge `×N` en `Source Code Pro` en la esquina superior derecha y stock restante actualizado en tiempo real (`disp.` discreto para stock normal, pill ámbar `Quedan N` para `≤10`, y pill carmesí `Tope en ticket` / `Agotado` deshabilitando sobreventa); además, cada toque dispara un flash de borde `2px` en `primary` de `220ms` (`tapHighlight`) alineado con el frontend.
- **Bahías de cámara fría con respaldo visual:** las imágenes locales usan `object-contain` con relleno limpio; ante ausencia o error de carga (`onError`), se muestra automáticamente una ilustración SVG limpia según la presentación (`Unidad`, `Six-pack`, `Caja x24`) para evitar estados rotos.
- **Piso táctil `≥44px`:** todos los controles interactivos —steppers `− / +` (con ícono `delete` cuando la cantidad es `1`), chips de categoría, botones de pago sin truncamiento (`Efectivo`, `Tarjeta`, `Transferencia`), billetes rápidos, switches de lote y botones de cierre— cumplen al menos `44px` de altura/área de toque; el CTA principal `Cobrar` usa `54px`.
- **Numpad táctil inline:** tocar la cantidad en una línea del ticket, `Otro` en efectivo, el conteo de una denominación o el monto directo en arqueo abre un popover numérico táctil sin depender del teclado del sistema operativo (con límites de stock automáticos en partidas).
- **Confirmación inline en dos toques:** las acciones destructivas o críticas (`Vaciar`, `Anular ticket`, `Confirmar cierre`) se arman en color carmesí durante `3.5s` al primer toque y se ejecutan al segundo toque, evitando modales de confirmación innecesarios.
- **Flujo de efectivo y confirmación acotada al ticket:** al elegir `Efectivo` aparecen billetes rápidos dinámicos (`Exacto` + denominaciones redondeadas + `Otro`) y una banda en vivo de *Cambio a entregar* (`success-container`) o *Faltan* (`error-container`). Al cobrar, la confirmación ocupa únicamente el panel derecho con el cambio en grande; tocar cualquier producto del catálogo inicia de inmediato el siguiente folio.
- **Disciplina de superficie:** evitar tarjetas anidadas (usar pasos tonales y líneas divisorias de `1px`), evitar kickers/eyebrows sobre encabezados, evitar barras laterales de color en cajas redondeadas y no usar emojis como íconos de interfaz (usar `Material Symbols Outlined` e ilustraciones SVG consistentes).

## Voice & Content Strategy

- **Tono de voz:** Directo, operativo y claro. Sin tecnicismos innecesarios ni frases promocionales.
- **Mayúsculas:** Tipo oración (*Sentence case*) en encabezados, botones, pestañas y etiquetas (`Cobrar $420.00`, `Cerrar turno`, `Agregar al ticket`).
- **Terminología:** Usar siempre *Ticket* (no carrito), *Caja* (no registro), *Efectivo / Tarjeta / Transferencia*, y presentaciones consistentes (*Unidad*, *Six-pack*, *Caja x24*).
- **Botones de acción:** Verbo + objeto o monto (`Cobrar $384.00`, `Confirmar cierre`, `Exportar corte`).
- **Números y moneda:** Formato monetario con dos decimales y `tabular-nums` (`$1,240.50`), fechas en formato local (`03 dic 2026`).

## Components

Los tokens compartidos residen en `packages/design-tokens/` (`@turbopos/design-tokens`). La implementación web vive en `frontend/src/components/` y la móvil (con primitivas nativas `Animated` en `mobile/components/motion/` y `mobile/theme/motion.js`) en `mobile/components/`:

- **UserMenu** → `frontend/src/components/UserMenu.jsx` — avatar circular (`id="user-btn"`) con iniciales del cajero, dropdown de sesión (nombre, correo, caja/turno, rol, estado de sesión) y cierre de sesión.
- **ThemeToggle** → `frontend/src/components/ThemeToggle.jsx` — alternancia entre tema claro y oscuro (`44×44px`).
- **Logo** → `frontend/src/components/Logo.jsx` — marca **TurboPOS** compartida en las vistas de autenticación.
- **POS (`frontend/src/components/pos/`):**
  - `BeverageArtwork.jsx` — foto local `object-contain` con respaldo SVG automático (`bottle`, `water`, `sport`, `sixpack`, `crate`).
  - `CobroView.jsx` — espacio dividido 60/40 con categorías, búsqueda colapsable, catálogo acoplado, ticket en 3 zonas, flujo de efectivo y confirmación post-cobro.
  - `ResumenView.jsx` — franja de 4 KPIs, historial filtrable de tickets, ranking de más vendidos y reposición recomendada.
  - `CierreView.jsx` — arqueo por denominación o monto directo, validación de lotes digitales, banner de cuadre y cierre en dos toques.
  - `TactileNumpad.jsx` — teclado numérico popover para cantidades, efectivo recibido y conteo de caja.
  - `TicketDetailDrawer.jsx` — drawer lateral de detalle de ticket con reimpresión y anulación en dos toques.
