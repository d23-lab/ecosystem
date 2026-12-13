import { test } from 'node:test';
import assert from 'node:assert/strict';
import { study, plates } from '@d23/design-system/studies.mjs';

test('each study repeats exactly and a seed change moves one exception', () => {
  assert.equal(plates.length, 6);
  for (const i of plates.keys()) {
    const svg = study(i);
    assert.equal(svg, study(i, 23));
    const next = study(i, 24).split('<');
    assert.equal(svg.split('<').filter((s,j) => s !== next[j]).length, 2);
    assert.doesNotMatch(svg, /animate|script|href/);
  }
  assert.throws(() => study(1, NaN), RangeError);
});

test('both production marks retain the approved Review 02 outlines and dot', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../src/review-02/anomaly.svg', import.meta.url), 'utf8');
  for (const [variant, colour] of [['positive', '#080808'], ['negative', '#FFFFFF']]) {
    const file = import.meta.resolve('@d23/design-system/wordmark-' + variant + '.svg');
    assert.equal(readFileSync(new URL(file), 'utf8'), source.replace('currentColor', colour));
  }
});
