---
name: "NUSA TV — Cinematic Broadcast"
description: "High-contrast dark cinematic IPTV design system built for effortless desktop and elderly-accessible streaming."
---

## Overview

NUSA TV is a global IPTV web application streaming live television channels from every country alongside movies and series in a browser. The interface embodies a dark cinematic Netflix-inspired aesthetic tailored for mouse, keyboard, and elderly accessibility: crisp solid opaque surfaces, 1px structural outlines, high-contrast typography never smaller than 14px, and unmistakable 2px cyan keyboard focus indicators.

## Colors

The palette uses deep obsidian cinema backgrounds (`#0B0B0F`), charcoal surfaces (`#16161C`), and elevated card containers (`#1F1F28`) with 1px structural outlines (`#303036`). Primary Crimson (`#E50914`) drives key playback and active navigation states, while Broadcast Cyan (`#22D3EE`) denotes LIVE status and keyboard focus rings.

```yaml
colors:
  background: "#0B0B0F"
  on-background: "#FFFFFF"
  surface: "#16161C"
  on-surface: "#FFFFFF"
  surface-elevated: "#1F1F28"
  on-surface-elevated: "#FFFFFF"
  surface-hover: "#272733"
  on-surface-hover: "#FFFFFF"
  primary: "#E50914"
  on-primary: "#FFFFFF"
  primary-hover: "#F40612"
  on-primary-hover: "#0D0D0D"
  live: "#22D3EE"
  on-live: "#0B0B0F"
  text-primary: "#FFFFFF"
  text-secondary: "#A1A1AA"
  success: "#22C55E"
  on-success: "#0B0B0F"
  warning: "#F59E0B"
  on-warning: "#0B0B0F"
  outline: "#303036"
  outline-strong: "#52525B"
```

## Typography

All interface text uses **Inter** for clean legibility at distance and under browser zoom. Sizes are calibrated for elderly accessibility: body copy sits at 16px, UI labels and metadata never drop below 14px, and section/hero titles span 24px to 40px. Numbers, broadcast times, and viewer counts use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  title-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
```

## Layout & Spacing

Designed for a 1440px responsive desktop canvas with a 72px sticky header and 48px horizontal page margins. Built strictly on an 8px spacing scale (with a 4px micro-step only for thin progress bars and indicator dots). Horizontal content rows use equal-height 16:9 card grids with 16px gutters and 40px vertical section rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 48px
```

## Elevation & Depth

All containers use **solid opaque surfaces with crisp 1px outlines (`#303036`)**—never glassmorphism, backdrop blur, or neon glow blobs. Depth is communicated by stepping from `#0B0B0F` (canvas) to `#16161C` (surface) to `#1F1F28` (elevated interactive cards and menus). Keyboard focus is always a high-visibility 2px solid `#22D3EE` outline with 2px offset.

## Shapes

Cards, thumbnails, and buttons use clean 8px corners (`DEFAULT: 8px`) with 4px inner badges and pill-shaped filter chips (`9999px`) for quick category scanning.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp and immediate for mouse and keyboard navigation. Hovering a live card scales it slightly (`scale(1.03)`) over `150ms` to reveal the play overlay and quick action bar without shifting sibling layout. Respects `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Direct, broadcast-authentic copy in English using 24-hour time formats (`20:00 - 21:00`) and real international channels (`BBC One UK`, `CNN USA`, `Al Jazeera Qatar`, `NHK Japan`, `TRANS7 Indonesia`, `beIN Sports 1 France`, `Star Plus India`, `DAZN Germany`). Sentence case for program descriptions and action buttons (`Watch now`, `Add to my list`, `More info`). No emoji, no buzzwords, no placeholder text.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do** keep every text element at 14px or larger for elderly readability.
- **Do** use solid opaque surfaces (`#16161C`, `#1F1F28`) with 1px `#303036` outlines.
- **Do** show a 2px `#22D3EE` keyboard focus ring on focusable controls.
- **Don't** use `backdrop-blur`, glassmorphism, purple-blue gradients, emoji, or `lorem ipsum`.
