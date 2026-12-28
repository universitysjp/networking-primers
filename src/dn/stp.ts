/**
 * Distributed Networks · IIN3502 — Base lesson: IEEE 802.1D Spanning Tree Protocol (STP)
 *
 * Source-locked to Lecture 3 "Spanning Tree Protocol (STP)" (IIN3502_03_STP.pdf,
 * slides 2–16, 17, 19, 21–23, 31, 37) with supporting context from Lecture 1
 * "LAN Design" slide 13. All diagrams are original SVG scenes drawn with the
 * shared Tailwind tokens (--bg, --panel, --text, --muted, --border, --accent).
 *
 * Exports: `lesson` — { id, title, subtitle, sources, steps, render, ... }.
 * The shared shell re-renders on every play/pause/step/speed change and passes
 * { playing, speed, reducedMotion, duration }; render() returns a cleanup fn.
 */
import {
  txt,
  lines,
  rect,
  wire,
  pill,
  tag,
  card,
  table,
  segBar,
  at,
  blockMark,
  cross,
  span,
  easeOut,
  makeRenderer,
} from './lib/kit.js';
import { icon } from '../utils/diagram-icons.js';
import type { MotionApi, Scene } from './lib/kit.js';

/* ------------------------------------------------------------------ */
/*  Hardware icons (utils/diagram-icons.js, drawn in currentColor)     */
/* ------------------------------------------------------------------ */

const ICON_TONE = {
  ink: 'text-[var(--text,#0a2a6b)]',
  accent: 'text-[var(--accent,#0b766f)]',
  muted: 'text-[var(--muted,#5a739f)]',
  rose: 'text-[#e11d48]',
};

function glyph(name: string, cx: number, cy: number, size: number, tone: keyof typeof ICON_TONE = 'ink', halo = false) {
  let s = '';
  if (halo) {
    const half = size * 0.43;
    s += rect(cx - half, cy - half - 2, half * 2, half * 1.62, { rx: 17, fill: 'accent', stroke: 'accent', sw: 1.8, fo: 0.08, dash: '5 6' });
  }
  s += `<g class="${ICON_TONE[tone] || ICON_TONE.ink}">${icon(name, cx, cy, size)}</g>`;
  return s;
}

function sw(cx: number, cy: number, name: string, o: { sub?: string; halo?: boolean; size?: number; sizeLabel?: number; subSize?: number; nameTone?: string } = {}) {
  const { sub, halo = false, size = 70, sizeLabel = 19, subSize = 14, nameTone = 'ink' } = o;
  const ny = cy + 51;
  let s = glyph('switch', cx, cy, size, 'ink', halo);
  if (name) s += txt(cx, ny, name, { size: sizeLabel, weight: 700, tone: nameTone });
  if (sub) s += txt(cx, ny + 19, sub, { size: subSize, tone: 'muted', weight: 600 });
  return s;
}

function pc(cx: number, cy: number, name: string, o: { sub?: string; halo?: boolean; size?: number; sizeLabel?: number; subSize?: number } = {}) {
  const { sub, halo = false, size = 56, sizeLabel = 16, subSize = 13 } = o;
  const ny = cy + 48;
  let s = glyph('pc', cx, cy, size, 'ink', halo);
  if (name) s += txt(cx, ny, name, { size: sizeLabel, weight: 700, tone: 'ink' });
  if (sub) s += txt(cx, ny + 18, sub, { size: subSize, tone: 'muted', weight: 600 });
  return s;
}

/* Dotted animation wire: moved by api.flow() while playing. */
const flow = (d: string, tone: string, id: string, dash = '3 15', w = 3.4) =>
  wire(d, { tone, w, dash, data: `data-flow="${id}"` });

/* Reserve enough 1× step time for paced packets to finish inside their windows. */
const fitWindows = (a: MotionApi, windows: [string, number, number, number?][]) => {
  let need = a.baseDuration();
  for (const [sel, t0, t1, frac = 1] of windows) {
    const travel = a.travelTime(sel, frac);
    if (travel > 0) need = Math.max(need, travel / Math.max(0.0001, t1 - t0));
  }
  a.setBaseDuration(need);
};

/* ------------------------------------------------------------------ */
/*  Part A — why switched LANs need STP (slides 2–7, 37; L1 slide 13)  */
/* ------------------------------------------------------------------ */

const W = {
  t3: 'M 245 215 L 755 215',
  t2: 'M 245 215 L 500 420',
  t1: 'M 755 215 L 500 420',
  p4: 'M 755 215 L 900 215',
  p1: 'M 500 420 L 330 520',
  p2: 'M 500 420 L 500 520',
  p3: 'M 500 420 L 670 520',
};

function triangle() {
  return `
    ${wire(W.t3, { tone: 'ink', w: 2.6 })}
    ${wire(W.t2, { tone: 'ink', w: 2.6 })}
    ${wire(W.t1, { tone: 'ink', w: 2.6 })}
    ${wire(W.p4, { tone: 'muted', w: 2.2 })}
    ${wire(W.p1, { tone: 'muted', w: 2.2 })}
    ${wire(W.p2, { tone: 'muted', w: 2.2 })}
    ${wire(W.p3, { tone: 'muted', w: 2.2 })}
  `;
}

function triangleHosts() {
  return `
    ${pc(900, 215, 'PC4', { sub: '172.17.10.27' })}
    ${sw(245, 215, 'S3')}
    ${sw(755, 215, 'S1')}
    ${sw(500, 420, 'S2')}
    ${pc(330, 520, 'PC1', { sub: '172.17.10.21' })}
    ${pc(500, 520, 'PC2', { sub: '172.17.10.22' })}
    ${pc(670, 520, 'PC3', { sub: '172.17.10.23' })}
  `;
}

function trunkLabels() {
  return `
    ${txt(500, 198, 'Trunk 3', { size: 15, tone: 'muted', weight: 700 })}
    ${txt(352, 318, 'Trunk 2', { size: 15, tone: 'muted', weight: 700, anchor: 'end' })}
    ${txt(648, 318, 'Trunk 1', { size: 15, tone: 'muted', weight: 700, anchor: 'start' })}
  `;
}

function s1(): Scene {
  const svg = `
    ${triangle()}
    ${flow('M 245 215 L 755 215', 'accent', 't3', '2 18', 3.6)}
    ${flow('M 245 215 L 500 420', 'accent', 't2', '2 18', 3.6)}
    ${flow('M 755 215 L 500 420', 'accent', 't1', '2 18', 3.6)}
    ${triangleHosts()}
    ${trunkLabels()}
    <g data-at="0.04" data-to="0.24" data-rise>
      ${rect(34, 78, 360, 88, { rx: 14, fill: 'panel', stroke: 'border' })}
      ${txt(52, 104, 'REDUNDANT LINKS', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
      ${lines(52, 128, ['Any one trunk can fail — another', 'path between the switches remains.'], { size: 15, tone: 'ink', anchor: 'start', lh: 21 })}
    </g>
    ${at(pill(770, 116, 'Removes a single point of failure', { tone: 'accent', size: 13, h: 30 }), 0.22, { to: 0.4, rise: true })}
    ${at(pill(770, 156, 'Improves reliability & availability', { tone: 'teal', size: 13, h: 30 }), 0.36, { to: 0.54, rise: true })}
    ${at(tag(500, 300, '3 trunks · 3 alternate paths', { tone: 'accent', size: 13, h: 28 }), 0.5, { to: 0.68, rise: true })}
  `;
  return {
    svg,
    desc: 'Three switches S3, S1 and S2 form a triangle joined by Trunk 3, Trunk 2 and Trunk 1. Hosts PC1 to PC3 connect to S2 and PC4 connects to S1. All three trunks are active redundant paths.',
    legend: [{ tone: 'accent', label: 'Active trunk' }],
    motion(a) {
      return (p) => {
        a.flow('[data-flow="t3"]', p, 200);
        a.flow('[data-flow="t2"]', p, 200);
        a.flow('[data-flow="t1"]', p, 200);
      };
    },
  };
}

