import { test } from 'node:test';
import assert from 'node:assert/strict';
import { study, plates } from '../src/review-02/studies.mjs';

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
