import type { MotionApi, Scene } from './lib/kit.js';
/**
 * Distributed Networks · IIN3502 — STP Varieties, Standards & Interoperability
 *
 * Source-locked to Lecture 3 "Spanning Tree Protocol (STP)" (IIN3502_03_STP.pdf):
 *   slides 17–29 (varieties, characteristics, PVST+, extended system ID, RSTP,
 *   port states, Rapid PVST+, edge ports, link types) and slides 32–34, 39
 *   (PortFast/BPDU Guard, PVST+ load balancing, STP mode, switch stacks).
 *
 * Contract: `export const lesson = { id, title, subtitle, sources, steps, render }`.
 * `render(container, stepIndex, options)` draws only the diagram inside
 * `container`; the shared shell owns titles, steps, sources and playback.
 * options = { playing, speed, reducedMotion, duration } with duration in real ms.
 * Static (not playing / reducedMotion) renders the complete, legible diagram;
 * motion runs only while playing.
 */
import { icon } from '../utils/diagram-icons.js';
import {
  txt,
  lines,
  pill,
  card,
  term,
  at,
  span,
  makeRenderer,
  blockMark,
  cross,
} from './lib/kit.js';

/* ------------------------------------------------------------------ */
/*  Tokens & palette                                                   */
/* ------------------------------------------------------------------ */

const BG = 'var(--bg)';
const PANEL = 'var(--panel)';
const INK = 'var(--text)';
const MUTED = 'var(--muted)';
const BORDER = 'var(--border)';
const ACCENT = 'var(--accent)';

/* Fixed, theme-safe hues (dark enough for white chip text on light & dark). */
const C = {
  teal: '#0f766e',
  tealLine: '#0d9488',
  green: '#15803d',
  greenLine: '#16a34a',
  violet: '#6d28d9',
  violetLine: '#7c3aed',
  rose: '#be123c',
  roseLine: '#e11d48',
  amber: '#b45309',
  amberLine: '#d97706',
  slate: '#475569',
  slateLine: '#64748b',
  sky: '#0369a1',
  skyLine: '#0284c7',
};

const ICON_COLOR: Record<string, string> = {
  ink: INK,
  accent: ACCENT,
  muted: MUTED,
  teal: C.tealLine,
  green: C.greenLine,
  violet: C.violetLine,
  rose: C.roseLine,
  amber: C.amberLine,
  slate: C.slateLine,
  sky: C.skyLine,
};

/* ------------------------------------------------------------------ */
/*  Small original helpers                                             */
/* ------------------------------------------------------------------ */

/** Rounded panel with soft offset shadow (uses Tailwind utilities for the shadow). */
type Point = readonly [number, number];
type Options = { rx?: number; fill?: string; stroke?: string; sw?: number; dash?: string; shadow?: boolean; fo?: number; ico?: string; size?: number; tone?: string; nameDy?: number; nameSize?: number; sub?: string; sub2?: string; halo?: boolean; haloColor?: string; nameTone?: string; color?: string; solid?: boolean; h?: number; anchor?: string; padX?: number; mono?: boolean; w?: number; op?: number; cap?: string };

function panelBox(x: number, y: number, w: number, h: number, o: Options = {}) {
  const { rx = 16, fill = PANEL, stroke = BORDER, sw = 1.6, dash, shadow = true, fo = 1 } = o;
  let s = '';
  if (shadow) {
    s += `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="${rx}" class="fill-[#0f172a]" fill-opacity="0.07"/>`;
  }
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" fill-opacity="${fo}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  return s;
}

/** Network icon drawn in `currentColor` (utils/diagram-icons.js). */
function glyph(name: string, x: number, y: number, size = 48, color = INK) {
  return `<g style="color:${color}">${icon(name, x, y, size)}</g>`;
}

/** Switch / host node: icon + labels, optional halo ring. */
function node(cx: number, cy: number, name: string, o: Options = {}) {
  const {
    ico = 'switch',
    size = 70,
    tone = 'ink',
    nameDy = 51,
    nameSize = 19,
    sub = '',
    sub2 = '',
    halo = false,
    haloColor = ACCENT,
    nameTone = 'ink',
  } = o;
  let s = '';
  if (halo) {
    const w = size * 0.92;
    const h = size * 0.72;
    s += `<rect x="${cx - w / 2}" y="${cy - h / 2 - 1}" width="${w}" height="${h}" rx="18" fill="${haloColor}" fill-opacity="0.09" stroke="${haloColor}" stroke-width="1.8" stroke-dasharray="5 6"/>`;
  }
  s += glyph(ico, cx, cy, size, ICON_COLOR[tone] || INK);
  if (name) s += txt(cx, cy + nameDy, name, { size: nameSize, tone: nameTone, weight: 700 });
  if (sub) s += txt(cx, cy + nameDy + 18, sub, { size: 13, tone: 'muted', weight: 600 });
  if (sub2) s += txt(cx, cy + nameDy + 35, sub2, { size: 13, tone: 'muted', weight: 600 });
  return s;
}

/** Pill / chip with explicit fixed colour; solid chips carry white text. */
function chip(cx: number, cy: number, label: string, o: Options = {}) {
  const {
    color = ACCENT,
    solid = false,
    size = 11,
    h = 24,
    anchor = 'middle',
    padX = 10,
    mono = false,
    fill = PANEL,
  } = o;
  const w = Math.max(h + 2, Math.round(label.length * size * (mono ? 0.62 : 0.6) + padX * 2));
  const x = anchor === 'start' ? cx : anchor === 'end' ? cx - w : cx - w / 2;
  const y = cy - h / 2;
  if (solid) {
    return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${color}"/>${txt(x + w / 2, cy + size * 0.36, label, { size, tone: 'white', weight: 700, mono })}</g>`;
  }
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="${color}" stroke-width="1.6"/>${txt(x + w / 2, cy + size * 0.36, label, { size, tone: 'ink', weight: 700, mono })}</g>`;
}

/** Packet chip centred on (0,0) so it can travel along a path. */
function pktChip(label: string, color: string, o: Options = {}) {
  const { size = 10, h = 22, padX = 9 } = o;
  const w = Math.round(label.length * size * 0.6 + padX * 2);
  return (
    `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${color}" stroke="${PANEL}" stroke-width="1.6"/>` +
    txt(0, size * 0.36, label, { size, tone: 'white', weight: 700 })
  );
}

/** Static stroked path with explicit colour. */
function pathLine(d: string, color: string, o: Options = {}) {
  const { w = 2.4, dash, op = 1, cap = 'round' } = o;
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}${op !== 1 ? ` opacity="${op}"` : ''}/>`;
}

/** Dashed flow path animated by api.flow(). */
function flowLine(d: string, color: string, id: string, o: Options = {}) {
  const { w = 3.4, dash = '2 14', op = 1 } = o;
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dash}"${op !== 1 ? ` opacity="${op}"` : ''} data-flow="${id}"/>`;
}

const chevronDown = (x: number, y: number, color: string, s = 5) =>
  `<path d="M${x - s} ${y - s} L${x} ${y} L${x + s} ${y - s}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
const chevronRight = (x: number, y: number, color: string, s = 5) =>
  `<path d="M${x - s} ${y - s} L${x} ${y} L${x - s} ${y + s}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
