# D23 Ecosystem

Open tools for creative, geospatial and editorial workflows.

D23 Lab is an independent laboratory for research, publishing and making.

## Applications

- [Archive](apps/archive/README.md): public cultural archive and journal.
- [Press](apps/press/README.md): printable zine builder.
- [Library](apps/library/README.md): read-only catalogue and gift discovery.
- [Librarian](apps/librarian/README.md): private local collection management.
- [Atlas](apps/atlas/README.md): geospatial dashboard builder.

Archive v0.1 is implemented as a static site; Press v0.1 is an experimental editorial studio; Atlas is planned. Public deployment is configured for [d23-lab.es](https://d23-lab.es/); availability depends on successful DNS, HTTPS and deployment checks.

## Getting started

Install Git, Node.js 24 LTS and pnpm 10. Run:

```sh
git clone https://github.com/d23-lab/ecosystem.git
cd ecosystem
corepack enable
pnpm install
pnpm check
pnpm test
pnpm build
pnpm --filter @d23/archive dev
# Or run Press separately:
pnpm --filter @d23/press dev
```

If Corepack is unavailable, install pnpm 10 using its official installation instructions. Archive introduces Astro dependencies. The committed pnpm lockfile is used by CI for reproducible installs.

## Documentation

- [Architecture](ARCHITECTURE.md)
- [Deployment](docs/deployment.md)
- [Roadmap](ROADMAP.md)
- [Contributing](CONTRIBUTING.md)
- [Agent instructions](AGENTS.md)
- [Project format](docs/project-format.md)
- [Decision log](docs/decisions/0001-browser-first.md)

Code is MIT licensed; literary works, artwork and third-party data retain their respective rights.
