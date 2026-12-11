# ADR 0001 — Browser-first monorepo

Status: accepted for initial development.

Context: a small independent lab needs portable tools and low operational overhead.

Decision: use independent web applications in one pnpm workspace; prefer local data processing, open exports and static hosting. Defer servers and shared abstractions until justified.

Consequences: low initial infrastructure cost; browser memory and file APIs constrain large geospatial datasets and advanced print workflows. Revisit when real use cases exceed these limits.
