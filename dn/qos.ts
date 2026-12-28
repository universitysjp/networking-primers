/**
 * Distributed Networks · Quality of Service (FIFO vs LLQ)
 *
 * Grounded in IIN3502_11_QoS.pdf pp. 4, 9, 13, 15–16 and content/qos.js.
 * The same burst (Data 1, Data 2, Voice packet) arrives in every step. FIFO
 * keeps one queue in arrival order and serves Data 1, Data 2, then Voice.
 * LLQ puts both data packets in one class queue and voice in the strict
 * priority queue, so Voice leaves first. The bottom strip shows service
 * order and how many data packets voice waits behind.
 *
 * The shell owns navigation, step text and playback. Every scene is drawn in
 * a 1000×620 viewBox using the shared diagram tokens.
 */
import { content } from './content/qos.js';
import type { DrawFlow } from './lib/animation.js';
import { animatedLesson, station } from './lib/animation.js';
import { CHIP, txt, rect, circle, wire, pill, tag } from './lib/kit.js';

type Tone = keyof typeof CHIP;
type OrderItem = [string, Tone] | null;

function packetChip(cx: number, cy: number, label: string, tone: Tone, w = 118, h = 46, size = 14) {
  return (
    `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="${h / 2}" class="${CHIP[tone]}"/>` +
    txt(cx, cy + Math.round(size * 0.36), label, { size, weight: 700, tone: 'white' })
  );
}

function slotSvg(x: number, y: number, w: number, h: number, label: string, tone: Tone) {
  return (
    rect(x, y, w, h, { rx: 14, fill: 'bg', stroke: 'border', sw: 1.6, dash: '5 6' }) +
    packetChip(x + w / 2, y + h / 2, label, tone, w - 12, 46, 14)
  );
}

const ingressSvg = station(
  'ingress',
  `<rect x="36" y="147" width="140" height="124" rx="20" class="fill-[#0f172a]" fill-opacity="0.07"/>` +
    rect(34, 142, 140, 124, { rx: 20, fill: 'panel', stroke: 'ink', sw: 2.2 }) +
    circle(56, 180, 7, { fill: 'sky', stroke: 'none' }) +
    wire('M68 180 H126', { tone: 'muted', w: 2.6, arrow: true }) +
    circle(56, 204, 7, { fill: 'violet', stroke: 'none' }) +
    wire('M68 204 H126', { tone: 'muted', w: 2.6, arrow: true }) +
    circle(56, 228, 7, { fill: 'rose', stroke: 'none' }) +
    wire('M68 228 H126', { tone: 'muted', w: 2.6, arrow: true }) +
    txt(104, 298, 'Arrival order', { size: 18, weight: 700, tone: 'ink' }) +
    txt(104, 320, 'Data 1 → Data 2 → Voice', { size: 13, weight: 600, tone: 'muted' }),
);

const egressSvg = station(
  'egress',
  `<rect x="828" y="147" width="140" height="124" rx="20" class="fill-[#0f172a]" fill-opacity="0.07"/>` +
    rect(826, 142, 140, 124, { rx: 20, fill: 'panel', stroke: 'ink', sw: 2.2 }) +
    wire('M850 204 H914', { tone: 'accent', w: 3.2, arrow: true }) +
    rect(920, 188, 14, 32, { rx: 4, fill: 'bg', stroke: 'border', sw: 1.6 }) +
    txt(896, 298, 'Outgoing link', { size: 18, weight: 700, tone: 'ink' }) +
    txt(896, 320, 'Which packet?', { size: 13, weight: 600, tone: 'muted' }),
);

function fifoSvg() {
  return station(
    'fifo',
    `<rect x="242" y="131" width="450" height="156" rx="20" class="fill-[#0f172a]" fill-opacity="0.06"/>` +
      rect(240, 126, 450, 156, { rx: 20, fill: 'panel', stroke: 'ink', sw: 2.2 }) +
      txt(264, 155, 'FIFO queue', { size: 20, weight: 700, anchor: 'start', tone: 'ink' }) +
      tag(666, 148, 'One queue', { tone: 'slate', size: 12, anchor: 'end' }) +
      slotSvg(260, 168, 130, 72, 'Data 1', 'sky') +
      slotSvg(400, 168, 130, 72, 'Data 2', 'violet') +
      slotSvg(540, 168, 130, 72, 'Voice packet', 'rose'),
  );
}

