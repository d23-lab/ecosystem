// One exceptional index per plate. The seed selects its position, never its form.
export const plates = [
  'Displaced dot', 'Offset orbit', 'Broken line',
  'Turned square', 'Long radius', 'Open chamber',
];

export function study(plate, seed = 23) {
  const count = [121, 15, 23, 81, 72, 12][plate];
  if (!count || !Number.isSafeInteger(seed)) throw new RangeError('Invalid plate or seed');
  const index = Math.abs(seed) % count;
  const shapes = Array.from({length: count}, (_, i) => {
    const anomaly = i === index;
    switch (plate) {
      case 0:
        return `<circle cx="${50 + i%11*30 + (anomaly ? 13 : 0)}" cy="${30 + Math.floor(i/11)*30 + (anomaly ? -12 : 0)}" r="6" fill="currentColor"/>`;
      case 1:
        return `<circle cx="${anomaly ? 235 : 200}" cy="180" r="${10*(i+1)}"/>`;
      case 2:
        return `<path d="M40 ${26+i*14}${anomaly ? 'h137m46 0h137' : 'h320'}"/>`;
      case 3:
        return `<rect x="-13" y="-13" width="26" height="26" transform="translate(${56+i%9*36} ${36+Math.floor(i/9)*36}) rotate(${anomaly ? 45 : 0})"/>`;
      case 4:
        return `<path d="M200 37V${anomaly ? 201 : 112}" transform="rotate(${i*5} 200 180)"/>`;
      case 5: {
        const half = 18+i*12;
        return `<path transform="translate(200 180)" d="M${-half} ${-half}h${2*half}v${2*half}h${-2*half}${anomaly ? 'l-20 -40' : 'Z'}"/>`;
      }
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 360" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${shapes.join('')}</svg>`;
}
