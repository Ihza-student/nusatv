---
name: "NUSA TV"
description: "Dark cinematic desktop IPTV design system built for high-density media browsing, broadcast telemetry, and elderly-friendly keyboard and visual accessibility."
---

## Overview

NUSA TV is a global IPTV desktop application for Windows and macOS streaming live TV channels, movies, and series. The visual language follows a dark cinematic streaming aesthetic inspired by Netflix desktop, Plex, and Jellyfin, paired with strict accessibility standards for elderly users: crisp contrast, clear 15px body and 13px label sizing (with an accessible Large Text mode), 2px cyan keyboard focus rings, and zero decorative clutter.

All surfaces are solid, opaque tonal layers separated by 1px structural outlines. Never use backdrop-blur, fake glassmorphism, purple-blue gradients, emoji, or placeholder text.

## Colors

The palette anchors on deep obsidian `#0B0B0F` for the main canvas, `#16161C` for structural panels and cards, and `#1F1F28` for elevated interactive controls and menus. Primary brand red `#E50914` drives primary playback actions and active indicators, while `#22D3EE` cyan is reserved strictly for LIVE broadcast badges and keyboard focus outlines.

- **Background (`#0B0B0F`):** Main application viewport and media canvas.
- **Surface (`#16161C`):** Window chrome, sidebars, right channel guide, and card bodies.
- **Elevated (`#1F1F28`):** Hover states, active menu items, search input, and context menus.
- **Primary (`#E50914`):** Primary CTA buttons ("Watch now"), active nav underline, and live progress indicators.
- **Live (`#22D3EE`):** LIVE broadcast badges and 2px keyboard focus outlines.
- **Success (`#22C55E`) & Warning (`#F59E0B`):** Source connection health and stream buffer status only.

```yaml
colors:
  background: "#0B0B0F"
  on-background: "#FFFFFF"
  surface: "#16161C"
  on-surface: "#FFFFFF"
  elevated: "#1F1F28"
  on-elevated: "#FFFFFF"
  primary: "#E50914"
  on-primary: "#FFFFFF"
  live: "#22D3EE"
  on-live: "#0B0B0F"
  secondary: "#A1A1AA"
  on-secondary: "#0B0B0F"
  success: "#22C55E"
  on-success: "#0B0B0F"
  warning: "#F59E0B"
  on-warning: "#0B0B0F"
  outline: "#303036"
```

## Typography

All interface text uses **Inter** with `tabular-nums` for broadcast times, channel counts, bitrates, and remaining durations. Desktop density uses 15px body text, 13px labels, and 20–32px titles, with an explicit Large Text accessibility mode toggle in the interface.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Built for a `1920x1080` desktop window with a strict 8px spacing scale (4px half-step for compact badge padding). Fixed-width resizable structural regions surround a fluid center media canvas: 36px custom window title bar, 64px primary toolbar, 260px collapsible left sidebar, 320px right channel guide, and 32px bottom status bar.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is established through solid tonal stepping (`#0B0B0F` -> `#16161C` -> `#1F1F28`) and crisp `1px` `#303036` borders. Elevated overlays (such as right-click context menus and hovered media cards) use `#1F1F28` with a subtle dark drop shadow and `#303036` border—never translucent blur.

## Shapes

Media thumbnails and UI controls use restrained, functional corner radii: `4px` for compact badges and progress bars, `6px` for buttons and inputs, `8px` for 16:9 media cards and panels, and `9999px` for status dots and user avatars.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp and immediate. Card hover states scale smoothly (`scale(1.03)`) over 150ms without shifting sibling layout, and focus outlines appear instantaneously on keyboard navigation.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is direct, scannable, and broadcast-accurate. Use sentence case for program descriptions, buttons, and menu items ("Watch now", "Add to favorites", "Add source"). Display real-world broadcast channel names, realistic program titles, 24-hour time ranges (`20:00-21:00`), and concrete telemetry (`Connected - 12.4 Mbps`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
