---
name: "Turbo POS"
description: "Sistema de diseño táctil y de alto contraste para puntos de venta de bebidas y suministros."
---

## Overview

Turbo POS está diseñado para mostradores de alto volumen en depósitos y tiendas de suministros de bebidas (refrescos, agua purificada, isotónicos y ventas por caja o unidad). La interfaz prioriza la velocidad táctil en tablet, la legibilidad inmediata de precios, stock y totales numéricos, y una jerarquía limpia que separa el catálogo de productos del ticket de cobro.

El estilo visual combina un **Moderno Corporativo Limpio** con **Capas Tonales Suaves**: superficies frías y nítidas inspiradas en cámara fría, un azul glaciar saturado para acciones de cobro y un rojo carmesí reservado para alertas de inventario bajo, cancelaciones y diferencias en caja.

## Colors

La paleta parte de una superficie fría (`#F7FAFD`) que evita el deslumbramiento en turnos largos de mostrador, acompañada de **Azul Glaciar** (`#00507D` / `#0369A1`) para el flujo principal de venta y **Carmesí** (`#9D000D` / `#C7121A`) como acento de alerta y acción destructiva. Los estados operativos (`success` y `warning`) comunican disponibilidad de inventario y cuadre de caja.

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
  dark:
    primary: "#94CCFF"
    on-primary: "#003352"
    primary-container: "#0369A1"
    on-primary-container: "#CBE4FF"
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

El sistema usa una retícula fluida de 12 columnas pensada para tablet táctil (`768px`–`1024px`) con soporte responsivo hacia escritorio y móvil. Las zonas de cobro mantienen objetivos táctiles amplios (mínimo `44px` de alto) y una escala estricta de `4px` / `8px` para que tarjetas de producto, filas de ticket y paneles de arqueo se alineen sin ruido visual.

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

## Elevation & Depth

La jerarquía visual se construye mediante **capas tonales suaves** (`surface` → `surface-container-low` → `surface-container-lowest`) combinadas con bordes sutiles de `1px` en `outline-variant`. Se evitan sombras pesadas; únicamente los paneles flotantes de cobro y modales de confirmación usan una elevación ambiental ligera para separarse del catálogo.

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

## Voice & Content Strategy

- **Tono de voz:** Directo, operativo y claro. Sin tecnicismos innecesarios ni frases promocionales.
- **Mayúsculas:** Tipo oración (*Sentence case*) en encabezados, botones, pestañas y etiquetas (`Cobrar $420.00`, `Cerrar turno`, `Agregar al ticket`).
- **Terminología:** Usar siempre *Ticket* (no carrito), *Caja* (no registro), *Efectivo / Tarjeta / Transferencia*, y presentaciones consistentes (*Unidad*, *Six-pack*, *Caja x24*).
- **Botones de acción:** Verbo + objeto o monto (`Cobrar $384.00`, `Confirmar cierre`, `Exportar corte`).
- **Números y moneda:** Formato monetario con dos decimales y `tabular-nums` (`$1,240.50`), fechas en formato local (`03 dic 2026`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