const chevronLeft = (x: number, y: number, color: string, s = 5) =>
  `<path d="M${x + s} ${y - s} L${x} ${y} L${x + s} ${y + s}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Small section heading with a coloured tick. */
function heading(x: number, y: number, label: string, color = ACCENT, size = 12) {
  return (
    `<rect x="${x}" y="${y - 9}" width="4" height="11" rx="2" fill="${color}"/>` +
    txt(x + 11, y, label, { size, tone: 'ink', weight: 700, anchor: 'start', cap: true })
  );
}

/** Repeating 0..1 travel helper for looping packet tokens. */
const fitLoops = (a: MotionApi, specs: [string, number?, number?][]) => {
  let need = a.baseDuration();
  for (const [sel, start = 0, frac = 1] of specs) {
    const travel = a.travelTime(sel, frac);
    if (travel > 0) need = Math.max(need, travel / Math.max(0.0001, 1 - start));
  }
  a.setBaseDuration(need);
};

const fitWindows = (a: MotionApi, specs: [string, number, number][]) => {
  let need = a.baseDuration();
  for (const [sel, t0, t1] of specs) {
    const travel = a.travelTime(sel);
    if (travel > 0) need = Math.max(need, travel / Math.max(0.0001, t1 - t0));
  }
  a.setBaseDuration(need);
};

/** Hidden geometry path used with api.along(). */
const geoPath = (id: string, d: string) => `<path id="${id}" d="${d}" fill="none" stroke="none"/>`;

/** Line/arrow helper for compact topology links. */
const L = (a: Point, b: Point) => `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`;

/* ------------------------------------------------------------------ */
/*  STEP 1 — Five varieties, three standards, two Cisco enhancements   */
/* ------------------------------------------------------------------ */

function variantCard(x: number, y: number, w: number, h: number, o: { name: string; standard: string; std?: string; desc: string[]; resources: string | string[]; convergence: string; tree: string }) {
  const { name, standard, std = 'ieee', desc, resources, convergence, tree } = o;
  const sc = std === 'cisco' ? C.amberLine : ACCENT;
  const two = Array.isArray(resources);
  let s = panelBox(x, y, w, h, { rx: 16, stroke: BORDER, sw: 1.6 });
  s += `<rect x="${x}" y="${y + 16}" width="4" height="${h - 32}" rx="2" fill="${sc}"/>`;
  s += txt(x + 17, y + 37, name, { size: 24, tone: 'ink', weight: 700, anchor: 'start' });
  s += chip(x + w - 14, y + 27, standard, { color: sc, anchor: 'end', size: 11, h: 23, padX: 9 });
  s += lines(x + 17, y + 64, desc, { size: 14, tone: 'ink', weight: 600, anchor: 'start', lh: 19 });

  const ty = y + h - 69;
  const gap = 6;
  const pad = 15;
  const inner = w - pad * 2 - gap * 2;
  const tw = [Math.round(inner * 0.295), Math.round(inner * 0.325)];
  tw.push(inner - tw[0]! - tw[1]!);
  const labels = ['RESOURCES', 'CONVERGENCE', 'TREE'];
  let tx = x + pad;
  for (let i = 0; i < 3; i++) {
    s += `<rect x="${tx}" y="${ty}" width="${tw[i]}" height="57" rx="9" fill="${BG}" stroke="${BORDER}" stroke-width="1.2"/>`;
    s += txt(tx + 7, ty + 18, labels[i], { size: 11, tone: 'muted', weight: 700, anchor: 'start' });
    if (i === 0 && two) {
      s += txt(tx + 7, ty + 36, resources[0], { size: 12, tone: 'ink', weight: 700, anchor: 'start' });
      s += txt(tx + 7, ty + 51, resources[1], { size: 12, tone: 'ink', weight: 700, anchor: 'start' });
    } else if (i === 1) {
      const dotC = convergence === 'Fast' ? C.greenLine : C.roseLine;
      s += `<circle cx="${tx + 12}" cy="${ty + 40}" r="3.8" fill="${dotC}"/>`;
      s += txt(tx + 21, ty + 44.5, convergence, { size: 12, tone: 'ink', weight: 700, anchor: 'start' });
    } else {
      s += txt(tx + 7, ty + 44.5, i === 0 ? resources : tree, { size: 12, tone: 'ink', weight: 700, anchor: 'start' });
    }
    tx += tw[i]! + gap;
  }
  return s;
}

function s1(): Scene {
  const c1 = variantCard(34, 116, 304, 192, {
    name: 'STP',
    standard: 'IEEE 802.1D',
    desc: ['1998 original STP; 2004 update.', 'CST: one spanning-tree instance.'],
    resources: 'Low',
    convergence: 'Slow',
    tree: 'All VLANs',
  });
  const c2 = variantCard(348, 116, 304, 192, {
    name: 'RSTP',
    standard: 'IEEE 802.1w',
    desc: ['Improves convergence with new', 'port roles + enhanced BPDU exchange.'],
    resources: 'Medium',
    convergence: 'Fast',
    tree: 'All VLANs',
  });
  const c3 = variantCard(662, 116, 304, 192, {
    name: 'MSTP',
    standard: 'IEEE 802.1s',
    desc: ['Multiple VLANs can share the', 'same spanning-tree instance.'],
    resources: ['Medium', 'or high'],
    convergence: 'Fast',
    tree: 'Per instance',
  });
  const c4 = variantCard(70, 404, 334, 170, {
    name: 'PVST+',
    standard: 'CISCO',
    std: 'cisco',
    desc: ['Cisco update to 802.1D: each VLAN', 'runs its own spanning-tree instance.'],
    resources: 'High',
    convergence: 'Slow',
    tree: 'Per VLAN',
  });
  const c5 = variantCard(596, 404, 334, 170, {
    name: 'Rapid PVST+',
    standard: 'CISCO',
    std: 'cisco',
    desc: ['Cisco enhancement of RSTP using', 'PVST+: one RSTP instance per VLAN.'],
    resources: 'Very high',
    convergence: 'Fast',
    tree: 'Per VLAN',
  });

  const svg = `
    ${at(txt(34, 42, 'THE SPANNING-TREE FAMILY · IIN3502', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.1 })}
    ${at(txt(34, 72, 'Five varieties, three IEEE standards, two Cisco enhancements', { size: 22, tone: 'ink', weight: 700, anchor: 'start' }), 0.02, { to: 0.12, rise: true })}
    ${at(txt(34, 96, 'Every variety builds one loop-free tree — they differ in scope, speed and CPU cost.', { size: 14, tone: 'muted', weight: 600, anchor: 'start' }), 0.05, { to: 0.16 })}

    ${at(c1, 0.05, { to: 0.17, rise: true })}
    ${at(c2, 0.11, { to: 0.23, rise: true })}
    ${at(c3, 0.17, { to: 0.29, rise: true })}
    ${at(c4, 0.25, { to: 0.37, rise: true })}
    ${at(c5, 0.31, { to: 0.43, rise: true })}

    <g data-at="0.48" data-to="0.6">
      ${flowLine('M 186 308 C 186 346, 237 362, 237 392', C.amberLine, 's1-c1', { w: 2.8, dash: '4 8' })}
      ${chevronDown(237, 398, C.amberLine, 5.5)}
      ${chip(236, 357, 'Cisco update', { color: C.amberLine, size: 11, h: 24 })}
    </g>
    <g data-at="0.52" data-to="0.64">
      ${flowLine('M 500 308 C 500 346, 648 354, 648 392', ACCENT, 's1-c2', { w: 2.8, dash: '4 8' })}
      ${chevronDown(648, 398, ACCENT, 5.5)}
      ${chip(604, 357, 'RSTP', { color: ACCENT, size: 11, h: 24 })}
    </g>
    <g data-at="0.56" data-to="0.68">
      ${flowLine('M 406 489 L 586 489', C.amberLine, 's1-c3', { w: 2.8, dash: '4 8' })}
      ${chevronRight(592, 489, C.amberLine, 5.5)}
      ${chip(497, 468, 'PVST+', { color: C.amberLine, size: 11, h: 24 })}
    </g>

    ${at(txt(34, 602, 'All five build one loop-free logical tree; they trade scope, convergence speed and CPU cost.', { size: 14, tone: 'muted', weight: 600, anchor: 'start' }), 0.62, { to: 0.8 })}
  `;

  return {
    svg,
    title: 'SVG diagram of five spanning-tree varieties: STP 802.1D, RSTP 802.1w, MSTP 802.1s, Cisco PVST+ and Rapid PVST+ with lineage connectors',
    desc: 'Family map of spanning-tree varieties. IEEE standards: STP 802.1D (1998, updated 2004; low resources, slow convergence, all VLANs; defines CST with one spanning-tree instance), RSTP 802.1w (medium resources, fast convergence, all VLANs; adds port roles and enhanced BPDU exchange), MSTP 802.1s (medium or high resources, fast convergence, per instance; multiple VLANs share an instance). Cisco enhancements: PVST+ (update to 802.1D, high resources, slow convergence, per VLAN) and Rapid PVST+ (enhancement of RSTP using PVST+, very high resources, fast convergence, per VLAN). Connectors show 802.1D feeding PVST+, 802.1w feeding Rapid PVST+, and PVST+ feeding Rapid PVST+.',
    motion(a) {
      return (p) => {
        a.flow('[data-flow="s1-c1"]', p, 80);
        a.flow('[data-flow="s1-c2"]', p, 90);
        a.flow('[data-flow="s1-c3"]', p, 80);
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  STEP 2 — Common spanning tree vs per-VLAN spanning trees           */
/* ------------------------------------------------------------------ */

const TRI = {
  top: { green: [112, 119.5, 350, 119.5], violet: [112, 128.5, 350, 128.5] },
  left: {
    outer: [[108.37, 126.66], [227.37, 288.66]],
    inner: [[115.63, 121.34], [234.63, 283.34]],
  },
  right: {
    inner: [[346.37, 121.34], [227.37, 283.34]],
    outer: [[353.63, 126.66], [234.63, 288.66]],
  },
} as const;

function triNode(ox: number, oy: number, key: 'S1' | 'S2' | 'S3', o: Options = {}) {
  const pts = { S3: [112, 124], S1: [350, 124], S2: [231, 286] } as const;
  const [dx, dy] = pts[key];
  return node(ox + dx, oy + dy, key, {
    size: o.size || 76,
    nameDy: 46,
    nameSize: 17,
    sub: o.sub || '',
    tone: o.tone || 'ink',
    halo: !!o.halo,
    haloColor: o.haloColor || ACCENT,
  });
}

function s2(): Scene {
  const py = 108;
  const pw = 462;
  const ph = 480;
  const lx = 30;
  const rx = 508;

  /* ----- left panel: common spanning tree (802.1D STP) ----- */
  const lBase = (a: Point, b: Point, o: Options & { c: string }) => pathLine(L([lx + a[0], py + a[1]], [lx + b[0], py + b[1]]), o.c, o);
  const lo = TRI.left.outer;
  const li = TRI.left.inner;
  const ri = TRI.right.inner;
  const ro = TRI.right.outer;

  const leftTree = `
    ${pathLine(L([lx + 112, py + 124], [lx + 350, py + 124]), C.slateLine, { w: 2.6, op: 0.55 })}
    ${pathLine(L([lx + 112, py + 124], [lx + 231, py + 286]), C.slateLine, { w: 2.2, dash: '6 7', op: 0.6 })}
    ${pathLine(L([lx + 350, py + 124], [lx + 231, py + 286]), C.slateLine, { w: 2.6, op: 0.55 })}
    ${flowLine(L([lx + TRI.top.green[0], py + TRI.top.green[1]], [lx + TRI.top.green[2], py + TRI.top.green[3]]), C.greenLine, 's2-lg-top', { w: 3, dash: '2 13' })}
    ${flowLine(L([lx + TRI.top.violet[0], py + TRI.top.violet[1]], [lx + TRI.top.violet[2], py + TRI.top.violet[3]]), C.violetLine, 's2-lv-top', { w: 3, dash: '2 13' })}
    ${flowLine(L([lx + ro[0][0], py + ro[0][1]], [lx + ro[1][0], py + ro[1][1]]), C.greenLine, 's2-lg-right', { w: 3.2, dash: '2 13' })}
    ${flowLine(L([lx + ri[0][0], py + ri[0][1]], [lx + ri[1][0], py + ri[1][1]]), C.violetLine, 's2-lv-right', { w: 3.2, dash: '2 13' })}
    <g data-pkt="s2-l10" transform="translate(${lx + 273} ${py + 237})">${pktChip('VLAN 10', C.green)}</g>
    <g data-pkt="s2-l20" transform="translate(${lx + 289} ${py + 199})">${pktChip('VLAN 20', C.violet)}</g>
    ${blockMark(lx + 171.5, py + 205, 12)}
    ${chip(lx + 160, py + 207, 'Blocked', { color: C.roseLine, size: 11, h: 23, anchor: 'end' })}
    ${triNode(lx, py, 'S3')}
    ${triNode(lx, py, 'S1', { halo: true })}
    ${triNode(lx, py, 'S2')}
    ${pill(lx + 350, py + 64, 'ROOT · S1 (all VLANs)', { tone: 'slate', size: 11, h: 24 })}
  `;
  const leftCaption = `
    ${heading(lx + 18, py + 372, 'ONE TREE FOR EVERY VLAN', C.slateLine)}
    ${lines(lx + 18, py + 397, [
      '• One instance for the switched network —',
      '  no matter how many VLANs exist',
      '• One uplink must block for all VLANs',
      '• Low CPU: only one instance is calculated',
    ], { size: 13, tone: 'ink', weight: 600, anchor: 'start', lh: 20 })}
  `;
  const leftPanel = `
    ${card(lx, py, pw, ph, { title: 'COMMON SPANNING TREE · 802.1D STP', tone: 'slate', header: 36, titleSize: 12, rx: 18 })}
    ${leftTree}
    ${leftCaption}
  `;

  /* ----- right panel: PVST+ per-VLAN trees ----- */
  const rightTree = `
    ${pathLine(L([rx + 112, py + 124], [rx + 350, py + 124]), C.slateLine, { w: 2.6, op: 0.55 })}
    ${pathLine(L([rx + 112, py + 124], [rx + 231, py + 286]), C.slateLine, { w: 2.6, op: 0.55 })}
    ${pathLine(L([rx + 350, py + 124], [rx + 231, py + 286]), C.slateLine, { w: 2.6, op: 0.55 })}
    ${flowLine(L([rx + TRI.top.green[0], py + TRI.top.green[1]], [rx + TRI.top.green[2], py + TRI.top.green[3]]), C.greenLine, 's2-rg-top', { w: 3, dash: '2 13' })}
    ${flowLine(L([rx + TRI.top.violet[0], py + TRI.top.violet[1]], [rx + TRI.top.violet[2], py + TRI.top.violet[3]]), C.violetLine, 's2-rv-top', { w: 3, dash: '2 13' })}
    ${flowLine(L([rx + lo[0][0], py + lo[0][1]], [rx + lo[1][0], py + lo[1][1]]), C.violetLine, 's2-rv-left', { w: 3.2, dash: '2 13' })}
    ${flowLine(L([rx + ro[0][0], py + ro[0][1]], [rx + ro[1][0], py + ro[1][1]]), C.greenLine, 's2-rg-right', { w: 3.2, dash: '2 13' })}
    ${pathLine(L([rx + li[1][0], py + li[1][1]], [rx + li[0][0], py + li[0][1]]), C.greenLine, { w: 2.4, dash: '5 7', op: 0.6 })}
    ${pathLine(L([rx + ri[1][0], py + ri[1][1]], [rx + ri[0][0], py + ri[0][1]]), C.violetLine, { w: 2.4, dash: '5 7', op: 0.6 })}
    <g data-pkt="s2-r10" transform="translate(${rx + 275} ${py + 234})">${pktChip('VLAN 10', C.green)}</g>
    <g data-pkt="s2-r20" transform="translate(${rx + 192} ${py + 240})">${pktChip('VLAN 20', C.violet)}</g>
    ${blockMark(rx + 175, py + 202, 11)}
    ${blockMark(rx + 287, py + 202, 11)}
    ${chip(rx + 160, py + 208, 'VLAN 10 blocked', { color: C.greenLine, size: 11, h: 23, anchor: 'end' })}
    ${chip(rx + 302, py + 208, 'VLAN 20 blocked', { color: C.violetLine, size: 11, h: 23, anchor: 'start' })}
    ${triNode(rx, py, 'S3', { tone: 'violet', halo: true, haloColor: C.violetLine })}
    ${triNode(rx, py, 'S1', { tone: 'green', halo: true, haloColor: C.greenLine })}
    ${triNode(rx, py, 'S2')}
    ${chip(rx + 112, py + 64, 'ROOT for VLAN 20', { color: C.violet, solid: true, size: 11, h: 24 })}
    ${chip(rx + 350, py + 64, 'ROOT for VLAN 10', { color: C.green, solid: true, size: 11, h: 24 })}
  `;
  const rightCaption = `
    ${heading(rx + 18, py + 372, 'ONE PORT, TWO ANSWERS → LOAD BALANCING', C.amberLine)}
    ${lines(rx + 18, py + 397, [
      '• Each VLAN has its own spanning-tree instance',
      '• S2 → S3 (F0/3): VLAN 20 forwarding, VLAN 10 blocked',
      '• S2 → S1 (F0/2): VLAN 10 forwarding, VLAN 20 blocked',
      '• Many instances can stress the CPU',
    ], { size: 13, tone: 'ink', weight: 600, anchor: 'start', lh: 20 })}
  `;
  const rightPanel = `
    ${card(rx, py, pw, ph, { title: 'PER-VLAN SPANNING TREES · CISCO PVST+', tone: 'teal', header: 36, titleSize: 12, rx: 18 })}
    ${rightTree}
    ${rightCaption}
  `;

  const svg = `
    ${at(txt(34, 42, 'TREE CALCULATION · COMMON vs PER-VLAN', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.08 })}
    ${at(txt(34, 70, 'One shared tree for every VLAN — or a separate tree per VLAN', { size: 22, tone: 'ink', weight: 700, anchor: 'start' }), 0.02, { to: 0.1, rise: true })}
    ${at(txt(34, 94, 'Same triangle, different tree calculation: how many instances decide forwarding.', { size: 14, tone: 'muted', weight: 600, anchor: 'start' }), 0.04, { to: 0.12 })}
    <g data-at="0.06" data-to="0.16">
      ${pathLine('M 776 92 L 802 92', C.greenLine, { w: 3, dash: '5 5' })}
      ${txt(808, 96, 'VLAN 10', { size: 12, tone: 'ink', weight: 700, anchor: 'start' })}
      ${pathLine('M 878 92 L 904 92', C.violetLine, { w: 3, dash: '3 5' })}
      ${txt(910, 96, 'VLAN 20', { size: 12, tone: 'ink', weight: 700, anchor: 'start' })}
    </g>
    ${at(leftPanel, 0.08, { to: 0.22, rise: true })}
    ${at(rightPanel, 0.18, { to: 0.32, rise: true })}

    ${geoPath('s2-p-lg', L([lx + ro[1][0], py + ro[1][1]], [lx + ro[0][0], py + ro[0][1]]))}
    ${geoPath('s2-p-lv', L([lx + ri[1][0], py + ri[1][1]], [lx + ri[0][0], py + ri[0][1]]))}
    ${geoPath('s2-p-rg', L([rx + ro[1][0], py + ro[1][1]], [rx + ro[0][0], py + ro[0][1]]))}
    ${geoPath('s2-p-rv', L([rx + lo[1][0], py + lo[1][1]], [rx + lo[0][0], py + lo[0][1]]))}

    ${at(txt(500, 604, 'CST shares one tree across VLANs; PVST+ lets each VLAN block a different uplink.', { size: 14, tone: 'muted', weight: 600 }), 0.6, { to: 0.78 })}
  `;

  return {
    svg,
    title: 'SVG diagram comparing one common spanning tree for all VLANs with Cisco PVST+ per-VLAN trees and load balancing on the same triangle',
    desc: 'Two panels compare the same S3–S1–S2 triangle. Left, common spanning tree (802.1D STP): one instance serves every VLAN, S2 uplink toward S3 is blocked for all VLANs, both VLAN 10 and VLAN 20 traffic uses S2 to S1, and CPU utilization stays low. Right, Cisco PVST+: S3 is root for VLAN 20 and S1 is root for VLAN 10. S2 port F0/3 toward S3 forwards VLAN 20 and blocks VLAN 10; S2 port F0/2 toward S1 forwards VLAN 10 and blocks VLAN 20. VLAN 10 takes S2 to S1, VLAN 20 takes S2 to S3, so both uplinks carry traffic (load balancing) while many instances can stress the CPU.',
    motion(a) {
      fitLoops(a, [
        ['#s2-p-lg', 0.34, 0.7],
        ['#s2-p-lv', 0.42, 0.7],
        ['#s2-p-rg', 0.4, 0.7],
        ['#s2-p-rv', 0.48, 0.7],
      ]);
      const l10 = a.q('[data-pkt="s2-l10"]');
      const l20 = a.q('[data-pkt="s2-l20"]');
      const r10 = a.q('[data-pkt="s2-r10"]');
      const r20 = a.q('[data-pkt="s2-r20"]');
      return (p) => {
        a.flow('[data-flow="s2-lg-top"]', p, 110);
        a.flow('[data-flow="s2-lv-top"]', p, 110);
        a.flow('[data-flow="s2-lg-right"]', p, 140);
        a.flow('[data-flow="s2-lv-right"]', p, 140);
        a.flow('[data-flow="s2-rg-top"]', p, 110);
        a.flow('[data-flow="s2-rv-top"]', p, 110);
        a.flow('[data-flow="s2-rv-left"]', p, 140);
        a.flow('[data-flow="s2-rg-right"]', p, 140);
        const drive = (el: SVGPathElement, path: string, x0: number, y0: number, t0: number, lag = 0) => {
          if (!el) return;
          if (p < t0) {
            a.place(el, x0, y0, { opacity: 0 });
            return;
          }
          const t = a.paced(path, p, { start: t0 + lag, loop: true, from: 0.16, to: 0.86 });
          a.along(path, el, t, { opacity: 1, t0: 0.16, t1: 0.86 });
        };
        drive(l10, '#s2-p-lg', lx + 250, py + 270, 0.34, 0);
        drive(l20, '#s2-p-lv', lx + 248, py + 262, 0.34, 0.08);
        drive(r10, '#s2-p-rg', rx + 250, py + 270, 0.4, 0);
        drive(r20, '#s2-p-rv', rx + 212, py + 262, 0.4, 0.08);
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  STEP 3 — Extended System ID: one BID per VLAN                      */
/* ------------------------------------------------------------------ */

function bidSeg(x: number, y: number, w: number, h: number, o: { label: string; sub?: string; color: string; size?: number; labelSize?: number }) {
  const { label, sub, color, size = 14, labelSize = 14 } = o;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${color}" fill-opacity="0.13" stroke="${color}" stroke-width="1.8"/>`;
  s += txt(x + w / 2, y + h / 2 - 3, label, { size: labelSize, tone: 'ink', weight: 700 });
  if (sub) s += txt(x + w / 2, y + h / 2 + 15, sub, { size: size, tone: 'muted', weight: 600 });
  return s;
}

