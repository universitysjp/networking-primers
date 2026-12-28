/**
 * Distributed Networks · IIN3502 — First-hop redundancy (HSRP)
 *
 * Source-locked to Lecture 4 "Link Aggregation & FHRP" (IIN3502_04_Link_Aggregation_FHRP.pdf,
 * PDF pp. 26–27, 29, 31–32, 35) and the lesson content in dn/content/hsrp.js.
 * The diagram shows R1 handing the shared virtual gateway to R2 while the LAN host
 * keeps 172.16.10.1 as its default gateway. All flows use the MAP hop labels and
 * all hardware is wrapped in station(mapNodeId, svg).
 */
import { content } from './content/hsrp.js';
import type { DrawFlow } from './lib/animation.js';
import { animatedLesson, station } from './lib/animation.js';
import {
  txt,
  rect,
  wire,
  pill,
  tag,
  cross,
  card,
  routerIcon,
  switchIcon,
  pcIcon,
  cloud,
} from './lib/kit.js';

/* ------------------------------------------------------------------ */
/*  Layout and helpers                                                 */
/* ------------------------------------------------------------------ */

const HOST = { x: 96, y: 498 };
const SW = { x: 256, y: 426 };
const VR = { x: 450, y: 344 };
const R1 = { x: 652, y: 228 };
const R2 = { x: 652, y: 460 };
const REMOTE = { x: 864, y: 344 };

const PAD = { host: 44, sw: 52, vr: 66, r: 58, remote: 104 };

type Point = { x: number; y: number };

// Theme-safe solid chip: accent maps to the fixed deep blue so white text reads in dark mode.
const chip = (cx: number, cy: number, label: string, o: { tone?: string; size?: number; h?: number } = {}) =>
  pill(cx, cy, label, { ...o, tone: o.tone === 'accent' ? 'blue' : o.tone });

function clip(a: Point, b: Point, padA: number, padB: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  return {
    ux,
    uy,
    nx: uy,
    ny: -ux,
    x1: a.x + ux * padA,
    y1: a.y + uy * padA,
    x2: b.x - ux * padB,
    y2: b.y - uy * padB,
  };
}

function pathD(a: Point, b: Point, padA: number, padB: number, off = 0) {
  const p = clip(a, b, padA, padB);
  return `M${(p.x1 + p.nx * off).toFixed(1)} ${(p.y1 + p.ny * off).toFixed(1)} L${(p.x2 + p.nx * off).toFixed(1)} ${(p.y2 + p.ny * off).toFixed(1)}`;
}

// Attach a label chip to the flow group so the arrow and its caption inspect together.
function addFlow(flow: DrawFlow, label: string, d: string, start: number, end: number, tone: string, chipPos: Point | null, chipTone?: string) {
  let out = flow(label, d, start, end, tone);
  if (!chipPos) return out;
  const badge = chip(chipPos.x, chipPos.y, label, {
    tone: chipTone || (tone === 'accent' ? 'blue' : tone),
    size: 12,
    h: 24,
  });
  return out.replace(/<\/g>$/, () => `${badge}</g>`);
}

/* ------------------------------------------------------------------ */
/*  Static architecture pieces                                         */
/* ------------------------------------------------------------------ */

