import { expect, it } from 'vitest';
import { parseProject, sample } from '../src/model';
import { encode, failure } from '../src/recovery';

it('keeps recovery and downloads compatible with schema v1 and Unicode', () => {
  const project = { ...sample, title: 'Edición', html: '<p>Résumé</p>' };
  expect(parseProject(encode(project))).toEqual(project);
});
it('limits encoded bytes including multi-byte text', () => {
  expect(() => encode({ ...sample, html: 'á'.repeat(15_000_000) })).toThrow('30 MB');
});
it('distinguishes quota from unavailable local storage', () => {
  expect(failure(new DOMException('Full', 'QuotaExceededError'))).toContain('full');
  expect(failure(new DOMException('Denied', 'SecurityError'))).toContain('unavailable');
});