function s3(): Scene {
  const bx = 74;
  const bw = 852;
  const p2 = 213; // 2 bytes of 8 on the proportional bar
  const p2e = 242; // extended bar: 2-byte zone widened slightly for legible labels
  const p4 = 70; // 4-bit priority
  const p12 = p2e - p4; // 12-bit extended system ID
  const macW = bw - p2;
  const macE = bw - p2e;

  const classic = `
    ${panelBox(34, 112, 932, 116, { rx: 16 })}
    ${heading(52, 139, 'BRIDGE ID WITHOUT EXTENDED SYSTEM ID', C.slateLine)}
    ${txt(948, 139, '8 BYTES · 64 BITS', { size: 11, tone: 'muted', weight: 700, anchor: 'end', cap: true })}
    ${bidSeg(bx, 156, p2, 52, { label: 'Bridge Priority', sub: '2 bytes · 16 bits', color: C.slateLine, labelSize: 14, size: 12 })}
    ${bidSeg(bx + p2, 156, macW, 52, { label: 'MAC Address', sub: '6 bytes · 48 bits', color: C.slateLine, labelSize: 14, size: 12 })}
  `;
  const extended = `
    ${panelBox(34, 238, 932, 138, { rx: 16, stroke: ACCENT, sw: 1.8 })}
    ${heading(52, 264, 'BRIDGE ID WITH EXTENDED SYSTEM ID', ACCENT)}
    ${txt(948, 264, '8 BYTES · 64 BITS', { size: 11, tone: 'muted', weight: 700, anchor: 'end', cap: true })}
    ${bidSeg(bx, 282, p4, 52, { label: 'Priority', sub: '4 bits', color: ACCENT, labelSize: 12, size: 11 })}
    ${bidSeg(bx + p4, 282, p12, 52, { label: 'Extended System ID', sub: '12 bits · VLAN number', color: C.violetLine, labelSize: 12, size: 11 })}
    ${bidSeg(bx + p2e, 282, macE, 52, { label: 'MAC Address', sub: '48 bits · 6 bytes', color: C.slateLine, labelSize: 14, size: 12 })}
    <rect id="s3-pulse" x="${bx + p4 + 4}" y="287" width="${p12 - 8}" height="42" rx="7" fill="none" stroke="${C.violetLine}" stroke-width="2.4" opacity="0"/>
    ${txt(bx, 358, 'The 2-byte priority field splits: 4-bit priority + 12-bit VLAN number = a unique BID per VLAN.', { size: 13, tone: 'muted', weight: 600, anchor: 'start' })}
  `;

  const eqRows = [
    ['VLAN 2', '32768', '+ 2', '32770'],
    ['VLAN 10', '4096', '+ 10', '4106'],
    ['VLAN 20', '4096', '+ 20', '4116'],
  ];
  let eq = '';
  eqRows.forEach((r, i) => {
    const ry = 494 + i * 28;
    if (i === 1) eq += `<rect x="48" y="${ry - 20}" width="474" height="28" rx="7" fill="${ACCENT}" fill-opacity="0.1"/>`;
    eq += txt(52, ry, r[0], { size: 15, tone: 'ink', weight: 700, anchor: 'start', mono: true });
    eq += txt(168, ry, r[1], { size: 15, tone: 'ink', weight: 600, anchor: 'start', mono: true });
    eq += txt(272, ry, r[2], { size: 15, tone: 'muted', weight: 600, anchor: 'start', mono: true });
    eq += txt(392, ry, '=', { size: 15, tone: 'muted', weight: 600, anchor: 'start', mono: true });
    eq += txt(422, ry, r[3], { size: 17, tone: 'accent', weight: 700, anchor: 'start', mono: true });
    if (i < 2) eq += `<line x1="52" y1="${ry + 9}" x2="540" y2="${ry + 9}" stroke="${BORDER}" stroke-width="1" opacity="0.7"/>`;
  });

  const equations = `
    ${panelBox(34, 388, 522, 198, { rx: 16 })}
    ${heading(52, 414, 'ADDING THE VLAN NUMBER', ACCENT)}
    ${txt(538, 414, 'priority + VLAN ID', { size: 11, tone: 'muted', weight: 700, anchor: 'end' })}
    ${txt(52, 440, 'Bridge priority = configured priority + VLAN ID', { size: 13, tone: 'ink', weight: 600, anchor: 'start' })}
    ${txt(52, 467, 'VLAN', { size: 10, tone: 'muted', weight: 700, anchor: 'start', cap: true })}
    ${txt(168, 467, 'PRIORITY', { size: 10, tone: 'muted', weight: 700, anchor: 'start', cap: true })}
    ${txt(272, 467, '+ VLAN ID', { size: 10, tone: 'muted', weight: 700, anchor: 'start', cap: true })}
    ${txt(392, 467, '= BRIDGE PRIORITY', { size: 10, tone: 'muted', weight: 700, anchor: 'start', cap: true })}
    ${eq}
    ${txt(52, 576, 'Slide 22: VLAN 2 → 32768 + 2 = 32770 · Slide 33: 4096 + 10 = 4106', { size: 11, tone: 'muted', weight: 600, anchor: 'start' })}
  `;

  const rootCard = `
    ${panelBox(574, 388, 392, 198, { rx: 16 })}
    ${heading(592, 414, 'CHOOSING THE ROOT BRIDGE', C.amberLine)}
    ${[
      ['1', 'Most traffic flows toward this switch'],
      ['2', 'More processing power (better CPU)'],
      ['3', 'Easier to access and manage remotely'],
    ].map(([n, t], i) => {
      const y = 448 + i * 30;
      return `<circle cx="602" cy="${y - 4.5}" r="10" fill="${C.amberLine}" fill-opacity="0.14" stroke="${C.amberLine}" stroke-width="1.6"/>` +
        txt(602, y, n, { size: 11, tone: 'ink', weight: 700 }) +
        txt(620, y, t, { size: 13, tone: 'ink', weight: 600, anchor: 'start' });
    }).join('')}
    <line x1="592" y1="526" x2="948" y2="526" stroke="${BORDER}" stroke-width="1" opacity="0.7"/>
    ${txt(592, 546, 'Default priority is 32768. If priorities tie, the', { size: 12, tone: 'muted', weight: 600, anchor: 'start' })}
    ${txt(592, 564, 'lowest MAC address decides the lowest BID.', { size: 12, tone: 'muted', weight: 600, anchor: 'start' })}
  `;

  const svg = `
    ${at(txt(34, 42, 'PVST+ OPERATION · EXTENDED SYSTEM ID', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.08 })}
    ${at(txt(34, 70, 'One switch, one bridge ID per VLAN', { size: 22, tone: 'ink', weight: 700, anchor: 'start' }), 0.02, { to: 0.1, rise: true })}
    ${at(txt(34, 94, 'The VLAN number rides inside the bridge ID — so every VLAN elects its own root.', { size: 14, tone: 'muted', weight: 600, anchor: 'start' }), 0.04, { to: 0.12 })}
    ${at(classic, 0.04, { to: 0.16, rise: true })}
    ${at(extended, 0.16, { to: 0.3, rise: true })}
    ${at(equations, 0.32, { to: 0.44, rise: true })}
    ${at(rootCard, 0.36, { to: 0.48, rise: true })}
    ${at(txt(500, 604, 'Extended System ID ensures each switch has a unique BID for each VLAN.', { size: 14, tone: 'muted', weight: 600 }), 0.6, { to: 0.78 })}
  `;

  return {
    svg,
    title: 'SVG diagram of 8-byte bridge ID formats with and without Extended System ID, plus VLAN-number arithmetic examples',
    desc: 'Bridge ID formats. Without Extended System ID, the 8-byte (64-bit) bridge ID is a 2-byte bridge priority plus a 6-byte MAC address. With Extended System ID (used by PVST+), the 2-byte field splits into a 4-bit priority and a 12-bit extended system ID holding the VLAN number, followed by the 48-bit MAC address. The VLAN number is added to the configured priority: VLAN 2 with default 32768 gives 32770; VLAN 10 with priority 4096 gives 4106; VLAN 20 with priority 4096 gives 4116. Reasons to choose a root bridge: most traffic flows toward it, it has more processing power, and it is easier to access and manage remotely. Default priority is 32768; if priorities tie, the lowest MAC address decides.',
    motion(a) {
      const pulse = a.q('#s3-pulse');
      return (p) => {
        if (!pulse) return;
        const q = span(p, 0.36, 0.52);
        const fade = p > 0.86 ? 0 : 1 - span(p, 0.76, 0.86);
        pulse.style.opacity = String(q * fade * 0.95);
        pulse.dataset.move = '1';
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  STEP 4 — RSTP (802.1w): active convergence and new port roles      */
/* ------------------------------------------------------------------ */

function s4(): Scene {
  const sx = 34;
  const sw_ = 452;
  const tr = sx + sw_ - 18;

  const cardA = `
    ${panelBox(sx, 112, sw_, 124, { rx: 16 })}
    ${heading(sx + 18, 138, 'CONVERGENCE · DEFAULT SETTINGS', ACCENT)}
    ${txt(sx + 18, 168, 'Legacy STP · 802.1D', { size: 13, tone: 'ink', weight: 700, anchor: 'start' })}
    ${chip(tr, 163, '30–50 s', { color: C.rose, solid: true, size: 11, h: 23, anchor: 'end' })}
    <rect x="${sx + 18}" y="176" width="416" height="10" rx="5" fill="${BORDER}" fill-opacity="0.55"/>
    <rect id="s4-slow" x="${sx + 18}" y="176" width="416" height="10" rx="5" fill="${C.roseLine}"/>
    ${txt(sx + 18, 212, 'RSTP · 802.1w', { size: 13, tone: 'ink', weight: 700, anchor: 'start' })}
    ${chip(tr, 207, 'Fast', { color: C.green, solid: true, size: 11, h: 23, anchor: 'end' })}
    <rect x="${sx + 18}" y="220" width="416" height="10" rx="5" fill="${BORDER}" fill-opacity="0.55"/>
    <rect id="s4-fast" x="${sx + 18}" y="220" width="416" height="10" rx="5" fill="${C.greenLine}"/>
  `;

  const cardB = `
    ${panelBox(sx, 248, sw_, 190, { rx: 16 })}
    ${heading(sx + 18, 274, 'ACTIVE, NOT PASSIVE', ACCENT)}
    <rect x="${sx + 14}" y="290" width="424" height="64" rx="11" fill="${C.slate}" fill-opacity="0.08"/>
    <rect x="${sx + 14}" y="290" width="4" height="64" rx="2" fill="${C.slateLine}"/>
    <circle cx="${sx + 34}" cy="304" r="3.6" fill="${C.slateLine}"/>
    ${txt(sx + 44, 308, '802.1D STP · PASSIVE', { size: 12, tone: 'ink', weight: 700, anchor: 'start' })}
    ${lines(sx + 28, 329, ['Root triggers BPDUs.', 'Bridges passively wait for time-outs to change state.'], { size: 13, tone: 'ink', weight: 600, anchor: 'start', lh: 18 })}
    <rect x="${sx + 14}" y="362" width="424" height="64" rx="11" fill="${ACCENT}" fill-opacity="0.08"/>
    <rect x="${sx + 14}" y="362" width="4" height="64" rx="2" fill="${ACCENT}"/>
    <circle cx="${sx + 34}" cy="376" r="3.6" fill="${ACCENT}"/>
    ${txt(sx + 44, 380, 'RSTP 802.1w · ACTIVE', { size: 12, tone: 'ink', weight: 700, anchor: 'start' })}
    ${lines(sx + 28, 401, ['All bridges send BPDUs automatically.', 'Bridges act to bring the network to convergence.'], { size: 13, tone: 'ink', weight: 600, anchor: 'start', lh: 18 })}
  `;

  const cardC = `
    ${panelBox(sx, 450, sw_, 136, { rx: 16 })}
    ${heading(sx + 18, 476, 'BPDUs · TYPE 2, VERSION 2', C.tealLine)}
    ${chip(tr, 472, 'keepalive', { color: C.slateLine, size: 11, h: 23, anchor: 'end' })}
    ${lines(sx + 18, 502, [
      'RSTP uses type 2, version 2 BPDUs; the original',
      '802.1D BPDU was type 0, version 0. An RSTP switch',
      'can work with and communicate with 802.1D switches.',
      'Keepalive: 3 missed BPDUs = lost connectivity.',
    ], { size: 13, tone: 'ink', weight: 600, anchor: 'start', lh: 20 })}
  `;

  /* right topology panel */
  const px = 502;
  const py = 112;
  const S3 = [px + 140, py + 152] as const;
  const S1 = [px + 324, py + 152] as const;
  const S2 = [px + 232, py + 318] as const;
  const bm = [px + 206.2, py + 271.5] as const;
  const panel = `
    ${card(px, py, 464, 474, { title: 'RSTP PORT ROLES · S1 ROOT BRIDGE', tone: 'teal', header: 36, titleSize: 12, rx: 18 })}
    ${pathLine(L(S3, S1), C.slateLine, { w: 2.6, op: 0.55 })}
    ${pathLine(L(S3, S2), C.slateLine, { w: 2.6, op: 0.55 })}
    ${pathLine(L(S1, S2), C.slateLine, { w: 2.6, op: 0.55 })}
    ${flowLine(L(S3, S1), ACCENT, 's4-e1', { w: 3.2, dash: '2 16' })}
    ${flowLine(L(S3, S2), ACCENT, 's4-e2', { w: 3.2, dash: '2 16' })}
    ${flowLine(L(S1, S2), ACCENT, 's4-e3', { w: 3.2, dash: '2 16' })}

    ${node(S3[0], S3[1], 'S3', { size: 76, nameDy: 46, nameSize: 17 })}
    ${node(S1[0], S1[1], 'S1', { size: 76, nameDy: 46, nameSize: 17, halo: true })}
    ${node(S2[0], S2[1], 'S2', { size: 76, nameDy: 46, nameSize: 17 })}
    ${pill(S1[0], py + 92, 'ROOT BRIDGE', { tone: 'teal', size: 11, h: 24 })}

    ${blockMark(bm[0], bm[1], 11)}
    <path d="M ${px + 160} ${py + 280} L ${px + 198} ${py + 274}" fill="none" stroke="${C.roseLine}" stroke-width="1.6" stroke-dasharray="3 4" stroke-linecap="round"/>
    ${chip(px + 108, py + 282, 'Alternate (DIS)', { color: C.roseLine, size: 11, h: 23 })}

    ${chip(px + 134, py + 226, 'F0/4 · Root (F)', { color: C.teal, solid: true, size: 11, h: 23, anchor: 'end' })}
    ${chip(px + 134, py + 252, 'F0/1 · Desig (F)', { color: C.slate, solid: true, size: 11, h: 23, anchor: 'end' })}
    ${chip(px + 330, py + 226, 'F0/4 · Desig (F)', { color: C.slate, solid: true, size: 11, h: 23, anchor: 'start' })}
    ${chip(px + 330, py + 252, 'F0/2 · Desig (F)', { color: C.slate, solid: true, size: 11, h: 23, anchor: 'start' })}
    ${chip(px + 229, py + 392, 'F0/2 · Root (F)', { color: C.teal, solid: true, size: 11, h: 23, anchor: 'end' })}
    ${chip(px + 237, py + 392, 'F0/3 · Alternate (DIS)', { color: C.rose, solid: true, size: 11, h: 23, anchor: 'start' })}

    <g data-pkt="s4-b1" transform="translate(${px + 245} ${py + 152})">${pktChip('BPDU v2', C.teal)}</g>
    <g data-pkt="s4-b2" transform="translate(${px + 279} ${py + 236})">${pktChip('BPDU v2', C.teal)}</g>
    <g data-pkt="s4-b3" transform="translate(${px + 183} ${py + 234})">${pktChip('BPDU v2', C.teal)}</g>
    ${geoPath('s4-p1', L([px + 202, py + 152], [px + 288, py + 152]))}
    ${geoPath('s4-p2', L([px + 306, py + 190], [px + 252, py + 282]))}
    ${geoPath('s4-p3', L([px + 218, py + 286], [px + 148, py + 182]))}

    ${txt(px + 18, py + 444, 'Alternate port = backup for a Root Port.', { size: 12, tone: 'muted', weight: 600, anchor: 'start' })}
    ${txt(px + 18, py + 462, 'Backup port = backup for a Designated Port on the segment.', { size: 12, tone: 'muted', weight: 600, anchor: 'start' })}
  `;

  const svg = `
    ${at(txt(34, 42, 'RAPID SPANNING TREE PROTOCOL · IEEE 802.1w', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.08 })}
    ${at(txt(34, 70, 'Stop waiting for timers — every bridge acts', { size: 22, tone: 'ink', weight: 700, anchor: 'start' }), 0.02, { to: 0.1, rise: true })}
    ${at(txt(34, 94, 'RSTP keeps one loop-free tree, but replaces passive time-outs with active BPDU exchange.', { size: 14, tone: 'muted', weight: 600, anchor: 'start' }), 0.04, { to: 0.12 })}
    ${at(cardA, 0.04, { to: 0.16, rise: true })}
    ${at(cardB, 0.12, { to: 0.24, rise: true })}
    ${at(cardC, 0.2, { to: 0.32, rise: true })}
    ${at(panel, 0.24, { to: 0.38, rise: true })}
    ${at(txt(500, 604, 'BPDUs are no longer just root-driven: every RSTP bridge sends them and uses them as a keepalive.', { size: 14, tone: 'muted', weight: 600 }), 0.6, { to: 0.78 })}
  `;

  return {
    svg,
    title: 'SVG diagram of RSTP convergence versus legacy STP and RSTP port roles on an S1–S2–S3 triangle',
    desc: 'RSTP convergence and roles. Legacy STP takes 30–50 seconds with default settings: the root triggers BPDUs and bridges passively wait for time-outs before changing port states. RSTP acts: all bridges send type 2, version 2 BPDUs automatically and bring the network to convergence; the original 802.1D BPDU was type 0, version 0, RSTP can communicate with 802.1D switches, and three missed BPDUs indicate lost connectivity. Right topology: S1 is the root bridge; S1 has designated ports toward S3 and S2; S3 has a root port toward S1 and a designated port toward S2; S2 has a root port toward S1 and an alternate port (DIS, discarding) toward S3. Alternate port = backup for a root port; backup port = backup for a designated port on the segment.',
    motion(a) {
      const specs: [string, Point, number, number][] = [
        ['#s4-p1', [px + 202, py + 152], 0.44, 0.0],
        ['#s4-p2', [px + 306, py + 190], 0.5, 0.11],
        ['#s4-p3', [px + 218, py + 286], 0.56, 0.05],
      ];
      fitLoops(a, specs.map(([path, , t0, lag]) => [path, t0 + lag, 1]));
      const slow = a.q('#s4-slow');
      const fast = a.q('#s4-fast');
      const chips = [a.q('[data-pkt="s4-b1"]'), a.q('[data-pkt="s4-b2"]'), a.q('[data-pkt="s4-b3"]')];
      return (p) => {
        if (slow) slow.setAttribute('width', (416 * span(p, 0.06, 0.96, (x) => x)).toFixed(1));
        if (fast) fast.setAttribute('width', (416 * span(p, 0.08, 0.34)).toFixed(1));
        a.flow('[data-flow="s4-e1"]', p, 120);
        a.flow('[data-flow="s4-e2"]', p, 120);
        a.flow('[data-flow="s4-e3"]', p, 120);
        specs.forEach(([path, st, t0, lag], i) => {
          const el = chips[i];
          if (!el) return;
          if (p < t0) {
            a.place(el, st[0], st[1], { opacity: 0 });
            return;
          }
          a.along(path, el, a.paced(path, p, { start: t0 + lag, loop: true }), { opacity: 1 });
        });
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  STEP 5 — Port states, link types, edge ports and BPDU Guard        */
/* ------------------------------------------------------------------ */

function hubGlyph(cx: number, cy: number, color = C.slateLine) {
  let s = `<rect x="${cx - 26}" y="${cy - 15}" width="52" height="30" rx="8" fill="${PANEL}" stroke="${color}" stroke-width="2"/>`;
  for (let i = 0; i < 6; i++) s += `<circle cx="${cx - 18.5 + i * 7.4}" cy="${cy}" r="2.4" fill="${C.greenLine}"/>`;
  return s;
}

function s5(): Scene {
  const rows: [string, string, string][] = [
    ['Disabled', C.slateLine, C.roseLine],
    ['Blocking', C.roseLine, C.roseLine],
    ['Listening', C.amberLine, C.roseLine],
    ['Learning', C.amberLine, C.amberLine],
    ['Forwarding', C.greenLine, C.greenLine],
  ];
  const rowY = (i: number) => 170 + i * 31;
  const yc = (i: number) => rowY(i) + 13.5;

  let top = `
    ${card(34, 108, 932, 224, { title: 'PORT STATES · 802.1D → 802.1w', tone: 'ink', header: 34, titleSize: 12, rx: 18 })}
    ${txt(149, 160, '802.1D STP STATE', { size: 11, tone: 'muted', weight: 700, cap: true })}
    ${txt(384, 160, 'RSTP 802.1w STATE', { size: 11, tone: 'muted', weight: 700, cap: true })}
    ${txt(628, 160, 'IN ACTIVE TOPOLOGY?', { size: 11, tone: 'muted', weight: 700, cap: true })}
    ${txt(849, 160, 'LEARNING MAC ADDRESSES?', { size: 11, tone: 'muted', weight: 700, cap: true })}
  `;
  rows.forEach(([name, dotC, linkC], i) => {
    const y = rowY(i);
    top += at(
      `<rect x="60" y="${y}" width="178" height="27" rx="9" fill="${BG}" stroke="${BORDER}" stroke-width="1.4"/>
       <circle cx="77" cy="${yc(i)}" r="4" fill="${dotC}"/>
       ${txt(88, yc(i) + 4.6, name, { size: 14, tone: 'ink', weight: 700, anchor: 'start' })}`,
      0.04 + i * 0.03,
      { to: 0.14 + i * 0.03, rise: true },
    );
    top += at(
      `${flowLine(`M 240 ${yc(i)} L 292 ${yc(i)}`, linkC, `s5-c${i}`, { w: 2.4, dash: '4 5' })}
       ${chevronRight(297, yc(i), linkC, 4.5)}`,
      0.14 + i * 0.02,
      { to: 0.24 + i * 0.02 },
    );
  });
  top += at(
    `<rect x="300" y="170" width="168" height="89" rx="11" fill="${C.roseLine}" fill-opacity="0.1" stroke="${C.roseLine}" stroke-width="1.8"/>
     ${txt(384, 208, 'Discarding', { size: 17, tone: 'ink', weight: 700 })}
     ${txt(384, 231, '“blocked” → “discarding”', { size: 11, tone: 'muted', weight: 600 })}`,
    0.18,
    { to: 0.3, rise: true },
  );
  top += at(
    `<rect x="300" y="263" width="168" height="27" rx="9" fill="${C.amberLine}" fill-opacity="0.1" stroke="${C.amberLine}" stroke-width="1.8"/>
     ${txt(384, 281, 'Learning', { size: 14, tone: 'ink', weight: 700 })}`,
    0.23,
    { to: 0.35, rise: true },
  );
  top += at(
    `<rect x="300" y="294" width="168" height="27" rx="9" fill="${C.greenLine}" fill-opacity="0.1" stroke="${C.greenLine}" stroke-width="1.8"/>
     ${txt(384, 312, 'Forwarding', { size: 14, tone: 'ink', weight: 700 })}`,
    0.27,
    { to: 0.39, rise: true },
  );
  const no = (cx: number, cy: number, v: string) => chip(cx, cy, v, { solid: true, color: v === 'Yes' ? C.green : C.slate, size: 12, h: 23, padX: 9 });
  [0, 1, 2].forEach((i) => {
    top += at(no(628, yc(i), 'No') + no(849, yc(i), 'No'), 0.28 + i * 0.02, { to: 0.38 + i * 0.02, rise: true });
  });
  top += at(no(628, yc(3), 'No') + no(849, yc(3), 'Yes'), 0.34, { to: 0.44, rise: true });
  top += at(no(628, yc(4), 'Yes') + no(849, yc(4), 'Yes'), 0.38, { to: 0.48, rise: true });

  const links = `
    ${card(34, 346, 498, 240, { title: 'LINK TYPES', tone: 'slate', header: 34, titleSize: 12, rx: 18 })}
    ${glyph('switch', 88, 428, 48)}
    ${glyph('switch', 206, 428, 48)}
    ${flowLine('M 115 418 L 182 418', C.skyLine, 's5-p2p-a', { w: 2.6, dash: '2 10' })}
    ${chevronRight(182, 418, C.skyLine, 4.5)}
    ${flowLine('M 179 434 L 112 434', C.skyLine, 's5-p2p-b', { w: 2.6, dash: '2 10' })}
    ${chevronLeft(112, 434, C.skyLine, 4.5)}
    <circle cx="147" cy="426" r="5" fill="${C.skyLine}" stroke="${PANEL}" stroke-width="2"/>
    ${heading(246, 394, 'POINT-TO-POINT', C.skyLine)}
    ${lines(257, 417, ['Full-duplex: switch ↔ switch,', 'or device ↔ switch.', 'Moves to forwarding rapidly.'], { size: 13, tone: 'ink', weight: 600, anchor: 'start', lh: 19 })}

    <line x1="52" y1="478" x2="514" y2="478" stroke="${BORDER}" stroke-width="1" opacity="0.7"/>

    ${glyph('switch', 88, 516, 48)}
    ${hubGlyph(206, 516)}
    ${pathLine('M 114 516 L 180 516', C.greenLine, { w: 3, dash: '7 5' })}
    <circle cx="147" cy="516" r="5" fill="${C.greenLine}" stroke="${PANEL}" stroke-width="2"/>
    ${heading(246, 496, 'SHARED', C.greenLine)}
    ${lines(257, 520, ['Half-duplex: a hub connects', 'to a switch.'], { size: 13, tone: 'ink', weight: 600, anchor: 'start', lh: 19 })}

    <rect x="52" y="552" width="462" height="26" rx="8" fill="#0f172a"/>
    ${txt(62, 570, 'spanning-tree link-type point-to-point', { size: 12, tone: 'mint', weight: 600, anchor: 'start', mono: true })}
    ${txt(504, 570, 'no hub attached', { size: 11, tone: 'dim', weight: 600, anchor: 'end' })}
  `;

  const edge = `
    ${card(552, 346, 414, 240, { title: 'EDGE PORTS & BPDU GUARD', tone: 'teal', header: 34, titleSize: 12, rx: 18 })}
    ${glyph('switch', 598, 430, 46)}
    ${glyph('pc', 696, 430, 46)}
    ${flowLine('M 622 430 L 670 430', C.greenLine, 's5-edge', { w: 2.8, dash: '2 10' })}
    ${chip(646, 400, 'edge', { color: ACCENT, size: 10, h: 20, padX: 8 })}
    ${heading(724, 396, 'EDGE PORT', ACCENT)}
    ${lines(735, 416, ['End device attached —', 'NEVER another switch.', 'Forwards at once (PortFast)'], { size: 12, tone: 'ink', weight: 600, anchor: 'start', lh: 17 })}
    <rect x="724" y="455" width="228" height="22" rx="7" fill="#0f172a"/>
    ${txt(732, 470, 'spanning-tree portfast', { size: 11, tone: 'mint', weight: 600, anchor: 'start', mono: true })}

    <line x1="570" y1="486" x2="954" y2="486" stroke="${BORDER}" stroke-width="1" opacity="0.7"/>

    <g data-pkt="s5-bpdu" transform="translate(${602} ${536})">${pktChip('BPDU', C.rose)}</g>
    <path id="s5-bpdu-move" d="M 602 536 L 624 536" fill="none" stroke="none"/>
    ${glyph('switch', 694, 536, 46)}
    ${pathLine('M 624 536 L 666 536', C.roseLine, { w: 2.4, dash: '4 5' })}
    ${chevronRight(667, 536, C.roseLine, 4.5)}
    <g data-id="s5-guard-x">${cross(648, 536, 10, 'rose')}</g>
    ${heading(724, 502, 'BPDU GUARD', C.roseLine)}
    ${lines(735, 522, ['A BPDU arrives on a PortFast', 'port → BPDU Guard disables it'], { size: 12, tone: 'ink', weight: 600, anchor: 'start', lh: 17 })}
    <rect x="724" y="554" width="228" height="24" rx="7" fill="#0f172a"/>
    ${txt(732, 570, 'spanning-tree bpduguard enable', { size: 11, tone: 'mint', weight: 600, anchor: 'start', mono: true })}
  `;

  const svg = `
    ${at(txt(34, 42, 'RSTP PORT STATES · LINK TYPES · EDGE PORTS', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.08 })}
    ${at(txt(34, 70, 'Fewer states, faster links, safer edges', { size: 22, tone: 'ink', weight: 700, anchor: 'start' }), 0.02, { to: 0.1, rise: true })}
    ${at(txt(34, 94, 'RSTP collapses three legacy states into discarding, and uses link types and edge ports to forward quickly.', { size: 14, tone: 'muted', weight: 600, anchor: 'start' }), 0.04, { to: 0.12 })}
    ${at(top, 0.03, { to: 0.15 })}
    ${at(links, 0.3, { to: 0.44, rise: true })}
    ${at(edge, 0.36, { to: 0.5, rise: true })}
  `;

  return {
    svg,
    title: 'SVG diagram mapping 802.1D port states to RSTP states, with link types, edge ports and BPDU Guard',
    desc: 'RSTP port states and fast links. Legacy 802.1D states Disabled, Blocking and Listening all map to RSTP Discarding (not in the active topology, not learning MAC addresses); Learning maps to Learning (not in active topology, learning MAC addresses); Forwarding maps to Forwarding (in active topology, learning MAC addresses). Link types: point-to-point is full-duplex switch-to-switch or device-to-switch (spanning-tree link-type point-to-point designates a port with no hub attached); shared is half-duplex connecting a hub to a switch. Edge ports connect an end device — NEVER another switch — immediately forward like Cisco PortFast (spanning-tree portfast), and BPDU Guard disables a PortFast port if a BPDU arrives (spanning-tree bpduguard enable).',
    motion(a) {
      fitWindows(a, [['#s5-bpdu-move', 0.56, 0.78]]);
      const bx = a.q('[data-pkt="s5-bpdu"]');
      const gx = a.q('[data-id="s5-guard-x"]');
      return (p) => {
        [0, 1, 2, 3, 4].forEach((i) => a.flow(`[data-flow="s5-c${i}"]`, p, 70));
        a.flow('[data-flow="s5-p2p-a"]', p, 80);
        a.flow('[data-flow="s5-p2p-b"]', p, 80);
        a.flow('[data-flow="s5-edge"]', p, 80);
        if (bx) {
          if (p < 0.56) a.place(bx, 602, 536, { opacity: 0 });
          else a.along('#s5-bpdu-move', bx, a.paced('#s5-bpdu-move', p, { start: 0.56 }), { opacity: 1 });
        }
        if (gx) {
          const q = span(p, 0.72, 0.8);
          gx.style.opacity = q <= 0 ? '0' : String(q);
          gx.dataset.move = '1';
          const held = p >= 0.8 && p < 0.97 ? 1 : 0;
          if (p >= 0.8) gx.style.opacity = String(Math.min(1, 0.35 + held * 0.65));
        }
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  STEP 6 — Rapid PVST+: per-VLAN roots and load balancing            */
/* ------------------------------------------------------------------ */

function s6(): Scene {
  const S3 = [242, 222] as const;
  const S1 = [758, 222] as const;
  const S2 = [500, 420] as const;
  const nL = [-3.65, 4.76] as const;
  const nR = [3.65, 4.76] as const;
  // active lanes (S2 -> root direction)
  const gLane: [Point, Point] = [[S2[0] + nR[0], S2[1] + nR[1]], [S1[0] + nR[0], S1[1] + nR[1]]]; // VLAN 10, S2 -> S1
  const vLane: [Point, Point] = [[S2[0] + nL[0], S2[1] + nL[1]], [S3[0] + nL[0], S3[1] + nL[1]]]; // VLAN 20, S2 -> S3
  const bmG = [395, 332] as const; // VLAN 10 blocked on S2->S3 lane
  const bmV = [605, 332] as const; // VLAN 20 blocked on S2->S1 lane

  const svg = `
    ${at(txt(34, 42, 'RAPID PVST+ · PER-VLAN LOAD BALANCING', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.08 })}
    ${at(txt(34, 70, 'Two roots, two VLANs — both uplinks at work', { size: 22, tone: 'ink', weight: 700, anchor: 'start' }), 0.02, { to: 0.1, rise: true })}
    ${at(txt(34, 94, 'Every VLAN runs its own RSTP instance: S3 and S1 swap the primary root role per VLAN.', { size: 14, tone: 'muted', weight: 600, anchor: 'start' }), 0.04, { to: 0.12 })}

    <g data-at="0.06" data-to="0.18" data-rise>
      ${panelBox(366, 104, 268, 36, { rx: 18 })}
      ${pathLine('M 382 122 L 412 122', C.greenLine, { w: 3, dash: '5 5' })}
      ${txt(420, 126, 'VLAN 10', { size: 12, tone: 'ink', weight: 700, anchor: 'start' })}
      ${pathLine('M 504 122 L 534 122', C.violetLine, { w: 3, dash: '3 5' })}
      ${txt(542, 126, 'VLAN 20', { size: 12, tone: 'ink', weight: 700, anchor: 'start' })}
    </g>

    ${at(chip(S3[0], 120, 'PRIMARY ROOT · VLAN 20', { color: C.violet, solid: true, size: 11, h: 26 }) + chip(S3[0], 150, 'SECONDARY ROOT · VLAN 10', { color: C.greenLine, size: 11, h: 26 }), 0.07, { to: 0.19, rise: true })}
    ${at(chip(S1[0], 120, 'PRIMARY ROOT · VLAN 10', { color: C.green, solid: true, size: 11, h: 26 }) + chip(S1[0], 150, 'SECONDARY ROOT · VLAN 20', { color: C.violetLine, size: 11, h: 26 }), 0.09, { to: 0.21, rise: true })}

    ${at(
      `${pathLine(L(S3, S1), C.slateLine, { w: 2.6, op: 0.55 })}
       ${pathLine(L(S3, S2), C.slateLine, { w: 2.4, op: 0.45 })}
       ${pathLine(L(S1, S2), C.slateLine, { w: 2.4, op: 0.45 })}`,
      0.1,
      { to: 0.22 },
    )}

    ${at(
      `${pathLine(L([280, 216], [720, 216]), C.greenLine, { w: 2.6, op: 0.85, dash: '6 6' })}
       ${flowLine(L([282, 216], [718, 216]), C.greenLine, 's6-top10', { w: 3.2, dash: '2 14' })}
       ${pathLine(L([280, 228], [720, 228]), C.violetLine, { w: 2.6, op: 0.85, dash: '3 6' })}
       ${flowLine(L([282, 228], [718, 228]), C.violetLine, 's6-top20', { w: 3.2, dash: '2 14' })}`,
      0.12,
      { to: 0.24 },
    )}

    ${at(
      `${pathLine(L(gLane[0], gLane[1]), C.greenLine, { w: 2.6, op: 0.85, dash: '6 6' })}
       ${flowLine(L(gLane[0], gLane[1]), C.greenLine, 's6-v10', { w: 3.6, dash: '2 14' })}
       ${pathLine(L(vLane[0], vLane[1]), C.violetLine, { w: 2.6, op: 0.85, dash: '3 6' })}
       ${flowLine(L(vLane[0], vLane[1]), C.violetLine, 's6-v20', { w: 3.6, dash: '2 14' })}`,
      0.16,
      { to: 0.3 },
    )}

    <g data-pkt="s6-v10" transform="translate(${680} ${284})">${pktChip('VLAN 10', C.green)}</g>
    <g data-pkt="s6-v20" transform="translate(${320} ${276})">${pktChip('VLAN 20', C.violet)}</g>

    ${at(
      `${pathLine(L([503.65, 415.24], [245.65, 217.24]), C.greenLine, { w: 2.4, dash: '5 7', op: 0.55 })}
       ${pathLine(L([496.35, 415.24], [754.35, 217.24]), C.violetLine, { w: 2.4, dash: '5 7', op: 0.55 })}
       ${blockMark(bmG[0], bmG[1], 11)}
       ${blockMark(bmV[0], bmV[1], 11)}`,
      0.3,
      { to: 0.42, rise: true },
    )}

    ${node(S3[0], S3[1], 'S3', { size: 86, nameDy: 52, nameSize: 20 })}
    ${node(S1[0], S1[1], 'S1', { size: 86, nameDy: 52, nameSize: 20 })}
    ${node(S2[0], S2[1], 'S2', { size: 86, nameDy: 52, nameSize: 20, sub: 'traffic for both VLANs' })}

    ${at(chip(500, 180, '802.1Q Trunk · F0/4 ↔ F0/4', { color: C.slateLine, size: 11, h: 24 }), 0.2, { to: 0.32, rise: true })}
    ${at(txt(286, 208, 'F0/4', { size: 11, tone: 'muted', weight: 600, anchor: 'start', mono: true }) + txt(714, 208, 'F0/4', { size: 11, tone: 'muted', weight: 600, anchor: 'end', mono: true }), 0.22, { to: 0.34 })}
    ${at(chip(180, 316, '802.1Q Trunk · F0/1 ↔ F0/3', { color: C.slateLine, size: 11, h: 24 }), 0.22, { to: 0.34, rise: true })}
    ${at(chip(820, 316, '802.1Q Trunk · F0/2 ↔ F0/2', { color: C.slateLine, size: 11, h: 24 }), 0.22, { to: 0.34, rise: true })}

    ${at(chip(378, 360, 'VLAN 10 blocked', { color: C.greenLine, size: 10, h: 22, anchor: 'end' }), 0.36, { to: 0.48, rise: true })}
    ${at(chip(622, 360, 'VLAN 20 blocked', { color: C.violetLine, size: 10, h: 22, anchor: 'start' }), 0.36, { to: 0.48, rise: true })}

    ${at(
      `${chip(446, 388, 'F0/3 · VLAN 20 FWD', { color: C.violet, solid: true, size: 11, h: 23, anchor: 'end' })}
       ${chip(446, 414, 'F0/3 · VLAN 10 BLK', { color: C.greenLine, size: 11, h: 23, anchor: 'end' })}
       ${chip(554, 388, 'F0/2 · VLAN 10 FWD', { color: C.green, solid: true, size: 11, h: 23, anchor: 'start' })}
       ${chip(554, 414, 'F0/2 · VLAN 20 BLK', { color: C.violetLine, size: 11, h: 23, anchor: 'start' })}`,
      0.4,
      { to: 0.52, rise: true },
    )}

    ${geoPath('s6-path10', L(gLane[0], gLane[1]))}
    ${geoPath('s6-path20', L(vLane[0], vLane[1]))}

    ${at(term(8, 452, 372, [
      { t: 'S3(config)# spanning-tree vlan 20 root primary', tone: 'chalk' },
      { t: 'S3(config)# spanning-tree vlan 10 root secondary', tone: 'chalk' },
      { t: '! or: spanning-tree vlan 20 priority 4096', tone: 'dim' },
    ], { title: 'S3 · LOAD-BALANCING CONFIG', size: 12, lh: 19, pad: 11, header: 28 }), 0.42, { to: 0.56, rise: true })}

    ${at(term(620, 452, 364, [
      { t: 'VLAN0010  spanning tree enabled protocol rstp', tone: 'chalk' },
      { t: 'Root ID  Priority 4106  (4096 + 10)', tone: 'gold' },
      { t: 'This bridge is the root', tone: 'mint' },
      { t: 'Fa0/2 · Fa0/4  Desg FWD 19  P2p', tone: 'chalk' },
    ], { title: 'S1 · SHOW SPANNING-TREE VLAN 10', size: 12, lh: 19, pad: 11, header: 28 }), 0.46, { to: 0.6, rise: true })}
  `;

  return {
    svg,
    title: 'SVG diagram of Rapid PVST+ per-VLAN load balancing with S3 and S1 as primary roots for different VLANs',
    desc: 'Rapid PVST+ load balancing across the S3–S1–S2 triangle. S3 is primary root for VLAN 20 and secondary root for VLAN 10; S1 is primary root for VLAN 10 and secondary root for VLAN 20. All three inter-switch links are 802.1Q trunks. On S2, port F0/3 toward S3 forwards VLAN 20 and blocks VLAN 10; port F0/2 toward S1 forwards VLAN 10 and blocks VLAN 20. VLAN 10 traffic travels S2 to S1 (green), VLAN 20 traffic travels S2 to S3 (violet), so both uplinks carry traffic. Configuration: on S3, spanning-tree vlan 20 root primary and spanning-tree vlan 10 root secondary (or spanning-tree vlan 20 priority 4096). S1 output shows VLAN0010 with protocol rstp, Root ID Priority 4106 (priority 4096 sys-id-ext 10), "This bridge is the root", and designated forwarding ports Fa0/2 and Fa0/4 with cost 19.',
    motion(a) {
      fitLoops(a, [
        ['#s6-path10', 0.46, 0.6],
        ['#s6-path20', 0.5, 0.6],
      ]);
      const v10 = a.q('[data-pkt="s6-v10"]');
      const v20 = a.q('[data-pkt="s6-v20"]');
      return (p) => {
        a.flow('[data-flow="s6-top10"]', p, 110);
        a.flow('[data-flow="s6-top20"]', p, 110);
        a.flow('[data-flow="s6-v10"]', p, 160);
        a.flow('[data-flow="s6-v20"]', p, 160);
        const drive = (el: SVGPathElement, path: string, x0: number, y0: number, t0: number) => {
          if (!el) return;
          if (p < t0) {
            a.place(el, x0, y0, { opacity: 0 });
            return;
          }
          const t = a.paced(path, p, { start: t0, loop: true, from: 0.3, to: 0.9 });
          a.along(path, el, t, { opacity: 1, t0: 0.3, t1: 0.9 });
        };
        drive(v10, '#s6-path10', gLane[0][0], gLane[0][1], 0.46);
        drive(v20, '#s6-path20', vLane[0][0], vLane[0][1], 0.5);
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  STEP 7 — MSTP, modes, interoperability and family recap            */
/* ------------------------------------------------------------------ */

function s7(): Scene {
  const vlanChips: [string, number, string][] = [
    ['VLAN 10', 180, C.tealLine],
    ['VLAN 20', 218, C.tealLine],
    ['VLAN 30', 256, C.violetLine],
    ['VLAN 40', 294, C.violetLine],
  ];
  const conn: [string, string, string][] = [
    ['M 140 180 C 220 180, 226 198, 300 198', C.tealLine, 's7-m1'],
    ['M 140 218 C 220 218, 226 214, 300 214', C.tealLine, 's7-m2'],
    ['M 140 256 C 220 256, 226 292, 300 292', C.violetLine, 's7-m3'],
    ['M 140 294 C 220 294, 226 308, 300 308', C.violetLine, 's7-m4'],
  ];

  const mstp = `
    ${card(34, 110, 514, 292, { title: 'MSTP · MULTIPLE VLANS PER INSTANCE', tone: 'teal', header: 34, titleSize: 12, rx: 18 })}
    ${txt(72, 160, 'VLANs', { size: 11, tone: 'muted', weight: 700, anchor: 'start', cap: true })}
    ${vlanChips.map(([label, cy, col]) =>
      `<rect x="54" y="${cy - 15}" width="86" height="30" rx="9" fill="${BG}" stroke="${col}" stroke-width="1.6"/>` +
      `<circle cx="68" cy="${cy}" r="3.6" fill="${col}"/>` +
      txt(78, cy + 4.4, label, { size: 13, tone: 'ink', weight: 700, anchor: 'start' }),
    ).join('')}
    ${conn.map(([d, col, id]) => flowLine(d, col, id, { w: 2.8, dash: '5 7' })).join('')}

    <rect x="302" y="162" width="226" height="86" rx="13" fill="${C.tealLine}" fill-opacity="0.1" stroke="${C.tealLine}" stroke-width="1.8"/>
    ${txt(320, 190, 'Instance 1', { size: 17, tone: 'ink', weight: 700, anchor: 'start' })}
    ${txt(320, 213, 'VLANs 10 + 20', { size: 13, tone: 'muted', weight: 600, anchor: 'start' })}
    ${txt(320, 235, 'one shared tree', { size: 11, tone: 'muted', weight: 600, anchor: 'start' })}
    ${miniTree(484, 206, C.tealLine)}

    <rect x="302" y="264" width="226" height="86" rx="13" fill="${C.violetLine}" fill-opacity="0.1" stroke="${C.violetLine}" stroke-width="1.8"/>
    ${txt(320, 292, 'Instance 2', { size: 17, tone: 'ink', weight: 700, anchor: 'start' })}
    ${txt(320, 315, 'VLANs 30 + 40', { size: 13, tone: 'muted', weight: 600, anchor: 'start' })}
    ${txt(320, 337, 'one shared tree', { size: 11, tone: 'muted', weight: 600, anchor: 'start' })}
    ${miniTree(484, 308, C.violetLine)}

    ${chip(106, 374, 'Per instance', { color: C.teal, solid: true, size: 11, h: 25 })}
    ${chip(273, 374, 'Medium or high resources', { color: C.slate, solid: true, size: 11, h: 25 })}
    ${chip(452, 374, 'Fast convergence', { color: C.green, solid: true, size: 11, h: 25 })}
  `;

  const cmdRow = (y: number, cmd: string, a1: string, a2: string | null) => `
    <rect x="582" y="${y}" width="366" height="28" rx="8" fill="#0f172a"/>
    ${txt(594, y + 19, cmd, { size: 11, tone: 'mint', weight: 600, anchor: 'start', mono: true })}
    ${txt(582, y + 45, a1, { size: 12, tone: 'ink', weight: 600, anchor: 'start' })}
    ${a2 ? txt(582, y + 62, a2, { size: 12, tone: 'muted', weight: 600, anchor: 'start' }) : ''}
  `;

  const modes = `
    ${card(564, 110, 402, 292, { title: 'MODES & COMMANDS', tone: 'slate', header: 34, titleSize: 12, rx: 18 })}
    ${cmdRow(150, 'spanning-tree mode rapid-pvst', 'Rapid PVST+ — RSTP on a per-VLAN basis.', 'Default on a 2960 is PVST+.')}
    ${cmdRow(226, 'spanning-tree link-type point-to-point', 'Designates a port as point-to-point', '(no hub attached).')}
    ${cmdRow(294, 'clear spanning-tree detected-protocols', 'Privileged EXEC command to clear STP.', null)}
    ${chip(582, 370, 'RSTP ↔ 802.1D: interoperates via type 2, v2 BPDUs', { color: ACCENT, size: 10, h: 24, anchor: 'start' })}
  `;

  const mini: [string, string, string, string, string, string][] = [
    ['STP', '802.1D', ACCENT, 'All VLANs', 'Slow', 'Low'],
    ['PVST+', 'Cisco', C.amberLine, 'Per VLAN', 'Slow', 'High'],
    ['RSTP', '802.1w', ACCENT, 'All VLANs', 'Fast', 'Medium'],
    ['Rapid PVST+', 'Cisco', C.amberLine, 'Per VLAN', 'Fast', 'Very high'],
    ['MSTP', '802.1s', ACCENT, 'Per instance', 'Fast', 'Medium/high'],
  ];
  let recapCards = '';
  mini.forEach(([name, std, col, tree, conv, res], i) => {
    const x = 53 + i * 180;
    const y = 460;
    const w = 173;
    const h = 114;
    let s = panelBox(x, y, w, h, { rx: 12, sw: 1.4 });
    s += `<rect x="${x}" y="${y + 14}" width="4" height="${h - 28}" rx="2" fill="${col}"/>`;
    s += txt(x + 14, y + 27, name, { size: 17, tone: 'ink', weight: 700, anchor: 'start' });
    s += txt(x + 14, y + 45, std, { size: 11, tone: 'muted', weight: 600, anchor: 'start' });
    s += `<line x1="${x + 12}" y1="${y + 54}" x2="${x + w - 12}" y2="${y + 54}" stroke="${BORDER}" stroke-width="1" opacity="0.7"/>`;
    const rows: [string, string, string | null][] = [['Tree', tree, null], ['Convergence', conv, conv === 'Fast' ? C.greenLine : C.roseLine], ['Resources', res, null]];
    rows.forEach(([label, val, dot], ri) => {
      const ry = y + 71 + ri * 16;
      s += txt(x + 14, ry, label, { size: 10, tone: 'muted', weight: 600, anchor: 'start' });
      const vSize = val.length > 12 ? 10 : 11;
      const vw = val.length * vSize * 0.6;
      if (dot) s += `<circle cx="${x + w - 12 - vw - 8}" cy="${ry - 3.5}" r="3.2" fill="${dot}"/>`;
      s += txt(x + w - 12, ry, val, { size: vSize, tone: 'ink', weight: 700, anchor: 'end' });
    });
    recapCards += at(s, 0.5 + i * 0.06, { to: 0.62 + i * 0.06, rise: true });
  });

  const recap = `
    ${card(34, 414, 932, 172, { title: 'THE FAMILY AT A GLANCE', tone: 'ink', header: 32, titleSize: 12, rx: 18 })}
    ${recapCards}
  `;

  const svg = `
    ${at(txt(34, 42, 'MSTP · IEEE 802.1s · MODES & INTEROPERABILITY', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.08 })}
    ${at(txt(34, 70, 'Many VLANs, one instance — and how the family fits together', { size: 22, tone: 'ink', weight: 700, anchor: 'start' }), 0.02, { to: 0.1, rise: true })}
    ${at(txt(34, 94, 'MSTP maps VLANs to shared instances; switches pick a mode and still interoperate across varieties.', { size: 14, tone: 'muted', weight: 600, anchor: 'start' }), 0.04, { to: 0.12 })}
    ${at(mstp, 0.04, { to: 0.18, rise: true })}
    ${at(modes, 0.2, { to: 0.34, rise: true })}
    ${recap}
    ${at(txt(500, 604, 'Every variety still builds one loop-free tree: choose scope (VLANs), convergence speed and CPU cost.', { size: 14, tone: 'muted', weight: 600 }), 0.82, { to: 0.95 })}
  `;

  return {
    svg,
    title: 'SVG diagram of MSTP mapping VLANs to shared instances, STP mode commands and a five-variety recap',
    desc: 'MSTP and how the spanning-tree family fits together. IEEE 802.1s MSTP lets multiple VLANs share the same spanning-tree instance: in the illustration VLANs 10 and 20 map to Instance 1 and VLANs 30 and 40 map to Instance 2, giving per-instance tree calculation with medium or high resources and fast convergence. Commands: spanning-tree mode rapid-pvst puts a switch into Rapid PVST+ mode (RSTP on a per-VLAN basis; the default on a 2960 is PVST+); spanning-tree link-type point-to-point designates a port as point-to-point with no hub attached; clear spanning-tree detected-protocols is a privileged EXEC command used to clear detected STP. RSTP interoperates with original 802.1D switches using type 2, version 2 BPDUs. A switch stack also appears as one spanning-tree instance, so switches can be added without affecting the STP diameter (the maximum number of switches data must cross between any two). Recap: STP (802.1D, all VLANs, slow, low), PVST+ (Cisco, per VLAN, slow, high), RSTP (802.1w, all VLANs, fast, medium), Rapid PVST+ (Cisco, per VLAN, fast, very high), MSTP (802.1s, per instance, fast, medium or high).',
    motion(a) {
      return (p) => {
        ['s7-m1', 's7-m2', 's7-m3', 's7-m4'].forEach((id) => a.flow(`[data-flow="${id}"]`, p, 110));
      };
    },
  };
}

/** Tiny three-node tree glyph used inside the MSTP instance boxes. */
function miniTree(cx: number, cy: number, color: string) {
  return `
    <line x1="${cx}" y1="${cy - 14}" x2="${cx - 15}" y2="${cy + 14}" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
    <line x1="${cx}" y1="${cy - 14}" x2="${cx + 15}" y2="${cy + 14}" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
    <line x1="${cx - 15}" y1="${cy + 14}" x2="${cx + 15}" y2="${cy + 14}" stroke="${color}" stroke-width="2" stroke-linecap="round" opacity="0.35"/>
    <circle cx="${cx}" cy="${cy - 14}" r="5" fill="${color}"/>
    <circle cx="${cx - 15}" cy="${cy + 14}" r="5" fill="${color}"/>
    <circle cx="${cx + 15}" cy="${cy + 14}" r="5" fill="${color}"/>
  `;
}

/* ------------------------------------------------------------------ */
/*  Lesson metadata                                                    */
/* ------------------------------------------------------------------ */

export const lesson = {
  id: 'stp-variants',
  title: 'STP Varieties, Standards & Interoperability',
  subtitle: '802.1D, PVST+, RSTP, Rapid PVST+ and MSTP — one loop-free goal, different scope, speed and CPU cost',
  summary:
    'In seven steps with links to IIN3502 Lecture 3, compare IEEE 802.1D STP/CST, Cisco PVST+, RSTP (802.1w), Rapid PVST+ and MSTP (802.1s). See how they calculate trees, converge, interoperate and load-balance across VLANs.',
  era: 'IEEE 802.1D · 802.1w · 802.1s + Cisco PVST+ / Rapid PVST+',
  baseDuration: 8200,
  facts: [
    { label: 'Standards', value: '802.1D STP · 802.1w RSTP · 802.1s MSTP' },
    { label: 'Cisco modes', value: 'PVST+ · Rapid PVST+' },
    { label: 'Tree calculation', value: 'All VLANs · per VLAN · per instance' },
    { label: 'Legacy convergence', value: '30–50 s with default settings' },
    { label: 'RSTP BPDUs', value: 'Type 2, version 2 · 3 missed = lost connectivity' },
    { label: '2960 default mode', value: 'PVST+ · rapid-pvst selects Rapid PVST+' },
  ],
  gaps: [
    'MSTP is covered at the depth of Lecture 3: multiple VLANs sharing one spanning-tree instance, per-instance calculation and medium-or-high resources. MST region configuration, instance numbering and regional root tuning are not in the lecture and are omitted.',
    'The common-spanning-tree panel and the MSTP VLAN-to-instance grouping are illustrative teaching diagrams built only from the lecture’s definitions; the PVST+ load-balancing triangle, commands and show output follow slides 27 and 33–34.',
    'The lecture gives no numeric Rapid PVST+ convergence time (only “Fast” versus 30–50 s for legacy STP with default settings) and no UplinkFast/BackboneFast detail beyond their incompatibility with RSTP switches, so none is stated.',
  ],
  sources: [
    'Lecture 3 — Spanning Tree Protocol (IIN3502_03_STP.pdf), slides 18–20 — types and characteristics of spanning-tree protocols',
    'Lecture 3 — Spanning Tree Protocol (IIN3502_03_STP.pdf), slides 21–22 — PVST+, extended system ID and choosing a root bridge',
    'Lecture 3 — Spanning Tree Protocol (IIN3502_03_STP.pdf), slides 23–29 — RSTP, port states, Rapid PVST+, edge ports and link types',
    'Lecture 3 — Spanning Tree Protocol (IIN3502_03_STP.pdf), slides 32–34 — PortFast/BPDU Guard, PVST+ load balancing and STP mode',
    'Lecture 3 — Spanning Tree Protocol (IIN3502_03_STP.pdf), slide 39 — spanning tree and switch stacks',
  ],
  steps: [
    {
      title: 'Compare five ways to build a spanning tree',
      description:
        'An instance is one calculation of a spanning tree. IEEE 802.1D (1998, updated 2004) defines original STP and one common spanning tree (CST). Cisco PVST+ runs a separate instance per VLAN. Rapid STP (802.1w) uses new port roles and improved BPDU exchange to settle on a tree faster. Cisco Rapid PVST+ runs RSTP per VLAN. MSTP (802.1s) groups VLANs into shared instances.',
      ref: 'L3 STP · slides 18–20',
    },
    {
      title: 'Why a separate tree can use both uplinks',
      description:
        'With one 802.1D tree, every VLAN uses the same path. CPU use stays low, but one uplink here blocks all VLANs, preventing load sharing. Cisco PVST+ calculates a tree for each VLAN. S2 can block VLAN 10 on the same port that forwards VLAN 20. This balances traffic across both uplinks, though many trees can strain the CPU.',
      ref: 'L3 STP · slides 19, 21',
    },
    {
      title: 'How the VLAN number changes the bridge ID',
      description:
        'A bridge ID (BID) combines 2 bytes of priority with a 6-byte MAC address. With the extended system ID, the first 2 bytes split into 4 priority bits and 12 bits for the VLAN number. Each switch now has a distinct BID per VLAN. Add the VLAN number to the configured priority: VLAN 2 gives 32768 + 2 = 32770 by default. VLAN 10 at priority 4096 gives 4106.',
      ref: 'L3 STP · slides 17, 22, 33',
    },
    {
      title: 'How RSTP settles on a tree faster',
      description:
        'Convergence means the switches settle on a tree. With default STP settings this takes 30–50 seconds: the root triggers BPDU messages and switches wait for timers to expire before changing port states. In RSTP (802.1w), every switch automatically sends type 2, version 2 BPDUs. Two new roles provide alternatives: an alternate port backs up a root port, and a backup port backs up a segment’s designated port.',
      ref: 'L3 STP · slides 23–25, 27',
    },
    {
      title: 'When can an RSTP port forward?',
      description:
        'RSTP groups disabled, blocking and listening into discarding. A discarding port stays outside the active tree and learns no MAC addresses. Learning and forwarding retain their names. Full-duplex links between switches or from a device to a switch are point-to-point. Half-duplex hub links are shared. An edge port connects only to an end device, never another switch. It forwards immediately like Cisco PortFast. BPDU Guard disables the port if it receives a BPDU.',
      ref: 'L3 STP · slides 26, 28–29, 32',
    },
    {
      title: 'Follow each VLAN to its own root',
      description:
        'Cisco Rapid PVST+ runs RSTP separately for each VLAN. S1 is primary root for VLAN 10 and S3 for VLAN 20. Each is secondary root for the other VLAN. S2 sends VLAN 10 over F0/2 to S1 and VLAN 20 over F0/3 to S3. Each uplink blocks the other VLAN, so both 802.1Q trunks carry traffic. UplinkFast and BackboneFast are incompatible with RSTP.',
      ref: 'L3 STP · slides 21, 27, 33–34',
    },
    {
      title: 'Group VLANs with MSTP and check switch modes',
      description:
        'MSTP (802.1s) builds one tree per instance. Several VLANs can share an instance. Convergence is fast and resource use is medium to high. A 2960 defaults to PVST+. Use spanning-tree mode rapid-pvst for per-VLAN RSTP, spanning-tree link-type point-to-point for a port without a hub, and clear spanning-tree detected-protocols to clear detected STP. RSTP works with original 802.1D switches. A switch stack appears as one instance, so adding switches to it leaves the STP diameter unchanged.',
      ref: 'L3 STP · slides 19–20, 25–27, 34, 39',
    },
  ],
  render: makeRenderer([s1, s2, s3, s4, s5, s6, s7]),
};
