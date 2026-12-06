# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Single-page personal portfolio for Afham Ayub. Hand-written semantic HTML, CSS and vanilla
JavaScript — **no build step, no framework, no package.json, no npm dependencies**. All shipped
source lives in `dist/` (which is both the source directory and the deploy root).

`AGENTS.md` holds the design rules for this project (8px spacing scale, CSS variables, no React /
Tailwind / extra dependencies, reduced-motion support, responsive checks). Follow it.

## Commands

Serve `dist/` with any static server and open the printed URL:

```powershell
python -m http.server 4173 --directory dist
```

There is no lint, test or build command. Verification is manual: load the page, check desktop /
tablet / mobile widths, check the console for errors, and check behaviour with
`prefers-reduced-motion: reduce` emulated (the scroll engine takes a completely different path when
it is on).

### Cache busting is manual

`dist/index.html` links each asset with a hand-written query string
(`styles.css?v=journey-wipe-1`, `script.js?v=energy-1`). After changing a CSS or JS file, bump its
`?v=` token in `index.html`, or the hosted page will serve a stale copy.

## Deployment

- `.openai/hosting.json` publishes `dist/` as a static site.
- `dist/.nojekyll` + `dist/README.md` support GitHub Pages at `afhamyub.github.io/Portfolio`.
- Git history tracks only `dist/` and `.gitignore`; screenshots, `.sites-runtime/` (gitignored
  scratch QA scripts and captures) and `.playwright-mcp/` are local scratch, not deliverables.

## Architecture

### One scroll engine owns all motion (`dist/script.js`, ~800 lines)

Everything scroll-linked runs through a single `requestAnimationFrame` loop. Do not add independent
rAF loops, scroll listeners that animate, or a scrolling library — hook into this instead.

- `measure()` — reads layout once per resize/font-load and writes CSS custom properties
  (`--hero-height`, `--about-height`, `--portal-travel`, pin heights) plus a `geometry` object of
  scroll offsets. It also decides `horizontal` (whether the Work gallery becomes a scroll-driven
  horizontal timeline: desktop width > 820px, height ≥ 440px, motion allowed). Re-measure via
  `scheduleMeasure()`, never by calling `measure()` directly from an event.
- `targets()` — converts `scrollY` into four normalized 0→1 scene progress values:
  `hero`, `portal`, `work`, `journey`.
- `render(time)` — eases `state` toward `targets()` with an exponential (frame-rate independent)
  lerp and paints every scene. It self-schedules while anything is unsettled, then stops. Request a
  frame with `requestRender()`.
- **Custom damped scrolling**: on fine-pointer desktops with motion enabled (`canLockScroll()`),
  `wheel` and keyboard events are `preventDefault`ed and routed through `setScrollTarget()` /
  `smoothScrollTick()`, which drive `window.scrollTo` itself. On touch, narrow viewports, or with
  reduced motion, native scrolling is left alone. Any new scroll-affecting feature must work in both
  modes.
- `reduced` (from `matchMedia('(prefers-reduced-motion: reduce)')`) is live — the listener re-runs
  `measure()`, stops the intro, the smooth scroller and the charm physics. New animation must branch
  on it rather than assume motion.

Also in this file: the intro lockup, the SVG mask "portal" zoom over the About section (it samples
rendered font metrics so the zoom lands inside the letterform), seeded canvas starfields gated by
`IntersectionObserver`, the draggable Spider-Man crochet charm (pointer physics), the knight-movement chess
study, the Candy Crush board, the custom cursor, and the mobile menu.

### Companion scripts

- `dist/journey-energy.js` — exposes `window.createJourneyEnergy(canvas)`, a WebGL fragment-shader
  energy field for the Journey timeline. It returns `{draw, resize}` and does **not** schedule
  itself; `script.js` owns its timing. Falls back to a CSS class (`energy-fallback`) with no WebGL.
  It must be loaded before `script.js`.
- `dist/journey-text.js` — self-contained IIFE that wraps timeline words in spans for a line-wipe
  reveal, keeping the original heading/paragraph semantics, and skips the wrapping entirely under
  reduced motion.
- `dist/footer-crew.js` — self-contained IIFE for the sketchbook footer: it measures `Baunk`, builds
  the AFHAM wordmark and its crew of characters as one SVG, and owns **its own** `requestAnimationFrame`
  (eye tracking, blinks, drifting doodles, 8 fps line boil). That loop is the one exception to the
  single-engine rule above — nothing in it is scroll-linked — and it runs only while the footer is on
  screen and the tab is visible, never under reduced motion. Because the built SVG is taller than the
  markup it replaces, it dispatches a `resize` event so `script.js` re-measures; without that the
  damped scroller clamps short of the page's new bottom.

### CSS (`dist/styles.css`)

One minified-style stylesheet written in very long lines — one rule per line, grouped by section.
Keep that formatting when editing. The token set lives in `:root`: colors (`--ink`, `--charcoal`,
`--paper`, `--muted`, `--line`), the 8px spacing scale (`--space-1` … `--space-12`), `--pad`
(a `clamp()` gutter), font stacks (`--sans`, `--display`, `--serif`, `--mono`), `--radius` and the
easings `--ease` / `--squish`. Use these rather than literal values.

Breakpoints already in use — reuse them instead of inventing new ones: `max-width: 1100px`,
`820px`, `580px`, several short-viewport `max-height` queries (pinned sections need them), plus
`@media(pointer:fine)` and `@media(prefers-reduced-motion:reduce)`.

Local display fonts (`Baunk`, `Glusp`, `Nafta`) are `@font-face`-loaded from `dist/assets/fonts/`.
`script.js` re-measures on `document.fonts.ready`, so font swaps must not be assumed instant.

### Assets

`dist/assets/` holds both originals and downscaled variants (`*-512.jpg`, `*-720.jpg`,
`*-224.png`); `index.html` references the small ones with explicit `width`/`height`, `decoding`,
and `loading`/`fetchpriority` hints. Keep those attributes — `measure()` depends on stable layout.

`dist/vendor/anime.umd.min.js` is vendored but **currently unreferenced**; the README's claim about
Anime.js is stale. Do not start depending on it without a reason.

### Content

`portfolio-personal-info.txt` (repo root, untracked) is the source of truth for biography, project
and copy details. Check it before writing or changing page copy.
