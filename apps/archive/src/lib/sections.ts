export const sections = [
  { id: 'writing', title: 'Writing', number: '01', description: 'Essays, fiction and marginal notes.' },
  { id: 'workshop', title: 'Workshop', number: '02', description: 'Objects, materials and making processes.' },
  { id: 'experiments', title: 'Experiments', number: '03', description: 'Software, electronics and laboratory experiments.' },
  { id: 'archive', title: 'Archive', number: '04', description: 'References, collections and documents.' },
  { id: 'tools', title: 'Tools', number: '05', description: 'Open tools for creating and exploring.' },
] as const;
export type Section = typeof sections[number]['id'];
export const url = (path = '') => import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