function llqSvg() {
  const priority = station(
    'priority',
    `<rect x="242" y="59" width="450" height="128" rx="20" class="fill-[#0f172a]" fill-opacity="0.06"/>` +
      rect(240, 54, 450, 128, { rx: 20, fill: 'panel', stroke: 'rose', sw: 2.2 }) +
      rect(240, 54, 450, 128, { rx: 20, fill: 'rose', stroke: 'none', fo: 0.06 }) +
      txt(264, 85, 'Priority queue', { size: 20, weight: 700, anchor: 'start', tone: 'ink' }) +
      tag(666, 78, 'Strict priority', { tone: 'rose', size: 12, anchor: 'end' }) +
      slotSvg(260, 96, 130, 68, 'Voice packet', 'rose'),
  );
  const data = station(
    'data',
    `<rect x="242" y="205" width="450" height="154" rx="20" class="fill-[#0f172a]" fill-opacity="0.06"/>` +
      rect(240, 200, 450, 154, { rx: 20, fill: 'panel', stroke: 'ink', sw: 2.2 }) +
      txt(264, 230, 'Data queue', { size: 20, weight: 700, anchor: 'start', tone: 'ink' }) +
      tag(666, 223, 'After voice', { tone: 'slate', size: 12, anchor: 'end' }) +
      slotSvg(260, 246, 130, 72, 'Data 1', 'sky') +
      slotSvg(400, 246, 130, 72, 'Data 2', 'violet'),
  );
  return priority + data;
}

/* ---------------------------------------------------------------- */
/*  Bottom strip: service order and relative voice wait            */
/* ---------------------------------------------------------------- */

const SLOT_X = [68, 380, 692];
const ORDER: OrderItem[][] = [
  [null, null, null],
  [
    ['Data 1', 'sky'],
    ['Data 2', 'violet'],
    ['Voice packet', 'rose'],
  ],
  [null, null, null],
  [
    ['Voice packet', 'rose'],
    ['Data 1', 'sky'],
    ['Data 2', 'violet'],
  ],
];
const POLICY = ['BURST', 'FIFO', 'LLQ', 'LLQ'];
const CAPTION = [
  'All three wait',
  'Both data packets go before voice',
  'Voice gets strict priority',
  'Voice goes first',
];

function orderSlot(x: number, y: number, n: number, item: OrderItem | undefined) {
  if (!item) {
    return (
      rect(x, y, 240, 64, { rx: 16, fill: 'bg', stroke: 'border', sw: 1.6, dash: '7 7' }) +
      txt(x + 120, y + 41, '?', { size: 24, weight: 700, tone: 'muted' })
    );
  }
  const [label, tone] = item;
  return (
    rect(x, y, 240, 64, { rx: 16, fill: 'panel', stroke: tone, sw: 1.8 }) +
    rect(x, y, 240, 64, { rx: 16, fill: tone, stroke: 'none', fo: 0.08 }) +
    circle(x + 28, y + 32, 14, { fill: tone, stroke: 'none' }) +
    txt(x + 28, y + 38, String(n), { size: 16, weight: 700, tone: 'white' }) +
    packetChip(x + 148, y + 32, label, tone, 168, 44, 15)
  );
}

