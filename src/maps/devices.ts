// Hardware is drawn around the connection point (0, 0). The two ground axes
// project to (1, ±0.56), the same slopes as the map's routing grid.
const repeat = (count: number, draw: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join('');

const top = 'var(--map-top)';
const left = 'var(--map-left)';
const right = 'var(--map-right)';
const inset = 'var(--map-inset)';
const led = 'var(--map-led)';

function chassis(r: number, y: number, h: number) {
  const s = 0.56 * r;
  return `<g transform="translate(0 ${y})">
    <path d="M${-r} 0 0 ${-s} ${r} 0 0 ${s}Z" fill="${top}"/>
    <path d="M${-r} 0 0 ${s}v${h}l${-r} ${-s}Z" fill="${left}"/>
    <path d="M${r} 0 0 ${s}v${h}l${r} ${-s}Z" fill="${right}"/>
  </g>`;
}

function ports(r: number, y: number, count: number) {
  const pitch = (r - 8) / count;
  return `<g transform="matrix(1 .56 0 1 ${-r + 4} ${y + 6})" stroke-width="1.2">
    ${repeat(
      count,
      (i) => `<g transform="translate(${pitch * i} 0)">
      <rect width="${pitch - 2}" height="8" rx="0.7" fill="${inset}"/>
      <path d="M1 10.7h${pitch - 5}" stroke="${i % 3 === 1 ? 'currentColor' : led}" stroke-width="1.7"/>
    </g>`,
    )}
  </g>`;
}

function vent(x: number, y: number, n: number) {
  return `<g stroke-width="1.3" opacity=".8" transform="matrix(1 -.56 0 1 ${x} ${y})">
    ${repeat(n, (i) => `<path d="M${i * 3} 0v7"/>`)}
  </g>`;
}

const rack = (units: number, r: number) => {
  const y = 8 - units * 10;
  return (
    repeat(units, (i) => {
      const b = y + (units - 1 - i) * 19;
      return (
        chassis(r, b, 16) +
        `<g transform="matrix(1 .56 0 1 ${4 - r} ${b + 5})" stroke-width="1.3">
      <rect width="${r - 8}" height="10" fill="${inset}"/>
      <path d="M3 3h${r - 21}m${21 - r} 4h${r - 21}" opacity=".6"/>
      <path d="M${r - 15} 5h4" stroke="${led}" stroke-width="3"/>
    </g>${vent(6, b + r * 0.56, Math.floor((r - 10) / 3))}`
      );
    }) +
    `<g transform="matrix(1 .56 -1 .56 0 ${y - r * 0.56 + 6})" stroke-width=".8" opacity=".7">
    ${repeat(7, (i) => `<path d="M0 ${i * 4}h24M${i * 4} 0v24"/>`)}
  </g>`
  );
};

const tower = `${chassis(35, 28, 5)}
  <path d="M-19 26 -4 -30 1 -24 0 37Z" fill="${left}"/>
  <path d="M19 26 4 -30 0 -24 0 37Z" fill="${right}"/>
  <path d="M-17 25 0 15 -13 7 0 0 -8 -9 0 -14M17 25 0 15 13 7 0 0 8 -9 0 -14" stroke-width="1.6"/>
  <path d="M0 -26v-18"/>
  <circle cy="-45" r="3.2" fill="${led}"/>
  ${[-1, 1]
    .map(
      (d) => `<g transform="scale(${d} 1)">
    <path d="M4 -20h9M6 -12h7"/>
    <path d="M10 -31l5 -3 5 3v25l-5 3-5-3Z" fill="${left}"/>
    <path d="M10 -31l5 3 5 -3m-5 3v25" stroke-width="1.5"/>
    <path d="M25 -39q14 12 0 24M31 -45q20 18 0 36" stroke="${led}" stroke-width="2.5"/>
  </g>`,
    )
    .join('')}`;

const screen = `<g transform="matrix(1 -.56 0 1 -34 -9)">
  <rect width="68" height="44" rx="2" fill="${left}"/>
  <rect x="4" y="4" width="60" height="36" fill="${inset}" stroke-width="1.4"/>
  <path d="M9 10h22M9 16h36M9 22h16M9 28h25" stroke-width="1.6" opacity=".6"/>
  <path d="M39 29h6l4-10 4 14 3-6h5" stroke="${led}"/>
</g>`;

const drawings = {
  satellite: `<g transform="rotate(-24)">
    ${[-1, 1]
      .map(
        (d) => `<g transform="scale(${d} 1) skewY(-8)">
      <path d="M12 0h12" stroke-width="5"/>
      <rect x="23" y="-17" width="34" height="34" fill="${left}"/>
      <path d="M31-17v34M40-17v34M49-17v34M23-6h34M23 6h34" stroke-width="1.1"/>
    </g>`,
      )
      .join('')}
    <path d="M-14-17 0-24 14-17V13L0 20-14 13Z" fill="${left}"/>
    <path d="M-14-17 0-10 14-17M0-10V18"/>
    <path d="M-20 33Q0 2 20 33Q0 44-20 33Z" fill="${top}"/>
    <path d="M0 31v13" stroke="${led}"/><circle cy="45" r="3" fill="${led}"/>
  </g>`,
  phone: `<g transform="matrix(1 .48 0 1 -18 -46)">
    <path d="M3 0l6-6h32q4 0 4 5v67q0 5-8 10L32 8Z" fill="${right}"/>
    <path d="M36 5l8-8M40 15v11" stroke-width="1.4"/>
    <rect width="37" height="77" rx="5" fill="${left}"/>
    <rect x="3.5" y="8" width="30" height="59" rx="1" fill="${inset}" stroke-width="1.4"/>
    <path d="M14 4h9M15 72h7" stroke-width="1.6"/>
    <path d="M10 45v-5m6 5V34m6 11V28m6 17V22" stroke-width="3" stroke="${led}"/>
  </g>`,
  tower,
  antenna: `${chassis(42, 14, 13)}<path d="M0 15v-44" stroke-width="4"/><circle cy="-29" r="5" fill="${led}"/>
    <path d="M-10 -40q-12 11 0 22M10 -40q12 11 0 22M-18 -48q-21 19 0 38M18 -48q21 19 0 38"/>`,
  switch: `${chassis(51, -12, 21)}${ports(51, -12, 5)}${vent(10, 16, 10)}
    <g transform="translate(0 -12)" stroke-width="2.6">
      <path d="M-22 1 8 -16m-10 1 10-1-3 7"/>
      <path d="M22 -1-8 16m10-1-10 1 3-7"/>
    </g>`,
  router: `${chassis(47, -6, 20)}${ports(47, -6, 4)}${vent(9, 21, 9)}
    <path d="M-25 -14v-27M25 -14v-27" stroke-width="3.5"/>
    <path d="M-12 -5h3m5 0h3m5 0h3m5 0h3" stroke-width="3" stroke="${led}"/>`,
  controller: `${chassis(46, 7, 16)}${ports(46, 7, 4)}${chassis(46, -12, 16)}${ports(46, -12, 4)}
    ${vent(8, 14, 10)}${vent(8, 33, 10)}
    <path d="M-21 -13 0 -25 21 -13 0 -1Z" fill="${inset}"/>
    <path d="M-13 -13h6l4-5 5 10 4-5h6" stroke="${led}"/>`,
  gateway: `${chassis(43, 3, 19)}${ports(43, 3, 4)}${chassis(43, -19, 20)}${ports(43, -19, 4)}
    ${vent(8, 6, 9)}${vent(8, 28, 9)}
    <path d="M-21 -19h42m-32-6-10 6 10 6m22-12 10 6-10 6" stroke="${led}"/>`,
  server: rack(3, 35),
  database: repeat(
    3,
    (i) => `<g transform="translate(0 ${16 - i * 22})">
    <path d="M-33 0a33 15 0 0 0 66 0v20a33 15 0 0 1-66 0Z" fill="${left}"/>
    <ellipse rx="33" ry="15" fill="${top}"/>
    <path d="M16 23l5-2m4-2 3-2" stroke="${led}" stroke-width="2.8"/>
  </g>`,
  ),
  cloud: `<path d="M-34 27a17 17 0 0 1-3-34 22 22 0 0 1 29-17 24 24 0 0 1 45 13 19 19 0 0 1-3 38Z" fill="${right}"/>
    <path d="M-35 31a17 17 0 0 1-5-33 22 22 0 0 1 29-17 24 24 0 0 1 45 13 19 19 0 0 1-3 37Z" fill="${top}"/>
    <g transform="translate(0 6)" stroke-width="1.7"><circle r="16"/><ellipse rx="7" ry="16"/><path d="M-16 0h32M-14-8q14 5 28 0M-14 8q14-5 28 0"/></g>`,
  building: `${chassis(38, -30, 61)}
    ${[-1, 1].map((d) => `<g transform="matrix(${d} -.56 0 1 ${d * 6} 0)">${repeat(5, (j) => repeat(4, (i) => `<rect x="${i * 7}" y="${j * 10}" width="3" height="5" stroke="none" fill="${(j + i) % 5 ? 'currentColor' : led}"/>`))}</g>`).join('')}`,
  pc: `${chassis(25, 30, 4)}<path d="M-5 10v20l10 5v-25Z" fill="${right}"/>${screen}`,
  laptop: `<g transform="translate(-9 -1) scale(.9)">${screen}
    <path d="M-34 35 12 61 80 23 34 -3Z" fill="${left}"/>
    <g transform="matrix(1 -.56 1 .56 -25 35)" stroke-width=".95">
      ${repeat(5, (i) => `<path d="M0 ${i * 6}h60"/>`)}${repeat(11, (i) => `<path d="M${i * 6} 0v24"/>`)}
      <rect x="20" y="27" width="20" height="10"/>
    </g></g>`,
  modem: `${chassis(46, 0, 18)}${ports(46, 0, 4)}${vent(8, 25, 10)}
    <path d="M-24 0h13l6 -10 10 20 6-10h13" stroke="${led}"/>`,
};

export type Device = keyof typeof drawings;

export function device(type: Device) {
  return `<g class="map-device" stroke="currentColor" stroke-width="2.15" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-46 34 0 8 46 34 0 60Z" fill="var(--map-shadow)" stroke="none"/>
    ${drawings[type]}
  </g>`;
}