function s2(): Scene {
  const svg = `
    <g data-at="0.02" data-to="0.22" data-rise>
      ${rect(34, 78, 452, 118, { rx: 16, fill: 'panel', stroke: 'border' })}
      ${txt(52, 102, 'ETHERNET FRAME · LAYER 2', { size: 12, tone: 'muted', weight: 700, anchor: 'start', cap: true })}
      ${segBar(52, 114, 44, [
        { label: 'DA', w: 60, tone: 'slate' },
        { label: 'SA', w: 60, tone: 'slate' },
        { label: 'Type', w: 56, tone: 'slate' },
        { label: 'Data', w: 168, tone: 'slate' },
        { label: 'FCS', w: 56, tone: 'slate' },
      ])}
      ${pill(260, 176, 'No TTL field', { tone: 'rose', size: 13, h: 28 })}
    </g>
    <g data-at="0.16" data-to="0.36" data-rise>
      ${rect(514, 78, 452, 118, { rx: 16, fill: 'panel', stroke: 'border' })}
      ${txt(532, 102, 'IPV4 HEADER · LAYER 3', { size: 12, tone: 'muted', weight: 700, anchor: 'start', cap: true })}
      ${segBar(532, 114, 44, [
        { label: 'Version · IHL · ToS · …', w: 218, tone: 'slate', size: 11 },
        { label: 'TTL', w: 68, tone: 'teal', solid: true, size: 14 },
        { label: 'Proto', w: 56, tone: 'slate', size: 12 },
        { label: 'Addresses', w: 76, tone: 'slate', size: 11 },
      ])}
      ${pill(751, 176, 'TTL limits how long a packet lives', { tone: 'teal', size: 13, h: 28 })}
    </g>
    ${wire('M 245 330 L 755 330', { tone: 'ink', w: 2.6 })}
    ${wire('M 245 330 L 500 485', { tone: 'ink', w: 2.6 })}
    ${wire('M 755 330 L 500 485', { tone: 'ink', w: 2.6 })}
    ${flow('M 500 452 L 296 339 L 704 339 L 500 452', 'accent', 'loop2', '2 16', 3.8)}
    ${sw(245, 330, 'S3')}
    ${sw(755, 330, 'S1')}
    ${sw(500, 485, 'S2')}
    ${txt(500, 311, 'Trunk 3', { size: 15, tone: 'muted', weight: 700 })}
    ${txt(380, 424, 'Trunk 2', { size: 15, tone: 'muted', weight: 700, anchor: 'end' })}
    ${txt(620, 424, 'Trunk 1', { size: 15, tone: 'muted', weight: 700, anchor: 'start' })}
    ${at(pill(500, 396, 'No TTL → frames keep circulating', { tone: 'rose', size: 13, h: 30 }), 0.35, { to: 0.55, rise: true })}
    ${at(txt(500, 606, 'STP is a Layer 2 protocol that helps when redundant links exist.', { size: 15, tone: 'muted', weight: 600 }), 0.6, { to: 0.8 })}
  `;
  return {
    svg,
    desc: 'An Ethernet frame has DA, SA, Type, Data and FCS fields and no TTL; an IPv4 header has a TTL field. Without a TTL, a frame circulating around the S3, S1 and S2 triangle never expires.',
    motion(a) {
      return (p) => {
        a.flow('[data-flow="loop2"]', p, 300);
      };
    },
  };
}

