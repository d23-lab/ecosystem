# D23. Design System / v1.0
Normative implementation baseline. See tokens.json and tokens.css in packages/design-system.

## Theme and roles
Apply data-d23-theme="light" or "dark" on an owned shell or intentional section. Inherit semantic foreground, background, muted, border and action tokens. Do not set global dark mode on embedded content or document proofs. Theme boundaries must set both foreground and background. Decorative Silver rules on light are allowed only when not essential to understanding. Functional colours must be scoped, accessible and paired with explicit labels.

## Components
| Component | Required behaviour |
|---|---|
| Header | Wordmark links home; direct navigation; current page indicated by text/underline; mobile menu keyboard usable. |
| Primary button | Solid inverse surface, square corners, 44 px preferred minimum target, 12–16 px horizontal padding; visible focus; clear verb. |
| Secondary button | Transparent background, 1 px contrasting border; same target and states. |
| Text link | Underline in prose; meaningful label; external destination indicated where useful. |
| Input/search | Visible label, 44 px preferred height, contrast border; placeholder not sole label; accessible clear and error states. |
| Entry/list | Title first, summary second, metadata last; thin divider rather than nested cards; predictable click target. |
| Table | Semantic header cells, aligned numbers, horizontal scrolling only within wrapper; explicit empty state. |
| Status | Text + icon or shape; no colour-only distinction; live announcements for async updates. |
| Dialog | Labelled modal, focus trap, Escape, return focus, explicit actions. |
| Image | Responsive, intrinsic dimensions, meaningful alt or decorative empty alt, caption where relevant. |
| Loading | Stable layout, plain status; avoid indefinite decorative motion; errors offer retry where applicable. |

## Responsive and accessibility
Target WCAG 2.2 AA: normal text >=4.5:1; large text >=3:1; essential non-text UI >=3:1. Test keyboard operation, logical headings, skip links, labels, live regions, reduced motion and focus visibility. Aim for 44x44 CSS px targets; never fall below applicable AA requirements except permitted exceptions. At 320 CSS px and 200% zoom no page-wide horizontal overflow except genuinely two-dimensional content in its own scroll region. Focus outline 2 px with 3 px offset, chosen for current theme. Do not remove outlines. Check at 390, 768, 1280 and 1440 px. Do not use fixed-height text containers.

## Typography and assets
Use the roles in BRANDBOOK.md. Font files are not included in this kit; obtain official licensed assets, verify weights and Latin/Spanish glyph coverage, self-host with font-display: swap, record versions/licenses, and test actual rendering. Archivo Black is not a variable 900-weight family; map its single intrinsic heavy face correctly in @font-face. Do not request synthetic bold. System fallback is permitted until the actual font is installed. Mark wordmark artwork provisional until optical proof.

## Reference pages and testing
Create /design/ or a local reference route showing both themes, header, typography, controls, cards/list rows, search, table, status, focus, errors and empty states. Use synthetic data only. Keep screenshot baselines at mobile and desktop, document approved visual changes, and use automated accessibility checks plus manual keyboard/zoom checks. Run frozen install, pnpm check, pnpm test, D23_PAGES=true pnpm build, Press Chromium E2E and route verification. Verify CMS content editing and draft exclusion where applicable. Do not bless changed screenshots without review. PDF/print manual proof remains separate from browser tests.

## Migration
First add package and reference route; then Archive, then Press chrome, then future Library and Atlas. Do not combine feature work with large redesigns. Preserve all editorial text and CMS schemas. Never restyle user publications as brand UI. Use CSS variables across Astro/React; avoid framework-specific duplicate tokens. tokens.json is canonical; tokens.css mirrors it. Add a consistency test during integration. Existing package exports and CI must be checked before wiring imports.
