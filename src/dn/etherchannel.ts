import { txt, rect, circle, wire, line, pill, tag, cross } from './lib/kit.js';
import { icon } from '../utils/diagram-icons.js';
import { content } from './content/etherchannel.js';
import type { DrawFlow } from './lib/animation.js';
import { animatedLesson, station } from './lib/animation.js';

/* ================================================================== */
/*  EtherChannel — parallel links, LACP, load sharing and failover     */
/*  IIN3502 Lecture 4 (Link Aggregation & FHRP), pp. 2–7, 11–15, 18    */
/*  Stable 1000×620 schematic; flows follow the map hop labels.        */
/* ================================================================== */

const IC_TONE = {
  ink: 'text-[var(--text,#0f172a)]',
  accent: 'text-[var(--accent,#2563eb)]',
  muted: 'text-[var(--muted,#64748b)]',
  teal: 'text-[#0d9488]',
  sky: 'text-[#0284c7]',
  amber: 'text-[#b45309]',
  violet: 'text-[#7c3aed]',
  rose: 'text-[#e11d48]',
  slate: 'text-[#64748b]',
  white: 'text-white',
};

type Chip = { x: number; y: number; tone?: string; size?: number; h?: number };
type Panel = { header: string; action: string; sub: string; status: string; tone: string; statusSize?: number };

const ic = (name: string, x: number, y: number, size = 44, tone: keyof typeof IC_TONE = 'ink') =>
  `<g class="${IC_TONE[tone] || IC_TONE.ink}">${icon(name, x, y, size)}</g>`;

const shadow = (x: number, y: number, w: number, h: number, rx: number) =>
  `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="${rx}" class="fill-[#0f172a]" fill-opacity="0.08"/>`;

function panelBox(x: number, y: number, w: number, h: number) {
  return (
    shadow(x, y, w, h, 18) + rect(x, y, w, h, { rx: 18, fill: 'panel', stroke: 'border', sw: 1.6 })
  );
}

function switchTile(cx: number, cy: number, name: string, o: { sub?: string; subTone?: string; portSide?: number; topPortTone?: string } = {}) {
  const { sub = '', subTone = 'accent', portSide = 1, topPortTone = 'accent' } = o;
  const w = 174;
  const h = 112;
  const x = cx - w / 2;
  const y = cy - h / 2;
  let s = shadow(x, y, w, h, 18);
  s += rect(x, y, w, h, { rx: 18, fill: 'panel', stroke: 'accent', sw: 2 });
  s += ic('switch', cx, cy - 16, 44, 'accent');
  s += txt(cx, cy + 21, name, { size: 16, weight: 700 });
  if (sub) s += pill(cx, cy + 41, sub, { tone: subTone, size: 11, h: 23 });
  const px = cx + portSide * (w / 2);
  s += circle(px, 294, 5, { fill: topPortTone, stroke: 'panel', sw: 1.6 });
  s += circle(px, 346, 5, { fill: 'accent', stroke: 'panel', sw: 1.6 });
  return s;
}

