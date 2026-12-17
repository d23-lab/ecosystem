import { it, expect } from 'vitest';
import { impose } from '../src/imposition';
import { parseProject, presets, sample } from '../src/model';

for (const [count, order] of [
  [
    4,
    [
      [4, 1],
      [2, 3],
    ],
  ],
  [
    8,
    [
      [8, 1],
      [2, 7],
      [6, 3],
      [4, 5],
    ],
  ],
  [
    12,
    [
      [12, 1],
      [2, 11],
      [10, 3],
      [4, 9],
      [8, 5],
      [6, 7],
    ],
  ],
  [
    16,
    [
      [16, 1],
      [2, 15],
      [14, 3],
      [4, 13],
      [12, 5],
      [6, 11],
      [10, 7],
      [8, 9],
    ],
  ],
] as const) {
  it('nests ' + count + ' pages from the outside in', () => {
    const result = impose(count, 'A5');
    expect(result.sides.map((s) => s.panels.map((p) => p.page))).toEqual(order);
    expect(result.stock).toEqual({ name: 'A4', width: 297, height: 210 });
    result.sides.forEach((s, i) => {
      expect(s.face).toBe(i % 2 ? 'Back' : 'Front');
      expect(s.sheet).toBe(1 + Math.floor(i / 2));
      expect(s.panels.every((p) => p.rotation === 0)).toBe(true);
    });
  });
}
it('adds explicit trailing blanks and selects stock', () => {
  const plan = impose(5, 'A6');
  expect(plan.blanks).toBe(3);
  expect(plan.stock.name).toBe('A5');
  expect(plan.sides.flatMap((s) => s.panels.map((p) => p.page))).toEqual([null, 1, 2, null, null, 3, 4, 5]);
  expect(impose(1, 'A4').stock.name).toBe('A3');
  expect(() => impose(0, 'A5')).toThrow();
});
it('rotates only the top row of one A4 sheet and never discards overflow', () => {
  const plan = impose(8, 'Mini');
  expect(plan.sides).toHaveLength(1);
  expect(plan.sides[0].panels.map((p) => [p.page, p.rotation])).toEqual([
    [5, 180],
    [4, 180],
    [3, 180],
    [2, 180],
    [6, 0],
    [7, 0],
    [8, 0],
    [1, 0],
  ]);
  expect(impose(6, 'Mini').blanks).toBe(2);
  expect(() => impose(9, 'Mini')).toThrow();
});
it('preserves editable preset options in v1 and rejects malformed options', () => {
  for (const layout of Object.values(presets))
    expect(parseProject(JSON.stringify({ ...sample, layout })).layout).toEqual(layout);
  expect(() =>
    parseProject(JSON.stringify({ ...sample, layout: { ...sample.layout, numbering: 'yes' } })),
  ).toThrow();
});
