/**
 * Distributed Networks · IIN3502 — Dynamic routing (distance vector)
 *
 * Source-locked to Lecture 5 "Dynamic Routing" (IIN3502_05_Dynamic_Routing.pdf,
 * PDF pp. 12–15). The topology and every routing-table row are taken from the
 * verified slide figures:
 *   p. 12 cold start: R1 2, R2 2, R3 2 routes
 *   p. 13 round 1:    R1 3, R2 4, R3 2 routes (update to R3 still in transit)
 *   p. 14 round 2:    R1 4, R2 4, R3 4 routes (split horizon at R2)
 *   p. 15 converged:  R1 4, R2 4, R3 4 routes, no entries change
 * Flows use the MAP hop labels; hardware uses station(mapNodeId, svg).
 */
import { content } from './content/routing.js';
import { animatedLesson, station } from './lib/animation.js';
import { txt, rect, wire, pill, tag, cross, routerIcon, CHIP, STROKE } from './lib/kit.js';

/* ------------------------------------------------------------------ */
/*  Geometry                                                           */
/* ------------------------------------------------------------------ */

const R = {
  r1: { x: 152, y: 150 },
  r2: { x: 500, y: 150 },
  r3: { x: 848, y: 150 },
};
const N = {
  n1: { x: 60, y: 272 },
  n2: { x: 326, y: 272 },
  n3: { x: 674, y: 272 },
  n4: { x: 940, y: 272 },
};
const HALF_R = { w: 48, h: 29 };
const HALF_N = { w: 52, h: 18 };
const P = { ...R, ...N };
const HALF = { r1: HALF_R, r2: HALF_R, r3: HALF_R, n1: HALF_N, n2: HALF_N, n3: HALF_N, n4: HALF_N };

type Point = { x: number; y: number };
type HalfSize = { w: number; h: number };
type NodeId = keyof typeof P;

function lineOf(a: Point, b: Point, halfA: HalfSize, halfB: HalfSize) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const padA = Math.min(
    halfA.w / Math.max(Math.abs(ux), 1e-6),
    halfA.h / Math.max(Math.abs(uy), 1e-6),
  );
  const padB = Math.min(
    halfB.w / Math.max(Math.abs(ux), 1e-6),
    halfB.h / Math.max(Math.abs(uy), 1e-6),
  );
  return {
    nx: uy,
    ny: -ux,
    x1: a.x + ux * padA,
    y1: a.y + uy * padA,
    x2: b.x - ux * padB,
    y2: b.y - uy * padB,
  };
}

function lineD(a: Point, b: Point, halfA: HalfSize, halfB: HalfSize, off = 0) {
  const g = lineOf(a, b, halfA, halfB);
  return `M${(g.x1 + g.nx * off).toFixed(1)} ${(g.y1 + g.ny * off).toFixed(1)} L${(g.x2 + g.nx * off).toFixed(1)} ${(g.y2 + g.ny * off).toFixed(1)}`;
}

/* ------------------------------------------------------------------ */
/*  Routing tables from the Lecture 5 figures (pp. 12–15)              */
/* ------------------------------------------------------------------ */

const ROUTERS = [
  {
    id: 'r1',
    name: 'R1',
    rows: [
      ['10.1.0.0', 'Fa0/0', 0],
      ['10.2.0.0', 'S0/0/0', 0],
      ['10.3.0.0', 'S0/0/0', 1],
      ['10.4.0.0', 'S0/0/0', 2],
    ],
  },
  {
    id: 'r2',
    name: 'R2',
    rows: [
      ['10.2.0.0', 'S0/0/0', 0],
      ['10.3.0.0', 'S0/0/1', 0],
      ['10.1.0.0', 'S0/0/0', 1],
      ['10.4.0.0', 'S0/0/1', 1],
    ],
  },
  {
    id: 'r3',
    name: 'R3',
    rows: [
      ['10.3.0.0', 'S0/0/1', 0],
      ['10.4.0.0', 'Fa0/0', 0],
      ['10.2.0.0', 'S0/0/1', 1],
      ['10.1.0.0', 'S0/0/1', 2],
    ],
  },
];

// Route counts and newly learned rows (zero-based) for each step.
const STATE = [
  { counts: [2, 2, 2], fresh: [[], [], []] },
  { counts: [3, 4, 2], fresh: [[2], [2, 3], []] },
  { counts: [4, 4, 4], fresh: [[3], [], [2, 3]] },
  { counts: [4, 4, 4], fresh: [[], [], []] },
];

