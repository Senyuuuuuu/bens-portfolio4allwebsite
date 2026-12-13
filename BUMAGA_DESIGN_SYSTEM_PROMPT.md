# BUMAGA BRUTALIST-POP ZINE — DESIGN SYSTEM & ANALYSIS PROMPT

> Generated from the uploaded reference layout (`DIGITAL БЮРО BUMAGA`) to analyze its color palette, visual rhythm, typography, and component system for **Benyamin Namtalashvili's Portfolio** (`TEST PORTFOLIO`).

---

## 1. Visual Vibe & Design Philosophy

**Aesthetic**: **Neo-Brutalist Pop / Editorial Zine / Sticker-Punk Agency**
It rejects safe, muted SaaS minimalism in favor of high-energy, tactile contrast:
- **Crisp paper-grid light canvases** alternating abruptly with **void-black (`#141414`) sections**.
- **Sawtooth / zig-zag / torn-paper dividers** separating every light ↔ dark shift so the page feels like physically cut stationery layered over an orange studio mat.
- **Overlapping tilted sticker pills** placed *directly on top of* giant tight-tracked grotesque headlines (creating playful depth and instant scannability).
- **Hard offset shadows** (`5px 5px 0 #141414`) and thick solid ink borders (`2px–2.5px solid #141414`) instead of soft blurred drop shadows.
- **Playful retro-digital micro-stickers**: pixel hearts, pixel invaders, lightning bolts, four-point stars, and smiling badges scattered sparingly in dark bands.

---

## 2. Extracted Color Palette

| Token | Hex | Role |
|---|---|---|
| `--bm-tangerine` | `#FF6B00` | Outer showcase frame, primary action highlights, hero accent |
| `--bm-paper` | `#F4F4F2` | Primary light section canvas (paired with faint square grid lines) |
| `--bm-surface` | `#FFFFFF` | Clean inner cards, browser frames, bright text on dark bands |
| `--bm-ink` | `#141414` | Primary typography, thick borders, hard shadows, dark band backgrounds |
| `--bm-pink` | `#FF6EC7` | Bubblegum sticker pill, folder tab variant, hero display accent |
| `--bm-lime` | `#B6F023` | Acid lime sticker pill, status tags, metrics accent |
| `--bm-cobalt` | `#4D5BFF` | Electric indigo CTA pills, active links, folder tab variant |
| `--bm-yellow` | `#FFE600` | Cyber yellow ticker tape, warning/highlight pills, folder tab variant |

### Background Grid Pattern
```css
background-color: #F4F4F2;
background-image:
  linear-gradient(to right, rgba(20, 20, 20, 0.055) 1px, transparent 1px),
  linear-gradient(to bottom, rgba(20, 20, 20, 0.055) 1px, transparent 1px);
background-size: 28px 28px;
```
On dark (`#141414`) bands, swap grid line color to `rgba(255, 255, 255, 0.06)`.

---

## 3. Typography System

- **Display / Headlines**: `Plus Jakarta Sans` (weight `800`), tight tracking (`-0.04em`), tight leading (`0.96–1.05`), bold uppercase or sentence-case with **overlapping pill stickers** sitting over line breaks.
- **Editorial Accent**: `Playfair Display` (italic, `700`) for selective contrast words inside headlines.
- **Mono / Metadata / URLs**: `Space Mono` / `JetBrains Mono` (`700`, uppercase, `0.06em` tracking) for case study numbers, browser address bars, badges, and spec labels.

---

## 4. Signature UI Components

1. **Zig-Zag / Sawtooth Edge Dividers**
   Full-width repeating SVG triangles bridging `#F4F4F2` ↔ `#141414` sections without soft gradients.
2. **Sticker Pills (`.bm-sticker`)**
   Rounded-full capsules (`border: 2px solid #141414`, `box-shadow: 3px 3px 0 #141414`), slight alternating rotation (`-2deg`, `+2deg`, `-1deg`), bold mono/display labels in lime, pink, yellow, cobalt, or tangerine.
3. **Crossed Diagonal Marquee Tapes**
   Two full-bleed ticker ribbons crossing in an X (one `#FFE600` with `#141414` text/logos, one `#141414` with `#FFFFFF` text/logos), angled at `±2.5deg` to break the vertical grid.
4. **Color-Coded Folder Case-Study Cards**
   Rounded tab folders (pink, lime, yellow, cobalt, tangerine) where product photos or website screenshots **peek out from the top** of the colored folder body.
5. **Hard-Shadow Browser Showcase Frame**
   A crisp `#FFFFFF` browser frame with `2.5px solid #141414`, `6px 6px 0 #141414`, colored traffic-light dots, monospace live URL bar, and a bold `#FFE600` / `#B6F023` **"Visit Live Website ↗"** button.
6. **Framed Color-Block Portraits / Feature Cards**
   Monochrome or high-contrast photography placed inside thick saturated frames (`6px` solid pink/lime/cobalt/orange borders).
7. **Interlocking Tilted Contact Pills**
   Stacked diagonal pill buttons (yellow, cobalt, lime, pink) with embedded icons for quick social/contact links in the FAQ/footer zone.

---

## 5. Copy-Paste Master Prompt (For Analyzing or Redesigning Any Page)

```markdown
You are a Creative Director & Senior UI Engineer redesigning a portfolio web page
using a **Neo-Brutalist Pop / Editorial Zine** design system inspired by the
"DIGITAL БЮРО BUMAGA" aesthetic.

### Color Tokens
- Outer Mat / Brand Fire: #FF6B00 (Tangerine)
- Light Paper Canvas: #F4F4F2 with 28px subtle square grid (rgba(20,20,20,0.055))
- Dark Section Canvas: #141414 with 28px subtle grid (rgba(255,255,255,0.06))
- Card Surface: #FFFFFF
- Ink / Borders / Shadows: #141414
- Pop Stickers: Pink #FF6EC7 | Lime #B6F023 | Cobalt #4D5BFF | Yellow #FFE600

### Layout & Component Rules
1. Alternate high-contrast #F4F4F2 paper-grid bands with #141414 dark bands.
2. Separate light ↔ dark bands using crisp repeating sawtooth/zig-zag SVG edges.
3. Use 2px–2.5px solid #141414 borders and hard offset shadows (5px 5px 0 #141414).
   Avoid muddy blurred shadows on content cards.
4. Pair bold tight-tracked Plus Jakarta Sans (800) headlines with tilted, colorful
   capsule sticker badges (#B6F023, #FF6EC7, #FFE600, #4D5BFF, #FF6B00).
5. Frame live website screenshots inside crisp brutalist browser windows with
   a monospace URL bar, live status indicator, and a bold "Visit Live Site ↗" CTA.
6. Use saturated color-coded metric/folder cards so every section reads instantly.
7. Maintain full responsiveness and accessibility: high text contrast (#141414 on
   yellow/lime/pink, #FFFFFF on cobalt/#141414) and zero horizontal overflow.

### Design Analysis Checklist
- Does every light/dark transition feel intentional and tactile?
- Do sticker pills guide the eye to the 3–4 most important metrics/actions?
- Are all live URLs clickable, verified, and opening in a new tab with rel="noopener"?
- Does each case study balance high-energy pop accents with clean readability?
- Are custom animations lightweight (transform/opacity only, 60fps)?
```
