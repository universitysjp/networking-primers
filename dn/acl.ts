/**
 * Distributed Networks · Access control lists (SURFING on R1 G0/0)
 *
 * Grounded in IIN3502_09_ACL.pdf pp. 19, 26–27, 29 and content/acl.js.
 * The diagram shows the inbound list at R1 G0/0: each test packet leaves the
 * source LAN, enters R1, walks the rules from the top, stops at the first
 * match, and only a permit reaches the route lookup. An unmatched packet
 * reaches the implicit deny and is dropped — nothing is forwarded.
 *
 * The shell owns navigation, step text and playback. Every scene is drawn in
 * a 1000×620 viewBox using the shared diagram tokens.
 */
import { content } from './content/acl.js';
import type { DrawFlow } from './lib/animation.js';
import { animatedLesson, station } from './lib/animation.js';
import { txt, rect, circle, pill, tag, cross, check, router, pc } from './lib/kit.js';

const ROW_X = 486;
const ROW_W = 292;
const PANEL_X = 440;
const PANEL_Y = 50;
const PANEL_W = 354;
const PANEL_H = 550;

const ROWS = [
  {
    id: 'r80',
    num: '1',
    title: 'Permit TCP 80',
    cfg: 'tcp 192.168.10.0/24 any eq 80',
    y: 142,
    h: 124,
  },
  {
    id: 'r443',
    num: '2',
    title: 'Permit TCP 443',
    cfg: 'tcp 192.168.10.0/24 any eq 443',
    y: 296,
    h: 124,
  },
  {
    id: 'deny',
    num: '×',
    title: 'Implicit deny',
    cfg: 'No permit matched',
    y: 448,
    h: 130,
  },
];

type Row = (typeof ROWS)[number];
type RowState = { tone?: string; label?: string; strong?: boolean; dim?: boolean; mark?: string };

// Per-step row emphasis: tone, short status label, and whether the row is a
// strong match/drop, dimmed as skipped, or neutral.
const STATES: Record<string, RowState>[] = [
  {
    r80: { tone: 'sky', label: 'RULE 1', strong: true },
    r443: { tone: 'sky', label: 'RULE 2', strong: true },
    deny: { tone: 'slate', label: 'END' },
  },
  {
    r80: { tone: 'teal', label: 'MATCH → PERMIT', strong: true, mark: 'check' },
    r443: { tone: 'slate', label: 'SKIP', dim: true },
    deny: { tone: 'slate', label: 'SKIP', dim: true },
  },
  {
    r80: { tone: 'slate', label: 'MISS' },
    r443: { tone: 'teal', label: 'MATCH → PERMIT', strong: true, mark: 'check' },
    deny: { tone: 'slate', label: 'SKIP', dim: true },
  },
  {
    r80: { tone: 'slate', label: 'MISS' },
    r443: { tone: 'slate', label: 'MISS' },
    deny: { tone: 'rose', label: 'DROP', strong: true, mark: 'cross' },
  },
];

function rowSvg(row: Row, state: RowState) {
  const { id, num, title, cfg, y, h } = row;
  const { tone = 'slate', label = '', strong = false, dim = false, mark } = state;
  const accent = tone === 'slate' ? 'muted' : tone;
  const solid = strong && tone !== 'slate';
  let s = '';

  if (solid) {
    s += rect(ROW_X - 4, y - 4, ROW_W + 8, h + 8, {
      rx: 21,
      fill: tone,
      stroke: 'none',
      fo: 0.1,
    });
  }
  s += rect(ROW_X, y, ROW_W, h, {
    rx: 17,
    fill: 'panel',
    stroke: accent === 'muted' ? 'border' : accent,
    sw: strong ? 2.6 : 1.6,
    dash: dim ? '6 6' : undefined,
  });
  if (solid) {
    s += rect(ROW_X, y, ROW_W, h, { rx: 17, fill: tone, stroke: 'none', fo: 0.08 });
    s += rect(ROW_X + 3, y + 18, 6, h - 36, { rx: 3, fill: tone, stroke: 'none' });
  }

  const bx = ROW_X + 32;
  const by = y + 34;
  s += solid
    ? circle(bx, by, 17, { fill: tone, stroke: 'none' })
    : circle(bx, by, 17, {
        fill: 'panel',
        stroke: accent === 'muted' ? 'border' : accent,
        sw: 1.8,
      });
  s += txt(bx, by + 6, num, {
    size: 18,
    weight: 700,
    tone: solid ? 'white' : tone === 'slate' ? 'muted' : tone,
  });
  s += txt(ROW_X + 60, y + 41, title, {
    size: 22,
    weight: 700,
    anchor: 'start',
    tone: dim ? 'muted' : 'ink',
  });
  s += txt(ROW_X + 60, y + 64, cfg, {
    size: 11,
    weight: 500,
    anchor: 'start',
    tone: 'muted',
    mono: true,
  });

  const px = ROW_X + ROW_W / 2;
  const py = y + h - 24;
  if (solid) s += pill(px, py, label, { tone, size: 12 });
  else s += tag(px, py, label, { tone: accent === 'muted' ? 'slate' : accent, size: 12 });
  if (mark === 'check') s += check(ROW_X + ROW_W - 28, y + 34, 13, 'teal');
  if (mark === 'cross') s += cross(ROW_X + ROW_W - 28, y + 34, 13);

  return station(id, `<g${dim ? ' opacity="0.4"' : ''}>${s}</g>`);
}

