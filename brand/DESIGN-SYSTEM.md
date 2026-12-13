# D23. Design System / v1.1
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
Use the brandbook roles and the licensed WOFF2 files in packages/design-system/fonts. Import fonts.css once. Archivo Black uses intrinsic weight 400. Avoid synthetic bold and keep system fallbacks.

## Artwork

- Use packages/design-system/wordmark-positive.svg on White and wordmark-negative.svg on Absolute. Both use the Review 02 viewBox 74 0 2186 714, width to height 2186∶714. The dot centre is (2150, 355), radius 109. The D spans y=12–700. Reserve 172 artwork units on all sides outside the viewBox, or width × 172/2186.
- Archive uses a 96 CSS px positive home link and a 64 CSS px negative footer home link. Scale proportionally down to 64 CSS px only. At minimum size keep the full artwork and omit adjacent descriptors if space is tight. Use “D23 Lab” as image alt and include “home” in link names. Use empty alt for a duplicate decorative image.
- The square Archive favicon centres the entire negative mark on Absolute in a 2450-unit square. This browser-only 16/32 px exception preserves the dot. Never use the favicon as a standalone product logo.
- For labels, covers and signage use a single black plate on white stock or knock the mark out of a solid black field. Keep width ≥18 mm. Proof the dot and counters at actual size. Keep artwork off user manuscripts.
- Render study(1, 23) from studies.mjs for Offset Orbit. The 400 × 360 viewBox contains 15 circles of radii 10 through 150 at increments of 10, stroke 2. Only radius 90 moves from (200, 180) to (235, 180). Use current foreground colour. Print at ≥50 mm wide for a 0.25 mm rule. Secondary indices 0, 2, 3, 4 and 5 give Displaced dot, Broken line, Turned square, Long radius and Open chamber. Use seed 23 throughout.
- Hide decorative SVGs from assistive technology. Caption specimens by name and describe the exception when it conveys information. Keep documentary alt, caption, credit, catalogue number and public metadata distinct as described in [Studio](../docs/CONTENT-MANAGEMENT.md).

## Reference pages and testing
Maintain /design/ showing both themes, header, typography, controls, cards/list rows, search, table, status, focus, errors and empty states. Use synthetic data only. Keep screenshot baselines at mobile and desktop, document approved visual changes, and use automated accessibility checks plus manual keyboard/zoom checks. Run frozen install, pnpm check, pnpm test, D23_PAGES=true pnpm build, Press Chromium E2E and route verification. Verify CMS content editing and draft exclusion where applicable. Do not bless changed screenshots without review. PDF/print manual proof remains separate from browser tests.

## Scope

Archive consumes the package directly. Keep Press styling and publication settings independent. Keep the experimental review development-only. Test token parity and contrast whenever tokens or their CSS mirror change.