function ecPanel({ header, action, sub, status, tone, statusSize = 13 }: Panel) {
  const x = 240;
  const y = 40;
  const w = 520;
  const h = 132;
  let s = panelBox(x, y, w, h);
  s += txt(x + 22, y + 27, header, {
    size: 11,
    tone: 'accent',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  s += txt(x + 22, y + 61, action, { size: 20, weight: 700, anchor: 'start' });
  s += txt(x + 22, y + 89, sub, { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
  s += pill(x + w - 84, y + 52, status, {
    tone,
    size: statusSize,
    h: statusSize + 19,
  });
  return s;
}

// Append the label chip to the flow group so arrow and label stay one target.
function addFlow(flow: DrawFlow, label: string, d: string, start: number, end: number, tone: string, chip?: Chip) {
  let out = flow(label, d, start, end, tone);
  if (!chip) return out;
  const badge = pill(chip.x, chip.y, label, {
    tone: chip.tone || tone,
    size: chip.size || 11,
    h: chip.h || 24,
  });
  return out.replace(/<\/g>$/, () => `${badge}</g>`);
}

// Two physical members between the switches. Paths match the map lanes:
// Link 1 is -18 and Link 2 is +18 in Switch 1 → Switch 2 direction.
const L1 = 'M270 294 Q500 188 730 294';
const L2 = 'M270 346 Q500 454 730 346';
const L1_REQ = 'M276 290 Q500 180 724 290';
const L1_REPLY = 'M724 298 Q500 196 276 298';
const L2_A = 'M276 341 Q500 444 724 341';
const L2_B = 'M276 351 Q500 464 724 351';
const L1_FLOW = 'M276 294 Q500 188 724 294';
const L2_FLOW = 'M276 346 Q500 454 724 346';

const PANELS = [
  {
    header: 'STP · REDUNDANT LINKS',
    action: 'Separate links',
    sub: 'User traffic takes link 1 only',
    status: 'STP BLOCKED',
    tone: 'rose',
    statusSize: 11,
  },
  {
    header: 'LACP · ACTIVE ↔ PASSIVE',
    action: 'Active → Passive',
    sub: 'Active asks, Passive replies',
    status: 'LACP',
    tone: 'blue',
  },
  {
    header: 'PORT CHANNEL · LOAD SHARING',
    action: 'Share the load',
    sub: 'Conversation A uses link 1, B uses link 2',
    status: 'PORT CHANNEL',
    tone: 'blue',
  },
  {
    header: 'LINK FAILURE · PORT CHANNEL',
    action: 'Link 1 fails',
    sub: 'Conversation A joins B on link 2',
    status: 'A + B',
    tone: 'teal',
    statusSize: 15,
  },
];

export const lesson = animatedLesson(content, (i, flow) => {
  const fl = (label: string, d: string, start: number, end: number, tone: string, chip?: Chip) => addFlow(flow, label, d, start, end, tone, chip);

  let s = ecPanel(PANELS[i]!);

  // Physical links behind the flows
  if (i === 3) {
    s += wire(L1, { tone: 'rose', w: 3, dash: '7 6', op: 0.85 });
    s += wire(L2, { tone: 'muted', w: 4.2, op: 0.55 });
  } else if (i === 0) {
    s += wire(L1, { tone: 'muted', w: 4.2, op: 0.55 });
    s += wire(L2, { tone: 'rose', w: 3, dash: '7 6', op: 0.85 });
  } else if (i === 1) {
    s += wire(L1, { tone: 'muted', w: 4.2, op: 0.55 });
    s += wire(L2, { tone: 'muted', w: 3, op: 0.75 });
  } else {
    s += wire(L1, { tone: 'muted', w: 4.2, op: 0.55 });
    s += wire(L2, { tone: 'muted', w: 4.2, op: 0.55 });
  }

  // Step flows
  if (i === 0) {
    s += fl('Conversation A', L1_FLOW, 0.15, 0.85, 'violet', { x: 530, y: 210, tone: 'violet' });
  } else if (i === 1) {
    s += fl('LACP request', L1_REQ, 0.08, 0.46, 'accent', { x: 455, y: 210, tone: 'blue' });
    s += fl('LACP reply', L1_REPLY, 0.54, 0.92, 'teal', { x: 558, y: 274, tone: 'teal' });
  } else if (i === 2) {
    s += fl('Conversation A', L1_FLOW, 0.06, 0.42, 'violet', { x: 530, y: 210, tone: 'violet' });
    s += fl('Conversation B', L2_FLOW, 0.54, 0.9, 'teal', { x: 540, y: 452, tone: 'teal' });
  } else {
    s += fl('Conversation A', L2_A, 0.06, 0.42, 'violet', { x: 415, y: 358, tone: 'violet' });
    s += fl('Conversation B', L2_B, 0.54, 0.9, 'teal', { x: 555, y: 452, tone: 'teal' });
  }

  // Logical port channel bracket
  if (i >= 1) {
    const dashed = i === 1;
    const dash = dashed ? '4 5' : undefined;
    if (i !== 3) {
      s += line(500, 306, 500, 247, {
        tone: 'accent',
        w: dashed ? 1.8 : 2.4,
        dash,
        op: dashed ? 0.85 : 1,
      });
      s += circle(500, 243, 3.6, { fill: 'accent', stroke: 'none' });
    }
    s += line(500, 334, 500, 394, {
      tone: 'accent',
      w: dashed ? 1.8 : 2.4,
      dash,
      op: dashed ? 0.85 : 1,
    });
    s += circle(500, 398, 3.6, { fill: 'accent', stroke: 'none' });
    s += pill(500, 320, 'Port channel', {
      tone: i === 1 ? 'accent' : 'blue',
      size: 12,
      h: 28,
      solid: i !== 1,
    });
  } else {
    s += tag(500, 320, 'Separate links', { tone: 'slate', size: 12, h: 27 });
  }

  // Link labels and failure/STP marks
  s += pill(330, 236, 'Link 1', {
    tone: i === 3 ? 'rose' : 'slate',
    size: 12,
    h: 25,
  });
  s += pill(330, 430, 'Link 2', {
    tone: i === 0 ? 'rose' : 'slate',
    size: 12,
    h: 25,
  });
  if (i === 0) {
    s += cross(500, 400, 15);
    s += tag(590, 432, 'STP blocked', { tone: 'rose', size: 11, h: 23 });
  }
  if (i === 3) {
    s += cross(500, 241, 15);
    s += tag(500, 208, 'Link 1 failed', { tone: 'rose', size: 11, h: 23 });
  }

  // Hardware stations
  if (i === 1) {
    s += station(
      's1',
      switchTile(180, 320, 'Switch 1', { sub: 'Active', subTone: 'blue', portSide: 1 }),
    );
    s += station(
      's2',
      switchTile(820, 320, 'Switch 2', { sub: 'Passive', subTone: 'sky', portSide: -1 }),
    );
  } else {
    const topPortTone = i === 3 ? 'rose' : 'accent';
    s += station('s1', switchTile(180, 320, 'Switch 1', { portSide: 1, topPortTone }));
    s += station('s2', switchTile(820, 320, 'Switch 2', { portSide: -1, topPortTone }));
  }

  return s;
});