function factsCard() {
  let s = card(24, 20, 452, 80, {
    tone: 'blue',
    title: 'HSRP · VERSION 2 · GROUP 1',
    header: 28,
    titleSize: 11,
    rx: 16,
  });
  s += txt(42, 65, 'VIRTUAL IPv4', {
    size: 11,
    tone: 'muted',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  s += txt(42, 87, '172.16.10.1', {
    size: 19,
    tone: 'accent',
    weight: 700,
    mono: true,
    anchor: 'start',
  });
  s += txt(258, 65, 'VIRTUAL MAC', {
    size: 11,
    tone: 'muted',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  s += txt(258, 87, '0000.0c9f.f001', {
    size: 18,
    tone: 'ink',
    weight: 700,
    mono: true,
    anchor: 'start',
  });
  return s;
}

function timersCard(i: number) {
  const filled = i === 0 ? 10 : i === 1 ? 3 : 0;
  const fillTone = i === 0 ? 'teal' : i === 1 ? 'amber' : 'slate';
  const status =
    i === 0
      ? { label: 'R1 hello', tone: 'teal' }
      : i === 1
        ? { label: 'Hold timer', tone: 'amber' }
        : { label: '10 s elapsed', tone: 'rose' };
  let s = card(492, 20, 484, 80, {
    tone: 'blue',
    title: 'HELLO 3 s · HOLD 10 s',
    header: 28,
    titleSize: 11,
    rx: 16,
  });
  const barX = 508;
  const barW = 256;
  const gap = 4;
  const segW = (barW - gap * 9) / 10;
  for (let n = 0; n < 10; n++) {
    const x = barX + n * (segW + gap);
    if (n < filled) {
      s += rect(x, 66, segW, 16, { rx: 4, fill: fillTone, stroke: 'none' });
    } else {
      s += rect(x, 66, segW, 16, { rx: 4, fill: 'bg', stroke: 'border', sw: 1.2 });
    }
  }
  s += tag(960, 73, status.label, { tone: status.tone, size: 12, h: 25, anchor: 'end' });
  return s;
}

function linkWire(a: Point, b: Point, padA: number, padB: number, failed: boolean) {
  const d = pathD(a, b, padA, padB);
  if (!failed) return wire(d, { tone: 'ink', w: 2.6, op: 0.45 });
  return wire(d, { tone: 'rose', w: 2.4, dash: '7 7', op: 0.72 });
}

function hostStation() {
  let s = pcIcon(HOST.x, HOST.y, { w: 78, tone: 'ink' });
  s += txt(HOST.x, HOST.y + 66, 'LAN host', { size: 20, weight: 700 });
  s += tag(HOST.x, HOST.y + 92, '172.16.10.1', { tone: 'accent', size: 13, h: 27 });
  return station('host', s);
}

function switchStation() {
  let s = switchIcon(SW.x, SW.y, { w: 96, tone: 'ink' });
  s += txt(SW.x, SW.y + 60, 'LAN switch', { size: 20, weight: 700 });
  return station('sw', s);
}

function virtualStation() {
  // Dashed halo marks the shared virtual router that both physical routers back up.
  let s = rect(VR.x - 66, VR.y - 44, 132, 88, {
    rx: 20,
    fill: 'accent',
    stroke: 'accent',
    sw: 1.8,
    fo: 0.07,
    dash: '6 6',
  });
  s += routerIcon(VR.x, VR.y, { w: 94, tone: 'ink' });
  s += txt(VR.x, VR.y + 64, 'Virtual router', { size: 20, weight: 700 });
  s += txt(VR.x, VR.y + 90, '172.16.10.1', { size: 16, tone: 'accent', weight: 700, mono: true });
  s += txt(VR.x, VR.y + 112, '0000.0c9f.f001', {
    size: 14,
    tone: 'muted',
    weight: 600,
    mono: true,
  });
  return station('vr', s);
}

function r1Station(r1Active: boolean) {
  let s = '';
  if (r1Active) {
    s += routerIcon(R1.x, R1.y, { w: 102, tone: 'teal', halo: true });
  } else {
    s += `<g opacity="0.36">${routerIcon(R1.x, R1.y, { w: 102, tone: 'muted' })}</g>`;
    s += cross(R1.x + 35, R1.y + 20, 13);
  }
  s += txt(R1.x, R1.y - 42, 'R1', { size: 22, weight: 700 });
  s += chip(R1.x, R1.y - 76, r1Active ? 'Active' : 'Offline', {
    tone: r1Active ? 'teal' : 'rose',
    size: 13,
    h: 28,
  });
  s += txt(R1.x, R1.y - 104, '172.16.10.2 · priority 150', {
    size: 13,
    tone: 'muted',
    weight: 600,
  });
  return station('r1', s);
}

function r2Station(r2Active: boolean) {
  let s = r2Active
    ? routerIcon(R2.x, R2.y, { w: 102, tone: 'teal', halo: true })
    : routerIcon(R2.x, R2.y, { w: 102, tone: 'ink' });
  s += txt(R2.x, R2.y + 56, 'R2', { size: 22, weight: 700 });
  s += chip(R2.x, R2.y + 84, r2Active ? 'Active' : 'Standby', {
    tone: r2Active ? 'teal' : 'amber',
    size: 13,
    h: 28,
  });
  s += txt(R2.x, R2.y + 112, '172.16.10.3 · priority 100', {
    size: 13,
    tone: 'muted',
    weight: 600,
  });
  return station('r2', s);
}

function remoteStation() {
  return station(
    'remote',
    cloud(REMOTE.x, REMOTE.y, 'Remote network', { w: 226, h: 114, tone: 'ink', labelSize: 18 }),
  );
}

/* ------------------------------------------------------------------ */
/*  Lesson scenes                                                      */
/* ------------------------------------------------------------------ */

export const lesson = animatedLesson(content, (i, flow) => {
  const r1Active = i === 0;
  const r2Active = i >= 2;
  let s = factsCard() + timersCard(i);

  // Physical wires. After R1 fails, its links turn dashed and crossed out.
  s += linkWire(HOST, SW, PAD.host, PAD.sw, false);
  s += linkWire(SW, VR, PAD.sw, PAD.vr, false);
  s += linkWire(VR, R1, PAD.vr, PAD.r, !r1Active);
  s += linkWire(VR, R2, PAD.vr, PAD.r, false);
  s += linkWire(R1, REMOTE, PAD.r, PAD.remote, !r1Active);
  s += linkWire(R2, REMOTE, PAD.r, PAD.remote, false);

  // Hello link between the two routers.
  if (r1Active) {
    s += wire('M646 270 L646 418', { tone: 'muted', w: 1.8, dash: '4 6', op: 0.65 });
    s += wire('M658 270 L658 418', { tone: 'muted', w: 1.8, dash: '4 6', op: 0.65 });
  } else {
    s += wire('M652 262 L652 426', { tone: 'rose', w: 2.2, dash: '6 7', op: 0.65 });
    s += cross(652, 344, 11);
  }

  // Cross marks on the two failed R1 links.
  if (!r1Active) {
    const vrToR1 = clip(VR, R1, PAD.vr, PAD.r);
    s += cross((vrToR1.x1 + vrToR1.x2) / 2, (vrToR1.y1 + vrToR1.y2) / 2, 11);
    const r1ToRemote = clip(R1, REMOTE, PAD.r, PAD.remote);
    s += cross((r1ToRemote.x1 + r1ToRemote.x2) / 2, (r1ToRemote.y1 + r1ToRemote.y2) / 2, 11);
  }

  // Hardware stations.
  s += hostStation();
  s += switchStation();
  s += virtualStation();
  s += r1Station(r1Active);
  s += r2Station(r2Active);
  s += remoteStation();

  // Flows and travelling packets, using only labels present in this step's MAP beats.
  const hostToSw = pathD(HOST, SW, PAD.host, PAD.sw);
  const swToVr = pathD(SW, VR, PAD.sw, PAD.vr);

  if (i === 0) {
    s += addFlow(flow, '172.16.10.1', hostToSw, 0.02, 0.26, 'accent', { x: 146, y: 434 });
    s += addFlow(flow, '172.16.10.1', swToVr, 0.14, 0.42, 'accent', { x: 330, y: 360 });
    s += addFlow(flow, 'Virtual MAC', pathD(VR, R1, PAD.vr, PAD.r), 0.34, 0.64, 'violet', {
      x: 580,
      y: 308,
    });
    s += addFlow(flow, 'Via R1', pathD(R1, REMOTE, PAD.r, PAD.remote), 0.56, 0.88, 'teal', {
      x: 750,
      y: 254,
    });
    s += addFlow(
      flow,
      'HSRP hello',
      'M646 274 L646 414',
      0.24,
      0.68,
      'amber',
      {
        x: 584,
        y: 360,
      },
      'amber',
    );
    s += flow('HSRP hello', 'M658 414 L658 274', 0.44, 0.9, 'amber');
  } else if (i === 1) {
    s += addFlow(flow, '172.16.10.1', hostToSw, 0.04, 0.42, 'accent', { x: 146, y: 434 });
    s += addFlow(flow, '172.16.10.1', swToVr, 0.26, 0.76, 'accent', { x: 330, y: 360 });
  } else if (i === 2) {
    // R2 takes over both virtual addresses: two parallel lanes VR → R2.
    s += addFlow(flow, 'Virtual MAC', pathD(VR, R2, PAD.vr, PAD.r, 12), 0.06, 0.52, 'violet', {
      x: 572,
      y: 342,
    });
    s += addFlow(flow, '172.16.10.1', pathD(VR, R2, PAD.vr, PAD.r, -12), 0.46, 0.92, 'accent', {
      x: 534,
      y: 482,
    });
  } else {
    s += addFlow(flow, '172.16.10.1', hostToSw, 0.02, 0.24, 'accent', { x: 146, y: 434 });
    s += addFlow(flow, '172.16.10.1', swToVr, 0.14, 0.38, 'accent', { x: 330, y: 360 });
    s += addFlow(flow, 'Via R2', pathD(VR, R2, PAD.vr, PAD.r), 0.34, 0.62, 'teal', {
      x: 600,
      y: 370,
    });
    s += addFlow(flow, 'Via R2', pathD(R2, REMOTE, PAD.r, PAD.remote), 0.56, 0.88, 'teal', {
      x: 752,
      y: 464,
    });
  }

  return s;
});