function macCard(x: number, y: number, w: number, title: string) {
  let s = card(x, y, w, 168, { title, tone: 'slate', header: 32, titleSize: 12 });
  s += txt(x + 14, y + 60, 'PC1  →  Fa0/2', { size: 14, tone: 'muted', weight: 600, anchor: 'start', mono: true });
  s += wire(`M ${x + 14} ${y + 55} L ${x + 122} ${y + 55}`, { tone: 'muted', w: 1.6 });
  s += rect(x + 10, y + 72, w - 20, 36, { rx: 9, fill: 'amber', stroke: 'amber', sw: 1.6, fo: 0.16 });
  s += txt(x + 16, y + 96, 'PC1  →  Fa0/1', { size: 14, tone: 'ink', weight: 700, anchor: 'start', mono: true });
  s += pill(x + w - 42, y + 90, 'new', { tone: 'amber', size: 11, h: 22 });
  s += txt(x + 14, y + 136, 'next frame flips it back…', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
  return s;
}

function s3(): Scene {
  const svg = `
    ${wire('M 270 225 L 730 225', { tone: 'ink', w: 2.6 })}
    ${wire('M 270 225 L 500 395', { tone: 'ink', w: 2.6 })}
    ${wire('M 730 225 L 500 395', { tone: 'ink', w: 2.6 })}
    ${wire('M 500 395 L 195 530', { tone: 'muted', w: 2.2 })}
    ${flow('M 500 366 L 303 234 L 697 234 L 500 366', 'rose', 'loop3', '3 14', 3.8)}
    <g data-at="0.2" data-to="0.36"><g transform="translate(385 256)">${pill(0, 0, 'Frame copy', { tone: 'accent', size: 12, h: 26 })}</g></g>
    <g data-at="0.38" data-to="0.54"><g transform="translate(612 344)">${pill(0, 0, 'Frame copy', { tone: 'rose', size: 12, h: 26 })}</g></g>
    ${sw(270, 225, 'S3')}
    ${sw(730, 225, 'S1')}
    ${sw(500, 395, 'S2')}
    ${pc(195, 530, 'PC1', { sub: '172.17.10.21' })}
    ${txt(500, 207, 'Trunk 3', { size: 15, tone: 'muted', weight: 700 })}
    ${at(
      `<g data-rise>${rect(34, 78, 486, 84, { rx: 14, fill: 'panel', stroke: 'border' })}${txt(52, 103, 'COPIES ARRIVE ON DIFFERENT PORTS', { size: 12, tone: 'rose', weight: 700, anchor: 'start', cap: true })}${lines(52, 126, ['S3 and S1 keep re-learning PC1 on different ports,', 'so their MAC tables never settle.'], { size: 15, tone: 'ink', anchor: 'start', lh: 20 })}</g>`,
      0.02,
      { to: 0.22 },
    )}
    ${at(tag(818, 104, 'Same MAC, two ports', { tone: 'amber', size: 13, h: 28 }), 0.3, { to: 0.46, rise: true })}
    ${at(tag(818, 140, 'MAC database instability', { tone: 'rose', size: 13, h: 28 }), 0.46, { to: 0.62, rise: true })}
    ${macCard(30, 296, 222, 'S3 · MAC TABLE')}
    ${macCard(748, 296, 222, 'S1 · MAC TABLE')}
    ${at(pill(500, 552, 'A looped host becomes unreachable', { tone: 'amber', size: 13, h: 28 }), 0.62, { to: 0.8, rise: true })}
  `;
  return {
    svg,
    desc: 'Two copies of the same frame circulate. S3 and S1 each show PC1 learned first on Fa0/2, then on Fa0/1 — the MAC address tables keep changing (MAC database instability).',
    motion(a) {
      return (p) => {
        a.flow('[data-flow="loop3"]', p, 320);
      };
    },
  };
}

function s4(): Scene {
  const burst: [number, number, string, number][] = [
    [340, 250, 'BCAST', 0.2],
    [660, 250, 'BCAST', 0.3],
    [395, 300, 'BCAST', 0.42],
    [605, 300, 'BCAST', 0.5],
    [465, 322, 'BCAST', 0.62],
    [535, 322, 'BCAST', 0.7],
  ];
  const chip = (x: number, y: number, label: string, tone: string) =>
    `<g transform="translate(${x} ${y})">${pill(0, 0, label, { tone, size: 11, h: 24 })}</g>`;
  const svg = `
    ${wire('M 245 250 L 755 250', { tone: 'ink', w: 2.6 })}
    ${wire('M 245 250 L 500 440', { tone: 'ink', w: 2.6 })}
    ${wire('M 755 250 L 500 440', { tone: 'ink', w: 2.6 })}
    ${wire('M 500 440 L 190 520', { tone: 'muted', w: 2.2 })}
    ${flow('M 500 411 L 296 259 L 704 259 L 500 411', 'rose', 'loop4', '4 13', 4.2)}
    ${flow('M 500 440 L 190 520', 'rose', 'pc4', '4 13', 3)}
    ${sw(245, 250, 'S3')}
    ${sw(755, 250, 'S1')}
    ${sw(500, 440, 'S2')}
    ${pc(190, 520, 'PC1', { sub: '172.17.10.21' })}
    ${txt(500, 232, 'Trunk 3', { size: 15, tone: 'muted', weight: 700 })}
    ${txt(360, 350, 'Trunk 2', { size: 15, tone: 'muted', weight: 700, anchor: 'end' })}
    ${txt(640, 350, 'Trunk 1', { size: 15, tone: 'muted', weight: 700, anchor: 'start' })}
    ${burst.map(([x, y, l, t], i) => at(chip(x, y, l, i % 2 ? 'amber' : 'rose'), t, { to: Math.min(1, t + 0.14), rise: true })).join('')}
    ${at(pill(500, 386, 'Broadcast storm', { tone: 'rose', size: 14, h: 30 }), 0.35, { to: 0.55, rise: true })}
    <g data-at="0.02" data-to="0.2" data-rise>
      ${rect(34, 80, 560, 78, { rx: 14, fill: 'panel', stroke: 'border' })}
      ${txt(52, 104, 'BROADCAST = FLOODED OUT EVERY PORT', { size: 12, tone: 'rose', weight: 700, anchor: 'start', cap: true })}
      ${txt(52, 130, 'except the ingress port — in a loop, copies multiply endlessly.', { size: 15, tone: 'ink', weight: 600, anchor: 'start' })}
    </g>
    <g data-at="0.05" data-to="0.22" data-rise>
      ${rect(620, 80, 346, 112, { rx: 14, fill: 'panel', stroke: 'border' })}
      ${txt(636, 104, 'LINK UTILISATION', { size: 12, tone: 'muted', weight: 700, anchor: 'start', cap: true })}
      ${rect(636, 114, 314, 24, { rx: 12, fill: 'bg', stroke: 'border', sw: 1.4 })}
      <rect id="dn-util-bar" x="639" y="117" width="308" height="18" rx="9" class="fill-[#e11d48]"/>
      ${pill(793, 164, '100% · DoS in seconds', { tone: 'rose', size: 12, h: 26 })}
    </g>
    ${at(txt(500, 606, 'All bandwidth is consumed — legitimate traffic cannot get through.', { size: 15, tone: 'muted', weight: 600 }), 0.7, { to: 0.86 })}
  `;
  return {
    svg,
    desc: 'A broadcast frame from PC1 is flooded out every port except the ingress port. Circulating around the S1, S2, S3 triangle, copies multiply until link utilisation reaches 100 percent and the network is unavailable (denial of service).',
    motion(a) {
      const bar = a.q('#dn-util-bar');
      return (p) => {
        if (bar) bar.setAttribute('width', String((4 + (308 - 4) * easeOut(span(p, 0.08, 0.72))).toFixed(1)));
        a.flow('[data-flow="loop4"]', p, 340);
        a.flow('[data-flow="pc4"]', p, 180);
      };
    },
  };
}

function s5(): Scene {
  const routeA = 'M 250 520 L 500 395 L 730 215 L 886 176';
  const routeB = 'M 250 520 L 500 395 L 270 215 L 730 215 L 886 300';
  const svg = `
    ${wire('M 270 215 L 730 215', { tone: 'ink', w: 2.6 })}
    ${wire('M 270 215 L 500 395', { tone: 'ink', w: 2.6 })}
    ${wire('M 730 215 L 500 395', { tone: 'ink', w: 2.6 })}
    ${wire('M 500 395 L 250 520', { tone: 'muted', w: 2.2 })}
    ${wire('M 730 215 L 900 215', { tone: 'muted', w: 2.2 })}
    ${wire(routeA, { tone: 'accent', w: 3, dash: '7 7', arrow: true, op: 0.55 })}
    ${wire(routeB, { tone: 'rose', w: 3, dash: '4 7', arrow: true, op: 0.5 })}
    <path id="dn-route-a" d="${routeA}" fill="none" stroke="none"/>
    <path id="dn-route-b" d="${routeB}" fill="none" stroke="none"/>
    <path id="dn-route-bleg" d="M 730 215 L 886 300" fill="none" stroke="none"/>
    ${sw(270, 215, 'S3')}
    ${sw(730, 215, 'S1')}
    ${sw(500, 395, 'S2')}
    ${pc(250, 520, 'PC1', { sub: '172.17.10.21' })}
    ${pc(900, 215, 'PC4', { sub: '172.17.10.27' })}
    ${tag(500, 290, 'S2: no entry for PC4 → flood', { tone: 'amber', size: 13, h: 28 })}
    <g data-pkt="a" transform="translate(886 176)">${pill(0, 0, 'Copy 1', { tone: 'accent', size: 12, h: 26 })}</g>
    <g data-pkt="b" transform="translate(886 300)">${pill(0, 0, 'Copy 2  ×', { tone: 'rose', size: 12, h: 26 })}</g>
    <g data-at="0.02" data-to="0.2" data-rise>
      ${rect(34, 78, 470, 86, { rx: 14, fill: 'panel', stroke: 'border' })}
      ${txt(52, 102, 'UNKNOWN UNICAST → FLOODED', { size: 12, tone: 'amber', weight: 700, anchor: 'start', cap: true })}
      ${lines(52, 125, ['PC1 sends to PC4. S2 has no PC4 in its MAC table,', 'so it floods out every port except the ingress F0/11.'], { size: 15, tone: 'ink', anchor: 'start', lh: 20 })}
    </g>
    <g data-at="0.84" data-to="0.98" data-rise>
      ${rect(760, 352, 206, 112, { rx: 14, fill: 'panel', stroke: 'rose', sw: 1.8 })}
      ${txt(863, 378, 'PC4 RECEIVES', { size: 12, tone: 'rose', weight: 700, cap: true })}
      ${txt(863, 410, 'the same frame', { size: 16, tone: 'ink', weight: 700 })}
      ${txt(863, 436, 'twice', { size: 20, tone: 'rose', weight: 800 })}
    </g>
    ${txt(500, 604, 'S1 delivers copy 1 to PC4; S3 sends copy 2 to S1, which delivers it again.', { size: 15, tone: 'muted', weight: 600 })}
  `;
  return {
    svg,
    desc: 'PC1 sends a frame to PC4. S2 has no entry for PC4 and floods the frame. Copy 1 reaches PC4 through S1, while copy 2 travels through S3 to S1 and is delivered to PC4 a second time.',
    legend: [
      { tone: 'accent', label: 'Copy 1 · via S1' },
      { tone: 'rose', label: 'Copy 2 · via S3 → S1' },
    ],
    motion(a) {
      const legA = a.travelTime('#dn-route-a');
      const legB1 = a.travelTime('#dn-route-b', 0.86);
      const legB2 = a.travelTime('#dn-route-bleg');
      let need = a.baseDuration();
      if (legA > 0) need = Math.max(need, legA / (0.5 - 0.04));
      if (legB1 + legB2 > 0) need = Math.max(need, (legB1 + legB2) / (0.82 - 0.12));
      a.setBaseDuration(need);
      return (p) => {
        const pa = a.q('[data-pkt="a"]');
        const pb = a.q('[data-pkt="b"]');
        if (pa) {
          if (p < 0.04) a.place(pa, 250, 520, { opacity: 0 });
          else {
            a.along('#dn-route-a', pa, a.paced('#dn-route-a', p, { start: 0.04 }));
            pa.style.opacity = '';
          }
        }
        if (pb) {
          if (p < 0.12) a.place(pb, 250, 520, { opacity: 0 });
          else {
            const elapsed = a.baseElapsed(p) - 0.12 * a.baseDuration();
            if (legB1 > 0 && elapsed < legB1) {
              a.along('#dn-route-b', pb, elapsed / legB1, { t0: 0, t1: 0.86 });
            } else if (legB2 > 0) {
              const t = legB1 > 0 ? (elapsed - legB1) / legB2 : elapsed / legB2;
              a.along('#dn-route-bleg', pb, t);
            } else a.along('#dn-route-b', pb, 1, { t0: 0, t1: 0.86 });
            pb.style.opacity = '';
          }
        }
      };
    },
  };
}

/* ---------------- STP blocks a redundant port & failover ---------------- */

const X = {
  S3: [245, 235],
  S1: [755, 235],
  S2: [500, 435],
};
const XW = {
  t3: 'M 245 235 L 755 235',
  t2: 'M 245 235 L 500 435',
  t1: 'M 755 235 L 500 435',
  p4: 'M 755 235 L 900 235',
  p1: 'M 500 435 L 330 520',
  p2: 'M 500 435 L 500 520',
  p3: 'M 500 435 L 670 520',
};

function topoX(o: { dimT2?: boolean; failedT1?: boolean } = {}) {
  const { dimT2 = false, failedT1 = false } = o;
  let s = '';
  s += wire(XW.t3, { tone: 'ink', w: 2.8 });
  s += wire(XW.t2, { tone: dimT2 ? 'muted' : 'ink', w: dimT2 ? 2 : 2.8, dash: dimT2 ? '7 8' : undefined });
  s += wire(XW.t1, { tone: failedT1 ? 'rose' : 'ink', w: failedT1 ? 2.2 : 2.8, dash: failedT1 ? '7 8' : undefined });
  s += wire(XW.p4, { tone: 'muted', w: 2.2 });
  s += wire(XW.p1, { tone: 'muted', w: 2.2 });
  s += wire(XW.p2, { tone: 'muted', w: 2.2 });
  s += wire(XW.p3, { tone: 'muted', w: 2.2 });
  return s;
}

function hostsX() {
  return `
    ${pc(900, 235, 'PC4', { sub: '172.17.10.27' })}
    ${sw(245, 235, 'S3')}
    ${sw(755, 235, 'S1')}
    ${sw(500, 435, 'S2')}
    ${pc(330, 520, 'PC1', { sub: '172.17.10.21' })}
    ${pc(500, 520, 'PC2', { sub: '172.17.10.22' })}
    ${pc(670, 520, 'PC3', { sub: '172.17.10.23' })}
  `;
}

function s6(): Scene {
  const svg = `
    ${topoX({ dimT2: true })}
    ${flow(XW.t3, 'accent', 'tree3', '2 15', 4.4)}
    ${flow(XW.t1, 'accent', 'tree1', '2 15', 4.4)}
    <g data-id="t2-on" opacity="0">
      ${flow(XW.t2, 'accent', 'tree2', '2 15', 4.4)}
    </g>
    ${hostsX()}
    ${pill(755, 176, 'ROOT BRIDGE · S1', { tone: 'accent', size: 12, h: 28 })}
    ${tag(304, 212, 'Root port', { tone: 'teal', size: 12, h: 25, anchor: 'start' })}
    ${tag(644, 212, 'Designated port', { tone: 'slate', size: 12, h: 25, anchor: 'end' })}
    ${tag(652, 332, 'Designated port', { tone: 'slate', size: 12, h: 25, anchor: 'start' })}
    ${tag(588, 358, 'Root port', { tone: 'teal', size: 12, h: 25, anchor: 'end' })}
    ${at(pill(500, 150, 'One logical path', { tone: 'accent', size: 14, h: 30 }), 0.3, { to: 0.5, rise: true })}
    <g data-blk>
      ${blockMark(451, 397, 13)}
      ${tag(412, 388, 'Blocked (redundant)', { tone: 'rose', size: 12, h: 26, anchor: 'end' })}
    </g>
    <g data-at="0.04" data-to="0.24" data-rise>
      ${rect(34, 78, 380, 86, { rx: 14, fill: 'panel', stroke: 'border' })}
      ${txt(52, 102, 'ONE LOGICAL PATH', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
      ${lines(52, 126, ['S2 port toward S3 is blocked, so frames', 'cannot circle the S1–S3–S2 triangle.'], { size: 15, tone: 'ink', anchor: 'start', lh: 21 })}
    </g>
  `;
  return {
    svg,
    desc: 'S1 is the root bridge. Trunk 3 and Trunk 1 form the active logical tree; S2 forwards toward S1 through its root port. S2 port toward S3 is blocked, breaking the loop.',
    motion(a) {
      const on = a.q('[data-id="t2-on"]');
      const blk = a.q('[data-blk]');
      return (p) => {
        if (on) {
          on.style.opacity = p < 0.4 ? '1' : '0';
          on.dataset.move = '1';
        }
        if (blk) {
          const q = span(p, 0.42, 0.56);
          blk.style.opacity = p < 0.42 ? '0' : q >= 0.999 ? '' : String(q);
          blk.dataset.move = '1';
        }
        const f = span(p, 0.58, 1);
        a.flow('[data-flow="tree3"]', f * 0.8, 120);
        a.flow('[data-flow="tree1"]', f * 0.8, 120);
      };
    },
  };
}

function s7(): Scene {
  const svg = `
    ${topoX({ failedT1: true })}
    <g data-id="f1-on" opacity="0">
      ${flow(XW.t1, 'accent', 'f1flow', '2 15', 4.4)}
    </g>
    <g data-id="f2-on">
      ${flow(XW.t2, 'accent', 'f2flow', '2 15', 4.4)}
    </g>
    ${flow(XW.t3, 'accent', 'f3flow', '2 15', 4.4)}
    <path id="dn-fail-path" d="M 500 435 L 245 235 L 664 235" fill="none" stroke="none"/>
    <g data-id="f-pkt" transform="translate(664 235)">${pill(0, 0, 'Data', { tone: 'teal', size: 12, h: 26 })}</g>
    ${hostsX()}
    ${pill(755, 176, 'ROOT BRIDGE · S1', { tone: 'accent', size: 12, h: 28 })}
    ${tag(304, 212, 'Root port', { tone: 'teal', size: 12, h: 25, anchor: 'start' })}
    <g data-id="f-blk" opacity="0">
      ${blockMark(451, 397, 13)}
      ${tag(412, 388, 'Blocked (redundant)', { tone: 'rose', size: 12, h: 26, anchor: 'end' })}
    </g>
    <g data-id="f-fail">
      ${cross(628, 336, 13)}
      ${tag(730, 348, 'Trunk 1 fails', { tone: 'rose', size: 13, h: 26 })}
    </g>
    <g data-id="f-tag2">
      ${pill(392, 314, 'Now forwarding', { tone: 'teal', size: 12, h: 26, anchor: 'start' })}
    </g>
    <g data-at="0.04" data-to="0.24" data-rise>
      ${rect(26, 472, 252, 116, { rx: 14, fill: 'panel', stroke: 'teal', sw: 1.6 })}
      ${txt(44, 498, 'FAILOVER', { size: 12, tone: 'teal', weight: 700, anchor: 'start', cap: true })}
      ${lines(44, 522, ['Trunk 1 (S2–S1) fails.', 'S2 port toward S3 unblocks.', 'Path: S2 → S3 → S1.'], { size: 14, tone: 'ink', anchor: 'start', lh: 20 })}
    </g>
    <g data-at="0.04" data-to="0.24" data-rise>
      ${rect(34, 78, 456, 86, { rx: 14, fill: 'panel', stroke: 'border' })}
      ${txt(52, 102, 'NEVER TURN STP OFF', { size: 12, tone: 'rose', weight: 700, anchor: 'start', cap: true })}
      ${lines(52, 126, ['A Layer 2 loop has no TTL: without STP a loop can', 'make the switched network unusable.'], { size: 15, tone: 'ink', anchor: 'start', lh: 21 })}
    </g>
  `;
  return {
    svg,
    desc: 'Failover: Trunk 1 between S2 and S1 fails. The previously blocked port on S2 toward S3 moves to forwarding, so traffic from S2 reaches S1 through S3 along Trunk 2 and Trunk 3.',
    motion(a) {
      fitWindows(a, [['#dn-fail-path', 0.62, 1]]);
      const f1on = a.q('[data-id="f1-on"]');
      const f2on = a.q('[data-id="f2-on"]');
      const blk = a.q('[data-id="f-blk"]');
      const fail = a.q('[data-id="f-fail"]');
      const tag2 = a.q('[data-id="f-tag2"]');
      const pkt = a.q('[data-id="f-pkt"]');
      const op = (el: SVGElement, v: string) => {
        if (!el) return;
        el.style.opacity = v;
        el.dataset.move = '1';
      };
      return (p) => {
        op(f1on, p < 0.3 ? '1' : '0');
        a.flow('[data-flow="f1flow"]', Math.min(p / 0.3, 1) * 0.55, 110);
        op(fail, String(span(p, 0.28, 0.42)));
        op(blk, String(1 - span(p, 0.46, 0.56)));
        op(f2on, String(span(p, 0.5, 0.6)));
        op(tag2, String(span(p, 0.54, 0.66)));
        a.flow('[data-flow="f2flow"]', p * 0.7, 120);
        a.flow('[data-flow="f3flow"]', p * 0.7, 120);
        if (pkt) {
          if (p < 0.62) a.place(pkt, 500, 435, { opacity: 0 });
          else {
            a.along('#dn-fail-path', pkt, a.paced('#dn-fail-path', p, { start: 0.62 }));
            pkt.style.opacity = '';
          }
        }
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Part B — bridge ID, port roles and root path cost (slides 8–10,   */
/*  17, 21–22, 31)                                                     */
/* ------------------------------------------------------------------ */

const BID = {
  S1: '24577.000A0033333',
  S2: '32769.000A0011111',
  S3: '32769.000A0022222',
};

const SUB = {
  S1: 'priority 24576 · MAC 000A0033333',
  S2: 'priority 32769 · MAC 000A0011111',
  S3: 'priority 32769 · MAC 000A0022222',
};

function bidCard(x: number, y: number, w: number, name: keyof typeof BID, o: { hi?: boolean; dim?: boolean; pillLabel?: string } = {}) {
  const { hi = false, dim = false, pillLabel = '' } = o;
  let s = '';
  if (hi) s += rect(x - 5, y - 5, w + 10, 102, { rx: 18, fill: 'accent', stroke: 'accent', sw: 1.8, fo: 0.09 });
  s += `<rect x="${x + 1}" y="${y + 5}" width="${w}" height="92" rx="14" class="fill-[#0f172a]" fill-opacity="0.07"/>`;
  s += rect(x, y, w, 92, { rx: 14, fill: 'panel', stroke: hi ? 'accent' : 'border', sw: hi ? 2.2 : 1.6 });
  s += txt(x + 14, y + 24, `${name} · BRIDGE ID`, { size: 11, tone: hi ? 'accent' : 'muted', weight: 700, anchor: 'start', cap: true });
  s += txt(x + 14, y + 54, BID[name], { size: 18, mono: true, weight: 700, anchor: 'start' });
  s += txt(x + 14, y + 77, SUB[name], { size: 11, tone: 'muted', weight: 600, anchor: 'start' });
  if (pillLabel) s += `<g data-at="0.55" data-to="0.75" data-rise>${pill(x + w - 48, y + 22, pillLabel, { tone: 'accent', size: 11, h: 22 })}</g>`;
  return `<g${dim ? ' opacity="0.62"' : ''}>${s}</g>`;
}

function s8(): Scene {
  const svg = `
    ${bidCard(34, 84, 290, 'S3')}
    ${bidCard(355, 84, 290, 'S2')}
    ${bidCard(676, 84, 290, 'S1', { hi: true, pillLabel: 'ROOT' })}
    ${pill(755, 214, 'ROOT BRIDGE · LOWEST BID', { tone: 'accent', size: 13, h: 30 })}
    ${wire('M 245 300 L 755 300', { tone: 'ink', w: 2.6 })}
    ${wire('M 245 300 L 500 462', { tone: 'ink', w: 2.6 })}
    ${wire('M 755 300 L 500 462', { tone: 'ink', w: 2.6 })}
    ${flow('M 300 282 L 700 282', 'accent', 'e8a', '3 14', 3.4)}
    ${flow('M 532 442 L 718 327', 'accent', 'e8b', '3 14', 3.4)}
    ${sw(245, 300, 'S3')}
    ${sw(755, 300, 'S1', { halo: true })}
    ${sw(500, 462, 'S2')}
    ${txt(500, 262, 'Trunk 3', { size: 15, tone: 'muted', weight: 700 })}
    ${txt(34, 566, 'BRIDGE ID', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(34, 590, '8 bytes total', { size: 14, tone: 'ink', weight: 600, anchor: 'start' })}
    <g data-at="0.18" data-to="0.44" data-rise>
      ${segBar(170, 550, 48, [
        { label: 'Bridge priority', sub: '4 bits', w: 150, tone: 'accent' },
        { label: 'Extended system ID', sub: '12 bits · VLAN ID', w: 220, tone: 'teal' },
        { label: 'MAC address', sub: '48 bits', w: 230, tone: 'violet' },
      ], { size: 14 })}
    </g>
    ${at(tag(884, 574, 'Lowest BID wins', { tone: 'accent', size: 13, h: 28 }), 0.3, { to: 0.5, rise: true })}
  `;
  return {
    svg,
    desc: 'S3 bridge ID 32769.000A0022222, S2 bridge ID 32769.000A0011111 and S1 bridge ID 24577.000A0033333. S1 has the lowest bridge ID and becomes the root bridge. A bridge ID is 8 bytes: bridge priority (4 bits), extended system ID (12 bits) and a 48-bit MAC address; without the extended system ID the same 2 bytes hold bridge priority alone.',
    legend: [{ tone: 'accent', label: 'Root bridge · S1' }],
    motion(a) {
      return (p) => {
        a.flow('[data-flow="e8a"]', p, 160);
        a.flow('[data-flow="e8b"]', p, 180);
      };
    },
  };
}

function s9(): Scene {
  const svg = `
    <g data-at="0.02" data-to="0.2" data-rise>
      ${rect(34, 78, 470, 84, { rx: 14, fill: 'panel', stroke: 'border' })}
      ${txt(52, 102, 'PORT ROLES ON A LOOPED TRIANGLE', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
      ${lines(52, 126, ['One root bridge · one root port on every other switch ·', 'one designated port on every segment.'], { size: 15, tone: 'ink', anchor: 'start', lh: 21 })}
    </g>
    ${wire('M 245 290 L 755 290', { tone: 'ink', w: 2.6 })}
    ${wire('M 245 290 L 500 470', { tone: 'muted', w: 2.2, dash: '7 8' })}
    ${wire('M 755 290 L 500 470', { tone: 'ink', w: 2.6 })}
    ${flow('M 245 290 L 755 290', 'accent', 'ro3', '2 15', 4.4)}
    ${flow('M 755 290 L 500 470', 'accent', 'ro1', '2 15', 4.4)}
    ${sw(245, 290, 'S3')}
    ${sw(755, 290, 'S1', { halo: true })}
    ${sw(500, 470, 'S2')}
    ${pill(755, 228, 'ROOT BRIDGE · S1', { tone: 'accent', size: 12, h: 28 })}
    ${tag(310, 266, 'Root port F0/1', { tone: 'teal', size: 12, h: 25, anchor: 'start' })}
    ${tag(555, 259, 'Designated F0/2', { tone: 'slate', size: 12, h: 25, anchor: 'start' })}
    ${tag(688, 372, 'Designated F0/1', { tone: 'slate', size: 12, h: 25, anchor: 'start' })}
    ${tag(632, 360, 'Root port F0/1', { tone: 'teal', size: 12, h: 25, anchor: 'end' })}
    ${tag(382, 410, 'Designated F0/2', { tone: 'slate', size: 12, h: 25, anchor: 'end' })}
    <g data-blk>
      ${blockMark(300, 334, 13)}
    </g>
    ${tag(286, 368, 'Blocked · S3 F0/2', { tone: 'rose', size: 12, h: 26, anchor: 'end' })}
    <g data-at="0.04" data-to="0.24" data-rise>
      ${rect(26, 502, 300, 90, { rx: 14, fill: 'panel', stroke: 'border' })}
      ${txt(44, 526, 'ROLES', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
      ${lines(44, 548, ['Root port — lowest cost to root', 'Designated — one per segment', 'Blocked — redundant (alternate / backup)'], { size: 13, tone: 'ink', anchor: 'start', lh: 17 })}
    </g>
  `;
  return {
    svg,
    desc: 'Root bridge S1 has designated ports toward S3 and S2. S3 port F0/1 and S2 port F0/1 are root ports toward S1. S2 port F0/2 is designated toward S3, while S3 port F0/2 toward S2 is blocked (alternate in RSTP terms).',
    motion(a) {
      return (p) => {
        a.flow('[data-flow="ro3"]', p, 150);
        a.flow('[data-flow="ro1"]', p, 170);
      };
    },
  };
}

function costTopo() {
  return `
    ${wire('M 570 205 L 830 205', { tone: 'ink', w: 2.6 })}
    ${wire('M 570 205 L 700 398', { tone: 'teal', w: 3, dash: '8 8' })}
    ${wire('M 830 205 L 700 398', { tone: 'accent', w: 4.2 })}
    ${wire('M 700 398 L 830 205', { tone: 'accent', w: 3.2, dash: '2 14', data: 'data-flow="cost1"' })}
    ${sw(830, 205, 'S1', { halo: true })}
    ${sw(570, 205, 'S3')}
    ${sw(700, 398, 'S2')}
    ${pill(830, 140, 'ROOT · S1', { tone: 'accent', size: 12, h: 28 })}
    ${txt(700, 193, '19', { size: 14, tone: 'muted', weight: 700 })}
    ${txt(784, 296, '19', { size: 16, tone: 'accent', weight: 700, anchor: 'start' })}
    ${txt(616, 296, '19', { size: 14, tone: 'muted', weight: 700, anchor: 'end' })}
    ${tag(804, 330, 'Path 1 = 19', { tone: 'accent', size: 13, h: 28, anchor: 'start' })}
    ${tag(604, 330, 'Path 2 = 19 + 19 = 38', { tone: 'teal', size: 13, h: 28, anchor: 'end' })}
    ${tag(700, 480, 'Root port F0/1', { tone: 'teal', size: 12, h: 25 })}
  `;
}

function s10(): Scene {
  const rows = [
    ['Link speed', 'Revised', 'Previous'],
    ['10 Gb/s', '2', '1'],
    ['1 Gb/s', '4', '1'],
    ['100 Mb/s', '19', '10'],
    ['10 Mb/s', '100', '100'],
  ];
  const svg = `
    <g data-at="0.02" data-to="0.2" data-rise>
      ${txt(36, 98, 'PORT COST BY LINK SPEED', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
      ${table(36, 110, [140, 130, 130], 38, rows, { headerH: 42, size: 15, align: ['start', 'center', 'center'], highlight: 3 })}
    </g>
    <g data-at="0.04" data-to="0.24" data-rise>
      ${rect(36, 352, 392, 108, { rx: 14, fill: 'panel', stroke: 'border' })}
      ${txt(54, 376, 'ROOT PATH COST', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
      ${lines(54, 400, ['Total port cost from a switch to the root.', 'Lowest total wins: Path 1 (19 × 1 = 19)', 'beats Path 2 (19 × 2 = 38).'], { size: 14, tone: 'ink', anchor: 'start', lh: 21 })}
    </g>
    ${at(pill(232, 490, 'Tunable per port: spanning-tree cost 25', { tone: 'accent', size: 12, h: 28 }), 0.5, { to: 0.72, rise: true })}
    ${costTopo()}
    ${at(txt(500, 604, 'Root path cost decides each port role and whether a port is blocked.', { size: 14, tone: 'muted', weight: 600 }), 0.5, { to: 0.72 })}
  `;
  return {
    svg,
    desc: 'Port cost table: 10 Gb/s costs 2 (previous 1), 1 Gb/s costs 4 (previous 1), 100 Mb/s costs 19 (previous 10), 10 Mb/s costs 100. From S2, direct 100 Mb/s Path 1 to S1 costs 19 × 1 = 19; Path 2 via S3 costs 19 × 2 = 38, so Path 1 is preferred. A port cost is tunable with spanning-tree cost, e.g. 25, and no spanning-tree cost restores the default.',
    legend: [{ tone: 'accent', label: 'Path 1 · 19' }, { tone: 'teal', label: 'Path 2 · 38' }],
    motion(a) {
      return (p) => {
        a.flow('[data-flow="cost1"]', p, 200);
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Part C — 802.1D BPDUs (slide 11) and propagation (slides 12–16)    */
/* ------------------------------------------------------------------ */

const ROOT = {
  S1: '24577.000A0033333',
  S2: '32769.000A0011111',
  S3: '32769.000A0022222',
};

function note(x: number, y: number, w: number, h: number, title: string, body: string[], tone = 'accent') {
  let s = rect(x, y, w, h, { rx: 14, fill: 'panel', stroke: 'border' });
  s += txt(x + 18, y + 24, title, { size: 12, tone, weight: 700, anchor: 'start', cap: true });
  s += lines(x + 18, y + 47, body, { size: 15, tone: 'ink', anchor: 'start', lh: 20 });
  return s;
}

function stateCard(x: number, y: number, name: string, root: string, o: { hi?: boolean; was?: string; w?: number } = {}) {
  const { hi = false, was = '', w = 234 } = o;
  const h = 90;
  let s = `<rect x="${x + 1}" y="${y + 5}" width="${w}" height="${h}" rx="13" class="fill-[#0f172a]" fill-opacity="0.07"/>`;
  s += rect(x, y, w, h, { rx: 13, fill: 'panel', stroke: hi ? 'accent' : 'border', sw: hi ? 2.2 : 1.6 });
  s += txt(x + 12, y + 21, `${name} · ROOT ID`, { size: 11, tone: hi ? 'accent' : 'muted', weight: 700, anchor: 'start', cap: true });
  if (was) s += txt(x + w - 10, y + 21, was, { size: 10, tone: 'muted', weight: 600, anchor: 'end' });
  s += txt(x + 12, y + 43, root, { size: 13, tone: 'ink', weight: 700, anchor: 'start', mono: true });
  s += txt(x + 12, y + 63, 'Bridge ID', { size: 11, tone: 'muted', weight: 600, anchor: 'start' });
  const bid = name === 'S1' ? ROOT.S1 : name === 'S2' ? '32769.000A0011111' : ROOT.S3;
  s += txt(x + w - 10, y + 63, bid, { size: 11, tone: 'ink', weight: 600, anchor: 'end', mono: true });
  s += txt(x + 12, y + 81, 'Path cost', { size: 11, tone: 'muted', weight: 600, anchor: 'start' });
  s += txt(x + w - 10, y + 81, '19', { size: 11, tone: 'ink', weight: 600, anchor: 'end', mono: true });
  return s;
}

function bpduChip(root: string, tone: string, id = '', cost = '19') {
  let g = `<rect x="-106" y="-21" width="216" height="48" rx="13" class="fill-[#0f172a]" fill-opacity="0.10"/>`;
  g += rect(-108, -26, 216, 48, { rx: 13, fill: 'panel', stroke: tone === 'amber' ? 'amber' : tone === 'teal' ? 'teal' : 'accent', sw: 2 });
  g += txt(0, -8, `BPDU · ROOT PATH COST ${cost}`, { size: 11, tone: 'ink', weight: 700, cap: true });
  g += txt(0, 13, `Root ${root}`, { size: 12, tone: 'ink', weight: 700, mono: true });
  const attrs = id ? ` data-pkt="${id}"` : '';
  return `<g${attrs}>${g}</g>`;
}

const chipAt = (x: number, y: number, root: string, tone: string, id: string, cost?: string) => `<g transform="translate(${x} ${y})">${bpduChip(root, tone, id, cost)}</g>`;

function s11(): Scene {
  const cards: [number, number, string, string, string[]][] = [
    [34, 314, 'FLAGS', 'amber', ['TC bit signals a topology change.', 'TCA acknowledges a configuration message', 'that had the TC bit set.']],
    [514, 314, 'ROOT ID · ROOT PATH COST', 'accent', ['Root ID: root bridge the sender believes in.', "Root path cost: the sender's cost to the root bridge."]],
    [34, 452, 'BRIDGE ID · PORT ID', 'violet', ['Bridge ID: priority, extended system ID and MAC', 'address of the bridge sending the message.', 'Port ID: port number the BPDU was sent from.']],
    [514, 452, 'MESSAGE AGE → FORWARD DELAY', 'teal', ['Message age: time since the root sent it · Max age:', 'when it will be deleted · Hello time: time between', 'root messages · Forward delay: states wait this long.']],
  ];
  const cardsCard = (x: number, y: number, title: string, tone: string, body: string[]) => {
    let s = rect(x, y, 452, 122, { rx: 14, fill: 'panel', stroke: 'border' });
    s += rect(x, y, 6, 122, { rx: 3, fill: tone === 'slate' ? 'slate' : tone, stroke: 'none' });
    s += txt(x + 20, y + 26, title, { size: 12, tone, weight: 700, anchor: 'start', cap: true });
    s += lines(x + 20, y + 52, body, { size: 14, tone: 'ink', anchor: 'start', lh: 21, weight: 500 });
    return s;
  };
  const svg = `
    ${at(txt(34, 92, '802.1D CONFIGURATION BPDU · FIELD LAYOUT', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.12 })}
    ${at(
      segBar(34, 102, 54, [
        { label: 'Protocol ID', sub: '2 bytes', w: 170, tone: 'slate' },
        { label: 'Version', sub: '1 byte', w: 130, tone: 'slate' },
        { label: 'Message type', sub: '1 byte', w: 170, tone: 'slate' },
        { label: 'Flags', sub: '1 byte', w: 140, tone: 'amber' },
      ], { size: 14 }),
      0.04,
      { to: 0.2, rise: true },
    )}
    ${at(
      lines(664, 124, ['Protocol ID · Version · Message type', 'are each set to 0.'], { size: 13, tone: 'ink', anchor: 'start', lh: 19, weight: 500 }),
      0.1,
      { to: 0.26 },
    )}
    ${at(
      segBar(34, 172, 58, [
        { label: 'Root ID', sub: '8 bytes', w: 238, tone: 'accent' },
        { label: 'Root path cost', sub: '4 bytes', w: 170, tone: 'accent' },
        { label: 'Bridge ID', sub: '8 bytes', w: 238, tone: 'violet' },
        { label: 'Port ID', sub: '2 bytes', w: 132, tone: 'violet' },
      ], { size: 14 }),
      0.14,
      { to: 0.32, rise: true },
    )}
    ${at(
      segBar(34, 246, 56, [
        { label: 'Message age', sub: '2 bytes', w: 165, tone: 'teal' },
        { label: 'Max age', sub: '2 bytes', w: 155, tone: 'teal' },
        { label: 'Hello time', sub: '2 bytes', w: 165, tone: 'teal' },
        { label: 'Forward delay', sub: '2 bytes', w: 190, tone: 'teal' },
      ], { size: 14 }),
      0.24,
      { to: 0.42, rise: true },
    )}
    ${at(pill(846, 274, '12 fields', { tone: 'slate', size: 13, h: 30 }), 0.3, { to: 0.46, rise: true })}
    ${cards.map(([x, y, t, tone, body], i) => at(cardsCard(x, y, t, tone, body), 0.32 + i * 0.1, { to: 0.5 + i * 0.1, rise: true })).join('')}
  `;
  return {
    svg,
    desc: '802.1D configuration BPDU fields: Protocol ID, Version and Message type (set to 0), Flags (TC topology change, TCA topology change acknowledgment); Root ID (8 bytes), Root path cost (4 bytes), Bridge ID (8 bytes), Port ID (2 bytes); Message age, Max age, Hello time and Forward delay (2 bytes each).',
  };
}

function triangleSmall(y3 = 225, y2 = 405) {
  return `
    ${wire(`M 245 ${y3} L 755 ${y3}`, { tone: 'ink', w: 2.6 })}
    ${wire(`M 245 ${y3} L 500 ${y2}`, { tone: 'ink', w: 2.6 })}
    ${wire(`M 755 ${y3} L 500 ${y2}`, { tone: 'ink', w: 2.6 })}
    ${sw(245, y3, 'S3')}
    ${sw(755, y3, 'S1')}
    ${sw(500, y2, 'S2')}
  `;
}

function s12(): Scene {
  const svg = `
    <g data-at="0.02" data-to="0.2" data-rise>
      ${note(34, 78, 580, 100, 'STEPS 1–4 · S2 CLAIMS ROOT, S3 ACCEPTS, S1 IGNORES', [
        'S2 sends BPDUs claiming Root 32769.000A0011111 (cost 19).',
        'S3 accepts S2 as root and advertises it out all ports.',
        'S1 ignores the claim: its own BID 24577 is lower.',
      ], 'teal')}
    </g>
    ${tag(790, 108, 'S3 accepts S2 (lower BID)', { tone: 'teal', size: 13, h: 30 })}
    ${tag(790, 148, 'S1 ignores it (lower BID)', { tone: 'rose', size: 13, h: 30 })}
    ${triangleSmall()}
    ${stateCard(20, 290, 'S3', '32769.000A0011111', { was: 'was …0022222', hi: true })}
    ${stateCard(746, 290, 'S1', '24577.000A0033333')}
    ${stateCard(383, 490, 'S2', '32769.000A0011111', { was: 'assumes root' })}
    <path id="dn-bp-c" d="M 245 225 L 500 225" fill="none" stroke="none"/>
    <path id="dn-bp-d" d="M 245 225 L 372 318" fill="none" stroke="none"/>
    ${chipAt(500, 225, '32769.000A0011111', 'teal', 'c')}
    ${chipAt(372, 318, '32769.000A0011111', 'teal', 'd')}
    ${at(tag(790, 426, 'S1 checks BID: 24577 < 32769', { tone: 'rose', size: 12, h: 28 }), 0.55, { to: 0.74, rise: true })}
    ${txt(500, 606, 'S3 accepts S2 as root and advertises it; S1 ignores the claim — its own BID 24577 is lower.', { size: 14, tone: 'muted', weight: 600 })}
  `;
  return {
    svg,
    desc: 'S2 sends BPDUs claiming itself as root (Root ID 32769.000A0011111, cost 19). S3 accepts S2 because S2 has the lower BID, updates its root ID, and advertises S2 as root out all ports. S1 ignores the claim because its own bridge ID 24577.000A0033333 is lower.',
    legend: [{ tone: 'teal', label: 'BPDUs from S3 (claim S2)' }],
    motion(a) {
      fitWindows(a, [['#dn-bp-c', 0.06, 0.52], ['#dn-bp-d', 0.12, 0.6]]);
      return (p) => {
        a.along('#dn-bp-c', '[data-pkt="c"]', a.paced('#dn-bp-c', p, { start: 0.06 }));
        a.along('#dn-bp-d', '[data-pkt="d"]', a.paced('#dn-bp-d', p, { start: 0.12 }));
      };
    },
  };
}

function s13(): Scene {
  const svg = `
    <g data-at="0.02" data-to="0.2" data-rise>
      ${note(34, 78, 580, 100, 'STEP 7 · S1 SENDS ITS OWN BPDUs AS ROOT', [
        'S1 now sends BPDUs out all ports. The BPDU designates',
        'S1 — Root ID 24577.000A0033333, path cost 19 — as',
        'the root bridge.',
      ], 'accent')}
    </g>
    ${tag(790, 108, 'S1: “I am the root bridge”', { tone: 'accent', size: 13, h: 30 })}
    ${tag(790, 148, 'S1 BID 24577 is the lowest', { tone: 'slate', size: 12, h: 28 })}
    ${triangleSmall()}
    ${stateCard(20, 290, 'S3', '32769.000A0011111')}
    ${stateCard(746, 290, 'S1', '24577.000A0033333', { hi: true, was: 'root bridge' })}
    ${stateCard(383, 490, 'S2', '32769.000A0011111')}
    <path id="dn-bp-g" d="M 755 225 L 500 225" fill="none" stroke="none"/>
    <path id="dn-bp-h" d="M 755 225 L 628 318" fill="none" stroke="none"/>
    ${chipAt(500, 225, '24577.000A0033333', 'accent', 'g')}
    ${chipAt(628, 318, '24577.000A0033333', 'accent', 'h')}
    ${at(tag(140, 402, 'S1 advertises itself', { tone: 'accent', size: 12, h: 26 }), 0.7, { to: 0.88, rise: true })}
    ${txt(500, 606, 'These BPDUs carry S1’s own bridge ID as the Root ID, with path cost 19.', { size: 14, tone: 'muted', weight: 600 })}
  `;
  return {
    svg,
    desc: 'S1 sends BPDUs out all ports with Root ID 24577.000A0033333 and path cost 19, designating itself as the root bridge.',
    legend: [{ tone: 'accent', label: 'BPDUs from S1' }],
    motion(a) {
      fitWindows(a, [['#dn-bp-g', 0.06, 0.52], ['#dn-bp-h', 0.12, 0.58]]);
      return (p) => {
        a.along('#dn-bp-g', '[data-pkt="g"]', a.paced('#dn-bp-g', p, { start: 0.06 }));
        a.along('#dn-bp-h', '[data-pkt="h"]', a.paced('#dn-bp-h', p, { start: 0.12 }));
      };
    },
  };
}

function s14(): Scene {
  const svg = `
    <g data-at="0.02" data-to="0.2" data-rise>
      ${note(34, 78, 640, 96, 'STEPS 8–9 · ROOT AGREED — PORT ROLES FOLLOW', [
        'S3 and S2 compare S1’s BID with their stored root and',
        'update their root ID to 24577.000A0033333. Once the root',
        'is fixed, every other port role follows path cost to it.',
      ], 'accent')}
    </g>
    ${wire('M 245 270 L 755 270', { tone: 'ink', w: 2.8 })}
    ${wire('M 245 270 L 500 462', { tone: 'muted', w: 2.2, dash: '7 8' })}
    ${wire('M 755 270 L 500 462', { tone: 'ink', w: 2.8 })}
    ${flow('M 245 270 L 755 270', 'accent', 'bp6a', '2 15', 4.4)}
    ${flow('M 755 270 L 500 462', 'accent', 'bp6b', '2 15', 4.4)}
    ${at(`<g data-rise>${tag(500, 196, 'S3 & S2 update root ID → S1', { tone: 'teal', size: 13, h: 28 })}</g>`, 0.1, { to: 0.3 })}
    ${sw(245, 270, 'S3')}
    ${sw(755, 270, 'S1', { halo: true })}
    ${sw(500, 462, 'S2')}
    ${pill(755, 214, 'ROOT BRIDGE · S1', { tone: 'accent', size: 12, h: 28 })}
    ${txt(208, 350, 'Root ID 24577.000A0033333', { size: 11, tone: 'accent', weight: 700, mono: true, anchor: 'end' })}
    ${txt(786, 350, 'Root ID 24577.000A0033333', { size: 11, tone: 'accent', weight: 700, mono: true, anchor: 'start' })}
    ${txt(500, 541, 'Root ID 24577.000A0033333', { size: 12, tone: 'accent', weight: 700, mono: true })}
    ${tag(310, 246, 'Root port F0/1', { tone: 'teal', size: 12, h: 25, anchor: 'start' })}
    ${tag(642, 246, 'Designated port', { tone: 'slate', size: 12, h: 25, anchor: 'end' })}
    ${tag(640, 376, 'Designated port', { tone: 'slate', size: 12, h: 25, anchor: 'start' })}
    ${tag(566, 394, 'Root port', { tone: 'teal', size: 12, h: 25, anchor: 'end' })}
    ${blockMark(452, 424, 12)}
    ${tag(384, 402, 'Blocked', { tone: 'rose', size: 12, h: 26, anchor: 'end' })}
    ${txt(500, 600, 'S2 reaches root S1 directly; S3’s redundant port toward S2 is blocked.', { size: 14, tone: 'muted', weight: 600 })}
  `;
  return {
    svg,
    desc: 'S3 and S2 update their root ID to 24577.000A0033333 (S1). S1 is the root bridge; S3 F0/1 and S2 F0/1 are root ports, S1 has designated ports, S2 is designated toward S3, and S3 port F0/2 toward S2 is blocked.',
    motion(a) {
      return (p) => {
        a.flow('[data-flow="bp6a"]', p, 150);
        a.flow('[data-flow="bp6b"]', p, 170);
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Lesson                                                             */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    title: 'Why connect three switches in a triangle?',
    description:
      'Trunks 1, 2 and 3 connect S1, S2 and S3. If one link fails, another path remains. These extra paths are called redundant paths. Even two devices can have multiple links between them. Removing a single point of failure improves reliability and availability.',
    ref: 'L3 STP · s. 2–3',
  },
  {
    title: 'Why a frame can keep circling',
    description:
      'The triangle forms a physical loop. If all paths forward traffic, it can also become a logical loop at Layer 2. An IPv4 header has a time-to-live (TTL) field. Ethernet frames have no such field to stop them circulating. Spanning Tree Protocol (STP) prevents these forwarding loops.',
    ref: 'L3 STP · s. 2, 4',
  },
  {
    title: 'Why switches lose track of PC1',
    description:
      'A switch learns which port leads to a host by recording the source MAC address of an arriving frame. Copies of PC1’s frame reach S3 and S1 on different ports. With no TTL to stop the loop, the same address keeps changing ports in their tables. This is MAC database instability.',
    ref: 'L3 STP · s. 3–4',
  },
  {
    title: 'How one broadcast becomes a storm',
    description:
      'Each switch floods a broadcast: it sends a copy out every port except the one where it arrived (the ingress port). In a loop, the copies return and multiply. Within seconds, a broadcast storm can consume all available bandwidth and bring down the network, causing a denial of service (DoS).',
    ref: 'L3 STP · s. 3, 5',
  },
  {
    title: 'Why PC4 receives one unicast twice',
    description:
      'PC1 sends a frame just to PC4. S2 cannot find PC4’s MAC address in its table, so it floods this unknown unicast toward both S1 and S3. S1 delivers the first copy to PC4. S3 passes its copy to S1, which delivers the same frame again.',
    ref: 'L3 STP · s. 6',
  },
  {
    title: 'How STP breaks the loop',
    description:
      'STP leaves one logical path between each pair of devices. Here S1 is the reference switch, called the root bridge. S2 forwards toward S1 through its root port. STP blocks S2’s port toward S3, so the extra link cannot complete a loop.',
    ref: 'L3 STP · s. 2, 7, 8',
  },
  {
    title: 'What happens when Trunk 1 fails?',
    description:
      'S2 loses its direct link to S1. STP unblocks S2’s port toward S3, so traffic can reach S1 through S3. Keep STP enabled: a Layer 2 loop can make the network unusable because Ethernet frames have no TTL.',
    ref: 'L3 STP · s. 2, 7, 37',
  },
  {
    title: 'The lowest bridge ID wins',
    description:
      'Each switch has an 8-byte bridge ID (BID): a 2-byte priority field and a 6-byte MAC address. With the extended system ID, 4 bits hold priority and 12 hold the VLAN ID. The default priority is 32,768. S1 wins with 24577.000A0033333, below S2’s 32769.000A0011111 and S3’s 32769.000A0022222. The lowest MAC address breaks a priority tie. Use spanning-tree vlan 1 root primary or set the priority with spanning-tree vlan 1 priority.',
    ref: 'L3 STP · s. 9, 17, 21–22, 31',
  },
  {
    title: 'Which ports lead to the root?',
    description:
      'Each switch except the root chooses one root port: its lowest-cost way to reach the root. Each link, or segment, also gets one designated port. STP compares the cost of reaching the root from each end. All ports on the root bridge are designated. STP blocks redundant ports.',
    ref: 'L3 STP · s. 8',
  },
  {
    title: 'Add the costs along each path',
    description:
      'From S2, Path 1 goes straight to S1 and costs 19 × 1 = 19. Path 2 goes through S3 and costs 19 × 2 = 38. The lower total wins. Revised IEEE port costs depend on speed: 10 Mb/s costs 100, 100 Mb/s costs 19, 1 Gb/s costs 4 and 10 Gb/s costs 2. Earlier values differ. Use spanning-tree cost on an interface to adjust it and no spanning-tree cost to restore the default.',
    ref: 'L3 STP · s. 10',
  },
  {
    title: 'Read the message switches exchange',
    description:
      'An 802.1D configuration bridge protocol data unit (BPDU) names the proposed root (Root ID), the cost to reach it and the sending port (Port ID). The sender’s Bridge ID includes priority, extended system ID and MAC address. Protocol ID, Version and Message type are all 0. Flags signal a topology change (TC) or its acknowledgment (TCA). The timers are Message age, Max age, Hello time and Forward delay.',
    ref: 'L3 STP · s. 11',
  },
  {
    title: 'Steps 1–4: Why S3 accepts S2’s claim',
    description:
      'At startup, each switch assumes it is the root until it compares BPDUs. S2 advertises Root ID 32769.000A0011111 and path cost 19. S3 sees a lower BID than its own, adopts S2 as root and advertises that choice on all ports. S1 ignores S2’s claim because S1’s own BID, 24577.000A0033333, is lower.',
    ref: 'L3 STP · s. 12–14',
  },
  {
    title: 'Step 7: S1 announces a lower ID',
    description:
      'S3’s BPDU names S2 as root. That confirms S2’s own choice, but S1 still has a lower BID. S1 ignores the claim and sends BPDUs on all ports naming itself as root, with Root ID 24577.000A0033333 and path cost 19.',
    ref: 'L3 STP · s. 14–15',
  },
  {
    title: 'Steps 8–9: The switches agree on S1',
    description:
      'S3 compares S1’s BID with the stored ID for S2. S2 compares it with its own BID. Both adopt the lower Root ID, 24577.000A0033333. With S1 as root, total path costs determine the port roles. S2’s port toward S3 ends up blocked.',
    ref: 'L3 STP · s. 8, 15–16',
  },
];

export const lesson = {
  id: 'dn-stp',
  title: 'Spanning Tree Protocol (STP)',
  subtitle: 'Why switched LANs loop, and how 802.1D elects a root and builds one loop-free path',
  summary:
    'Follow classic IEEE 802.1D Spanning Tree Protocol in 14 animated steps. See how redundant links can cause Layer 2 loops in the S1–S2–S3 triangle, then trace BPDU propagation, root election by bridge ID, root path cost and port roles.',
  era: 'IEEE 802.1D · 1998 (revised 2004)',
  sources: [
    'Lecture 3 — Spanning Tree Protocol (IIN3502_03_STP.pdf), slides 2–17, 19, 21–23, 31, 33–34, 37',
    'Lecture 1 — LAN Design (IIN3502_01_LAN_Design.pdf), slide 13',
  ],
  steps: STEPS,
  facts: [
    { label: 'Standard', value: 'IEEE 802.1D STP · revised 2004' },
    { label: 'Layer', value: 'Layer 2 · switches / bridges' },
    { label: 'Root election', value: 'Lowest bridge ID (priority + MAC)' },
    { label: 'Port costs (revised)', value: '10 Mb/s 100 · 100 Mb/s 19 · 1 Gb/s 4 · 10 Gb/s 2' },
    { label: 'Default timers', value: 'Hello 2 s · Max age 20 s · Forward delay 15 s' },
    { label: 'Convergence', value: '30–50 s with default settings' },
  ],
  gaps: [
    'This base lesson keeps to 802.1D operation in Lecture 3 slides 2–17, 19, 21–23, 31, 33–34 and 37. STP varieties (PVST+, RSTP, Rapid PVST+, MSTP) and configuration/troubleshooting drill-downs are separate lessons.',
    'The lecture diagrams are Cisco screenshots; these scenes are original redrawings that follow the slide text, bridge IDs and port roles (S1 root 24577.000A0033333; S2/S3 32769…). Slide 7 narrates a blocked port on S2 that unblocks when Trunk 1 fails, while slide 8’s figure marks S3 F0/2 as blocked; the failover steps follow slide 7 and the port-roles step follows slide 8.',
  ],
  baseDuration: 8200,
  render: makeRenderer([s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14]),
};