function timelineSvg(step: number) {
  const items = ORDER[step]!;
  let s = `<rect x="30" y="413" width="944" height="190" rx="22" class="fill-[#0f172a]" fill-opacity="0.06"/>`;
  s += rect(28, 408, 944, 190, { rx: 22, fill: 'panel', stroke: 'border', sw: 2 });
  s += txt(56, 440, 'Send order', {
    size: 12,
    weight: 700,
    tone: 'muted',
    anchor: 'start',
    cap: true,
  });
  s += pill(932, 438, POLICY[step]!, { tone: 'slate', size: 12 });
  SLOT_X.forEach((x, index) => {
    s += orderSlot(x, 460, index + 1, items[index]);
  });
  s += wire('M316 492 H368', { tone: 'muted', w: 2.4, arrow: true });
  s += wire('M628 492 H680', { tone: 'muted', w: 2.4, arrow: true });
  s += txt(500, 568, CAPTION[step]!, { size: 18, weight: 700, tone: 'ink' });
  return s;
}

/* ---------------------------------------------------------------- */
/*  Animated paths                                                  */
/* ---------------------------------------------------------------- */

// Three parallel lanes keep the FIFO burst colours distinct.
const D_IN_FIFO = ['M178 190 H236', 'M178 204 H236', 'M178 218 H236'] as const;
const D_OUT_FIFO = ['M694 190 H822', 'M694 204 H822', 'M694 218 H822'] as const;

const D_IN_DATA1 = 'M178 210 C206 210 206 270 236 270';
const D_IN_DATA2 = 'M178 222 C210 222 210 296 236 296';
const D_IN_PRIORITY = 'M178 184 C206 184 206 130 236 130';
const D_PRIORITY_OUT = 'M694 130 C748 130 774 160 822 180';
const D_DATA_OUT1 = 'M694 272 C748 272 776 232 822 218';
const D_DATA_OUT2 = 'M694 292 C748 292 776 252 822 238';

const FLOWS: ((flow: DrawFlow) => string)[] = [
  // Step 0: the burst arrives and waits (Data 1, Data 2, Voice packet).
  (flow) =>
    flow('Data 1', D_IN_FIFO[0], 0.04, 0.28, 'sky') +
    flow('Data 2', D_IN_FIFO[1], 0.24, 0.48, 'violet') +
    flow('Voice packet', D_IN_FIFO[2], 0.44, 0.7, 'rose'),
  // Step 1: FIFO arrivals and service in arrival order.
  (flow) =>
    flow('Data 1', D_IN_FIFO[0], 0.02, 0.16, 'sky') +
    flow('Data 2', D_IN_FIFO[1], 0.12, 0.26, 'violet') +
    flow('Voice packet', D_IN_FIFO[2], 0.22, 0.36, 'rose') +
    flow('Data 1', D_OUT_FIFO[0], 0.4, 0.56, 'sky') +
    flow('Data 2', D_OUT_FIFO[1], 0.58, 0.74, 'violet') +
    flow('Voice packet', D_OUT_FIFO[2], 0.76, 0.94, 'rose'),
  // Step 2: the same burst is assigned to the LLQ queues.
  (flow) =>
    flow('Data 1', D_IN_DATA1, 0.04, 0.28, 'sky') +
    flow('Data 2', D_IN_DATA2, 0.24, 0.48, 'violet') +
    flow('Voice packet', D_IN_PRIORITY, 0.44, 0.7, 'rose'),
  // Step 3: LLQ arrivals, then strict priority serves Voice first.
  (flow) =>
    flow('Data 1', D_IN_DATA1, 0.02, 0.16, 'sky') +
    flow('Data 2', D_IN_DATA2, 0.12, 0.26, 'violet') +
    flow('Voice packet', D_IN_PRIORITY, 0.22, 0.36, 'rose') +
    flow('Voice packet', D_PRIORITY_OUT, 0.4, 0.56, 'rose') +
    flow('Data 1', D_DATA_OUT1, 0.58, 0.74, 'sky') +
    flow('Data 2', D_DATA_OUT2, 0.76, 0.94, 'violet'),
];

function draw(i: number, flow: DrawFlow) {
  const step = Math.max(0, Math.min(3, i));
  const queues = step >= 2 ? llqSvg() : fifoSvg();
  return [ingressSvg, egressSvg, queues, timelineSvg(step), FLOWS[step]!(flow)].join('');
}

export const lesson = animatedLesson(content, draw);
