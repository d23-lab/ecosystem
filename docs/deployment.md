# Archive deployment

Canonical production URL: https://d23-lab.es/ (repository-level custom domain). Local development and production use the root path /, not /ecosystem/.

The owner also supplied d23-lab.com. Keep the existing .es target pending explicit confirmation. See the [technical baseline](audits/technical-baseline.md).

## One-time settings

In repository Settings → Pages, select GitHub Actions and set Custom domain to d23-lab.es. Verify domain ownership in organization Pages settings using the TXT record provided by GitHub. Keep IONOS nameservers and add four apex A records (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) plus www CNAME d23-lab.github.io. Preserve mail records. Do not configure wildcard DNS. Enable Enforce HTTPS when GitHub issues the certificate. These external settings require account access; repository commits do not change DNS or issue certificates.

## Workflow

Main pushes and manual dispatch on main build with D23_PAGES=true, use the committed pnpm lockfile with frozen installation, check generated routes and internal links, and deploy via GitHub Pages. After deployment, the workflow requests the canonical HTTPS domain and fixed section and application routes and favicon, verifies nonempty responses, expected site markers and exact final URL. A failed public check can indicate DNS or TLS provisioning, even if the build succeeded. Retry the workflow after correcting external settings.

Use the url helper for internal links. No CNAME file is required for the GitHub Actions publishing source. No visual browser audit is included.

Press is independently built with Vite and copied into the Pages artifact under /press/. Its assets use relative URLs. No new DNS records are needed.

Library builds with base /library/. CI and Pages use `node scripts/assemble-pages.mjs` after a fresh build to copy apps/library/dist into apps/archive/dist/library alongside Press. Only apps/librarian/dist is copied to /librarian/. The route checker restricts this directory to HTML, JS, CSS and local fonts and checks the connection policy. Never copy sources, private backups, spreadsheets or enrichment caches to Pages. Use the combined preview instructions in [Archive](../apps/archive/README.md).

Rebuild Archive and Library together after editing catalogue IDs or publication references. Assembly adds the public reverse lookup to Library. Run the [release checks](audits/release-validation.md) before merging and verify /rss.xml, a filtered topic and an edition link on the deployed origin afterwards.

Both CI and the Pages build run `python3 scripts/check-rss.py` on the generated XML. The deployment job repeats the check on the live HTTPS response. This uses the Python standard library. The checker accepts an empty channel with complete metadata and requires a distinct permalink GUID, title and description for each published item.
