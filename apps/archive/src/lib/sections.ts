import general from '../site/general.json';
import homepage from '../site/homepage.json';
import navigation from '../site/navigation.json';
import footer from '../site/footer.json';
import seo from '../site/seo.json';
import missing from '../site/missing.json';
import tools from '../site/toolsIntro.json';
import descriptions from '../site/sections.json';

export const ids = ['writing','workshop','experiments','archive','tools'] as const;
const destinations = new Set(navigation.links.map(link => link.destination));
const menu = ['writing', 'workshop', 'library', 'tools', 'archive'];
if (navigation.links.length !== menu.length ||
    !menu.every(id => destinations.has(id))) {
  throw new Error('Navigation must include each page exactly once.');
}
export const parentSection = (id: string) => id === 'experiments' ? 'workshop' : id;
export type Section = typeof ids[number];
export const sections = ids.map((id,i) => ({
  id, number: String(i+1).padStart(2,'0'), ...descriptions[id]
}));
export { general, homepage, navigation, footer, seo, missing, tools };
export const url = (path = '') => import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
