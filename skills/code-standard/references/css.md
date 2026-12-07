# CSS

Read with `SKILL.md` §2. MUST/NEVER = hard rule; SHOULD = default.

## Maintenance

- **Tokens first**: every color, radius and shadow is a custom property on `:root`.
  Components use tokens only, never raw hex.
- Reskin: keep the existing token names and change their values, so components restyle
  without edits; add tokens only for new roles.
- **Theme**: follows the OS until the user picks one. A toggle (top right) sets
  `data-theme="light|dark"` on `<html>` and stores it in `localStorage["theme"]`, the
  same key in every app on the origin, so one choice carries across them. Light tokens
  on `:root`; dark ones under `@media (prefers-color-scheme: dark) { :root:not([data-
  theme="light"]) }` and again under `:root[data-theme="dark"]`, each with
  `color-scheme`. Apply the saved choice from a script in `<head>`, so the page never
  flashes the wrong theme. Check both themes before calling it done.
- Few, reusable component classes (`.btn`, `.btn.primary`, `.seg`, `.toggle`, `.pill`,
  `.banner`, `.box`); a variant is a second class, not a copy.
- Style by class, state by attribute: `[aria-pressed="true"]`, `[aria-checked="true"]`,
  `[aria-sort]`, `tr.pending`. The markup already carries the state, so no extra classes.
- `[hidden] { display: none !important; }` once, so `hidden` always wins over `display:
  flex`.
- Layout with flex and grid plus `gap`; no margins for spacing between siblings, no
  floats.
- NEVER use `100vh` or leave body height unset under CSS `zoom`; use `html { height:
  100% }` + `body { min-height: 100% }`, or the background tiles.
- Flat selectors (one or two levels). No `!important` except the `[hidden]` rule.
- MUST: a visually hidden input (`opacity: 0` over boxes) also sets it for `:disabled`;
  a later `input:disabled { opacity }` rule otherwise shows it.
- MUST: a visually hidden class (`.sr-only`) sets `top: 0` and `margin: 0`; left in flow after
  a `100dvh` shell it makes the page scroll.
- Order in the file: tokens, base, layout, components, states, media queries.

## Performance

- System font stack (`system-ui, sans-serif`; `ui-monospace, monospace`), or a
  self-hosted `.woff2` (`assets/fonts/`: Bricolage Grotesque, JetBrains Mono, OFL) with
  `font-src 'self'` in the CSP. Never a font CDN; a strict CSP blocks it silently.
- Animate only `transform` and `opacity`, and only in answer to a user action.
- `position: sticky` for table headers instead of JS scroll handlers.
- Long values: `overflow: hidden; text-overflow: ellipsis; white-space: nowrap` plus a
  `title`, not JS truncation.
- One `<style>` block or one shared file; no CSS-in-JS.

## Security

- No `@import` or `url()` to third-party hosts (it leaks visits and can break offline).
- Never build CSS from user input (`style` attributes from data); use fixed classes.

## Dense tool layout (default for internal tools)

- Body 13px, rows ~34px, controls 30px high, header bar 48px, table header sticky, one
  line per row.
- Look: the site's colours, Bricolage Grotesque + JetBrains Mono,
  dotted background, `TEAM/SITE` mark and moon theme button in the header; all in
  `ui.css`, so a page only uses its classes.
- Table pages: the window scrolls, not the box. Header, banner and toolbar go in
  `.stick` (full width, sticks on top), the table's column titles stick under it
  (`stickyTop` in `ui.js`); the background is fixed. Phone width: nothing sticks.
- MUST: `-webkit-tap-highlight-color: transparent` on buttons, links, labels, and no
  outline on `:focus:not(:focus-visible)`: a tap on a phone shows no blue box, while
  keyboard focus still does (`ui.css` has it).
- Header icon buttons (theme, tools): transparent at rest AND on hover; hover turns
  the icon `--accent`. NEVER a box, fill or outline on hover.
- Dialog: `<dialog>` with `.dhead` (`.kicker`, `h2`, `.dclose` ✕), `.dbody`, `.drow`
  (primary first, then Cancel).
- Every card/dialog has a `.kicker`: the feature the user opened, named as its
  button says ("Settings", "Upload"), detail after " · ". Kicker 11px,
  title 20px on every card; the title says what to do. A text field never
  autofocuses (it pops the phone keyboard); the user taps it.
- A control that cannot act in the current state is hidden, not dimmed.
- Wrap toolbars with `flex-wrap`; at phone width only the table box scrolls sideways.

## Based on (copied, not linked; don't fetch these while using the skill)

- MDN: CSS custom properties, `prefers-color-scheme`; web.dev Core Web Vitals