const PHASE = [
  { label: 'Cold start', tone: 'slate', note: 'Directly connected · 0 hops', noteTone: 'teal' },
  { label: 'Round 1', tone: 'blue', note: 'Update to R3 in transit', noteTone: 'amber' },
  { label: 'Round 2', tone: 'blue', note: 'Split horizon · no echo back', noteTone: 'violet' },
  { label: 'Converged', tone: 'green', note: 'No entries change', noteTone: 'green' },
];

/* ------------------------------------------------------------------ */
/*  Static pieces                                                      */
/* ------------------------------------------------------------------ */

const TBL_X = [24, 348, 672];
const TBL_Y = 326;
const TBL_W = 304;
const TBL_H = 266;

function headerStrip(i: number) {
  const ph = PHASE[i]!;
  const st = STATE[i]!;
  let s = `<rect x="26" y="25" width="952" height="58" rx="16" class="fill-[#0f172a]" fill-opacity="0.06"/>`;
  s += rect(24, 20, 952, 58, { rx: 16, fill: 'panel', stroke: 'border', sw: 1.5 });
  s += pill(42, 49, ph.label, { tone: ph.tone, size: 15, h: 31, anchor: 'start' });
  let cx = 204;
  for (let r = 0; r < 3; r++) {
    const changed = i === 3 ? false : i === 0 ? true : st.fresh[r]!.length > 0;
    const tone = i === 3 ? 'green' : changed ? 'blue' : 'slate';
    s += pill(cx, 49, `${ROUTERS[r]!.name} · ${st.counts[r]} routes`, {
      tone,
      size: 13,
      h: 28,
      anchor: 'start',
    });
    cx += 144;
  }
  s += tag(958, 49, ph.note, { tone: ph.noteTone, size: 13, h: 28, anchor: 'end' });
  return s;
}

function routerStation(id: keyof typeof R, name: string) {
  const p = R[id];
  let s = routerIcon(p.x, p.y, { w: 96, tone: 'ink' });
  s += txt(p.x, p.y + 64, name, { size: 21, weight: 700 });
  return station(id, s);
}

function networkStation(id: keyof typeof N, label: string) {
  const p = N[id];
  let s = `<rect x="${p.x - 51}" y="${p.y - 15}" width="104" height="36" rx="18" class="fill-[#0f172a]" fill-opacity="0.06"/>`;
  s += rect(p.x - 52, p.y - 18, 104, 36, {
    rx: 18,
    fill: 'accent',
    stroke: 'accent',
    sw: 1.6,
    fo: 0.09,
  });
  s += txt(p.x, p.y + 5, label, { size: 15, weight: 700, mono: true });
  return station(id, s);
}

function interfaceLabels() {
  const labels = [
    ['Fa0/0', 82, 202],
    ['S0/0/0', 240, 174],
    ['S0/0/0', 420, 174],
    ['S0/0/1', 580, 174],
    ['S0/0/1', 760, 174],
    ['Fa0/0', 918, 202],
  ] as const;
  return labels
    .map(([label, x, y]) => txt(x, y, label, { size: 12, tone: 'muted', weight: 600, mono: true }))
    .join('');
}

