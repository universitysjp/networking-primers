import { content } from './content/lan.js';
import type { DrawFlow } from './lib/animation.js';
import { animatedLesson, station } from './lib/animation.js';
import { at, blockMark, pcIcon, rect, tag, txt, wire } from './lib/kit.js';

/* ------------------------------------------------------------------ */
/*  LAN design — layered campus topology (IIN3502_01_LAN_Design)       */
/*                                                                    */
/*  Access, distribution and core sit in stacked layer cards. Users    */
/*  enter at the bottom and flows climb the spine; the distribution →  */
/*  core uplink splits into two physical lanes for redundancy.         */
/* ------------------------------------------------------------------ */

const V = {
  bg: 'var(--bg, #f8fafc)',
  panel: 'var(--panel, #ffffff)',
  text: 'var(--text, #0f172a)',
  muted: 'var(--muted, #64748b)',
  border: 'var(--border, #cbd5e1)',
  accent: 'var(--accent, #2563eb)',
};

const BANDS = {
  core: { title: 'CORE', fact: 'Forwards packets quickly', y: 34 },
  distribution: { title: 'DISTRIBUTION', fact: 'Combines traffic', y: 192 },
  access: { title: 'ACCESS', fact: 'Connects users', y: 348 },
};

type Tier = keyof typeof BANDS;

const USERS = { y: 496, h: 96 };

const DEVICE = {
  core: { id: 'core', label: 'Core layer', cx: 500, ty: 76, rx: 68, ry: 38, h: 30, labelY: 97 },
  distribution: {
    id: 'distribution',
    label: 'Distribution',
    cx: 500,
    ty: 234,
    rx: 62,
    ry: 34,
    h: 28,
    labelY: 254,
  },
  access: {
    id: 'access',
    label: 'Access layer',
    cx: 500,
    ty: 392,
    rx: 56,
    ry: 31,
    h: 26,
    labelY: 411,
  },
};

const STROKE_INK = `stroke="${V.text}" stroke-opacity=".76" stroke-width="1.8" stroke-linejoin="round"`;

function topGlyph(cx: number, ty: number) {
  return `<g fill="none" stroke="${V.accent}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M${cx - 27} ${ty - 8} H${cx + 21} M${cx + 15} ${ty - 13} L${cx + 22} ${ty - 8} L${cx + 15} ${ty - 3}"/>
      <path d="M${cx + 27} ${ty + 8} H${cx - 21} M${cx - 15} ${ty + 3} L${cx - 22} ${ty + 8} L${cx - 15} ${ty + 13}"/>
    </g>`;
}

function isoSwitch(tier: Tier) {
  const { cx, ty, rx, ry, h } = DEVICE[tier];
  const left = `M${cx - rx} ${ty} L${cx} ${ty + ry} L${cx} ${ty + ry + h} L${cx - rx} ${ty + h} Z`;
  const right = `M${cx + rx} ${ty} L${cx} ${ty + ry} L${cx} ${ty + ry + h} L${cx + rx} ${ty + h} Z`;
  const top = `M${cx - rx} ${ty} L${cx} ${ty - ry} L${cx + rx} ${ty} L${cx} ${ty + ry} Z`;
  const slotH = 9;
  let ports = '';
  for (let k = 0; k < 4; k++) {
    const t0 = 0.14 + k * 0.19;
    const t1 = t0 + 0.13;
    const x0 = cx - rx + rx * t0;
    const y0 = ty + ry * t0 + 7;
    const x1 = cx - rx + rx * t1;
    const y1 = ty + ry * t1 + 7;
    const slot = `M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} L${x1.toFixed(1)} ${(y1 + slotH).toFixed(1)} L${x0.toFixed(1)} ${(y0 + slotH).toFixed(1)} Z`;
    ports += `<path d="${slot}" fill="${V.bg}" stroke="${V.text}" stroke-opacity=".38" stroke-width="1.2"/>`;
    if (k === 1 || k === 3) {
      ports += `<circle cx="${((x0 + x1) / 2).toFixed(1)}" cy="${((y0 + y1) / 2 + slotH / 2).toFixed(1)}" r="1.7" fill="${V.accent}"/>`;
    }
  }
  const ledX = cx + rx * 0.52;
  const ledY = ty + ry * 0.52 + h * 0.5;
  return `
    <path d="${left}" fill="${V.border}" fill-opacity=".36" ${STROKE_INK}/>
    <path d="${right}" fill="${V.border}" fill-opacity=".58" ${STROKE_INK}/>
    <path d="${top}" fill="${V.panel}" ${STROKE_INK}/>
    ${ports}
    <circle cx="${ledX.toFixed(1)}" cy="${ledY.toFixed(1)}" r="2.1" fill="${V.accent}"/>
    ${topGlyph(cx, ty)}
  `;
}

