# D23 Archive v0.1

Static Astro editorial archive. Spanish interface, English section names. Sample entries are explicitly marked and are not the author's work.

From repository root: `pnpm install`, then `pnpm --filter @d23/archive dev`. Open the URL printed by Astro. Run `pnpm check`, `pnpm test`, `pnpm build`. Preview: `pnpm --filter @d23/archive preview`.

## Publishing content
Add a uniquely named Markdown file under src/content/entries with frontmatter: title, description, date (YYYY-MM-DD), section (writing/workshop/experiments/archive/tools), tags (array), draft (boolean), example (boolean). Draft entries are excluded from the generated site, but remain visible in a public Git repository; keep private drafts outside GitHub. Images may be placed under public/images; use suitable licensed files and alt text. The archive index lists all published entries. The content schema validates metadata.

## Deployment and limits
Build output: apps/archive/dist. Deploy to a static host at its domain root. No deployment or domain is configured. No CMS, accounts, search, tag filtering or editing UI yet. Markdown is trusted repository content, not arbitrary public uploads. No external fonts or trackers. Sample articles are editorial placeholders. Automated checks cover structure, Astro typing, compilation and route existence; no browser accessibility or visual regression tests yet. The initial workflow installs without a frozen lockfile until a generated lockfile is committed; do not treat dependency resolution as reproducible until then.
