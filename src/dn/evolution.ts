import { content } from './content/evolution.js';
import type { DrawFlow } from './lib/animation.js';
import { animatedLesson, station } from './lib/animation.js';
import { at, rect, tag, txt, wire } from './lib/kit.js';

/* ------------------------------------------------------------------ */
/*  Network evolution — traditional vs SDN plane separation            */
/*  (IIN3502_12_Network_Evolution, pp. 24–25, 27–28)                   */
/*                                                                    */
/*  Traditional switches hold their own control and data planes. In    */
/*  SDN the control plane moves into one controller above the data     */
/*  path, and southbound instructions fan out to both switches while   */
/*  the packet keeps crossing the same data planes.                    */
/* ------------------------------------------------------------------ */

const V = {
  bg: 'var(--bg, #f8fafc)',
  panel: 'var(--panel, #ffffff)',
  text: 'var(--text, #0f172a)',
  muted: 'var(--muted, #64748b)',
  border: 'var(--border, #cbd5e1)',
  accent: 'var(--accent, #2563eb)',
};

const VIOLET = '#7c3aed';
const PATH_Y = 430;
const PANEL = {
  a: { x: 216, w: 224, cx: 328, boxX: 240, boxW: 176 },
  b: { x: 560, w: 224, cx: 672, boxX: 584, boxW: 176 },
};
type Panel = (typeof PANEL)[keyof typeof PANEL];
const CP = { y: 190, h: 122 };
const DP = { y: 382, h: 96 };
const TRAD = { y: 64, h: 442 };
const SDN = { y: 248, h: 258 };
const CTRL = { x: 320, y: 28, w: 360, h: 94 };

const INK = `stroke="${V.text}" stroke-opacity=".78" stroke-width="1.8" stroke-linejoin="round"`;

function isoFaces(cx: number, ty: number, rx: number, ry: number, h: number) {
  const left = `M${cx - rx} ${ty} L${cx} ${ty + ry} L${cx} ${ty + ry + h} L${cx - rx} ${ty + h} Z`;
  const right = `M${cx + rx} ${ty} L${cx} ${ty + ry} L${cx} ${ty + ry + h} L${cx + rx} ${ty + h} Z`;
  const top = `M${cx - rx} ${ty} L${cx} ${ty - ry} L${cx + rx} ${ty} L${cx} ${ty + ry} Z`;
  return `<path d="${left}" fill="${V.border}" fill-opacity=".36" ${INK}/>
    <path d="${right}" fill="${V.border}" fill-opacity=".58" ${INK}/>
    <path d="${top}" fill="${V.panel}" ${INK}/>`;
}

function gearGlyph(cx: number, cy: number, r: number, color: string) {
  let teeth = '';
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const x1 = cx + Math.cos(a) * r * 0.72;
    const y1 = cy + Math.sin(a) * r * 0.72;
    const x2 = cx + Math.cos(a) * r * 1.12;
    const y2 = cy + Math.sin(a) * r * 1.12;
    teeth += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
  }
  return `<g fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round">
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.62).toFixed(1)}"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.22).toFixed(1)}" fill="${color}" stroke="none"/>
    ${teeth}
  </g>`;
}

/* ------------------------------ cards ----------------------------- */

function panelCard(panel: Panel, sdn: boolean) {
  const { y, h } = sdn ? SDN : TRAD;
  return `
    <rect x="${panel.x + 2}" y="${y + 5}" width="${panel.w}" height="${h}" rx="22" fill="#0f172a" fill-opacity="0.06"/>
    ${rect(panel.x, y, panel.w, h, { rx: 22, fill: 'panel', stroke: 'border', sw: 1.6 })}
    ${rect(panel.x + 10, y + 10, panel.w - 20, h - 20, { rx: 15, fill: 'bg', stroke: 'border', sw: 1, fo: 0.35 })}
  `;
}

