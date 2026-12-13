# D23 Ecosystem

[D23 Lab](https://d23-lab.es/) is an independent laboratory for research, publishing and making. This repository brings together a public archive and small tools for editing publications and managing book collections.

## Applications

| Application | What you can do | Route |
| --- | --- | --- |
| [Archive](apps/archive/README.md) | Browse writing, workshop notes, experiments and tools. | [Home](https://d23-lab.es/) |
| [Press](apps/press/README.md) | Import DOCX, Markdown or text, edit a zine, preview pagination and print. | [/press/](https://d23-lab.es/press/) |
| [Library](apps/library/README.md) | Search a public collection by title, author, publisher or ISBN and check possible gifts. | `/library/` |
| [Librarian](apps/librarian/README.md) | Import Excel, CSV or JSON, review duplicates and manage editions and physical copies in your browser. | `/librarian/` |

Library and Librarian v0.1 are [under review in PR #8](https://github.com/d23-lab/ecosystem/pull/8). The routes above are available in the combined local preview. [Atlas](apps/atlas/README.md), a geospatial dashboard builder, is planned.

## Books and privacy

**Library** searches a read-only snapshot. A missing result does not prove that the owner lacks the book. Gift suggestions require reviewed bibliographic candidates. The initial candidate list is empty.

**Librarian** starts empty in a new browser profile. Changes stay in IndexedDB for the current site and browser profile. Clearing site data can erase the collection. Export a private backup regularly and store it securely.

Only share a reviewed public JSON export. Never upload a private backup or the original spreadsheet. Saving locally or downloading a file does not update Library. The [Studio publication guide](docs/CONTENT-MANAGEMENT.md#library-publication) explains how to replace the public snapshot through Pages CMS.

## Getting started

Install Git, Node.js 24 LTS and pnpm 10. To try the release under review, clone the feature branch.

```sh
git clone --branch feat/library-v0.1 https://github.com/d23-lab/ecosystem.git
cd ecosystem
corepack enable
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
```

If pnpm 10 is already installed, you can skip `corepack enable`. Run each preview in a separate terminal from the repository root.

| Application | Command |
| --- | --- |
| Archive | `pnpm --filter @d23/archive preview` |
| Press | `pnpm --filter @d23/press preview` |
| Library | `pnpm --filter @d23/library preview --host 127.0.0.1 --port 4291` |
| Librarian | `pnpm --filter @d23/librarian preview` |

Open [Library](http://127.0.0.1:4291/library/) or [Librarian](http://127.0.0.1:4292/librarian/). For all four applications on one server, follow the [combined preview instructions](apps/archive/README.md#design-review). Separate origins have separate browser storage.

## Documentation

- [Architecture](ARCHITECTURE.md) and [decision log](docs/decisions/0001-browser-first.md)
- [Quiet Radicalism brandbook](brand/BRANDBOOK.md) and [design reference](https://d23-lab.es/design/)
- [Studio and content management](docs/CONTENT-MANAGEMENT.md)
- [Library data formats](packages/library-core/README.md) and [Press project format](docs/project-format.md)
- [Deployment](docs/deployment.md) and [roadmap](ROADMAP.md)
- [Contributing](CONTRIBUTING.md) and [agent instructions](AGENTS.md)

Code is [MIT licensed](LICENSE). Literary works, artwork and third-party data retain their respective rights.
