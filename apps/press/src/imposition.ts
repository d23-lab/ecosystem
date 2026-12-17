import type { Layout } from './model';

const stock = {
  A4: { name: 'A3', width: 420, height: 297 },
  A5: { name: 'A4', width: 297, height: 210 },
  A6: { name: 'A5', width: 210, height: 148 },
  Mini: { name: 'A4', width: 297, height: 210 },
} as const;

export interface Panel {
  page: number | null;
  rotation: 0 | 180;
}
export interface Side {
  sheet: number;
  face: 'Front' | 'Back';
  panels: Panel[];
}

export function impose(count: number, size: Layout['size']) {
  if (!Number.isSafeInteger(count) || count < 1) throw Error('A proof needs at least one page.');
  const mini = size === 'Mini';
  if (mini && count > 8)
    throw Error('One sheet holds eight pages. Shorten the manuscript or change the page size.');
  const total = mini ? 8 : Math.ceil(count / 4) * 4;
  const panel = (n: number, rotation: Panel['rotation'] = 0): Panel => ({
    page: n <= count ? n : null,
    rotation,
  });
  const sides: Side[] = [];
  if (mini) {
    sides.push({
      sheet: 1,
      face: 'Front',
      panels: [...[5, 4, 3, 2].map((n) => panel(n, 180)), ...[6, 7, 8, 1].map((n) => panel(n))],
    });
  } else {
    for (let sheet = 1; sheet <= total / 4; sheet++) {
      const first = 2 * sheet - 1;
      const last = total + 1 - first;
      sides.push(
        { sheet, face: 'Front', panels: [panel(last), panel(first)] },
        { sheet, face: 'Back', panels: [panel(first + 1), panel(last - 1)] },
      );
    }
  }
  return { stock: stock[size], orientation: 'landscape' as const, blanks: total - count, sides, mini };
}
export type Plan = ReturnType<typeof impose>;
