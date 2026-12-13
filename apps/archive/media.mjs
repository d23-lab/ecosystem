import { statSync } from 'node:fs';

export function checkMedia(path, library) {
  const match = /^\/media\/(photographs|illustrations|covers|attachments)\/[\w-][\w.-]*\.(jpg|jpeg|png|gif|webp|avif|pdf)$/i.exec(path);
  if (!match || (library && match[1] !== library) ||
      (match[1] === 'attachments') !== (match[2].toLowerCase() === 'pdf') ||
      !statSync('public' + path, {throwIfNoEntry:false})?.isFile()) {
    throw new Error('Missing or invalid media file: ' + path);
  }
}

// Check Markdown images before Astro rewrites image sources.
export function validateMarkdown() {
  return function visit(node) {
    if (node.type === 'image' || (node.url?.startsWith('/media/'))) {
      checkMedia(node.url, node.type === 'image' ? 'photographs' : undefined);
      if (node.type === 'image' && !node.alt?.trim()) throw new Error('Add alternative text for ' + node.url);
    }
    node.children?.forEach(visit);
  };
}
