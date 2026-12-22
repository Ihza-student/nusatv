---
name: "NUSA TV"
description: "10-foot dark cinematic Smart TV design system engineered for D-pad navigation and high-contrast elderly accessibility."
---

## Overview

**NUSA TV** is a global IPTV streaming interface built for 10-foot Smart TV and Android TV viewing at 1920x1080 resolution. The visual language is **dark cinematic**—deep obsidian grounds, elevated charcoal surfaces, crisp white focus rings, and a restrained Netflix-inspired red accent reserved for primary actions and live broadcast indicators.

Designed for **D-pad remote control only** (Up, Down, Left, Right, OK, Back) and **elderly accessibility**, every typographic role stays at or above 20px, body copy sits at 24px, and every focusable card or button communicates selection unmistakably with a 1.08x scale lift, 4px solid white border, soft red glow shadow, and 100% opacity against 70% unfocused neighbors.

## Colors

The palette pairs an obsidian background (`#0B0B0F`) with layered charcoal surfaces (`#16161C` and `#1F1F28`) so light text never halates. Primary red (`#E50914`) drives primary CTAs and live broadcast badges, while cyan (`#22D3EE`) highlights secondary live states. All text and interactive pairs meet high-contrast legibility for 10-foot viewing.

```yaml
colors:
  background: "#0B0B0F"
  surface: "#16161C"
  surface-elevated: "#1F1F28"
  primary: "#E50914"
  on-primary: "#FFFFFF"
  secondary: "#22D3EE"
  on-secondary: "#0B0B0F"
  on-surface: "#FFFFFF"
  on-surface-secondary: "#A1A1AA"
  success: "#22C55E"
  on-success: "#0B0B0F"
  warning: "#F59E0B"
  on-warning: "#0B0B0F"
  outline: "#303036"
  focus-ring: "#FFFFFF"
```

## Typography

**Inter** is used across all display, headline, body, and label roles for its tall x-height, open apertures, and unambiguous numeral shapes (`tabular-nums` on clocks, schedules, and viewer counts). No text element in the TV interface ever drops below `20px`; body copy is `24px` and row headers are `32px` bold.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 64px
    fontWeight: 800
    lineHeight: 72px
    letterSpacing: -1.0px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Inter"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 30px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0.25px
  label-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0.25px
```

## Layout & Spacing

The canvas is a fixed **1920x1080** 10-foot TV viewport with a **48px overscan safe area** on all edges. A persistent vertical left navigation rail sits at **96px** collapsed (expanding to **280px** when focused), leaving the main content stage for the `1920x720` hero billboard and horizontal 16:9 content carousels showing ~6.5 cards per row so off-screen continuation is unmistakable.

```yaml
spacing:
  xs: 8px
  sm: 16px
  md: 24px
  lg: 32px
  xl: 48px
  2xl: 64px
```

## Elevation & Depth

Depth is communicated through tonal surface steps (`#0B0B0F` → `#16161C` → `#1F1F28`) and an explicit **D-pad Focus System**:
- **Focused state**: `1.08x` scale, `4px` solid `#FFFFFF` border with `12px` radius, soft red glow shadow (`0 12px 36px rgba(229, 9, 20, 0.45), 0 8px 24px rgba(0, 0, 0, 0.8)`), elevated z-index above neighbors, and `100%` opacity.
- **Unfocused cards**: `70%` opacity so the active D-pad target commands immediate attention across the room.
- **No fake glassmorphism or backdrop blur** on UI chrome; use solid dark scrims and linear directional gradients for hero readability.

## Shapes

Cards, thumbnails, and focus rings use a consistent `12px` (`rounded-md`) corner radius. Primary buttons use `12px` corners, while live status pills and progress bars use `9999px` (`rounded-full`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

D-pad focus transitions are crisp and immediate (`150ms ease-out`) on `transform`, `opacity`, and `box-shadow` so remote navigation feels responsive without sluggishness. Live broadcast dots pulse gently to signify active real-time streams.

```yaml
motion:
  focus-scale:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  sidebar-expand:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is direct, concrete, and scannable from 10 feet away:
- **Action labels**: Verb-first (`Watch Now`, `Add to Favorites`, `Resume`), never generic (`OK`, `Submit`).
- **Live metadata**: Channel name, current program title, 24-hour time range (`20:00 - 22:00`), and realistic viewer counts (`142K watching`) with `tabular-nums`.
- **Accessibility**: Zero thin grey text, zero truncated-to-unreadable labels, and clear country + language context for global channels.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
