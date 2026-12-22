---
name: "NUSA TV — Cinematic Dark"
description: "High-contrast dark-mode Android TV & mobile streaming design system tailored for elderly accessibility, 48dp+ touch targets, and global live IPTV."
---

## Overview

**NUSA TV** is a global IPTV Android streaming application delivering live television channels from every country alongside movies and series. The interface follows a dark cinematic streaming aesthetic inspired by Material 3 and leading mobile video apps, engineered specifically for elderly accessibility: high-contrast typography at 14sp minimum, generous touch targets (48dp–56dp), clear active states, and zero decorative clutter or glassmorphism.

## Colors

The palette is strictly dark-first to reduce eye strain during living-room and evening viewing while maintaining WCAG AA contrast across every surface tier.

- **Background & Surfaces:** Deep charcoal `#0B0B0F` forms the canvas, stepping up to `#16161C` for cards and navigation chrome, and `#1F1F28` for elevated mini-players and active chips.
- **Primary Red (`#E50914`):** Reserved for primary playback actions, active navigation indicators, live progress bars, and selected filter chips.
- **Live Cyan (`#22D3EE`):** Used for live broadcast indicators and viewer-count accents on live channel cards.
- **Text & Outlines:** Crisp `#FFFFFF` primary text and `#A1A1AA` secondary text paired with `#303036` outlines for clear structural separation without heavy drop shadows.
- **Status:** `#22C55E` (success) and `#F59E0B` (warning) are reserved strictly for stream health and status indicators.

```yaml
colors:
  primary: "#E50914"
  on-primary: "#FFFFFF"
  live-cyan: "#22D3EE"
  on-live-cyan: "#0B0B0F"
  background: "#0B0B0F"
  on-background: "#FFFFFF"
  surface: "#16161C"
  on-surface: "#FFFFFF"
  surface-elevated: "#1F1F28"
  on-surface-elevated: "#FFFFFF"
  on-surface-secondary: "#A1A1AA"
  success: "#22C55E"
  on-success: "#0B0B0F"
  warning: "#F59E0B"
  on-warning: "#0B0B0F"
  outline: "#303036"
  scrim: "#000000"
```

## Typography

**Inter** handles display and section headings for strong geometric clarity, while **Roboto** serves body copy, channel metadata, and navigation labels—matching native Android legibility. To support elderly users, no text anywhere in the application is smaller than `14px` (14sp).

```yaml
typography:
  display-sm:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.3px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Roboto"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Roboto"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Roboto"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Roboto"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
```

## Layout & Spacing

Designed for a `412x915` dp Android portrait viewport with thumb-reachable controls and a strict 4px/8px grid. Interactive targets are at least `48px` tall, with primary hero actions at `56px` tall. Horizontal carousels use `16px` page margins and `12px` card gaps.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 28px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on tonal surface stepping (`#0B0B0F` -> `#16161C` -> `#1F1F28`) and crisp `1px` `#303036` outlines. Glassmorphism, backdrop blur, and glowing neon shadows are strictly prohibited to preserve sharp contrast for low-vision and elderly users.

## Shapes

Thumbnails and hero cards use `12px` corners (`rounded-md`), buttons and country tiles use `12px` or `8px`, and filter chips and status pills use `9999px` (`rounded-full`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and understated—`120ms` for tap feedback and state changes. No decorative looping animations, except for the functional live-broadcast indicator dot on active live badges.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is direct, plain-spoken, and action-oriented. Use sentence case for program descriptions and button labels (`Watch now`, `Add to favorites`, `See all`). Channel names and program titles appear verbatim with real broadcast times (`20:00 - 21:00 - 48 min left`) using tabular numerals.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