function switchGlyph(cx: number, ty: number, rx: number, ry: number, h: number) {
  const arrow = (x0: number, x1: number, dy: number) => {
    const dir = Math.sign(x1 - x0);
    const tipX = cx + x1;
    const backX = tipX - dir * 6;
    return `M${cx + x0} ${ty + dy} H${tipX} M${backX} ${ty + dy - 4} L${tipX} ${ty + dy} L${backX} ${ty + dy + 4}`;
  };
  return `${isoFaces(cx, ty, rx, ry, h)}
    <g fill="none" stroke="${V.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="${arrow(-17, 16, -5)}"/>
      <path d="${arrow(17, -16, 5)}"/>
    </g>
    <circle cx="${(cx + rx * 0.5).toFixed(1)}" cy="${(ty + ry * 0.5 + h * 0.5).toFixed(1)}" r="2" fill="${V.accent}"/>`;
}

function switchStation(panel: Panel, sdn: boolean) {
  const { cx } = panel;
  const rx = sdn ? 38 : 42;
  const ry = sdn ? 21 : 23;
  const h = sdn ? 17 : 18;
  const ty = sdn ? 280 : 96;
  const labelY = ty + ry + h + 24;
  return station(
    panel === PANEL.a ? 'a' : 'b',
    `${switchGlyph(cx, ty, rx, ry, h)}${txt(cx, labelY, panel === PANEL.a ? 'Switch A' : 'Switch B', { size: 17, weight: 700, tone: 'ink' })}`,
  );
}

function controlPlaneStation(panel: Panel) {
  const { cx, boxX: x, boxW: w } = panel;
  const { y, h } = CP;
  const id = panel === PANEL.a ? 'cpA' : 'cpB';
  return station(
    id,
    `<rect x="${x + 1}" y="${y + 3}" width="${w}" height="${h}" rx="14" fill="#0f172a" fill-opacity="0.05"/>
    ${rect(x, y, w, h, { rx: 14, fill: 'panel', stroke: 'violet', sw: 1.6 })}
    ${rect(x + 2, y + 2, w - 4, h - 4, { rx: 12, fill: 'violet', stroke: 'none', fo: 0.06 })}
    ${gearGlyph(cx, y + 44, 14, VIOLET)}
    ${txt(cx, y + 92, 'Control plane', { size: 16, weight: 700, tone: 'ink' })}`,
  );
}

function dataPlaneStation(panel: Panel) {
  const { cx, boxX: x, boxW: w } = panel;
  const { y, h } = DP;
  const id = panel === PANEL.a ? 'dpA' : 'dpB';
  const arrowD = `M${x + 42} ${y + 62} H${x + w - 42}`;
  return station(
    id,
    `<rect x="${x + 1}" y="${y + 3}" width="${w}" height="${h}" rx="14" fill="#0f172a" fill-opacity="0.05"/>
    ${rect(x, y, w, h, { rx: 14, fill: 'panel', stroke: 'accent', sw: 1.7 })}
    ${rect(x + 2, y + 2, w - 4, h - 4, { rx: 12, fill: 'accent', stroke: 'none', fo: 0.055 })}
    ${txt(cx, y + 26, 'Data plane', { size: 16, weight: 700, tone: 'ink' })}
    ${rect(x + 18, y + 56, 18, 12, { rx: 3, fill: 'panel', stroke: 'accent', sw: 1.4 })}
    ${rect(x + w - 36, y + 56, 18, 12, { rx: 3, fill: 'panel', stroke: 'accent', sw: 1.4 })}
    ${wire(arrowD, { tone: 'accent', w: 2, arrow: true })}`,
  );
}

function sourceStation() {
  const cx = 92;
  const ty = 414;
  const rx = 34;
  const ry = 19;
  const h = 26;
  const p0x = cx - rx + rx * 0.16;
  const p0y = ty + ry * 0.16 + 5;
  const p1x = cx - rx + rx * 0.84;
  const p1y = ty + ry * 0.84 + 5;
  const screen = `M${p0x.toFixed(1)} ${p0y.toFixed(1)} L${p1x.toFixed(1)} ${p1y.toFixed(1)} L${p1x.toFixed(1)} ${(p1y + 14).toFixed(1)} L${p0x.toFixed(1)} ${(p0y + 14).toFixed(1)} Z`;
  const line = (t0: number, t1: number, dy: number) =>
    `<path d="M${(p0x + (p1x - p0x) * t0).toFixed(1)} ${(p0y + (p1y - p0y) * t0 + dy).toFixed(1)} L${(p0x + (p1x - p0x) * t1).toFixed(1)} ${(p0y + (p1y - p0y) * t1 + dy).toFixed(1)}" stroke="${V.accent}" stroke-width="1.8" stroke-linecap="round"/>`;
  return station(
    'source',
    `${isoFaces(cx, ty, rx, ry, h)}
    <path d="${screen}" fill="${V.bg}" stroke="${V.accent}" stroke-width="1.6"/>
    ${line(0.25, 0.7, 6)}
    ${line(0.25, 0.55, 10)}
    ${txt(cx, 488, 'Traffic source', { size: 17, weight: 700, tone: 'ink' })}`,
  );
}

