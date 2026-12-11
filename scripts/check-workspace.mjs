import { readFileSync, existsSync } from 'node:fs';
const required = ['README.md','AGENTS.md','CLAUDE.md','ARCHITECTURE.md','ROADMAP.md','CONTRIBUTING.md','LICENSE','pnpm-workspace.yaml','apps/archive/README.md','apps/press/README.md','apps/atlas/README.md'];
for (const path of required) {
  if (!existsSync(new URL('../' + path, import.meta.url))) throw new Error('Missing: ' + path);
}
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
if (!pkg.private) throw new Error('Workspace root must be private');
console.log('Foundation files verified. Application checks will be added with implementations.');
