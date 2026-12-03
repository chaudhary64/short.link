# Stylesheet layout

`src/index.css` is the **only** stylesheet `main.jsx` imports. It pulls every
other file in one explicit order. Nothing else should be imported from
JavaScript.

```
src/
  index.css              ENTRY — the ordered @import list + global html/body
  styles/
    tokens.css           design tokens (single palette, light + dark)
    base.css             box-sizing, scrollbars, text utilities (.g-tnum/.g-right)
    layout/
      app-shell.css      sidebar, nav, top bar, account menu
      page-frame.css     page header + content column
      footer.css         .g-foot* — brand, link columns, bar, back-to-top
    primitives/          the shared kit — reused by every page
      surfaces.css       panels, cards, bars
      marketing-core.css .m-eyebrow / .m-brand / .m-btn — shipped in the entry
                         so the error surface can use them (see below)
      buttons.css        .btn / .ui-btn / .g-btn
      forms.css          inputs, selects, fields, OTP
      badges.css         badges, status pills, squares, chips
      row-actions.css    .g-op* row action buttons
      table.css          .g-table*, column widths, destination cells
      toolbar.css        search, filters, tabs, sort, controls
      feedback.css       empty states, error states, toasts, skeletons
      menus.css          dropdowns
      dialogs.css        sheets, modals, QR tile
    pages/               page-specific rules ONLY
      dashboard.css      metrics row
      links.css          links table cards (mobile)
      analytics.css      break rows, bars, chart tooltips
      settings.css       the settings screen
    responsive.css       all @media breakpoints
    motion.css           prefers-reduced-motion opt-outs
    auth.css             login / signup / verify / forgot-password
    errors.css           .err-shell error surface — STATIC, ships in the entry
    marketing.css        landing page + 404 (lazy, own chunk)
```

## Why not one file per page

A pure page split would duplicate the shared `.g-*` / `.ui-*` kit into every
page and let the copies drift. The split here is by **layer**, and `pages/`
holds only what genuinely belongs to one screen:

| Layer | Changes when |
| --- | --- |
| `tokens.css` | you redesign — **start here**, most of a restyle lands in this one file |
| `primitives/` | a shared component changes |
| `pages/` | one screen's layout changes |
| `layout/` | the shell chrome changes |

## The order is load-bearing

Later files override earlier ones at equal specificity. **Append a new file at
the bottom of its group, never in the middle.** `responsive.css` and
`motion.css` are last on purpose: media queries and reduced-motion overrides
must win.

## Breakpoints

Two things, and they do not meet:

- **`responsive.css`** holds the layout queries, written as plain
  `@media (max-width: 860px)`. Literal widths, because a theme token cannot be
  read inside a media prelude — `@media (width >= var(--breakpoint-xs))` is
  invalid and never matches, and `@variant` only applies inside a rule, so
  wrapping these blocks would move them in the cascade.
- **`index.css`** declares the two stops that could plausibly back a utility
  (`--breakpoint-xs` 380px, `--breakpoint-2xl` 1200px) in an `@theme` block at
  the tail. Component widths (520 footer, 560 signup split, 860 nav, 980 auth)
  are one component each; naming them would add an indirection and no reuse.

Adjacent pairs are 1px apart on purpose — 639/640, 960/961, 1023/1024 — so a
two-way split has no gap and no overlap. Do not "tidy" them into a single
number: at the shared boundary both blocks would apply.

## Verify CSS changes by computed style, not by eye

`design.css` was a 1094-line legacy dump that ran parallel to the token system
and won or lost rules purely by source order. It has been retired: every rule
either moved into the file that owns it, or was dropped as provably dead
(overridden everywhere it applied). `chips.css` went the same way — it had
become a junk drawer holding panels, search, modals and OTP.

That work was checked by comparing the **effective declaration for every
(selector, property)** before and after — resolving specificity and source
order, and expanding shorthands (`border`, `padding`, `background`, `font`,
`transition`, …) to longhands — until the comparison was empty. Do the same, or
expect silent regressions.

Two traps make this codebase dangerous to clean up by hand:

- **A rule can look dead and still be load-bearing.** The same selector often
  exists in two files, but the older one may be the only source of one
  property. `.g-btn`'s `text-transform: uppercase` really was dead (a later
  group in `badges.css` set it); `.g-input`'s `border-bottom` was not.
- **Selector groups wrap across lines.** Matching only the final line of a
  multi-line comma list silently drops the other selectors.

When moving rules between files, move them to the **top** of the target file.
Appending changes the winner for anything at equal specificity.

## The --g-* palette is retired

One palette now. The old `--g-*` names (`--g-paper`, `--g-ink`, `--g-red`, …)
are gone: all 56 call sites point at the semantic tokens directly. The mapping
was not a redesign — a compatibility shim already re-pointed every `--g-*` name
at a token, so the swap was a provable no-op:

| legacy | value | now |
| --- | --- | --- |
| `--g-paper` | `#f5f3ee` | `--bg` |
| `--g-ink` | `#141414` | `--ink` |
| `--g-muted` | `#6e6859` | `--ink-3` |
| `--g-red` | `#d62828` | `--danger` |
| `--g-blue` | `#1d4ed8` | `--info` |
| `--g-yellow` | `#eab308` | `--warning` |
| `--g-green` | `#1e7d4f` | `--success` |
| `--g-row-edit` | `#fff3e0` | `--warning-soft` |

`--g-line` and `--g-code-hover` had no call sites and were dropped.

Note that the legacy *values* in the middle column never actually rendered:
the shim won. That is why the substitution had to match the shim rather than
the hex nearest the old colour — `--g-muted` maps to `--ink-3`, not `--ink-4`,
even though `--ink-4` is closer to `#6e6859`. When retiring a token, find its
effective value first; the declared one may already be dead.

## The error surface is static on purpose

`errors.css` (`.err-*`) is imported by `pages/ErrorPage.jsx`, which is a
**static** import in `router.jsx`. So it lands in the entry stylesheet and the
error page needs **zero additional network requests** — it renders styled even
if the app is broken because a chunk failed to load.

A lazily-loaded `errorElement` is the wrong trade-off here: it would mean the
page you show when loading fails is itself waiting on a download.

### The shared .m-* primitives ship early, once

An `errorElement` replaces the whole route subtree, so `marketing.css` — a lazy
chunk — may never load on the error page. The four primitives the error page
reuses (`.m-eyebrow`, `.m-brand`, `.m-brand-logo`, `.m-btn` with its states)
therefore live in `styles/primitives/marketing-core.css`, which `index.css`
imports into the **entry** bundle. They are plain, unscoped marketing classes,
so they work under `.err-shell` as well as under `.m-shell`.

This replaced a verbatim copy of those blocks that used to sit inside
`errors.css`, scoped to `.err-shell`. One definition now, nothing to keep in
sync, and the entry carried the copy before, so the cost is a wash (~1.7 kB raw
in the entry, ~1.3 kB out of the lazy chunk).

Sizes that only landing pages use stay in `marketing.css`. `.m-btn-sm` overrides
`.m-btn` at **equal specificity**, so it must come after it — which the lazy
chunk guarantees, since it always loads after the entry stylesheet.

⚠️ Anything new in `marketing-core.css` also ships to the app routes. Only put
a primitive there when the error surface genuinely needs it.

### The navy tokens are global

`.m-btn` is painted with `--m-navy`. It used to come from `.m-shell`, and an
`errorElement` has no `.m-shell` ancestor, so the variable was undefined and the
primary button resolved to a transparent background with `#fff` text — it
disappeared. `--m-navy` and `--m-navy-2` now live in `tokens.css` on `:root`, so
every surface that uses them paints identically.

`pages/NotFound.jsx`, by contrast, renders **inside** `MarketingLayout` and so
inside `.m-shell`. It imports both `errors.css` (for `.err-*`) and
`marketing.css`, and it is lazy because it is a marketing route.

## marketing.css is code-split — keep it that way

`marketing.css` (~1850 lines of `.m-*`) is deliberately **not** in the entry
file. It is imported by `components/shared/MarketingLayout.jsx` and
`pages/NotFound.jsx`, both lazy route components in `router/lazyPages.js`.
Static-importing either one in `router.jsx` hoists `marketing.css` back into the
entry stylesheet and the dashboard downloads it for nothing.

Measured against the original single-bundle state:

| asset | before | after |
| --- | --- | --- |
| entry CSS (`index-*.css`) | 111.8 kB | **87.8 kB** |
| `marketing-*.css` | in the entry | **24.9 kB, separate** |

How to check a change did not regress it:

```bash
npm run build
grep -oE '<link[^>]*stylesheet[^>]*>' dist/index.html   # entry CSS only
ls dist/assets/*.css                                   # marketing-*.css must exist
ls dist/assets/ | grep -i errorpage                     # must be empty (static)
```

If `dist/assets/marketing-*.css` is missing, something is now statically
imported — find it before shipping. If an `ErrorPage-*.js` chunk reappears,
someone made the error surface lazy again.

## Adding things

| You are adding | Put it in |
| --- | --- |
| a colour, font, spacing, radius or duration | `tokens.css` — never a literal |
| a reusable component style | the matching `primitives/` file |
| chrome around every screen | `layout/` |
| something only one screen uses | `pages/<screen>.css` |
| a breakpoint | `responsive.css` |
| a marketing section | `marketing.css` (`.m-*` prefix, scoped to `.m-shell`) |
| the error surface | `errors.css` — keep it static and self-contained |

Prefer tokens (`var(--space-3)`, `var(--ink)`) over literals. A literal colour
is a bug waiting for the next theme.