function bandCard(tier: Tier) {
  const { title, fact, y } = BANDS[tier];
  return `
    <rect x="74" y="${y + 5}" width="856" height="120" rx="18" fill="#0f172a" fill-opacity="0.06"/>
    ${rect(72, y, 856, 120, { rx: 18, fill: 'panel', stroke: 'border', sw: 1.5 })}
    ${rect(102, y + 30, 5, 60, { rx: 2.5, fill: 'accent', stroke: 'none', fo: 0.85 })}
    ${txt(120, y + 50, title, { size: 13, tone: 'muted', weight: 700, mono: true, cap: true, anchor: 'start' })}
    ${txt(120, y + 74, fact, { size: 13, tone: 'ink', weight: 600, anchor: 'start' })}
  `;
}

function ghostBand(tier: Tier) {
  const { title, fact, y } = BANDS[tier];
  return `
    ${rect(72, y, 856, 120, { rx: 18, fill: 'panel', stroke: 'border', sw: 1.4, dash: '7 8', fo: 0.32, so: 0.75 })}
    ${txt(120, y + 50, title, { size: 13, tone: 'muted', weight: 700, mono: true, cap: true, anchor: 'start', op: 0.65 })}
    ${txt(120, y + 74, fact, { size: 13, tone: 'muted', weight: 600, anchor: 'start', op: 0.65 })}
  `;
}

function layerStation(tier: Tier) {
  const d = DEVICE[tier];
  return station(
    d.id,
    `${isoSwitch(tier)}${txt(424, d.labelY, d.label, { size: 17, weight: 700, tone: 'ink', anchor: 'end' })}`,
  );
}

function ghostStation(tier: Tier) {
  const d = DEVICE[tier];
  return station(
    d.id,
    `<g opacity=".34">${isoSwitch(tier)}${txt(424, d.labelY, d.label, { size: 17, weight: 700, tone: 'ink', anchor: 'end' })}</g>`,
  );
}

function usersStation() {
  return station(
    'users',
    `${pcIcon(466, 542, { w: 62, tone: 'ink' })}${pcIcon(534, 542, { w: 62, tone: 'ink' })}${txt(500, 584, 'Campus users', { size: 17, weight: 700, tone: 'ink' })}`,
  );
}

function usersZone() {
  return `
    <rect x="74" y="${USERS.y + 4}" width="856" height="${USERS.h}" rx="18" fill="#0f172a" fill-opacity="0.05"/>
    ${rect(72, USERS.y, 856, USERS.h, { rx: 18, fill: 'panel', stroke: 'border', sw: 1.4, dash: '5 7', fo: 0.72 })}
  `;
}

/* Move a cut wire: two rose dashes with a blocked ring between them. */
function cutWire(x: number, yTop: number, yBottom: number) {
  const mid = (yTop + yBottom) / 2;
  return {
    wire: `<path d="M${x} ${yTop} L${x} ${mid - 11} M${x} ${mid + 13} L${x} ${yBottom}" fill="none" stroke="#e11d48" stroke-width="3" stroke-linecap="round" stroke-dasharray="5 6"/>`,
    mark: blockMark(x, mid + 1, 12),
  };
}