function sinkStation() {
  const cx = 908;
  const ty = 402;
  const rx = 32;
  const ry = 18;
  const h = 42;
  let slots = '';
  for (let k = 0; k < 3; k++) {
    const dy = 9 + k * 10;
    const x0 = cx - rx + rx * 0.16;
    const y0 = ty + ry * 0.16 + dy;
    const x1 = cx - rx + rx * 0.82;
    const y1 = ty + ry * 0.82 + dy;
    slots += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${V.text}" stroke-opacity=".34" stroke-width="2" stroke-linecap="round"/>`;
    slots += `<circle cx="${(x1 + 4).toFixed(1)}" cy="${(y1 + 1).toFixed(1)}" r="1.9" fill="${V.accent}"/>`;
  }
  return station(
    'sink',
    `${isoFaces(cx, ty, rx, ry, h)}
    ${slots}
    ${txt(cx, 488, 'Traffic sink', { size: 17, weight: 700, tone: 'ink' })}`,
  );
}

function controllerBox() {
  const { x, y, w, h } = CTRL;
  const gx = x + 52;
  const gy = y + h / 2;
  const ruleX = x + w - 68;
  return `
    <rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="18" fill="#0f172a" fill-opacity="0.07"/>
    ${rect(x, y, w, h, { rx: 18, fill: 'panel', stroke: 'violet', sw: 1.7 })}
    ${rect(x + 2, y + 2, w - 4, h - 4, { rx: 16, fill: 'violet', stroke: 'none', fo: 0.06 })}
    ${gearGlyph(gx, gy, 15, VIOLET)}
    ${txt(x + 88, y + 41, 'SDN controller', { size: 19, weight: 700, tone: 'ink', anchor: 'start' })}
    ${txt(x + 88, y + 65, 'CONTROL PLANE', { size: 12, weight: 700, tone: 'violet', mono: true, cap: true, anchor: 'start' })}
    <g fill="none" stroke="${V.muted}" stroke-width="1.8" stroke-linecap="round" opacity=".65">
      <path d="M${ruleX} ${y + 33} h40 M${ruleX} ${y + 49} h26 M${ruleX} ${y + 65} h34"/>
      <circle cx="${ruleX - 12}" cy="${y + 33}" r="2.8" fill="${VIOLET}" stroke="none"/>
      <circle cx="${ruleX - 12}" cy="${y + 49}" r="2.8" fill="${VIOLET}" stroke="none"/>
      <circle cx="${ruleX - 12}" cy="${y + 65}" r="2.8" fill="${VIOLET}" stroke="none"/>
    </g>
  `;
}

/* ----------------------------- wiring ----------------------------- */

const SEG = {
  one: `M126 ${PATH_Y} H240`,
  two: `M416 ${PATH_Y} H584`,
  three: `M760 ${PATH_Y} H876`,
};
const CTRL_PATH = {
  a: 'M398 122 L340 258',
  b: 'M602 122 L660 258',
};

function idleDataPath() {
  return [SEG.one, SEG.two, SEG.three]
    .map((d) => wire(d, { tone: 'muted', w: 2.2, dash: '5 7', op: 0.62 }))
    .join('');
}

function packetFlows(flow: DrawFlow) {
  return [
    flow('User packet', SEG.one, 0.03, 0.29),
    flow('User packet', SEG.two, 0.31, 0.69),
    flow('User packet', SEG.three, 0.71, 0.97),
  ].join('');
}