function tablePanel(i: number, rIdx: number) {
  const x = TBL_X[rIdx]!;
  const y = TBL_Y;
  const w = TBL_W;
  const h = TBL_H;
  const info = ROUTERS[rIdx]!;
  const st = STATE[i]!;
  const count = st.counts[rIdx]!;
  const fresh = st.fresh[rIdx]!;
  const tone = i === 3 ? 'green' : i === 0 || fresh.length > 0 ? 'blue' : 'slate';
  let s = `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="16" class="fill-[#0f172a]" fill-opacity="0.07"/>`;
  s += rect(x, y, w, h, { rx: 16, fill: 'panel', stroke: 'border', sw: 1.6 });
  s += `<path d="M${x + 16} ${y} H${x + w - 16} A16 16 0 0 1 ${x + w} ${y + 16} V${y + 36} H${x} V${y + 16} A16 16 0 0 1 ${x + 16} ${y} Z" class="${CHIP[tone]}"/>`;
  s += txt(x + 14, y + 23, `${info.name} · ROUTING TABLE`, {
    size: 13,
    tone: 'white',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  s += txt(x + w - 14, y + 23, `${count} routes`, {
    size: 13,
    tone: 'white',
    weight: 700,
    anchor: 'end',
  });
  s += txt(x + 16, y + 58, 'Network', {
    size: 12,
    tone: 'muted',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  s += txt(x + 116, y + 58, 'Interface', {
    size: 12,
    tone: 'muted',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  s += txt(x + 254, y + 58, 'Hop', {
    size: 12,
    tone: 'muted',
    weight: 700,
    anchor: 'middle',
    cap: true,
  });
  s += `<line x1="${x + 12}" y1="${y + 68}" x2="${x + w - 12}" y2="${y + 68}" class="${STROKE.border}" stroke-width="1.2"/>`;
  const top = y + 76;
  const rowH = 44;
  for (let r = 0; r < 4; r++) {
    const ry = top + r * rowH;
    const row = info.rows[r]!;
    const visible = r < count;
    const isNew = fresh.includes(r);
    if (isNew) {
      s += rect(x + 6, ry + 2, w - 12, rowH - 4, {
        rx: 8,
        fill: 'accent',
        stroke: 'none',
        fo: 0.12,
      });
      s += rect(x + 1, ry + 8, 5, rowH - 16, { rx: 2.5, fill: 'accent', stroke: 'none' });
    } else if (visible) {
      s += rect(x + 6, ry + 2, w - 12, rowH - 4, { rx: 8, fill: 'bg', stroke: 'none' });
    }
    s += `<line x1="${x + 12}" y1="${ry + rowH}" x2="${x + w - 12}" y2="${ry + rowH}" class="${STROKE.border}" stroke-width="1" stroke-opacity="0.55"/>`;
    if (visible) {
      s += txt(x + 18, ry + 27, row[0], {
        size: 15,
        tone: isNew ? 'accent' : 'ink',
        weight: 700,
        mono: true,
        anchor: 'start',
      });
      s += txt(x + 116, ry + 27, row[1], {
        size: 14,
        tone: isNew ? 'ink' : 'muted',
        weight: isNew ? 700 : 500,
        mono: true,
        anchor: 'start',
      });
      s += txt(x + 254, ry + 27, String(row[2]), {
        size: 15,
        tone: 'ink',
        weight: 700,
        mono: true,
        anchor: 'middle',
      });
    }
  }
  return s;
}

// Round 2: split horizon at R2 — learned routes are not sent back out the
// interface they arrived on (10.1.0.0 via S0/0/0, 10.4.0.0 via S0/0/1).
function splitHorizonPanel() {
  let s = `<rect x="396" y="236" width="212" height="72" rx="12" class="fill-[#0f172a]" fill-opacity="0.06"/>`;
  s += rect(394, 232, 212, 72, { rx: 12, fill: 'panel', stroke: 'border', sw: 1.5 });
  s += txt(408, 252, 'SPLIT HORIZON · R2', {
    size: 11,
    tone: 'accent',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  for (const [net, intf, y] of [
    ['10.1.0.0', 'S0/0/0', 273],
    ['10.4.0.0', 'S0/0/1', 296],
  ] as const) {
    s += txt(408, y, net, { size: 13, tone: 'ink', weight: 700, mono: true, anchor: 'start' });
    s += wire(`M478 ${y - 5} L506 ${y - 5}`, { tone: 'rose', w: 2, dash: '4 4', arrow: true });
    s += cross(492, y - 5, 8);
    s += txt(516, y, intf, { size: 12, tone: 'muted', weight: 600, mono: true, anchor: 'start' });
  }
  return s;
}

/* ------------------------------------------------------------------ */
/*  Lesson scenes                                                      */
/* ------------------------------------------------------------------ */

export const lesson = animatedLesson(content, (i, flow) => {
  const hop = (label: string, from: NodeId, to: NodeId, start: number, end: number, tone = 'teal', off = 0) =>
    flow(label, lineD(P[from], P[to], HALF[from], HALF[to], off), start, end, tone);

  let s = headerStrip(i);

  // Physical topology: R1 — 10.2.0.0 — R2 — 10.3.0.0 — R3 with end LANs.
  for (const [a, b] of [
    ['r1', 'n1'],
    ['r1', 'n2'],
    ['r2', 'n2'],
    ['r2', 'n3'],
    ['r3', 'n3'],
    ['r3', 'n4'],
  ] as const) {
    s += wire(lineD(P[a], P[b], HALF[a], HALF[b]), { tone: 'ink', w: 2.4, op: 0.42 });
  }

  // Step flows — labels and beat order match the MAP scene for the same step.
  if (i === 0) {
    // Cold start: each router discovers its directly connected networks.
    s += hop('10.1.0.0', 'r1', 'n1', 0.04, 0.28);
    s += hop('10.2.0.0', 'r1', 'n2', 0.04, 0.28);
    s += hop('10.2.0.0', 'r2', 'n2', 0.3, 0.54);
    s += hop('10.3.0.0', 'r2', 'n3', 0.3, 0.54);
    s += hop('10.3.0.0', 'r3', 'n3', 0.56, 0.8);
    s += hop('10.4.0.0', 'r3', 'n4', 0.56, 0.8);
  } else if (i === 1) {
    // Round 1: R1 and R3 send updates; R2 learns 10.1.0.0 and 10.4.0.0;
    // R2 passes 10.3.0.0 to R1 and starts 10.1.0.0 toward R3 (in transit).
    s += hop('Route update', 'r1', 'n2', 0.02, 0.16, 'accent', 6);
    s += hop('Route update', 'r3', 'n3', 0.02, 0.16, 'accent');
    s += hop('10.1.0.0', 'n2', 'r2', 0.2, 0.36, 'teal', 6);
    s += hop('10.4.0.0', 'n3', 'r2', 0.2, 0.36, 'teal', 6);
    s += hop('10.3.0.0', 'r2', 'n2', 0.4, 0.56, 'teal', 6);
    s += hop('10.1.0.0', 'r2', 'n3', 0.4, 0.58, 'teal', 6);
    s += hop('10.3.0.0', 'n2', 'r1', 0.6, 0.78, 'teal', 6);
  } else if (i === 2) {
    // Round 2: R2 passes each end network to the opposite neighbour; R3
    // also receives 10.2.0.0 from R2 at one hop.
    s += hop('10.4.0.0', 'r2', 'n2', 0.04, 0.2, 'teal');
    s += hop('10.1.0.0', 'r2', 'n3', 0.04, 0.2, 'teal');
    s += hop('10.4.0.0', 'n2', 'r1', 0.24, 0.4, 'teal');
    s += hop('10.1.0.0', 'n3', 'r3', 0.24, 0.4, 'teal');
    s += hop('10.2.0.0', 'r2', 'n3', 0.46, 0.6, 'teal');
    s += hop('10.2.0.0', 'n3', 'r3', 0.66, 0.82, 'teal');
  } else {
    // Converged: neighbours trade routing updates; no table entry changes.
    s += hop('Route update', 'r1', 'n2', 0.03, 0.18, 'accent', 6);
    s += hop('Route update', 'r3', 'n3', 0.03, 0.18, 'accent', 6);
    s += hop('Route update', 'n2', 'r2', 0.24, 0.4, 'accent', 6);
    s += hop('Route update', 'n3', 'r2', 0.24, 0.4, 'accent', 6);
    s += hop('Route update', 'r2', 'n2', 0.46, 0.62, 'accent', 6);
    s += hop('Route update', 'r2', 'n3', 0.46, 0.62, 'accent', 6);
    s += hop('Route update', 'n2', 'r1', 0.66, 0.84, 'accent', 6);
    s += hop('Route update', 'n3', 'r3', 0.66, 0.84, 'accent', 6);
  }

  s += interfaceLabels();

  // Hardware stations.
  s += routerStation('r1', 'R1');
  s += routerStation('r2', 'R2');
  s += routerStation('r3', 'R3');
  s += networkStation('n1', '10.1.0.0');
  s += networkStation('n2', '10.2.0.0');
  s += networkStation('n3', '10.3.0.0');
  s += networkStation('n4', '10.4.0.0');

  // Round callouts.
  if (i === 1) {
    s += tag(674, 305, 'in transit', { tone: 'amber', size: 11, h: 22 });
  }
  if (i === 2) {
    s += splitHorizonPanel();
  }

  // Real routing tables per router, one panel each.
  s += tablePanel(i, 0);
  s += tablePanel(i, 1);
  s += tablePanel(i, 2);

  return s;
});
