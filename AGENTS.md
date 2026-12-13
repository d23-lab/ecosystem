# D23 Lab agent instructions

## Mission
Build small, independent, accessible tools for creative, editorial and geospatial work.

## Working agreement
- Read README, ARCHITECTURE and relevant application README before changing code.
- For each task, identify scope, acceptance criteria, affected files and verification.
- Implement the smallest useful vertical slice. Avoid speculative features and mass rewrites.
- Use feature branches and focused commits for subsequent work. Do not force-push or overwrite unrelated changes.
- Run relevant tests, type checks, builds and manual visual checks. Report commands and failures honestly.
- Update documentation and record consequential architectural decisions.
- Never commit secrets, personal drafts, confidential employer material or unlicensed assets.
- Ask before introducing paid services, authentication, telemetry, external data uploads or irreversible migrations.

## Architecture
- TypeScript, React and Vite for interactive tools; Astro and Markdown for Archive.
- Prefer browser-local processing and explicit import/export.
- No backend until a demonstrated requirement; Python for advanced processing when justified.
- Keep applications independent; extract packages only after actual reuse.
- Use versioned, documented data formats; validate imported projects and preserve user data.
- Prefer accessible semantic HTML and keyboard interaction.
- Use English (British English by default) for all public interface copy, metadata, accessibility labels and sample content. Preserve original authored works unless translation is explicitly requested.
- Core functionality must not depend on paid AI APIs.

## Completion
A feature is complete when acceptance criteria are met, checks pass or limitations are disclosed, documentation is current, and no unrelated functionality is broken.

## Archive editorial content
Keep editable text and media out of UI components. Maintain apps/archive/src/site, publication schemas, .pages.yml, Studio tests and docs/CONTENT-MANAGEMENT.md together. Use publishedEntries() for all public outputs, including future feeds and search. Never assume a sample remains public.

## Visual identity

Follow the latest canonical brand documents and their implementation rules.

Before creating or modifying any visual interface, read `brand/BRANDBOOK.md`, `brand/DESIGN-SYSTEM.md`, `brand/AGENT-DESIGN-RULES.md` and `packages/design-system/tokens.json`. Reuse the shared design tokens and components. Preserve content, routes, accessibility and existing application behaviour. Document any necessary deviation and seek owner approval for identity changes. Include visual and functional verification in the delivery report.