function packetTags() {
  return [
    tag(178, 396, 'User packet', { tone: 'accent', size: 12 }),
    tag(500, 396, 'User packet', { tone: 'accent', size: 12 }),
    tag(818, 396, 'User packet', { tone: 'accent', size: 12 }),
  ].join('');
}

function drawEvolution(i: number, flow: DrawFlow) {
  const sdn = i >= 2;
  const showPackets = i === 1 || i === 4;

  const cards = `${panelCard(PANEL.a, sdn)}${panelCard(PANEL.b, sdn)}`;
  const idle = !showPackets ? idleDataPath() : '';
  let stations = `${sourceStation()}${sinkStation()}`;
  let staticWires = '';
  let flows = '';
  let tags = '';

  if (sdn) {
    stations = `${at(station('controller', controllerBox()), 0.03)}${stations}
      ${switchStation(PANEL.a, true)}${switchStation(PANEL.b, true)}
      ${dataPlaneStation(PANEL.a)}${dataPlaneStation(PANEL.b)}`;
    if (i === 2) {
      flows += flow('Southbound API', CTRL_PATH.a, 0.1, 0.86, 'sky');
      flows += flow('Southbound API', CTRL_PATH.b, 0.1, 0.86, 'sky');
      tags += tag(369, 190, 'Southbound API', { tone: 'sky', size: 13 });
      tags += tag(631, 190, 'Southbound API', { tone: 'sky', size: 13 });
    } else if (i === 3) {
      flows += flow('Forwarding rule', CTRL_PATH.a, 0.1, 0.86, 'amber');
      flows += flow('Forwarding rule', CTRL_PATH.b, 0.1, 0.86, 'amber');
      tags += tag(369, 190, 'Forwarding rule', { tone: 'amber', size: 13 });
      tags += tag(631, 190, 'Forwarding rule', { tone: 'amber', size: 13 });
    } else {
      staticWires += wire(CTRL_PATH.a, {
        tone: 'amber',
        w: 2.3,
        dash: '5 7',
        arrow: true,
        op: 0.72,
      });
      staticWires += wire(CTRL_PATH.b, {
        tone: 'amber',
        w: 2.3,
        dash: '5 7',
        arrow: true,
        op: 0.72,
      });
      tags += tag(369, 190, 'Forwarding rule', { tone: 'amber', size: 13 });
      tags += tag(631, 190, 'Forwarding rule', { tone: 'amber', size: 13 });
    }
  } else {
    stations = `${stations}
      ${switchStation(PANEL.a, false)}${switchStation(PANEL.b, false)}
      ${controlPlaneStation(PANEL.a)}${controlPlaneStation(PANEL.b)}
      ${dataPlaneStation(PANEL.a)}${dataPlaneStation(PANEL.b)}`;
    if (i === 0) {
      flows += flow('Local decision', `M288 ${CP.y + CP.h} L288 ${DP.y - 2}`, 0.12, 0.84, 'violet');
      flows += flow('Local decision', `M632 ${CP.y + CP.h} L632 ${DP.y - 2}`, 0.12, 0.84, 'violet');
      tags += tag(304, 348, 'Local decision', { tone: 'violet', size: 13, anchor: 'start' });
      tags += tag(648, 348, 'Local decision', { tone: 'violet', size: 13, anchor: 'start' });
    } else {
      staticWires += wire(`M288 ${CP.y + CP.h} L288 ${DP.y - 2}`, {
        tone: 'violet',
        w: 2.2,
        dash: '5 6',
        arrow: true,
        op: 0.62,
      });
      staticWires += wire(`M632 ${CP.y + CP.h} L632 ${DP.y - 2}`, {
        tone: 'violet',
        w: 2.2,
        dash: '5 6',
        arrow: true,
        op: 0.62,
      });
    }
  }

  if (showPackets) {
    flows += packetFlows(flow);
    tags += packetTags();
  }

  return `${cards}${idle}${stations}${staticWires}${flows}${tags}`;
}

export const lesson = animatedLesson(content, (i, flow) => drawEvolution(i, flow));
