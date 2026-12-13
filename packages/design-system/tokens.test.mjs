import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import tokens from './tokens.json' with { type: 'json' };

const { theme, ...groups } = tokens;
test('CSS mirrors all canonical tokens in the correct scopes', () => {
  const css = readFileSync('tokens.css', 'utf8').replace(/\/\*.*?\*\//gs, '');
  const blocks = [...css.matchAll(/([^{}]+)\{([^}]+)\}/g)];
  const expected = {
    ':root': Object.entries(groups).flatMap(([group, values]) =>
      Object.entries(values).map(([name,value]) => [group+'-'+name,value])),
  };
  for (const [mode, roles] of Object.entries(theme)) {
    const selector = (mode === 'light' ? ':root, ' : '') + '[data-d23-theme="'+mode+'"]';
    expected[selector] = Object.entries(roles).map(([role, colour]) =>
      [role, 'var(--d23-color-'+colour+')']);
  }
  assert.equal(blocks.length, Object.keys(expected).length);
  for (const [,selector,body] of blocks) {
    const entries = body.trim().split(';').filter(Boolean).map(s => s.trim().split(/:\s*/));
    assert.deepEqual(entries, expected[selector.trim()].map(([key,v]) => ['--d23-'+key,v]));
  }
});

function luminance(name) {
  const value = parseInt(tokens.color[name].slice(1),16) / 255;
  return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
}
test('greyscale text and essential boundaries meet AA on both surfaces', () => {
  for (const colour of Object.values(tokens.color)) assert.match(colour,/^#(..)\1\1$/);
  for (const roles of Object.values(theme)) {
    for (const bg of ['bg','surface','action']) {
      const pairs = bg === 'action' ? ['action-text'] : ['fg','muted','border','focus'];
      for (const role of pairs) {
        const a = luminance(roles[bg]) + .05;
        const b = luminance(roles[role]) + .05;
        assert.ok(Math.max(a/b,b/a) >= (['border','focus'].includes(role) ? 3 : 4.5));
      }
    }
  }
});
