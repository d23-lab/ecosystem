import type { Plan } from './imposition';

// Keep the original Paged.js nodes and their local styles. The reading order
// is restored before the next change of output, without cloning image data.
export function arrange(doc: Document, plan: Plan) {
  const root = doc.querySelector<HTMLElement>('.pagedjs_pages')!;
  const pages = Array.from(root.querySelectorAll<HTMLElement>('.pagedjs_page'));
  const { width, height } = plan.stock;
  const columns = plan.mini ? 4 : 2;
  const panelWidth = width / columns;
  const panelHeight = height / (plan.mini ? 2 : 1);
  const style = doc.createElement('style');
  style.textContent = `
    @page {size:${width}mm ${height}mm; margin:0}
    .pagedjs_pages {height:auto!important; min-height:0!important; max-height:none!important}
    .press-side { box-sizing:border-box; width:${width}mm; height:${height}mm; position:relative;
      overflow:hidden; background:white; break-inside:avoid }
    .press-side + .press-side {break-before:page}
    .panel {position:absolute; width:${panelWidth}mm; height:${panelHeight}mm; overflow:hidden}
    .panel .pagedjs_page {margin:0 auto;outline:none;break-after:auto;min-height:0;max-height:none;height:var(--pagedjs-height)!important}
    @media screen {
      .press-side {margin:16px auto; outline:1px solid #555}
      .panel {outline:1px dashed #bbb}
      .panel:empty::after {content:'Blank';display:grid;place-items:center;height:100%;font:16px Arial;color:#555}
    }`;
  doc.head.append(style);
  const sheets = plan.sides.map((side) => {
    const sheet = doc.createElement('section');
    sheet.className = 'press-side';
    sheet.setAttribute('aria-label', `Sheet ${side.sheet} · ${side.face}`);
    for (const [i, { page, rotation }] of side.panels.entries()) {
      const cell = doc.createElement('div');
      cell.className = 'panel';
      cell.style.left = (i % columns) * panelWidth + 'mm';
      cell.style.top = Math.floor(i / columns) * panelHeight + 'mm';
      if (rotation) cell.style.transform = 'rotate(180deg)';
      if (page !== null) {
        const node = pages[page - 1];
        cell.style.counterReset = 'page ' + (page - 1);
        cell.append(node);
      }
      sheet.append(cell);
    }
    return sheet;
  });
  root.replaceChildren(...sheets);
  return () => {
    style.remove();
    root.replaceChildren(...pages);
  };
}
