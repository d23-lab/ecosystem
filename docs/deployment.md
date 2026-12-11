# Archive deployment

Target: https://d23-lab.github.io/ecosystem/

Repository Settings → Pages → Build and deployment → Source: GitHub Actions. This one-time setting requires repository administration and is not exposed by the current connector. No custom domain or paid hosting needed.

The Pages workflow runs on main pushes and manual dispatch, builds with D23_PAGES=true, checks generated routes and internal absolute links, uploads the static output, deploys and checks public HTTP responses. Local dev remains at /. The production base is /ecosystem/. Use the url helper for internal links.

The generated pnpm-lock.yaml is committed. Both CI and Pages use frozen installation. CI temporarily exports the generated lockfile as an artifact when absent. After committing it, CI also uses frozen installation.

Public availability is only confirmed when the deployment and HTTP checks succeed. No visual browser audit is included.