function routeSvg(strong: boolean, dim: boolean) {
  let s = '';
  if (strong) {
    s += rect(834, 154, 144, 160, { rx: 22, fill: 'teal', stroke: 'none', fo: 0.1 });
  }
  s += rect(838, 158, 136, 152, {
    rx: 18,
    fill: 'panel',
    stroke: strong ? 'teal' : 'border',
    sw: strong ? 2.6 : 1.6,
  });
  // Routing-table glyph: header plus three generic route rows.
  s += rect(856, 174, 100, 12, {
    rx: 5,
    fill: strong ? 'teal' : 'slate',
    stroke: 'none',
    fo: strong ? 0.85 : 0.5,
  });
  [194, 214, 234].forEach((gy, i) => {
    s += rect(856, gy, 100, 12, {
      rx: 5,
      fill: strong ? 'teal' : 'slate',
      stroke: 'none',
      fo: 0.16,
    });
    s += circle(864, gy + 6, 2.4, {
      fill: strong ? 'teal' : 'slate',
      stroke: 'none',
      fo: 0.75,
    });
    s += rect(872, gy + 3, i === 2 ? 42 : 60, 6, {
      rx: 3,
      fill: strong ? 'teal' : 'slate',
      stroke: 'none',
      fo: 0.35,
    });
  });
  s += txt(906, 274, 'Route lookup', { size: 17, weight: 700, tone: 'ink' });
  s += txt(906, 294, 'After permit', { size: 12, weight: 600, tone: 'muted' });
  return station('route', `<g${dim ? ' opacity="0.35"' : ''}>${s}</g>`);
}

const panelFrame =
  `<rect x="442" y="55" width="${PANEL_W}" height="${PANEL_H}" rx="22" class="fill-[#0f172a]" fill-opacity="0.06"/>` +
  rect(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, {
    rx: 22,
    fill: 'panel',
    stroke: 'border',
    sw: 2,
  });

const panelHeader = station(
  'surfing',
  rect(456, 64, 322, 56, {
    rx: 15,
    fill: 'accent',
    stroke: 'accent',
    sw: 1.6,
    fo: 0.1,
  }) +
    txt(617, 89, 'SURFING', { size: 24, weight: 800, tone: 'accent', cap: true }) +
    txt(617, 108, 'R1 G0/0 · INBOUND', { size: 11, weight: 700, tone: 'muted', cap: true }),
);

const lanSvg = station(
  'lan',
  pc(100, 204, 'Source LAN', {
    sub: '192.168.10.0/24',
    size: 19,
    subSize: 13,
    w: 78,
  }),
);

const r1Svg = station(
  'r1',
  tag(310, 136, 'SURFING · in', { tone: 'accent', size: 13 }) +
    router(310, 204, 'R1', { sub: 'G0/0', size: 19, subSize: 13, w: 86 }),
);

// Wire paths (shared by the static arrows and the animated packets).
const D_LAN_R1 = 'M150 204 H260';
const D_R1_R80 = 'M358 204 H480';
const D_R80_R443 = 'M486 222 C450 222 450 348 486 348';
const D_R443_DENY = 'M486 376 C450 376 450 496 486 496';
const D_R80_ROUTE = 'M778 196 C806 196 810 218 836 222';
const D_R443_ROUTE = 'M778 350 C814 350 822 312 856 308';

const DRAW_FLOWS: ((flow: DrawFlow) => string)[] = [
  // Read the rules in order (first rule check preview).
  (flow) =>
    flow('HTTP to 80', D_LAN_R1, 0.05, 0.42, 'accent') +
    flow('HTTP to 80', D_R1_R80, 0.44, 0.84, 'accent'),
  // HTTP matches the first rule; route lookup follows.
  (flow) =>
    flow('HTTP to 80', D_LAN_R1, 0.04, 0.26, 'accent') +
    flow('HTTP to 80', D_R1_R80, 0.26, 0.46, 'accent') +
    flow('HTTP to 80', D_R80_ROUTE, 0.54, 0.92, 'teal'),
  // HTTPS misses rule 1, reaches rule 2, matches and is routed.
  (flow) =>
    flow('HTTPS to 443', D_LAN_R1, 0.03, 0.2, 'accent') +
    flow('HTTPS to 443', D_R1_R80, 0.2, 0.36, 'accent') +
    flow('HTTPS to 443', D_R80_R443, 0.4, 0.58, 'accent') +
    flow('HTTPS to 443', D_R443_ROUTE, 0.66, 0.95, 'teal'),
  // Other TCP port misses both permits and stops at the implicit deny.
  (flow) =>
    flow('Other TCP port', D_LAN_R1, 0.03, 0.2, 'accent') +
    flow('Other TCP port', D_R1_R80, 0.2, 0.36, 'accent') +
    flow('Other TCP port', D_R80_R443, 0.4, 0.58, 'accent') +
    flow('Other TCP port', D_R443_DENY, 0.62, 0.9, 'rose'),
];

function draw(i: number, flow: DrawFlow) {
  const step = Math.max(0, Math.min(3, i));
  const states = STATES[step]!;
  const rows = ROWS.map((row) => rowSvg(row, states[row.id]!)).join('');
  const route = routeSvg(step === 1 || step === 2, step === 3);
  return [panelFrame, panelHeader, rows, lanSvg, r1Svg, route, DRAW_FLOWS[step]!(flow)].join('');
}

export const lesson = animatedLesson(content, draw);