function drawLan(i: number, flow: DrawFlow) {
  const hasDistribution = i >= 1;
  const hasCore = i >= 2;
  const solid = { access: true, distribution: hasDistribution, core: hasCore };

  let sceneSvg = '';
  for (const tier of ['core', 'distribution', 'access'] as const) {
    if (solid[tier]) {
      const t = tier === 'access' ? 0.02 : tier === 'distribution' ? 0.05 : 0.08;
      sceneSvg += at(`${bandCard(tier)}${layerStation(tier)}`, t);
    } else {
      sceneSvg += `${ghostBand(tier)}${ghostStation(tier)}`;
    }
  }
  sceneSvg += at(`${usersZone()}${usersStation()}`, 0.01);

  let staticSvg = '';
  let flows = '';
  let tags = '';

  const userPath = 'M500 512 L500 452';
  const accessPath = 'M500 358 L500 300';
  const corePath = 'M500 198 L500 147';
  const leftLane = 'M480 209 L480 135';
  const rightLane = 'M520 209 L520 135';

  // Tags that stay beside the traffic spine.
  tags += tag(524, 482, 'User traffic', { tone: 'accent', size: 14, anchor: 'start' });

  if (i === 0) {
    flows += flow('User traffic', userPath, 0.1, 0.86, 'accent');
  } else if (i === 1) {
    flows += flow('User traffic', userPath, 0.06, 0.42, 'accent');
    flows += flow('Access traffic', accessPath, 0.36, 0.86, 'accent');
    tags += tag(524, 330, 'Access traffic', { tone: 'accent', size: 14, anchor: 'start' });
  } else if (i === 2) {
    flows += flow('User traffic', userPath, 0.04, 0.28, 'accent');
    flows += flow('Access traffic', accessPath, 0.24, 0.52, 'accent');
    flows += flow('Core uplink', corePath, 0.48, 0.94, 'accent');
    tags += tag(524, 330, 'Access traffic', { tone: 'accent', size: 14, anchor: 'start' });
    tags += tag(524, 173, 'Core uplink', { tone: 'accent', size: 14, anchor: 'start' });
  } else if (i === 3) {
    flows += flow('User traffic', userPath, 0.06, 0.42, 'accent');
    flows += flow('Access traffic', accessPath, 0.36, 0.78, 'accent');
    tags += tag(524, 330, 'Access traffic', { tone: 'accent', size: 14, anchor: 'start' });
    tags += tag(524, 173, 'Uplink down', { tone: 'rose', size: 14, anchor: 'start' });
    const cut = cutWire(500, 198, 147);
    staticSvg += at(`${cut.wire}${cut.mark}`, 0.5);
  } else if (i === 4) {
    flows += flow('User traffic', userPath, 0.04, 0.26, 'accent');
    flows += flow('Access traffic', accessPath, 0.22, 0.48, 'accent');
    flows += flow('Core uplink', leftLane, 0.46, 0.94, 'accent');
    tags += tag(524, 330, 'Access traffic', { tone: 'accent', size: 14, anchor: 'start' });
    tags += tag(462, 173, 'Core uplink', { tone: 'accent', size: 14, anchor: 'end' });
    tags += tag(540, 173, 'Backup path', { tone: 'teal', size: 14, anchor: 'start' });
    staticSvg += at(wire(rightLane, { tone: 'teal', w: 2.6, dash: '6 7' }), 0.12);
  } else {
    flows += flow('User traffic', userPath, 0.06, 0.3, 'accent');
    flows += flow('Access traffic', accessPath, 0.26, 0.56, 'accent');
    flows += flow('Backup traffic', rightLane, 0.52, 0.94, 'teal');
    tags += tag(524, 330, 'Access traffic', { tone: 'accent', size: 14, anchor: 'start' });
    tags += tag(462, 173, 'Uplink down', { tone: 'rose', size: 14, anchor: 'end' });
    tags += tag(540, 173, 'Backup traffic', { tone: 'teal', size: 14, anchor: 'start' });
    const cut = cutWire(480, 209, 135);
    staticSvg += at(`${cut.wire}${cut.mark}`, 0.04);
  }

  return `${sceneSvg}${staticSvg}${flows}${tags}`;
}

export const lesson = animatedLesson(content, (i, flow) => drawLan(i, flow));
