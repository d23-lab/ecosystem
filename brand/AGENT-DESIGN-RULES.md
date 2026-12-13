# D23. Agent Design Rules / v1.0
Applies to Codex, Claude Code and any contributor working on owned D23 interfaces.

1. Before UI work, read brand/BRANDBOOK.md, brand/DESIGN-SYSTEM.md, this file and packages/design-system/tokens.json. Also read repository AGENTS.md and application-specific instructions.
2. Reuse shared semantic tokens and existing accessible components. No new visual language, arbitrary palette, fonts, radii, shadows or gradients. Product-specific exceptions require documented functional justification.
3. Preserve editorial content, CMS configuration, routes, local-first/privacy constraints and print/document settings. Never expose secrets. Do not rewrite personal content or add invented claims.
4. Design for task completion first. Mystery belongs in art direction, not controls. Use explicit labels, semantic HTML, keyboard navigation, contrast and reduced motion. Keep user-selected print styling separate from application chrome.
5. Use self-hosted licensed assets only; preserve attribution and license files. No third-party font CDN, tracking or paid service without approval.
6. Before committing: test mobile and desktop, keyboard/focus, dark/light sections, empty/loading/error states, long text and overflow. Run repository checks, build, unit and relevant browser tests. Document actual results and unverified cases. Do not bypass failing checks or claim screenshots prove behaviour.
7. For intentional design changes, update canonical tokens, CSS mirror, reference page and documentation together. Require owner approval for changes to brand fundamentals or new exceptions. No force pushes, deployment changes or merges without the existing project approval workflow.
8. Treat this kit as an implementation baseline, not evidence that the actual fonts, wordmark artwork, design reference route or website migration have already been verified.

## Required root AGENTS.md addition
Append the following section (do not overwrite existing instructions):

> Before creating or modifying any visual interface, read `brand/BRANDBOOK.md`, `brand/DESIGN-SYSTEM.md`, `brand/AGENT-DESIGN-RULES.md` and `packages/design-system/tokens.json`. Reuse the shared design tokens and components. Preserve content, routes, accessibility and existing application behaviour. Document any necessary deviation and seek owner approval for identity changes. Include visual and functional verification in the delivery report.

Ensure CLAUDE.md imports AGENTS.md; retain all existing repository rules.
