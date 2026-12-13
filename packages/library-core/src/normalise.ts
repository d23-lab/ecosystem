export const normal = (s?: string | null) =>
  (s ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
export const digits = (s?: string | null) => (s ?? '').replace(/[\s-]/g, '').toUpperCase();
export function isbnKey(value?: string | null) {
  const s = digits(value);
  const check = (nine: string) =>
    (10 - ([...nine].reduce((n, c, i) => n + Number(c) * (i % 2 ? 3 : 1), 0) % 10)) % 10;
  if (/^97[89]\d{10}$/.test(s) && check(s.slice(0, 12)) === Number(s[12])) return s;
  if (
    /^\d{9}[\dX]$/.test(s) &&
    [...s].reduce((n, c, i) => n + (c === 'X' ? 10 : Number(c)) * (10 - i), 0) % 11 === 0
  ) {
    const prefix = '978' + s.slice(0, 9);
    return prefix + check(prefix);
  }
  return '';
}
