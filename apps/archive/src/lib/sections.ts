export const sections = [
  { id: 'writing', title: 'Writing', number: '01', description: 'Ensayos, literatura y notas al margen.' },
  { id: 'workshop', title: 'Workshop', number: '02', description: 'Objetos, materiales y procesos de fabricación.' },
  { id: 'experiments', title: 'Experiments', number: '03', description: 'Software, electrónica y pruebas de laboratorio.' },
  { id: 'archive', title: 'Archive', number: '04', description: 'Referencias, colecciones y documentos.' },
  { id: 'tools', title: 'Tools', number: '05', description: 'Herramientas abiertas para crear y explorar.' },
] as const;
export type Section = typeof sections[number]['id'];
export const url = (path = '') => import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
