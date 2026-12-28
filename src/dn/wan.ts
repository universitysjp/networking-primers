import type { MotionApi, Scene } from './lib/kit.js';
/**
 * Distributed Networks (IIN3502) — WAN Concepts & Connectivity.
 *
 * Every fact, number and diagram in this lesson is drawn from the two WAN
 * lectures in the course LMS:
 *   • Lecture 6 — WAN Concepts      (IIN3502_07_WAN_Concepts.pdf, 40 slides)
 *   • Lecture 7 — WAN Connectivity  (IIN3502_08_WAN_Connectivity.pdf, 30 slides)
 *
 * The module only renders the diagram inside the shared shell's container.
 */
import { icon } from '../utils/diagram-icons.js';
import {
  txt,
  lines,
  rect,
  circle,
  wire,
  pill as kp,
  tag,
  segBar as ks,
  cloud,
  span,
  clamp01,
  makeRenderer,
  FILL,
  STROKE,
  CHIP,
} from './lib/kit.js';

/* ------------------------------------------------------------------ */
/*  Shared helpers                                                     */
/* ------------------------------------------------------------------ */

/* Theme-safe solid accent chips: use a fixed deep blue so white text keeps contrast in dark mode. */
type KitOptions = NonNullable<Parameters<typeof kp>[3]>;
type Segment = Parameters<typeof ks>[3][number];
type Options = { tone?: string; r?: number; size?: number; h?: number; mono?: boolean; lh?: number; gap?: number; dotR?: number; rx?: number; fill?: string; shadow?: boolean; title?: string; right?: string; header?: number; titleSize?: number; waves?: boolean; label?: string; dir?: string; dash?: string; back?: boolean; labelDy?: number; noteY?: number; noteLH?: number };

const pill = (cx: number, cy: number, label: string, o: KitOptions = {}) =>
  kp(cx, cy, label, { ...o, tone: o.tone === 'accent' ? 'blue' : o.tone });

const segBar = (x: number, y: number, h: number, segs: Segment[], o: NonNullable<Parameters<typeof ks>[4]> = {}) =>
  ks(
    x,
    y,
    h,
    segs.map((sg) => (sg.solid && sg.tone === 'accent' ? { ...sg, tone: 'blue' } : sg)),
    o,
  );

const NB_FILL: Record<string, string> = {
  accent: '#1d4ed8',
  blue: '#1d4ed8',
  teal: '#0f766e',
  amber: '#b45309',
  violet: '#6d28d9',
  rose: '#be123c',
  sky: '#0369a1',
  slate: '#475569',
};

/** Number badge with a fixed deep fill so the white numeral reads in both themes. */
function nb(cx: number, cy: number, n: number | string, o: Options = {}) {
  const { tone = 'accent', r = 13, size = 11 } = o;
  const fill = NB_FILL[tone] || NB_FILL.accent;
  return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#ffffff" stroke-width="2.4"/>${txt(
    cx,
    cy + size * 0.36,
    String(n),
    { size, tone: 'white', weight: 700 },
  )}</g>`;
}

const TONE_COLOR: Record<string, string> = {
  ink: 'var(--text, #0f172a)',
  muted: 'var(--muted, #64748b)',
  accent: 'var(--accent, #2563eb)',
  teal: '#0d9488',
  amber: '#d97706',
  rose: '#e11d48',
  violet: '#7c3aed',
  sky: '#0284c7',
  slate: '#64748b',
  white: '#ffffff',
  green: '#15803d',
};

/** Place a blueprint icon from the shared icon library, centred on (x, y). */
const ico = (name: string, x: number, y: number, size = 44, tone = 'ink', opacity = 1) =>
  `<g${opacity !== 1 ? ` opacity="${opacity}"` : ''} style="color:${TONE_COLOR[tone] || tone}">${icon(name, x, y, size)}</g>`;

/** Dashed, animatable flow line. */
const flow = (d: string, tone: string, id: string, dash = '3 15', w = 3.6) =>
  wire(d, { tone, w, dash, data: `data-flow="${id}"` });

/** A pill-shaped packet chip centred on (0, 0). */
const chip = (label: string, tone: string, o: Options = {}) => {
  const { size = 11, h = 24, mono = true } = o;
  return pill(0, 0, label, { tone, size, h, mono, padX: 9 });
};

/** A packet chip whose transform can be animated; (x0, y0) is the paused pose. */
const pkt = (x0: number, y0: number, label: string, tone: string, id: string, o: Options = {}) =>
  `<g transform="translate(${x0} ${y0})" data-move data-pkt="${id}">${chip(label, tone, o)}</g>`;

/** Invisible motion path (never painted). */
const path = (id: string, d: string) => `<path id="${id}" d="${d}" fill="none" stroke="none"/>`;

const cyc = (v: number) => ((v % 1) + 1) % 1;

/* Fit paced loops and one-shot travel to their time windows. */
const fitLoops = (a: MotionApi, specs: [string, number?][]) => {
  let need = a.baseDuration();
  for (const [sel, start = 0] of specs) {
    const travel = a.travelTime(sel);
    if (travel > 0) need = Math.max(need, travel / Math.max(0.0001, 1 - start));
  }
  a.setBaseDuration(need);
};

/** Bulleted fact list inside cards. Returns { svg, endY }. */
function facts(x: number, y: number, items: (string | string[])[], o: Options = {}) {
  const { size = 12, lh = 18, gap = 5, tone = 'accent', dotR = 2.4 } = o;
  let out = '';
  let cy = y;
  for (const item of items) {
    const ls = Array.isArray(item) ? item : [item];
    out += `<circle cx="${x + 3}" cy="${cy - size * 0.3}" r="${dotR}" class="${FILL[tone] || FILL.accent}"/>`;
    ls.forEach((ln, i) => {
      out += txt(x + 14, cy + i * lh, ln, {
        size,
        tone: i === 0 ? 'ink' : 'ink',
        weight: 500,
        anchor: 'start',
      });
      if (i > 0) {
        // continuation lines keep the same weight; nothing extra to draw
      }
    });
    cy += ls.length * lh + gap;
  }
  return { svg: out, endY: cy - gap };
}

/** Small caption strip at the bottom of a card. */
function footerNote(x: number, y: number, w: number, label: string, tone = 'slate') {
  const t = tone === 'slate' ? 'muted' : tone;
  return (
    `<line x1="${x}" y1="${y - 20}" x2="${x + w}" y2="${y - 20}" class="${STROKE.border}" stroke-width="1.2" stroke-dasharray="2 6"/>` +
    tag(x + w / 2, y, label, { tone: t, size: 11, h: 27 })
  );
}

/** Custom card heading: title on the left, optional descriptor on the right. */
function head(cardX: number, cardY: number, cardW: number, title: string, tone: string, right = '', titleSize = 12, header = 38) {
  const barTone = tone === 'border' || tone === 'muted' ? 'slate' : tone === 'accent' ? 'blue' : tone;
  let s = `<path d="M${cardX + 16} ${cardY} H${cardX + cardW - 16} A16 16 0 0 1 ${cardX + cardW} ${cardY + 16} V${cardY + header} H${cardX} V${cardY + 16} A16 16 0 0 1 ${cardX + 16} ${cardY} Z" class="${CHIP[barTone] || CHIP.slate}"/>`;
  s += txt(cardX + 16, cardY + header / 2 + titleSize * 0.36, title, {
    size: titleSize,
    tone: 'white',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  if (right) {
    s += txt(cardX + cardW - 16, cardY + header / 2 + 4, right, {
      size: 11,
      tone: 'white',
      weight: 600,
      anchor: 'end',
      op: 0.86,
    });
  }
  return s;
}

/** Rounded container with a soft shadow, plus optional header bar. */
function panel(x: number, y: number, w: number, h: number, o: Options = {}) {
  const { tone = 'border', rx = 16, fill = 'panel', shadow = true, title = '', right = '', header = 38, titleSize = 12 } = o;
  let s = '';
  if (shadow) s += `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="${rx}" class="fill-[#0f172a]" fill-opacity="0.07"/>`;
  s += rect(x, y, w, h, { rx, fill, stroke: tone === 'border' ? 'border' : tone, sw: 1.7 });
  if (title) s += head(x, y, w, title, tone, right, titleSize, header);
  return s;
}

/** Tiny lock pictogram for encrypted VPN payloads. */
function lock(x: number, y: number, size = 16, tone = 'accent') {
  const k = size / 16;
  return `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${TONE_COLOR[tone] || tone}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-4.2 -1.5v-3.6a4.2 4.2 0 0 1 8.4 0v3.6"/>
    <rect x="-6.6" y="-1.5" width="13.2" height="10.2" rx="2.4" fill="${TONE_COLOR[tone] || tone}" stroke="none"/>
    <circle cx="0" cy="3.6" r="1.5" fill="var(--panel, #fff)" stroke="none"/>
  </g>`;
}

/** Original radio mast glyph for cellular / WiMAX illustrations. */
function mast(cx: number, baseY: number, h = 54, tone = 'teal', o: Options = {}) {
  const { waves = true } = o;
  const top = baseY - h;
  const c = TONE_COLOR[tone] || tone;
  let s = `<g fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">`;
  s += `<path d="M${cx - 11} ${baseY} L${cx} ${top} L${cx + 11} ${baseY} M${cx - 7} ${baseY - h * 0.3} H${cx + 7} M${cx - 4} ${baseY - h * 0.6} H${cx + 4} M${cx} ${top} V${top - 7}"/>`;
  s += `<circle cx="${cx}" cy="${top - 9}" r="2.8" fill="${c}" stroke="none"/>`;
  if (waves) {
    s += `<path d="M${cx - 12} ${top - 1} a14 14 0 0 0 0 -18 M${cx - 18} ${top + 4} a22 22 0 0 0 0 -28" opacity="0.72"/>`;
    s += `<path d="M${cx + 12} ${top - 1} a14 14 0 0 1 0 -18 M${cx + 18} ${top + 4} a22 22 0 0 1 0 -28" opacity="0.72"/>`;
  }
  s += '</g>';
  return s;
}

/** Compact lock chip for packet animations. */
const lockChip = (x: number, y: number, label: string, tone: string, id: string, o: Options = {}) => {
  const { size = 10 } = o;
  return `<g transform="translate(${x} ${y})" data-move data-pkt="${id}">${pill(0, 0, label, { tone: tone === 'accent' ? 'blue' : tone, size, h: 22, mono: true, padX: 8 })}</g>`;
};

/* ------------------------------------------------------------------ */
/*  Step 1 — Why a WAN?                                                */
/* ------------------------------------------------------------------ */

function s1(): Scene {
  const svg = `
    <!-- HQ LAN -->
    ${panel(30, 58, 286, 332, { tone: 'accent' })}
    ${txt(48, 86, 'ENTERPRISE CAMPUS', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(48, 106, 'LAN · owned by the organisation', { size: 11, tone: 'muted', weight: 600, anchor: 'start' })}
    ${wire('M 86 188 L 166 270', { tone: 'teal', w: 2 })}
    ${wire('M 178 178 L 178 264', { tone: 'teal', w: 2 })}
    ${wire('M 90 320 L 164 300', { tone: 'teal', w: 2 })}
    ${wire('M 205 273 L 248 242', { tone: 'teal', w: 2 })}
    ${ico('building', 86, 156, 64, 'ink')}
    ${txt(86, 202, 'HQ', { size: 12, weight: 700 })}
    ${ico('server', 178, 154, 44, 'violet')}
    ${txt(178, 193, 'Data centre', { size: 11, tone: 'muted', weight: 600 })}
    ${ico('switch', 184, 286, 52, 'teal')}
    ${txt(184, 333, 'LAN switch', { size: 11, tone: 'muted', weight: 600 })}
    ${ico('laptop', 86, 296, 56, 'ink')}
    ${txt(86, 343, 'Staff', { size: 11, tone: 'muted', weight: 600 })}
    ${ico('router', 262, 226, 56, 'accent')}
    ${txt(262, 268, 'Edge router', { size: 11, tone: 'muted', weight: 600 })}

    <!-- Provider WAN -->
    ${cloud(510, 202, '', { w: 340, h: 236, tone: 'accent', fill: 'panel' })}
    ${ico('router', 432, 166, 44, 'accent')}
    ${ico('router', 588, 166, 44, 'accent')}
    ${flow('M 454 174 C 482 186 514 188 566 174', 'accent', 'w1-cloud', '2 11', 2.6)}
    ${wire('M 434 174 C 464 200 486 202 508 202', { tone: 'border', w: 1.5, dash: '3 5' })}
    ${wire('M 586 174 C 556 200 534 202 512 202', { tone: 'border', w: 1.5, dash: '3 5' })}
    ${txt(510, 226, 'SERVICE PROVIDER WAN', { size: 16, tone: 'accent', weight: 700 })}
    ${txt(510, 246, 'data · voice · video', { size: 12, tone: 'muted', weight: 600 })}
    ${pill(510, 286, 'paid service · provider-owned', { tone: 'accent', size: 11, h: 26 })}

    <!-- Remote branch -->
    ${panel(738, 68, 232, 142, { tone: 'teal' })}
    ${txt(756, 92, 'BRANCH OFFICE', { size: 12, tone: 'teal', weight: 700, anchor: 'start', cap: true })}
    ${txt(756, 108, 'remote LAN', { size: 11, tone: 'muted', weight: 600, anchor: 'start' })}
    ${wire('M 812 166 L 880 158', { tone: 'teal', w: 2.2 })}
    ${ico('building', 790, 162, 48, 'ink')}
    ${txt(790, 196, 'Branch LAN', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('router', 902, 158, 46, 'teal')}
    ${txt(902, 190, 'Branch router', { size: 10, tone: 'muted', weight: 600 })}

    <!-- Teleworker -->
    ${panel(738, 248, 232, 142, { tone: 'violet' })}
    ${txt(756, 272, 'TELECOMMUTER', { size: 12, tone: 'violet', weight: 700, anchor: 'start', cap: true })}
    ${txt(756, 288, 'home / mobile site', { size: 11, tone: 'muted', weight: 600, anchor: 'start' })}
    ${wire('M 816 332 L 884 326', { tone: 'violet', w: 2.2 })}
    ${ico('laptop', 796, 334, 50, 'ink')}
    ${txt(796, 368, 'Remote host', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('modem', 904, 328, 44, 'violet')}
    ${txt(904, 360, 'Home gateway', { size: 10, tone: 'muted', weight: 600 })}

    <!-- WAN links -->
    ${wire('M 283 220 C 318 214 326 200 356 198', { tone: 'accent', w: 2.6 })}
    ${flow('M 283 220 C 318 214 326 200 356 198', 'accent', 'w1-hq', '3 15', 3.4)}
    ${wire('M 668 192 C 716 190 724 160 878 160', { tone: 'teal', w: 2.6 })}
    ${flow('M 668 192 C 716 190 724 160 878 160', 'teal', 'w1-branch', '3 15', 3.4)}
    ${wire('M 664 220 C 704 280 742 326 882 328', { tone: 'violet', w: 2.6 })}
    ${flow('M 664 220 C 704 280 742 326 882 328', 'violet', 'w1-home', '3 15', 3.4)}

    <!-- Landmarks -->
    ${tag(396, 56, 'WAN links LANs to remote sites', { tone: 'accent', size: 12, h: 28 })}
    ${tag(510, 382, 'Without WANs, LANs are isolated', { tone: 'muted', size: 12, h: 28 })}

    <!-- SPAN Engineering timeline -->
    ${panel(30, 414, 940, 178, { tone: 'border' })}
    ${txt(48, 442, 'SPAN ENGINEERING · HOW A FICTITIOUS COMPANY GROWS', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(952, 442, '4 years → 20 years', { size: 11, tone: 'muted', weight: 600, anchor: 'end' })}
    <line x1="48" y1="456" x2="952" y2="456" class="${STROKE.border}" stroke-width="1.2" stroke-dasharray="3 6"/>
    <line x1="270" y1="470" x2="270" y2="578" class="${STROKE.border}" stroke-width="1.2" stroke-dasharray="2 6"/>
    <line x1="506" y1="470" x2="506" y2="578" class="${STROKE.border}" stroke-width="1.2" stroke-dasharray="2 6"/>
    <line x1="742" y1="470" x2="742" y2="578" class="${STROKE.border}" stroke-width="1.2" stroke-dasharray="2 6"/>

    <g data-move data-mile="0" opacity="0"><rect x="40" y="464" width="222" height="120" rx="12" fill="none" class="${STROKE.accent}" stroke-width="1.8"/></g>
    <g data-move data-mile="1" opacity="0"><rect x="276" y="464" width="222" height="120" rx="12" fill="none" class="${STROKE.accent}" stroke-width="1.8"/></g>
    <g data-move data-mile="2" opacity="0"><rect x="512" y="464" width="222" height="120" rx="12" fill="none" class="${STROKE.accent}" stroke-width="1.8"/></g>
    <g data-move data-mile="3" opacity="0"><rect x="748" y="464" width="222" height="120" rx="12" fill="none" class="${STROKE.accent}" stroke-width="1.8"/></g>

    ${nb(56, 482, 1, { tone: 'accent', r: 10, size: 10 })}
    ${txt(72, 486, '4 YEARS', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(48, 512, 'Small office', { size: 14, weight: 700, anchor: 'start' })}
    ${lines(48, 534, ['15 employees on one LAN;', 'Internet access via DSL,', 'with provider IT support.'], { size: 12, tone: 'muted', weight: 500, anchor: 'start', lh: 17 })}

    ${nb(292, 482, 2, { tone: 'accent', r: 10, size: 10 })}
    ${txt(308, 486, '5 YEARS LATER', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(284, 512, 'Campus network', { size: 14, weight: 700, anchor: 'start' })}
    ${lines(284, 534, ['Several hundred staff;', 'several subnets across', 'floors; in-house IT team.'], { size: 12, tone: 'muted', weight: 500, anchor: 'start', lh: 17 })}

    ${nb(528, 482, 3, { tone: 'accent', r: 10, size: 10 })}
    ${txt(544, 486, '6 YEARS LATER', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(520, 512, 'Branch networks', { size: 14, weight: 700, anchor: 'start' })}
    ${lines(520, 534, ['WAN links branches to the', 'data centre: leased lines', 'nearby, Internet abroad.'], { size: 12, tone: 'muted', weight: 500, anchor: 'start', lh: 17 })}

    ${nb(764, 482, 4, { tone: 'accent', r: 10, size: 10 })}
    ${txt(780, 486, '20 YEARS', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(756, 512, 'Distributed network', { size: 14, weight: 700, anchor: 'start' })}
    ${lines(756, 534, ['Thousands of employees', 'worldwide; secure and', 'converged WAN, lower cost.'], { size: 12, tone: 'muted', weight: 500, anchor: 'start', lh: 17 })}

    <!-- Animated payloads -->
    ${path('w1-to-branch', 'M 270 220 C 316 214 334 176 432 166 L 588 166 C 668 190 720 170 878 160')}
    ${path('w1-to-home', 'M 270 232 C 322 238 350 220 428 214 L 588 214 C 668 220 712 304 884 328')}
    ${pkt(592, 164, 'DATA', 'accent', 'b1')}
    ${pkt(700, 286, 'VOICE', 'teal', 'h1')}
    ${pkt(722, 176, 'VIDEO', 'violet', 'b2')}
  `;

  return {
    svg,
    desc: 'A WAN connects an enterprise LAN at the headquarters through a service-provider cloud to a remote branch office and a telecommuter, carrying data, voice and video. Below, a four-stage timeline shows the fictitious SPAN Engineering growing from a 15-person office on one DSL-connected LAN after 4 years, to a multi-floor campus 5 years later, branch networks linked by private leased lines and the Internet 6 years after that, and a worldwide distributed network at 20 years.',
    motion(a) {
      const paths = ['#w1-to-branch', '#w1-to-home'];
      fitLoops(a, paths.map((sel) => [sel]));
      const miles = [0, 1, 2, 3].map((i) => a.q(`[data-mile="${i}"]`));
      return (p) => {
        a.flow('[data-flow="w1-hq"]', p, 120);
        a.flow('[data-flow="w1-branch"]', p, 160);
        a.flow('[data-flow="w1-home"]', p, 160);
        a.flow('[data-flow="w1-cloud"]', p, 80);
        a.along('#w1-to-branch', '[data-pkt="b1"]', a.paced('#w1-to-branch', p, { loop: true, phase: 0.12 }));
        a.along('#w1-to-branch', '[data-pkt="b2"]', a.paced('#w1-to-branch', p, { loop: true, phase: 0.62 }));
        a.along('#w1-to-home', '[data-pkt="h1"]', a.paced('#w1-to-home', p, { loop: true, phase: 0.4 }));
        for (let i = 0; i < 4; i++) {
          const phase = p * 4 - i;
          const glow = phase < 0 || phase > 1 ? 0 : Math.sin(Math.PI * phase);
          if (miles[i]) {
            miles[i]!.style.opacity = String(glow > 0.05 ? glow : 0);
            miles[i]!.dataset.move = '1';
          }
        }
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Step 2 — Four WAN topologies                                       */
/* ------------------------------------------------------------------ */

function s2(): Scene {
  const X = [26, 268, 510, 752] as const;
  const W = 222;
  const Y = 26;
  const H = 568;
  const cx = (i: number) => X[i]! + W / 2;

  /* Card 1 — point-to-point */
  const c1 = cx(0);
  const card1 = `
    ${panel(X[0], Y, W, H, { title: '01 · POINT-TO-POINT', tone: 'accent', header: 38, titleSize: 11 })}
    ${rect(X[0] + 12, 74, W - 24, 222, { rx: 12, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${cloud(c1, 150, '', { w: 152, h: 98, tone: 'muted', fill: 'panel' })}
    ${wire(`M ${c1 - 52} 158 L ${c1 + 52} 158`, { tone: 'accent', w: 2.8 })}
    ${flow(`M ${c1 - 52} 158 L ${c1 + 52} 158`, 'accent', 't1-link', '2 12', 3.2)}
    ${ico('router', c1 - 56, 158, 44, 'accent')}
    ${ico('router', c1 + 56, 158, 44, 'accent')}
    ${txt(c1 - 56, 194, 'Site A', { size: 11, tone: 'muted', weight: 600 })}
    ${txt(c1 + 56, 194, 'Site B', { size: 11, tone: 'muted', weight: 600 })}
    ${pill(c1, 250, 'T1 / E1 leased line', { tone: 'accent', size: 11, h: 26 })}
    ${txt(c1, 280, 'one dedicated circuit', { size: 11, tone: 'muted', weight: 600 })}
    ${txt(X[0] + 16, 324, 'Looks like a direct wire', { size: 13, weight: 700, tone: 'accent', anchor: 'start' })}
    ${facts(X[0] + 16, 350, [
      ['Point-to-point circuit', 'joins two endpoints.'],
      ['Typically a dedicated', 'leased line such as T1/E1.'],
      ['Transparent to the user;', 'appears as a direct', 'physical link.'],
    ], { size: 12, lh: 18, tone: 'accent' }).svg}
    ${footerNote(X[0] + 14, 548, W - 28, 'Pre-established path', 'accent')}
    ${path('t1-line', `M ${c1 - 56} 158 L ${c1 + 56} 158`)}
    ${pkt(c1 - 8, 158, 'DATA', 'accent', 't1', { size: 10, h: 22 })}
  `;

  /* Card 2 — hub-and-spoke */
  const c2 = cx(1);
  const hubs = { x: c2 - 44, y: 176 };
  const sp = [
    { x: c2 + 54, y: 120, l: 'A' },
    { x: c2 + 54, y: 174, l: 'B' },
    { x: c2 + 54, y: 228, l: 'C' },
  ] as const;
  const card2 = `
    ${panel(X[1], Y, W, H, { title: '02 · HUB-AND-SPOKE', tone: 'teal', header: 38, titleSize: 11 })}
    ${rect(X[1] + 12, 74, W - 24, 222, { rx: 12, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${sp.map((s) => wire(`M ${hubs.x} ${hubs.y} L ${s.x} ${s.y}`, { tone: 'teal', w: 2.2, op: 0.7 })).join('')}
    ${sp.map((s, i) => flow(`M ${hubs.x} ${hubs.y} L ${s.x} ${s.y}`, 'teal', `t2-s${i}`, '2 12', 3)).join('')}
    ${sp.map((s) => ico('router', s.x, s.y, 36, 'teal')).join('')}
    ${sp.map((s) => txt(s.x + 25, s.y + 4, s.l, { size: 11, tone: 'muted', weight: 700 })).join('')}
    ${ico('router', hubs.x, hubs.y, 48, 'teal')}
    ${txt(hubs.x, hubs.y + 39, 'Hub', { size: 11, tone: 'muted', weight: 600 })}
    ${pill(c2, 262, 'one shared hub interface', { tone: 'teal', size: 11, h: 26 })}
    ${txt(c2, 286, 'spoke traffic passes the hub', { size: 11, tone: 'muted', weight: 600 })}
    ${txt(X[1] + 16, 324, 'Star with a shared hub', { size: 13, weight: 700, tone: 'teal', anchor: 'start' })}
    ${facts(X[1] + 16, 350, [
      ['Private network connection', 'for multiple sites.'],
      ['Hub interface is shared', 'by all spoke circuits.'],
      ['Spokes reach each other', 'through the hub using', 'virtual circuits + routed', 'subinterfaces.'],
    ], { size: 12, lh: 18, tone: 'teal' }).svg}
    ${footerNote(X[1] + 14, 548, W - 28, 'Spokes route via the hub', 'teal')}
    ${path('t2-p0', `M ${hubs.x} ${hubs.y} L ${sp[0].x} ${sp[0].y}`)}
    ${path('t2-p1', `M ${hubs.x} ${hubs.y} L ${sp[1].x} ${sp[1].y}`)}
    ${path('t2-p2', `M ${hubs.x} ${hubs.y} L ${sp[2].x} ${sp[2].y}`)}
    ${pkt(c2 + 1, 148, 'DATA', 'teal', 't2a', { size: 10, h: 22 })}
    ${pkt(c2 + 8, 176, 'DATA', 'teal', 't2b', { size: 10, h: 22 })}
  `;

  /* Card 3 — full mesh */
  const c3 = cx(2);
  const m = [
    { x: c3 - 48, y: 146 },
    { x: c3 + 48, y: 146 },
    { x: c3 - 48, y: 224 },
    { x: c3 + 48, y: 224 },
  ] as const;
  const mEdges: [number, number][] = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]];
  const card3 = `
    ${panel(X[2], Y, W, H, { title: '03 · FULL MESH', tone: 'violet', header: 38, titleSize: 11 })}
    ${rect(X[2] + 12, 74, W - 24, 222, { rx: 12, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${mEdges.map(([a, b]) => wire(`M ${m[a]!.x} ${m[a]!.y} L ${m[b]!.x} ${m[b]!.y}`, { tone: 'violet', w: 2.2, op: 0.72 })).join('')}
    ${mEdges.slice(0, 4).map(([a, b], i) => flow(`M ${m[a]!.x} ${m[a]!.y} L ${m[b]!.x} ${m[b]!.y}`, 'violet', `t3-e${i}`, '2 12', 2.8)).join('')}
    ${m.map((n, i) => ico('router', n.x, n.y, 38, 'violet')).join('')}
    ${pill(c3, 252, 'any site ↔ any site', { tone: 'violet', size: 11, h: 26 })}
    ${txt(c3, 280, 'direct circuit for every pair', { size: 11, tone: 'muted', weight: 600 })}
    ${txt(X[2] + 16, 324, 'Every site can go direct', { size: 13, weight: 700, tone: 'violet', anchor: 'start' })}
    ${facts(X[2] + 16, 350, [
      ['Any site communicates', 'directly with any other', 'site via virtual circuits.'],
      ['Downside of hub-and-spoke:', 'all communication goes', 'through the hub.'],
      ['Trade-off: many virtual', 'circuits to configure', 'and maintain.'],
    ], { size: 12, lh: 18, tone: 'violet' }).svg}
    ${footerNote(X[2] + 14, 548, W - 28, 'Many circuits to maintain', 'violet')}
    ${path('t3-diag1', `M ${m[0].x} ${m[0].y} L ${m[3].x} ${m[3].y}`)}
    ${path('t3-diag2', `M ${m[1].x} ${m[1].y} L ${m[2].x} ${m[2].y}`)}
    ${path('t3-top', `M ${m[0].x} ${m[0].y} L ${m[1].x} ${m[1].y}`)}
    ${pkt(c3 - 23, 168, '1', 'violet', 't3a', { size: 10, h: 21 })}
    ${pkt(c3 + 23, 168, '2', 'violet', 't3b', { size: 10, h: 21 })}
    ${pkt(c3, 127, '3', 'violet', 't3c', { size: 10, h: 21 })}
  `;

  /* Card 4 — dual-homed */
  const c4 = cx(3);
  const dHubs = [{ x: c4 - 48, y: 156 }, { x: c4 - 48, y: 228 }] as const;
  const dSp = [{ x: c4 + 54, y: 128, l: 'A' }, { x: c4 + 54, y: 190, l: 'B' }, { x: c4 + 54, y: 252, l: 'C' }] as const;
  const dEdges: [number, number][] = [];
  dHubs.forEach((h, hi) => dSp.forEach((s, si) => dEdges.push([hi, si])));
  const card4 = `
    ${panel(X[3], Y, W, H, { title: '04 · DUAL-HOMED', tone: 'amber', header: 38, titleSize: 11 })}
    ${rect(X[3] + 12, 74, W - 24, 222, { rx: 12, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${dEdges.map(([hi, si]) => wire(`M ${dHubs[hi]!.x} ${dHubs[hi]!.y} L ${dSp[si]!.x} ${dSp[si]!.y}`, { tone: 'amber', w: 2, op: 0.68 })).join('')}
    ${dEdges.slice(0, 2).map(([hi, si], i) => flow(`M ${dHubs[hi]!.x} ${dHubs[hi]!.y} L ${dSp[si]!.x} ${dSp[si]!.y}`, 'amber', `t4-e${i}`, '2 12', 2.8)).join('')}
    ${dHubs.map((h, i) => ico('router', h.x, h.y, 42, 'amber') + txt(h.x - 34, h.y + 4, `H${i + 1}`, { size: 11, tone: 'muted', weight: 700, anchor: 'end' })).join('')}
    ${dSp.map((s) => ico('router', s.x, s.y, 38, 'ink')).join('')}
    ${dSp.map((s) => txt(s.x + 26, s.y + 4, s.l, { size: 11, tone: 'muted', weight: 700 })).join('')}
    ${pill(c4, 280, 'redundancy + load balance', { tone: 'amber', size: 11, h: 26 })}
    ${txt(X[3] + 16, 324, 'Dual-homed via two hubs', { size: 12, weight: 700, tone: 'amber', anchor: 'start' })}
    ${facts(X[3] + 16, 350, [
      ['Adds redundancy and load', 'balancing over a', 'single-homed network.'],
      ['More expensive: extra', 'routers and switches.'],
      ['Complex configuration.'],
    ], { size: 12, lh: 18, tone: 'amber' }).svg}
    ${footerNote(X[3] + 14, 548, W - 28, 'Resilient · costlier', 'amber')}
    ${path('t4-p0', `M ${dHubs[0].x} ${dHubs[0].y} L ${dSp[0].x} ${dSp[0].y}`)}
    ${path('t4-p1', `M ${dHubs[1].x} ${dHubs[1].y} L ${dSp[0].x} ${dSp[0].y}`)}
    ${path('t4-p2', `M ${dHubs[0].x} ${dHubs[0].y} L ${dSp[1].x} ${dSp[1].y}`)}
    ${pkt(c4 + 6, 152, 'DATA', 'amber', 't4a', { size: 10, h: 22 })}
    ${pkt(c4 + 2, 196, 'DATA', 'amber', 't4b', { size: 10, h: 22 })}
  `;

  const svg = `${card1}${card2}${card3}${card4}`;
  return {
    svg,
    desc: 'Four WAN topologies: point-to-point uses a dedicated circuit such as a T1 or E1 leased line between two endpoints. Hub-and-spoke shares one hub interface across all spoke circuits and routes spoke-to-spoke traffic through the hub using virtual circuits and routed subinterfaces. Full mesh gives every site a direct virtual circuit to every other site, at the cost of many circuits. Dual-homed adds redundancy and load balancing using two hubs, with extra hardware, cost and configuration complexity.',
    motion(a) {
      const paths = [
        '#t1-line',
        '#t2-p0',
        '#t2-p2',
        '#t3-diag1',
        '#t3-diag2',
        '#t3-top',
        '#t4-p0',
        '#t4-p1',
      ];
      fitLoops(a, paths.map((sel) => [sel]));
      return (p) => {
        a.along('#t1-line', '[data-pkt="t1"]', a.paced('#t1-line', p, { loop: true }));
        a.flow('[data-flow="t1-link"]', p, 84);
        a.flow('[data-flow="t2-s0"]', p, 100);
        a.flow('[data-flow="t2-s1"]', p, 100);
        a.flow('[data-flow="t2-s2"]', p, 100);
        a.along('#t2-p0', '[data-pkt="t2a"]', a.paced('#t2-p0', p, { loop: true, phase: 0.1 }));
        a.along('#t2-p2', '[data-pkt="t2b"]', a.paced('#t2-p2', p, { loop: true, phase: 0.55 }));
        a.along('#t3-diag1', '[data-pkt="t3a"]', a.paced('#t3-diag1', p, { loop: true, phase: 0.1 }));
        a.along('#t3-diag2', '[data-pkt="t3b"]', a.paced('#t3-diag2', p, { loop: true, phase: 0.6 }));
        a.along('#t3-top', '[data-pkt="t3c"]', a.paced('#t3-top', p, { loop: true, phase: 0.35 }));
        for (let i = 0; i < 4; i++) a.flow(`[data-flow="t3-e${i}"]`, p, 84);
        a.flow('[data-flow="t4-e0"]', p, 100);
        a.flow('[data-flow="t4-e1"]', p, 100);
        a.along('#t4-p0', '[data-pkt="t4a"]', a.paced('#t4-p0', p, { loop: true, phase: 0.1 }));
        a.along('#t4-p1', '[data-pkt="t4b"]', a.paced('#t4-p1', p, { loop: true, phase: 0.6 }));
      };
    },
  };
}


/* ------------------------------------------------------------------ */
/*  Step 3 — WAN operations, terminology & the provider edge           */
/* ------------------------------------------------------------------ */

function s3(): Scene {
  const P = (x: number, y: number, w: number, h: number, title: string, tone: string, content: string) => panel(x, y, w, h, { tone, title, header: 34, titleSize: 11 }) + content;
  const svg = `
    <!-- Layer strip -->
    ${panel(30, 22, 940, 84, { tone: 'border' })}
    ${txt(48, 47, 'WAN OPERATIONS', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(48, 73, 'Primarily OSI Layers 1 & 2', { size: 19, weight: 700, anchor: 'start' })}
    ${txt(48, 93, 'Standards: TIA/EIA · ISO · IEEE', { size: 11, tone: 'muted', weight: 600, anchor: 'start' })}
    ${rect(418, 36, 272, 56, { rx: 11, fill: 'accent', stroke: 'accent', sw: 1.4, fo: 0.1 })}
    ${txt(432, 56, 'LAYER 1 · PHYSICAL', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(432, 77, 'electrical · mechanical · functional', { size: 11, tone: 'ink', weight: 500, anchor: 'start' })}
    ${rect(702, 36, 250, 56, { rx: 11, fill: 'teal', stroke: 'teal', sw: 1.4, fo: 0.1 })}
    ${txt(716, 56, 'LAYER 2 · DATA LINK', { size: 11, tone: 'teal', weight: 700, anchor: 'start', cap: true })}
    ${txt(716, 77, 'addressing · flow · encapsulation', { size: 11, tone: 'ink', weight: 500, anchor: 'start' })}

    <!-- Domains -->
    ${rect(26, 124, 318, 284, { rx: 16, fill: 'panel', stroke: 'accent', sw: 1.6 })}
    ${rect(382, 124, 592, 284, { rx: 16, fill: 'panel', stroke: 'border', sw: 1.6 })}
    ${txt(44, 148, 'ENTERPRISE EDGE · CPE', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(956, 148, 'WAN SERVICE PROVIDER', { size: 11, tone: 'muted', weight: 700, anchor: 'end', cap: true })}

    <!-- Demarcation -->
    ${wire('M 356 138 L 356 396', { tone: 'amber', w: 2.2, dash: '6 7' })}
    ${pill(356, 180, 'Demarcation point', { tone: 'amber', size: 11, h: 25 })}
    ${rect(346, 232, 20, 28, { rx: 5, fill: 'panel', stroke: 'amber', sw: 2 })}
    <path d="M350 240h12M350 252h12M354 236v5M358 236v5M354 247v5M358 247v5" class="${STROKE.amber}" stroke-width="1.6" fill="none" stroke-linecap="round"/>

    <!-- Customer premises -->
    ${wire('M 104 244 L 147 244', { tone: 'teal', w: 2.4 })}
    ${wire('M 205 244 L 250 244', { tone: 'teal', w: 2.4 })}
    ${ico('laptop', 76, 244, 56, 'ink')}
    ${txt(76, 292, 'Customer host', { size: 11, tone: 'muted', weight: 600 })}
    ${ico('router', 176, 244, 58, 'accent')}
    ${txt(176, 292, 'DTE router', { size: 12, weight: 700 })}
    ${txt(176, 308, 'customer device', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('modem', 278, 244, 54, 'teal')}
    ${txt(278, 292, 'DCE', { size: 12, weight: 700 })}
    ${txt(278, 308, 'CSU/DSU or modem', { size: 10, tone: 'muted', weight: 600 })}

    <!-- Local loop -->
    ${wire('M 307 244 L 456 244', { tone: 'accent', w: 3.2 })}
    ${flow('M 307 244 L 456 244', 'accent', 's3-loop', '3 14', 4)}
    ${pill(380, 218, 'Local loop · "last mile"', { tone: 'accent', size: 11, h: 25 })}
    ${txt(420, 270, 'copper/fiber', { size: 10, tone: 'muted', weight: 600 })}

    <!-- Central office -->
    ${ico('building', 494, 240, 64, 'ink')}
    <circle cx="526" cy="220" r="12" fill="var(--panel)" class="${STROKE.accent}" stroke-width="2"/>
    <path d="M520 216h12M520 224h12M525 212v16M531 212v16" class="${STROKE.accent}" stroke-width="1.3" fill="none" opacity="0.85"/>
    ${txt(494, 290, 'Central Office (CO)', { size: 12, weight: 700 })}
    ${txt(494, 306, 'connects CPE to provider', { size: 10, tone: 'muted', weight: 600 })}

    <!-- Link to provider backbone -->
    ${wire('M 529 244 L 590 242', { tone: 'accent', w: 3 })}
    ${flow('M 529 244 L 590 242', 'accent', 's3-co', '3 12', 3.6)}

    <!-- Toll network -->
    ${cloud(748, 240, 'TOLL NETWORK', { w: 334, h: 192, tone: 'accent', labelSize: 18, sub: 'long-haul all-digital fiber', subSize: 12, nameDy: 4 })}
    ${ico('router', 686, 184, 38, 'accent')}
    ${ico('router', 810, 184, 38, 'accent')}
    ${flow('M 706 184 L 790 184', 'accent', 's3-toll', '2 11', 2.8)}
    <circle cx="956" cy="241" r="4" class="${FILL.accent}"/>

    <!-- Bottom reference cards -->
    ${P(30, 424, 296, 170, 'CPE · CUSTOMER PREMISES EQUIPMENT', 'accent', `
      ${txt(46, 482, 'DTE · Data Terminal Equipment', { size: 12, weight: 700, tone: 'accent', anchor: 'start' })}
      ${lines(46, 500, ['Customer devices that pass data', 'to the WAN; connects via the DCE.'], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 17 })}
      ${txt(46, 540, 'DCE · Data Communications Equipment', { size: 12, weight: 700, tone: 'teal', anchor: 'start' })}
      ${lines(46, 558, ['Puts data on the local loop (CSU/DSU', 'or modem). CPE = devices + wiring.'], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 17 })}
    `)}
    ${P(342, 424, 302, 170, 'LOCAL LOOP · "LAST MILE"', 'amber', `
      ${txt(358, 482, 'CPE  →  Central Office (CO)', { size: 12, weight: 700, tone: 'amber', anchor: 'start' })}
      ${lines(358, 500, ['The actual copper or fiber cable from', 'the CPE to the provider\'s CO.'], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 17 })}
      ${txt(358, 539, 'CO · local provider facility', { size: 12, weight: 700, tone: 'amber', anchor: 'start' })}
      ${lines(358, 557, ['Houses the CO switch that connects', 'the CPE to the provider network.'], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 17 })}
    `)}
    ${P(660, 424, 310, 170, 'TOLL NETWORK · PROVIDER BACKBONE', 'violet', `
      ${lines(676, 482, ['Long-haul, all-digital, fiber-optic', 'lines and other equipment inside', 'the WAN provider network.'], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 17 })}
      ${rect(676, 532, 278, 46, { rx: 10, fill: 'violet', stroke: 'violet', sw: 1.3, fo: 0.1 })}
      ${txt(691, 550, 'L1: electrical, mechanical, functional', { size: 11, tone: 'violet', weight: 700, anchor: 'start' })}
      ${txt(691, 568, 'L2: physical addressing, flow, framing', { size: 11, tone: 'ink', weight: 500, anchor: 'start' })}
    `)}

    ${path('s3-path', 'M 90 244 L 176 244 L 278 244 L 356 244 L 494 244 L 602 240 C 624 220 644 188 686 184 L 810 184 C 858 188 898 220 958 240')}
    ${pkt(438, 244, 'DATA', 'accent', 's3', { size: 10, h: 22 })}
  `;

  return {
    svg,
    desc: 'WAN operations focus on OSI Layer 1 and Layer 2. At the enterprise edge, customer premises equipment includes a laptop, a DTE router and a DCE modem or CSU/DSU. The DCE puts data onto the local loop, which crosses the demarcation point and reaches the provider central office. The CO connects CPE to the provider network; the toll network is the long-haul, all-digital fiber-optic backbone.',
    motion(a) {
      fitLoops(a, [['#s3-path']]);
      return (p) => {
        a.along('#s3-path', '[data-pkt="s3"]', a.paced('#s3-path', p, { loop: true }));
        a.flow('[data-flow="s3-loop"]', p, 136);
        a.flow('[data-flow="s3-co"]', p, 72);
        a.flow('[data-flow="s3-toll"]', p, 72);
      };
    },
  };
}


/* ------------------------------------------------------------------ */
/*  Step 4 — Circuit switching vs packet switching                     */
/* ------------------------------------------------------------------ */

function s4(): Scene {
  const svg = `
    <!-- LEFT: circuit switching -->
    ${panel(28, 30, 456, 562, { tone: 'amber', title: 'CIRCUIT SWITCHING', right: 'reserve first, then send', header: 42, titleSize: 13 })}
    ${cloud(258, 174, '', { w: 292, h: 132, tone: 'amber', fill: 'panel' })}
    ${ico('laptop', 76, 172, 56, 'ink')}
    ${txt(76, 216, 'Sender A', { size: 12, weight: 700 })}
    ${ico('laptop', 436, 172, 56, 'ink')}
    ${txt(436, 216, 'Receiver B', { size: 12, weight: 700 })}
    ${pill(256, 108, 'dedicated end-to-end circuit', { tone: 'amber', size: 11, h: 26 })}
    ${wire('M 104 172 L 190 168 L 258 168 L 326 168 L 408 172', { tone: 'border', w: 12, op: 0.45 })}
    <path data-move data-band="s4" d="M 104 172 L 190 168 L 258 168 L 326 168 L 408 172" fill="none" stroke="none" class="${STROKE.amber}" stroke-width="11" stroke-linecap="round" opacity="0.18"/>
    ${ico('switch', 190, 168, 34, 'amber')}
    ${ico('switch', 258, 168, 34, 'amber')}
    ${ico('switch', 326, 168, 34, 'amber')}
    ${wire('M 104 172 L 190 168 L 258 168 L 326 168 L 408 172', { tone: 'amber', w: 3 })}
    ${flow('M 104 172 L 190 168 L 258 168 L 326 168 L 408 172', 'amber', 's4-circuit', '1 13', 4.2)}
    ${tag(256, 244, 'No other traffic can use the reserved path', { tone: 'amber', size: 11, h: 25 })}

    <!-- circuit setup steps -->
    ${circle(72, 282, 11, { fill: 'amber', stroke: 'none' })}
    ${txt(72, 286, '1', { size: 11, tone: 'white', weight: 700 })}
    ${txt(89, 286, 'Dial / request', { size: 11, weight: 600, anchor: 'start' })}
    <path d="M 181 282 h11 m-4 -4 l4 4 l-4 4" fill="none" class="${STROKE.muted}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    ${circle(214, 282, 11, { fill: 'amber', stroke: 'none' })}
    ${txt(214, 286, '2', { size: 11, tone: 'white', weight: 700 })}
    ${txt(231, 286, 'Reserve path', { size: 11, weight: 600, anchor: 'start' })}
    <path d="M 325 282 h11 m-4 -4 l4 4 l-4 4" fill="none" class="${STROKE.muted}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    ${circle(358, 282, 11, { fill: 'amber', stroke: 'none' })}
    ${txt(358, 286, '3', { size: 11, tone: 'white', weight: 700 })}
    ${txt(375, 286, 'Data flows', { size: 11, weight: 600, anchor: 'start' })}

    ${rect(46, 318, 420, 254, { rx: 12, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${txt(62, 344, 'HOW CIRCUIT SWITCHING WORKS', { size: 11, tone: 'amber', weight: 700, anchor: 'start', cap: true })}
    ${facts(62, 370, [
      ['Dedicated circuit (or channel) is set up', 'between nodes before users communicate.'],
      ['Dynamically establishes a dedicated', 'virtual connection for voice or data.'],
      ['Communication cannot start until the', 'connection is established.'],
      ['Dialling a number is an example; PSTN', 'and ISDN are common circuit-switched WANs.'],
    ], { size: 13, lh: 19, gap: 7, tone: 'amber' }).svg}

    <!-- RIGHT: packet switching -->
    ${panel(516, 30, 456, 562, { tone: 'teal', title: 'PACKET SWITCHING', right: 'share links, route packets', header: 42, titleSize: 13 })}
    ${cloud(744, 178, '', { w: 372, h: 150, tone: 'teal', fill: 'panel' })}
    ${pill(744, 108, 'shared network · no circuit setup', { tone: 'teal', size: 11, h: 26 })}
    ${ico('server', 566, 180, 44, 'ink')}
    ${txt(566, 216, 'SRV1', { size: 12, weight: 700 })}
    ${ico('server', 922, 180, 44, 'ink')}
    ${txt(922, 216, 'SRV2', { size: 12, weight: 700 })}
    ${wire('M 584 180 L 642 180', { tone: 'muted', w: 2.2, op: 0.7 })}
    ${wire('M 656 164 L 704 136', { tone: 'muted', w: 2.2, op: 0.7 })}
    ${wire('M 656 196 L 704 224', { tone: 'muted', w: 2.2, op: 0.7 })}
    ${wire('M 734 132 L 784 168', { tone: 'muted', w: 2.2, op: 0.7 })}
    ${wire('M 734 228 L 784 192', { tone: 'muted', w: 2.2, op: 0.7 })}
    ${wire('M 808 180 L 904 180', { tone: 'muted', w: 2.2, op: 0.7 })}
    ${flow('M 584 180 L 642 180', 'teal', 's4-l0', '2 12', 2.8)}
    ${flow('M 656 164 L 704 136', 'teal', 's4-l1', '2 10', 2.8)}
    ${flow('M 656 196 L 704 224', 'teal', 's4-l2', '2 10', 2.8)}
    ${flow('M 734 132 L 784 168', 'teal', 's4-l3', '2 10', 2.8)}
    ${flow('M 734 228 L 784 192', 'teal', 's4-l4', '2 10', 2.8)}
    ${flow('M 808 180 L 904 180', 'teal', 's4-l5', '2 12', 2.8)}
    ${ico('router', 652, 180, 36, 'teal')}
    ${ico('router', 718, 126, 36, 'teal')}
    ${ico('router', 718, 234, 36, 'teal')}
    ${ico('router', 796, 180, 36, 'teal')}
    ${txt(652, 212, 'R1', { size: 10, tone: 'muted', weight: 700 })}
    ${txt(796, 212, 'R4', { size: 10, tone: 'muted', weight: 700 })}
    ${tag(652, 243, 'queue', { tone: 'teal', size: 10, h: 22 })}

    <!-- packet routing steps -->
    ${circle(560, 282, 11, { fill: 'teal', stroke: 'none' })}
    ${txt(560, 286, '1', { size: 11, tone: 'white', weight: 700 })}
    ${txt(577, 286, 'No setup', { size: 11, weight: 600, anchor: 'start' })}
    <path d="M 657 282 h11 m-4 -4 l4 4 l-4 4" fill="none" class="${STROKE.muted}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    ${circle(690, 282, 11, { fill: 'teal', stroke: 'none' })}
    ${txt(690, 286, '2', { size: 11, tone: 'white', weight: 700 })}
    ${txt(707, 286, 'Route packets', { size: 11, weight: 600, anchor: 'start' })}
    <path d="M 814 282 h11 m-4 -4 l4 4 l-4 4" fill="none" class="${STROKE.muted}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    ${circle(847, 282, 11, { fill: 'teal', stroke: 'none' })}
    ${txt(847, 286, '3', { size: 11, tone: 'white', weight: 700 })}
    ${txt(864, 286, 'Share links', { size: 11, weight: 600, anchor: 'start' })}

    ${rect(534, 318, 420, 254, { rx: 12, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${txt(550, 344, 'HOW PACKET SWITCHING WORKS', { size: 11, tone: 'teal', weight: 700, anchor: 'start', cap: true })}
    ${facts(550, 370, [
      ['Splits traffic into packets routed', 'over a shared network.'],
      ['Connectionless: full addressing info', 'in each packet — e.g. the Internet.'],
      ['Connection-oriented: predetermined', 'route; identifier carried in each packet', '(Frame Relay uses DLCIs).'],
      ['Costs less than circuit switching, but', 'latency and jitter are greater.'],
    ], { size: 13, lh: 19, gap: 7, tone: 'teal' }).svg}

    ${path('s4-cpath', 'M 104 172 L 190 168 L 258 168 L 326 168 L 408 172')}
    ${path('s4-p1', 'M 584 180 L 652 180 L 718 126 L 796 180 L 904 180')}
    ${path('s4-p2', 'M 584 180 L 652 180 L 718 234 L 796 180 L 904 180')}
    ${pkt(700, 140, 'P1', 'accent', 's4-p1', { size: 10, h: 22 })}
    ${pkt(680, 220, 'P2', 'amber', 's4-p2', { size: 10, h: 22 })}
    ${pkt(848, 180, 'P3', 'violet', 's4-p3', { size: 10, h: 22 })}
    <g data-move data-pkt="s4-data" transform="translate(258 168)">${chip('DATA', 'amber', { size: 10, h: 22 })}</g>
    <g data-move data-pkt="s4-setup" transform="translate(138 172)" opacity="0">${chip('SETUP', 'rose', { size: 10, h: 20 })}</g>
  `;

  return {
    svg,
    desc: 'Circuit switching reserves a dedicated end-to-end circuit before any communication starts. A setup request travels from sender to receiver; once the circuit is established, data flows and no other traffic can use that reserved path. Common examples are the PSTN and ISDN. Packet switching splits traffic into packets routed over shared links without a circuit setup. Connectionless systems such as the Internet carry full addressing information in every packet; connection-oriented systems such as Frame Relay predetermine a route and carry an identifier such as a DLCI. Packet switching costs less, but adds latency and jitter.',
    motion(a) {
      const setupTravel = a.travelTime('#s4-cpath');
      const p1Travel = a.travelTime('#s4-p1');
      const p2Travel = a.travelTime('#s4-p2');
      let need = a.baseDuration();
      if (setupTravel > 0) {
        need = Math.max(need, setupTravel / 0.24, setupTravel / 0.7);
      }
      if (p1Travel > 0) need = Math.max(need, p1Travel);
      if (p2Travel > 0) need = Math.max(need, p2Travel);
      a.setBaseDuration(need);
      const data = a.q('[data-pkt="s4-data"]');
      const setup = a.q('[data-pkt="s4-setup"]');
      const band = a.q('[data-band="s4"]');
      const circuit = a.q('[data-flow="s4-circuit"]');
      const circuitDot = a.q('[data-pkt="s4-date"]');
      const setOp = (el: SVGElement, v: number) => {
        if (!el) return;
        el.style.opacity = String(clamp01(v));
        el.dataset.move = '1';
      };
      return (p) => {
        /* Circuit: setup burst first, then the dedicated path opens. */
        const ready = span(p, 0.2, 0.32);
        setOp(band, ready * 0.2);
        setOp(circuit, ready);
        if (setup) {
          if (p < 0.24) {
            a.along('#s4-cpath', setup, a.paced('#s4-cpath', p));
            setOp(setup, 1);
          } else setOp(setup, 0);
        }
        if (data) {
          if (p < 0.3) {
            data.style.opacity = '0';
            data.dataset.move = '1';
            a.place(data, 258, 168, { opacity: 0 });
          } else {
            setOp(data, 1);
            a.along('#s4-cpath', data, a.paced('#s4-cpath', p, { start: 0.3, loop: true }));
          }
        }
        /* Packet-switched side: three flows, packets advance independently. */
        for (let i = 0; i < 6; i++) a.flow(`[data-flow="s4-l${i}"]`, p, 96);
        a.along('#s4-p1', '[data-pkt="s4-p1"]', a.paced('#s4-p1', p, { loop: true, phase: 0.08 }));
        a.along('#s4-p2', '[data-pkt="s4-p2"]', a.paced('#s4-p2', p, { loop: true, phase: 0.24 }));
        a.along('#s4-p1', '[data-pkt="s4-p3"]', a.paced('#s4-p1', p, { loop: true, phase: 0.6 }));
      };
    },
  };
}


/* ------------------------------------------------------------------ */
/*  Step 5 — Private WAN: leased lines, dialup and ISDN                */
/* ------------------------------------------------------------------ */

function s5(): Scene {
  const svg = `
    <!-- Leased line -->
    ${panel(30, 24, 940, 300, { tone: 'accent', title: 'LEASED LINE · DEDICATED POINT-TO-POINT', right: 'always active · pre-established path', header: 40, titleSize: 12 })}
    ${cloud(318, 142, '', { w: 190, h: 112, tone: 'accent', fill: 'bg' })}
    ${pill(318, 118, 'T1 / E1 leased line', { tone: 'accent', size: 11, h: 24 })}
    ${txt(318, 183, 'provider network', { size: 11, tone: 'accent', weight: 600 })}
    ${wire('M 97 156 L 140 156', { tone: 'accent', w: 2.6 })}
    ${wire('M 188 156 L 224 156', { tone: 'accent', w: 2.6 })}
    ${wire('M 412 156 L 448 156', { tone: 'accent', w: 2.6 })}
    ${wire('M 496 156 L 539 156', { tone: 'accent', w: 2.6 })}
    ${flow('M 97 156 L 140 156', 'accent', 's5-l0', '2 12', 3.2)}
    ${flow('M 188 156 L 224 156', 'accent', 's5-l1', '2 11', 3.2)}
    ${flow('M 412 156 L 448 156', 'accent', 's5-l2', '2 11', 3.2)}
    ${flow('M 496 156 L 539 156', 'accent', 's5-l3', '2 12', 3.2)}
    ${ico('router', 72, 156, 50, 'accent')}
    ${txt(72, 196, 'Site A', { size: 12, weight: 700 })}
    ${ico('modem', 164, 156, 46, 'teal')}
    ${txt(164, 196, 'CSU/DSU', { size: 11, tone: 'muted', weight: 600 })}
    ${ico('modem', 472, 156, 46, 'teal')}
    ${txt(472, 196, 'CSU/DSU', { size: 11, tone: 'muted', weight: 600 })}
    ${ico('router', 564, 156, 50, 'accent')}
    ${txt(564, 196, 'Site B', { size: 12, weight: 700 })}

    <!-- Bandwidth ladder -->
    ${rect(46, 230, 554, 76, { rx: 12, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${txt(60, 250, 'NORTH AMERICAN T-CARRIER LADDER', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${rect(60, 262, 130, 32, { rx: 8, fill: 'panel', stroke: 'accent', sw: 1.4, fo: 0.06 })}
    ${txt(125, 282, 'DS0 · 64 kb/s', { size: 11, weight: 700, tone: 'accent' })}
    <path d="M 193 278 h8 m-3 -3 l3 3 l-3 3" fill="none" class="${STROKE.muted}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    ${rect(204, 262, 196, 32, { rx: 8, fill: 'panel', stroke: 'accent', sw: 1.4, fo: 0.06 })}
    ${txt(302, 282, 'T1 / DS1 · 1.544 Mb/s', { size: 11, weight: 700, tone: 'accent' })}
    <path d="M 403 278 h8 m-3 -3 l3 3 l-3 3" fill="none" class="${STROKE.muted}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    ${rect(414, 262, 172, 32, { rx: 8, fill: 'panel', stroke: 'accent', sw: 1.4, fo: 0.06 })}
    ${txt(500, 282, 'T3 / DS3 · 44.736 Mb/s', { size: 11, weight: 700, tone: 'accent' })}
    ${txt(60, 313, '24 DS0s bundle into one T1 line · 28 DS1s bundle into one T3 line', { size: 10, tone: 'muted', weight: 500, anchor: 'start' })}

    <!-- Leased facts -->
    ${rect(624, 78, 328, 228, { rx: 12, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${txt(640, 100, 'WHY LEASED LINES?', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${facts(640, 122, [
      ['Permanent dedicated connection:', 'a pre-established WAN path from', 'customer premises into the provider.'],
      ['Also called leased circuits, serial', 'links, point-to-point links or T1/E1.', 'T1 = 1.544 Mb/s · E1 = 2.048 Mb/s.'],
      ['Price varies with bandwidth and', 'distance between the two sites.'],
      ['Constant availability matters for', 'VoIP and video over IP.'],
    ], { size: 12, lh: 16, gap: 4, tone: 'accent' }).svg}

    <!-- Dialup -->
    ${panel(30, 338, 452, 254, { tone: 'amber', title: 'DIALUP · ON-DEMAND OVER PSTN', header: 34, titleSize: 11 })}
    ${cloud(234, 394, 'PSTN', { w: 132, h: 72, tone: 'amber', labelSize: 13, fill: 'bg' })}
    ${wire('M 90 408 L 114 408', { tone: 'amber', w: 2.2 })}
    ${wire('M 150 408 L 172 408', { tone: 'amber', w: 2.2 })}
    ${wire('M 296 408 L 318 408', { tone: 'amber', w: 2.2 })}
    ${wire('M 354 408 L 395 408', { tone: 'amber', w: 2.2 })}
    ${flow('M 90 408 L 114 408', 'amber', 's5-d0', '2 10', 2.8)}
    ${flow('M 150 408 L 172 408', 'amber', 's5-d1', '2 8', 2.8)}
    ${flow('M 296 408 L 318 408', 'amber', 's5-d2', '2 8', 2.8)}
    ${flow('M 354 408 L 395 408', 'amber', 's5-d3', '2 10', 2.8)}
    ${ico('laptop', 70, 408, 40, 'ink')}
    ${txt(70, 442, 'Remote host', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('modem', 132, 408, 36, 'amber')}
    ${txt(132, 442, 'Modem', { size: 11, tone: 'muted', weight: 600 })}
    ${ico('modem', 336, 408, 36, 'amber')}
    ${txt(336, 442, 'Modem', { size: 11, tone: 'muted', weight: 600 })}
    ${ico('server', 414, 408, 38, 'ink')}
    ${txt(414, 442, 'Host', { size: 11, tone: 'muted', weight: 600 })}
    ${facts(46, 466, [
      ['Modem modulates binary → analog at', 'the source; demodulates at the destination.'],
      ['Analog telephone lines and the local loop', 'limit the signal rate to less than 56 kb/s.'],
      ['On-demand WAN access when no other', 'WAN technology is available.'],
    ], { size: 12, lh: 17, gap: 4, tone: 'amber' }).svg}

    <!-- ISDN -->
    ${panel(494, 338, 476, 254, { tone: 'teal', title: 'ISDN · DIGITAL CIRCUIT SWITCHING', right: 'TDM over the PSTN', header: 34, titleSize: 11 })}
    ${cloud(734, 388, 'PSTN / ISDN', { w: 164, h: 72, tone: 'teal', labelSize: 13, fill: 'bg' })}
    ${wire('M 567 402 L 591 402', { tone: 'teal', w: 2.2 })}
    ${wire('M 625 402 L 652 402', { tone: 'teal', w: 2.2 })}
    ${wire('M 816 402 L 887 402', { tone: 'teal', w: 2.2 })}
    ${flow('M 567 402 L 591 402', 'teal', 's5-i0', '2 8', 2.8)}
    ${flow('M 625 402 L 652 402', 'teal', 's5-i1', '2 9', 2.8)}
    ${flow('M 816 402 L 887 402', 'teal', 's5-i2', '2 12', 2.8)}
    ${ico('router', 548, 402, 38, 'accent')}
    ${txt(548, 438, 'Router', { size: 11, tone: 'muted', weight: 600 })}
    ${ico('modem', 608, 402, 34, 'amber')}
    ${txt(608, 438, 'TA', { size: 11, tone: 'muted', weight: 600 })}
    ${ico('router', 906, 402, 38, 'accent')}
    ${txt(906, 438, 'Router', { size: 11, tone: 'muted', weight: 600 })}
    ${segBar(520, 448, 24, [
      { label: 'B · 64 kb/s', w: 148, tone: 'accent', solid: true },
      { label: 'B · 64 kb/s', w: 148, tone: 'accent', solid: true },
      { label: 'D · 16 kb/s', w: 112, tone: 'amber', solid: true },
    ], { gap: 6, size: 11, rx: 8 })}
    ${facts(508, 488, [
      ['ISDN lets the PSTN local loop carry TDM digital', 'signals; a TA connects ISDN BRI to a router.'],
      ['BRI: 2 × 64 kb/s B + 16 kb/s D (signaling).', 'PRI (N. America): 23B + D → up to 1.544 Mb/s total.'],
      ['Uses: extra leased-line capacity or backup;', 'declining as DSL and other broadband grow.'],
    ], { size: 12, lh: 15.5, gap: 4, tone: 'teal' }).svg}

    ${path('s5-lpath', 'M 72 156 L 564 156')}
    ${path('s5-dpath', 'M 70 408 L 132 408 L 234 408 L 336 408 L 414 408')}
    ${path('s5-ipath', 'M 548 402 L 608 402 L 734 402 L 906 402')}
    ${pkt(318, 156, 'DATA', 'accent', 's5-l', { size: 10, h: 22 })}
    ${pkt(186, 408, 'CALL', 'amber', 's5-d', { size: 10, h: 22 })}
    ${pkt(860, 402, 'DATA', 'teal', 's5-i', { size: 10, h: 22 })}
  `;

  return {
    svg,
    desc: 'Three private WAN options. A leased line is a permanent dedicated point-to-point path from one customer site through the provider network to another, typically a T1 (1.544 Mb/s) or E1 (2.048 Mb/s) circuit. The T-carrier ladder starts at a 64 kb/s DS0, bundles 24 DS0s into a T1/DS1, and 28 DS1s into a T3/DS3. Dialup uses modems over analog telephone lines and is limited by the local loop and PSTN to less than 56 kb/s. ISDN carries digital TDM channels over the PSTN local loop: BRI has two 64 kb/s B channels and one 16 kb/s D channel; North American PRI has 23 B channels plus a 64 kb/s D channel for up to 1.544 Mb/s, often as extra capacity or backup for a leased line.',
    motion(a) {
      fitLoops(a, [['#s5-lpath'], ['#s5-dpath'], ['#s5-ipath']]);
      return (p) => {
        for (let i = 0; i < 4; i++) {
          a.flow(`[data-flow="s5-l${i}"]`, p, 60 + i * 18);
          a.flow(`[data-flow="s5-d${i}"]`, p, 40 + i * 12);
        }
        for (let i = 0; i < 3; i++) a.flow(`[data-flow="s5-i${i}"]`, p, 60 + i * 22);
        a.along('#s5-lpath', '[data-pkt="s5-l"]', a.paced('#s5-lpath', p, { loop: true, phase: 0.08 }));
        a.along('#s5-dpath', '[data-pkt="s5-d"]', a.paced('#s5-dpath', p, { loop: true, phase: 0.1 }));
        a.along('#s5-ipath', '[data-pkt="s5-i"]', a.paced('#s5-ipath', p, { loop: true, phase: 0.15 }));
      };
    },
  };
}


/* ------------------------------------------------------------------ */
/*  Step 6 — Private WAN: packet, label, Ethernet and satellite        */
/* ------------------------------------------------------------------ */

function s6(): Scene {
  const F = (x: number, y: number, items: (string | string[])[], tone: string) => facts(x, y, items, { size: 12, lh: 15.5, gap: 3, tone }).svg;

  /* --- Frame Relay --- */
  const fr = `
    ${panel(30, 24, 302, 316, { tone: 'teal', title: 'FRAME RELAY · LAYER 2 NBMA', header: 34, titleSize: 11 })}
    ${rect(42, 66, 278, 106, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${cloud(183, 116, '', { w: 136, h: 86, tone: 'teal', fill: 'bg' })}
    ${wire('M 94 116 C 128 112 142 94 183 92 S 246 92 270 96', { tone: 'teal', w: 2.2 })}
    ${wire('M 94 124 C 130 128 146 146 183 148 S 246 148 270 148', { tone: 'amber', w: 2.2 })}
    ${flow('M 94 116 C 128 112 142 94 183 92 S 246 92 270 96', 'teal', 's6-fr1', '2 10', 2.8)}
    ${flow('M 94 124 C 130 128 146 146 183 148 S 246 148 270 148', 'amber', 's6-fr2', '2 10', 2.8)}
    ${ico('router', 74, 120, 40, 'teal')}
    ${txt(74, 157, 'HQ', { size: 11, tone: 'muted', weight: 700 })}
    ${ico('router', 286, 96, 34, 'teal')}
    ${txt(286, 121, 'A', { size: 10, tone: 'muted', weight: 700 })}
    ${ico('router', 286, 148, 34, 'teal')}
    ${txt(286, 172, 'B', { size: 10, tone: 'muted', weight: 700 })}
    ${txt(181, 82, 'DLCI 102', { size: 10, tone: 'teal', weight: 700 })}
    ${txt(181, 166, 'DLCI 201', { size: 10, tone: 'amber', weight: 700 })}
    ${F(46, 188, [
      ['Layer 2 non-broadcast multi-access', '(NBMA) WAN linking enterprise LANs.'],
      ['Up to 4 Mb/s; one router interface', 'reaches many sites via PVCs —', 'one interface serves all circuits.'],
      ['DLCIs identify each PVC; carries', 'voice and data bidirectionally.'],
    ], 'teal')}
    ${path('s6-fr-p1', 'M 74 120 C 128 112 142 94 183 92 S 246 92 286 96')}
    ${path('s6-fr-p2', 'M 74 120 C 130 128 146 146 183 148 S 246 148 286 148')}
    ${pkt(160, 97, 'PVC', 'teal', 's6-fr1', { size: 10, h: 20 })}
    ${pkt(166, 140, 'PVC', 'amber', 's6-fr2', { size: 10, h: 20 })}
  `;

  /* --- ATM --- */
  const atm = `
    ${panel(349, 24, 302, 316, { tone: 'violet', title: 'ATM · FIXED-LENGTH CELLS', header: 34, titleSize: 11 })}
    ${rect(361, 66, 278, 106, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${cloud(500, 90, '', { w: 126, h: 62, tone: 'violet', fill: 'bg' })}
    ${wire('M 404 94 L 441 94', { tone: 'violet', w: 2.2 })}
    ${wire('M 559 94 L 596 94', { tone: 'violet', w: 2.2 })}
    ${flow('M 404 94 L 441 94', 'violet', 's6-a0', '2 9', 2.6)}
    ${flow('M 559 94 L 596 94', 'violet', 's6-a1', '2 9', 2.6)}
    ${ico('router', 386, 94, 36, 'violet')}
    ${txt(386, 128, 'DTE', { size: 11, tone: 'muted', weight: 700 })}
    ${ico('router', 614, 94, 36, 'violet')}
    ${txt(614, 128, 'DTE', { size: 11, tone: 'muted', weight: 700 })}
    ${segBar(378, 136, 22, [
      { label: '5 B header', w: 84, tone: 'violet', solid: true },
      { label: '48 B payload', w: 160, tone: 'teal', solid: true },
    ], { gap: 0, size: 10, rx: 7 })}
    ${txt(500, 169, '= 53 bytes, always fixed', { size: 10, tone: 'muted', weight: 600 })}
    ${F(365, 188, [
      ['Fixed 53-byte cells: 5-byte header', '+ 48-byte payload (cell-based).'],
      ['Carries voice, video and data; fixed', 'cells suit real-time voice and video.'],
      ['Needs almost 20% more bandwidth', 'than Frame Relay for equal traffic.'],
      ['Segmented network-layer traffic adds', 'reassembly overhead at destination.'],
    ], 'violet')}
    ${path('s6-atm-path', 'M 386 94 L 614 94')}
    ${pkt(532, 93, 'CELL', 'violet', 's6-cell', { size: 10, h: 19 })}
  `;

  /* --- Ethernet WAN --- */
  const ew = `
    ${panel(668, 24, 302, 316, { tone: 'accent', title: 'ETHERNET WAN · FIBER', header: 34, titleSize: 11 })}
    ${rect(680, 66, 278, 106, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${cloud(820, 114, 'Metro Ethernet', { w: 154, h: 82, tone: 'accent', labelSize: 12, sub: 'fiber-optic WAN', subSize: 10, fill: 'bg' })}
    ${wire('M 732 116 L 744 114', { tone: 'accent', w: 2.2 })}
    ${wire('M 896 108 L 923 99', { tone: 'accent', w: 2.2 })}
    ${wire('M 896 122 L 923 128', { tone: 'accent', w: 2.2 })}
    ${flow('M 732 116 L 744 114', 'accent', 's6-e0', '2 7', 2.4)}
    ${flow('M 896 108 L 923 99', 'accent', 's6-e1', '2 8', 2.6)}
    ${flow('M 896 122 L 923 128', 'accent', 's6-e2', '2 8', 2.6)}
    ${ico('router', 712, 116, 40, 'accent')}
    ${txt(712, 146, 'HQ', { size: 11, tone: 'muted', weight: 700 })}
    ${ico('router', 938, 94, 34, 'ink')}
    ${txt(938, 73, 'Branch', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('router', 938, 132, 34, 'ink')}
    ${txt(938, 159, 'Branch', { size: 10, tone: 'muted', weight: 600 })}
    ${F(682, 184, [
      ['Fiber Ethernet WAN: 10000BASE-LX', 'reaches 5 km; 1000BASE-ZX 70 km.', '(Original Ethernet limit: 1 km).'],
      ['Benefits: lower expenses and admin,', 'easy integration with existing LANs,', 'enhanced business productivity.'],
      ['Commonly replaces Frame Relay and', 'ATM WAN links.'],
    ], 'accent')}
    ${path('s6-ew-p1', 'M 712 116 L 820 114 L 930 100')}
    ${path('s6-ew-p2', 'M 712 116 L 820 114 L 930 136')}
    ${pkt(792, 148, 'DATA', 'accent', 's6-ew1', { size: 10, h: 19 })}
    ${pkt(850, 148, 'DATA', 'accent', 's6-ew2', { size: 10, h: 19 })}
  `;

  /* --- MPLS --- */
  const mpls = `
    ${panel(30, 352, 461, 240, { tone: 'violet', title: 'MPLS · LABEL-SWITCHED PROVIDER WAN', right: 'short path labels', header: 34, titleSize: 11 })}
    ${rect(42, 392, 437, 88, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${cloud(262, 434, '', { w: 252, h: 82, tone: 'violet', fill: 'bg' })}
    ${wire('M 90 440 L 142 440', { tone: 'violet', w: 2.2 })}
    ${wire('M 178 440 L 245 440', { tone: 'border', w: 2.2 })}
    ${wire('M 279 440 L 346 440', { tone: 'border', w: 2.2 })}
    ${wire('M 382 440 L 422 440', { tone: 'violet', w: 2.2 })}
    ${flow('M 90 440 L 142 440', 'violet', 's6-m0', '2 9', 2.6)}
    ${flow('M 178 440 L 245 440', 'violet', 's6-m1', '2 12', 2.8)}
    ${flow('M 279 440 L 346 440', 'violet', 's6-m2', '2 12', 2.8)}
    ${flow('M 382 440 L 422 440', 'violet', 's6-m3', '2 9', 2.6)}
    ${ico('router', 70, 442, 40, 'ink')}
    ${txt(70, 474, 'CE', { size: 10, tone: 'muted', weight: 700 })}
    ${ico('router', 160, 440, 36, 'violet')}
    ${txt(160, 475, 'PE', { size: 10, tone: 'muted', weight: 700 })}
    ${ico('switch', 262, 440, 34, 'violet')}
    ${txt(262, 475, 'P', { size: 10, tone: 'muted', weight: 700 })}
    ${ico('router', 364, 440, 36, 'violet')}
    ${txt(364, 475, 'PE', { size: 10, tone: 'muted', weight: 700 })}
    ${ico('router', 442, 442, 40, 'ink')}
    ${txt(442, 474, 'CE', { size: 10, tone: 'muted', weight: 700 })}
    ${txt(116, 429, 'T1', { size: 10, tone: 'muted', weight: 600 })}
    ${txt(409, 429, 'T3', { size: 10, tone: 'muted', weight: 600 })}
    ${txt(262, 426, 'MPLS cloud', { size: 10, tone: 'violet', weight: 700 })}
    ${F(46, 492, [
      ['Directs data router-to-router with short', 'path labels rather than IP addresses.'],
      ['Multiprotocol: carries IPv4, IPv6,', 'Ethernet, ATM, DSL and Frame Relay.'],
      ['Primarily a service-provider WAN; sites', 'can use different access technologies.'],
    ], 'violet')}
    ${path('s6-mpls-path', 'M 70 442 L 160 440 L 262 440 L 364 440 L 442 442')}
    ${pkt(314, 439, 'DATA', 'violet', 's6-mpls', { size: 10, h: 18 })}
  `;

  /* --- VSAT --- */
  const vsat = `
    ${panel(509, 352, 461, 240, { tone: 'amber', title: 'VSAT · PRIVATE SATELLITE WAN', right: 'geosynchronous orbit', header: 34, titleSize: 11 })}
    ${rect(521, 392, 437, 88, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${wire('M 598 432 Q 660 394 722 412', { tone: 'amber', w: 2.4, dash: '4 6' })}
    ${wire('M 756 412 Q 818 394 880 432', { tone: 'amber', w: 2.4, dash: '4 6' })}
    ${flow('M 598 432 Q 660 394 722 412', 'amber', 's6-v1', '2 10', 2.8)}
    ${flow('M 756 412 Q 818 394 880 432', 'amber', 's6-v2', '2 10', 2.8)}
    ${ico('router', 576, 446, 40, 'ink')}
    ${txt(576, 474, 'Central site', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('router', 902, 446, 40, 'ink')}
    ${txt(902, 474, 'Remote VSAT site', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('satellite', 739, 416, 44, 'amber')}
    ${txt(640, 428, '~35,786 km', { size: 10, tone: 'muted', weight: 600 })}
    ${txt(838, 428, '~35,786 km', { size: 10, tone: 'muted', weight: 600 })}
    ${txt(739, 453, 'geosynchronous satellite', { size: 10, tone: 'amber', weight: 600 })}
    ${F(525, 492, [
      ['VSAT creates a private satellite WAN', 'where no service provider offers service.'],
      ['A small satellite dish at the remote site', 'connects to a geosynchronous satellite.'],
      ['Signals travel ~35,786 km (22,236 mi)', 'to the satellite and back.'],
    ], 'amber')}
    ${path('s6-vsat-path', 'M 576 446 Q 660 396 739 414 Q 818 396 902 446')}
    ${pkt(678, 404, 'DATA', 'amber', 's6-vsat', { size: 10, h: 19 })}
  `;

  return {
    svg: `${fr}${atm}${ew}${mpls}${vsat}`,
    desc: 'Private WAN technologies beyond leased lines. Frame Relay is a Layer 2 NBMA service using Permanent Virtual Circuits identified by DLCIs, with rates up to 4 Mb/s. ATM uses fixed 53-byte cells (5-byte header and 48-byte payload) suited to voice and video, at about 20% more bandwidth than Frame Relay. Fiber Ethernet WAN reaches 5 km with 10000BASE-LX and 70 km with 1000BASE-ZX, replacing Frame Relay and ATM. MPLS directs traffic with short path labels and carries many protocols over one provider cloud. VSAT links a remote site through a geosynchronous satellite about 35,786 km away.',
    motion(a) {
      fitLoops(a, [
        ['#s6-fr-p1'],
        ['#s6-fr-p2'],
        ['#s6-atm-path'],
        ['#s6-ew-p1'],
        ['#s6-ew-p2'],
        ['#s6-mpls-path'],
        ['#s6-vsat-path'],
      ]);
      return (p) => {
        a.flow('[data-flow="s6-fr1"]', p, 110);
        a.flow('[data-flow="s6-fr2"]', p, 110);
        a.along('#s6-fr-p1', '[data-pkt="s6-fr1"]', a.paced('#s6-fr-p1', p, { loop: true, phase: 0.1 }));
        a.along('#s6-fr-p2', '[data-pkt="s6-fr2"]', a.paced('#s6-fr-p2', p, { loop: true, phase: 0.55 }));
        a.flow('[data-flow="s6-a0"]', p, 48);
        a.flow('[data-flow="s6-a1"]', p, 48);
        a.along('#s6-atm-path', '[data-pkt="s6-cell"]', a.paced('#s6-atm-path', p, { loop: true, phase: 0.2 }));
        a.flow('[data-flow="s6-e0"]', p, 24);
        a.flow('[data-flow="s6-e1"]', p, 64);
        a.flow('[data-flow="s6-e2"]', p, 64);
        a.along('#s6-ew-p1', '[data-pkt="s6-ew1"]', a.paced('#s6-ew-p1', p, { loop: true, phase: 0.08 }));
        a.along('#s6-ew-p2', '[data-pkt="s6-ew2"]', a.paced('#s6-ew-p2', p, { loop: true, phase: 0.55 }));
        for (let i = 0; i < 4; i++) a.flow(`[data-flow="s6-m${i}"]`, p, 60 + i * 14);
        a.along('#s6-mpls-path', '[data-pkt="s6-mpls"]', a.paced('#s6-mpls-path', p, { loop: true, phase: 0.05 }));
        a.flow('[data-flow="s6-v1"]', p, 100);
        a.flow('[data-flow="s6-v2"]', p, 100);
        a.along('#s6-vsat-path', '[data-pkt="s6-vsat"]', a.paced('#s6-vsat-path', p, { loop: true, phase: 0.08 }));
      };
    },
  };
}


/* ------------------------------------------------------------------ */
/*  Step 7 — Public WAN: DSL, cable and wireless broadband             */
/* ------------------------------------------------------------------ */

function s7(): Scene {
  const adslBars = (x0: number, n: number, gap: number, w: number, top: number, bottom: number, tone: string) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const h = 13 + ((i * 7 + 3) % 11);
      s += `<rect x="${x0 + i * (w + gap)}" y="${bottom - h}" width="${w}" height="${h}" rx="${Math.min(3, w / 2)}" class="${FILL[tone]}" opacity="${i % 2 ? 0.62 : 0.88}"/>`;
    }
    return s;
  };
  const waveRow = (x: number, y: number, tone: string, linesArr: string[]) =>
    lines(x, y, linesArr, { size: 11, tone: 'ink', weight: 500, anchor: 'start', lh: 15.5 });

  const svg = `
    <!-- DSL -->
    ${panel(30, 24, 302, 484, { tone: 'accent', title: 'DSL · COPPER LOCAL LOOP', header: 34, titleSize: 11 })}
    ${rect(42, 68, 278, 98, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${wire('M 90 106 L 113 106', { tone: 'accent', w: 2.2 })}
    ${wire('M 147 106 L 263 106', { tone: 'accent', w: 2.2 })}
    ${flow('M 90 106 L 113 106', 'accent', 's7-d0', '2 8', 2.6)}
    ${flow('M 147 106 L 263 106', 'accent', 's7-d1', '3 12', 3.2)}
    ${ico('router', 72, 106, 36, 'accent')}
    ${txt(72, 134, 'Router', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('modem', 130, 106, 34, 'teal')}
    ${txt(130, 134, 'DSL modem', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('server', 281, 106, 36, 'violet')}
    ${txt(281, 134, 'DSLAM · CO', { size: 10, tone: 'muted', weight: 600 })}
    ${txt(206, 91, 'twisted-pair copper', { size: 10, tone: 'muted', weight: 600 })}
    ${rect(42, 174, 278, 112, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${txt(54, 192, 'ADSL FREQUENCY ALLOCATION', { size: 10, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${wire('M 54 258 H 310', { tone: 'muted', w: 1.8 })}
    <path d="M56 258 Q62 236 68 258Z" class="${FILL.amber}" opacity="0.88"/>
    ${adslBars(82, 8, 3.6, 4.6, 0, 258, 'teal')}
    ${adslBars(150, 18, 3.8, 4.4, 0, 258, 'accent')}
    ${txt(54, 231, 'POTS', { size: 10, tone: 'amber', weight: 700, anchor: 'start' })}
    ${txt(114, 220, 'Upstream', { size: 10, tone: 'teal', weight: 700 })}
    ${txt(222, 207, 'Downstream', { size: 10, tone: 'accent', weight: 700 })}
    ${txt(64, 274, '0–4k', { size: 10, tone: 'muted', weight: 600 })}
    ${txt(113, 274, '26–138k', { size: 10, tone: 'muted', weight: 600 })}
    ${txt(222, 274, '138–1100k', { size: 10, tone: 'muted', weight: 600 })}
    ${facts(46, 302, [
      ['Always-on IP service over existing', 'twisted-pair telephone lines.'],
      ['DSL modem converts Ethernet to', 'a DSL signal for the CO; a DSLAM', 'multiplexes subscriber lines into', 'one high-capacity link to an ISP.'],
      ['ADSL: downstream > upstream; SDSL', 'is equal both ways. ADSL loop must', 'be < 5.46 km (3.39 mi) for service.'],
      ['Not shared: every subscriber has a', 'separate direct line to the DSLAM.'],
    ], { size: 12, lh: 16, gap: 4, tone: 'accent' }).svg}

    <!-- Cable -->
    ${panel(349, 24, 302, 484, { tone: 'violet', title: 'CABLE · COAXIAL TV NETWORK', header: 34, titleSize: 11 })}
    ${rect(361, 68, 278, 72, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${wire('M 403 102 L 421 102', { tone: 'violet', w: 2.2 })}
    ${wire('M 455 102 L 569 102', { tone: 'violet', w: 2.6 })}
    ${flow('M 403 102 L 421 102', 'violet', 's7-c0', '2 7', 2.4)}
    ${flow('M 455 102 L 569 102', 'violet', 's7-c1', '3 12', 3.2)}
    ${ico('router', 386, 102, 34, 'ink')}
    ${txt(386, 129, 'Router', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('modem', 438, 102, 34, 'violet')}
    ${txt(440, 129, 'Cable modem', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('server', 586, 102, 36, 'amber')}
    ${txt(584, 129, 'CMTS · headend', { size: 10, tone: 'muted', weight: 600 })}
    ${txt(512, 91, 'coaxial cable', { size: 10, tone: 'muted', weight: 600 })}

    ${rect(361, 146, 278, 54, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${wire('M 378 164 H 622', { tone: 'violet', w: 5, op: 0.25 })}
    ${flow('M 378 164 H 622', 'violet', 's7-c2', '2 12', 3)}
    ${[408, 500, 592].map((x) => `<circle cx="${x}" cy="164" r="11" fill="var(--panel)" class="${STROKE.violet}" stroke-width="2"/><circle cx="${x}" cy="164" r="3.4" class="${FILL.violet}"/>`).join('')}
    ${txt(500, 191, 'one coaxial trunk shared by many users', { size: 10, tone: 'muted', weight: 600 })}

    ${facts(365, 214, [
      ['Cable TV providers deliver access', 'over coaxial cable with greater', 'bandwidth than a phone local loop.'],
      ['Cable modem is always-on and simple', 'to install; it translates digital', 'signals into broadband frequencies', 'used on the cable TV network.'],
      ['CMTS at the cable headend sends', 'and receives digital cable modem', 'signals; necessary for Internet.'],
    ], { size: 12, lh: 18, gap: 6, tone: 'violet' }).svg}
    ${rect(361, 430, 278, 58, { rx: 10, fill: 'violet', stroke: 'violet', sw: 1.3, fo: 0.08 })}
    ${txt(375, 451, 'SHARED MEDIUM', { size: 10, tone: 'violet', weight: 700, anchor: 'start', cap: true })}
    ${lines(375, 469, ['Bandwidth is shared by all users, so', 'data rates slow at high-usage hours.'], { size: 11, tone: 'ink', weight: 500, anchor: 'start', lh: 15 })}

    <!-- Wireless -->
    ${panel(668, 24, 302, 484, { tone: 'teal', title: 'WIRELESS · BROADBAND ACCESS', header: 34, titleSize: 11 })}
    ${rect(680, 68, 278, 136, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${mast(704, 94, 22, 'teal', { waves: true })}
    ${txt(730, 90, 'WiMAX · IEEE 802.16', { size: 11, tone: 'teal', weight: 700, anchor: 'start' })}
    ${waveRow(694, 114, 'teal', [
      'Broadband wireless, cell-like reach.',
      'Towers like cell-phone towers;',
      'within 30 miles of a tower.',
      'Replaced by LTE for mobile access,',
      'and cable or DSL for fixed access.',
    ])}

    ${rect(680, 212, 278, 136, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${mast(704, 238, 22, 'teal', { waves: true })}
    ${txt(730, 234, 'Cellular · 3G / 4G / LTE', { size: 11, tone: 'teal', weight: 700, anchor: 'start' })}
    ${waveRow(694, 258, 'teal', [
      'Radio waves link devices to a nearby',
      'cell tower; LTE is 4G and faster.',
      'LTE Category 10: up to 450 Mb/s',
      'down, 100 Mb/s up. Coverage is often',
      'an issue when selecting cellular.',
    ])}

    ${rect(680, 356, 278, 136, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${ico('satellite', 704, 380, 28, 'teal')}
    ${txt(730, 376, 'Municipal Wi-Fi + Satellite', { size: 11, tone: 'teal', weight: 700, anchor: 'start' })}
    ${waveRow(694, 400, 'teal', [
      'Wi-Fi mesh = linked access points;',
      'few municipalities have one deployed.',
      'Satellite: no cable or DSL available;',
      'needs clear view toward the equator;',
      'costly, limited capacity per user.',
    ])}

    <!-- Selection strip -->
    ${panel(30, 522, 940, 70, { tone: 'border' })}
    ${([
      ['Cable', 'shared; slower at peaks', 'violet'],
      ['DSL', 'distance-sensitive', 'accent'],
      ['Fiber-to-the-Home', 'fiber must reach home', 'amber'],
      ['Cellular', 'coverage can vary', 'teal'],
      ['Wi-Fi mesh', 'rarely deployed', 'sky'],
      ['Satellite', 'costly, limited capacity', 'rose'],
    ] as const).map(([name, sub, tone], i) => {
      const x = 44 + i * 151;
      return `<circle cx="${x + 4}" cy="549" r="3.5" class="${FILL[tone] || FILL.accent}"/>${txt(x + 15, 553, name, { size: 12, weight: 700, anchor: 'start' })}${txt(x + 15, 574, sub, { size: 10, tone: 'muted', weight: 600, anchor: 'start' })}`;
    }).join('')}

    ${path('s7-dsl-path', 'M 72 106 L 130 106 L 281 106')}
    ${pkt(204, 106, 'DSL', 'accent', 's7-dsl', { size: 10, h: 20 })}
    ${path('s7-cable-path', 'M 386 102 L 438 102 L 586 102')}
    ${pkt(512, 102, 'DATA', 'violet', 's7-cable', { size: 10, h: 20 })}
    <circle cx="704" cy="90" r="12" fill="none" class="${STROKE.teal}" stroke-width="1.8" data-move data-wping="0" opacity="0"/>
    <circle cx="704" cy="234" r="12" fill="none" class="${STROKE.teal}" stroke-width="1.8" data-move data-wping="1" opacity="0"/>
    <circle cx="704" cy="380" r="12" fill="none" class="${STROKE.teal}" stroke-width="1.8" data-move data-wping="2" opacity="0"/>
  `;

  return {
    svg,
    desc: 'Public broadband options. DSL runs always-on over existing twisted-pair telephone lines: a DSL modem sends a DSL signal to a DSLAM at the central office, which multiplexes subscribers into a high-capacity link to an ISP. ADSL favours downstream capacity, and satisfactory service needs a local loop shorter than 5.46 km (3.39 mi); each DSL subscriber has a separate line to the DSLAM. Cable uses a cable modem and coaxial cable to a CMTS at the headend, but shares bandwidth among users, slowing at peak times. Wireless options include WiMAX (now largely replaced by LTE and cable/DSL), cellular 3G/4G/LTE (LTE Category 10 up to 450 Mb/s down and 100 Mb/s up), municipal Wi-Fi mesh, and satellite Internet, which needs a clear view toward the equator and is expensive with limited capacity.',
    motion(a) {
      fitLoops(a, [['#s7-dsl-path'], ['#s7-cable-path']]);
      const pings = [0, 1, 2].map((i) => a.q(`[data-wping="${i}"]`));
      return (p) => {
        a.flow('[data-flow="s7-d0"]', p, 32);
        a.flow('[data-flow="s7-d1"]', p, 116);
        a.flow('[data-flow="s7-c0"]', p, 28);
        a.flow('[data-flow="s7-c1"]', p, 116);
        a.flow('[data-flow="s7-c2"]', p, 120);
        a.along('#s7-dsl-path', '[data-pkt="s7-dsl"]', a.paced('#s7-dsl-path', p, { loop: true, phase: 0.1 }));
        a.along('#s7-cable-path', '[data-pkt="s7-cable"]', a.paced('#s7-cable-path', p, { loop: true, phase: 0.1 }));
        pings.forEach((el, i) => {
          if (!el) return;
          const t = cyc(a.baseElapsed(p) / 3200 + i * 0.33);
          el.setAttribute('r', (10 + t * 18).toFixed(1));
          el.style.opacity = String((1 - t) * 0.7);
          el.dataset.move = '1';
        });
      };
    },
  };
}


/* ------------------------------------------------------------------ */
/*  Step 8 — VPNs: site-to-site, remote access, DMVPN and benefits     */
/* ------------------------------------------------------------------ */

function s8(): Scene {
  const benefitTile = (x: number, y: number, w: number, title: string, linesArr: string[], tone: string) => {
    let s = rect(x, y, w, 50, { rx: 10, fill: 'bg', stroke: 'border', sw: 1.2 });
    s += `<circle cx="${x + 12}" cy="${y + 13}" r="3.2" class="${FILL[tone] || FILL.accent}"/>`;
    s += txt(x + 20, y + 17, title, { size: 11, weight: 700, anchor: 'start', tone: 'ink' });
    s += linesArr.map((ln, i) => txt(x + 20, y + 31 + i * 11.5, ln, { size: 10, tone: 'muted', weight: 500, anchor: 'start' })).join('');
    return s;
  };

  const svg = `
    <!-- Top definition ribbon -->
    ${panel(30, 20, 940, 68, { tone: 'border' })}
    ${lock(60, 56, 20, 'accent')}
    ${txt(82, 46, 'VPN · VIRTUAL PRIVATE NETWORK', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(82, 69, 'Encrypted tunnels over the Internet — secure, scalable, broadband-compatible.', { size: 14, weight: 600, anchor: 'start' })}
    ${tag(848, 55, 'gateway = router · firewall · ASA', { tone: 'accent', size: 11, h: 27 })}

    <!-- Site-to-site VPN -->
    ${panel(30, 104, 458, 310, { tone: 'accent', title: 'SITE-TO-SITE VPN', right: 'network ↔ network', header: 36, titleSize: 12 })}
    ${rect(42, 146, 434, 150, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${cloud(260, 226, 'Internet', { w: 224, h: 116, tone: 'muted', labelSize: 15, sub: 'public network', subSize: 11, fill: 'panel', nameDy: 10 })}
    ${ico('building', 78, 182, 46, 'ink')}
    ${txt(78, 210, 'HQ LAN', { size: 10, tone: 'muted', weight: 600 })}
    ${wire('M 78 212 L 78 232', { tone: 'accent', w: 2.2 })}
    ${ico('router', 78, 252, 42, 'accent')}
    ${txt(78, 281, 'VPN gateway', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('building', 442, 182, 46, 'ink')}
    ${txt(442, 210, 'Branch LAN', { size: 10, tone: 'muted', weight: 600 })}
    ${wire('M 442 212 L 442 232', { tone: 'accent', w: 2.2 })}
    ${ico('router', 442, 252, 42, 'accent')}
    ${txt(442, 281, 'VPN gateway', { size: 10, tone: 'muted', weight: 600 })}
    ${pill(260, 163, 'VPN tunnel · encrypted', { tone: 'accent', size: 11, h: 26 })}
    <path d="M 100 250 C 140 188 380 188 420 250" fill="none" class="${STROKE.accent}" stroke-width="11" stroke-linecap="round" opacity="0.16"/>
    ${wire('M 100 250 C 140 188 380 188 420 250', { tone: 'accent', w: 3 })}
    ${flow('M 100 250 C 140 188 380 188 420 250', 'accent', 's8-s2s', '4 11', 3.8)}
    ${lines(48, 324, ['End hosts send normal TCP/IP traffic through the gateway.', 'The VPN gateway encapsulates and encrypts outbound traffic.'], { size: 12, tone: 'ink', anchor: 'start', lh: 19 })}
    ${tag(140, 382, 'Connects entire networks', { tone: 'accent', size: 11, h: 27 })}
    ${tag(360, 382, 'e.g. branch ↔ headquarters', { tone: 'muted', size: 11, h: 27 })}

    <!-- Remote-access VPN -->
    ${panel(510, 104, 458, 310, { tone: 'teal', title: 'REMOTE-ACCESS VPN', right: 'host ↔ network', header: 36, titleSize: 12 })}
    ${rect(522, 146, 434, 144, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${cloud(750, 216, 'Internet', { w: 176, h: 100, tone: 'muted', labelSize: 14, sub: 'public network', subSize: 10, fill: 'panel', nameDy: 6 })}
    ${ico('laptop', 576, 212, 52, 'ink')}
    ${txt(576, 251, 'Mobile user', { size: 10, tone: 'muted', weight: 600 })}
    ${txt(576, 267, 'VPN client', { size: 11, tone: 'teal', weight: 700 })}
    ${ico('firewall', 908, 212, 50, 'amber')}
    ${txt(900, 249, 'VPN gateway', { size: 10, tone: 'muted', weight: 600 })}
    ${txt(900, 262, 'router · firewall', { size: 10, tone: 'muted', weight: 500 })}
    ${txt(900, 274, 'or ASA', { size: 10, tone: 'muted', weight: 500 })}
    ${pill(750, 162, 'encrypted tunnel over the Internet', { tone: 'teal', size: 11, h: 25 })}
    <path d="M 604 214 C 652 180 846 180 886 214" fill="none" class="${STROKE.teal}" stroke-width="11" stroke-linecap="round" opacity="0.16"/>
    ${wire('M 604 214 C 652 180 846 180 886 214', { tone: 'teal', w: 3 })}
    ${flow('M 604 214 C 652 180 846 180 886 214', 'teal', 's8-ra', '4 11', 3.8)}
    ${lines(528, 310, ['Individual hosts — teleworkers, mobile users,', 'extranet traffic — reach the company network', 'securely over the Internet. Access can be toggled;', 'client software may be needed on the device.'], { size: 12, tone: 'ink', anchor: 'start', lh: 17 })}
    ${tag(738, 388, 'Secured by a VPN client + gateway', { tone: 'teal', size: 11, h: 27 })}

    <!-- DMVPN -->
    ${panel(30, 426, 520, 166, { tone: 'violet', title: 'DMVPN · DYNAMIC MULTIPOINT VPN', right: 'Cisco software solution', header: 34, titleSize: 11 })}
    ${cloud(124, 519, '', { w: 146, h: 86, tone: 'violet', fill: 'bg' })}
    ${wire('M 120 498 L 82 535', { tone: 'violet', w: 2.2 })}
    ${wire('M 132 498 L 170 535', { tone: 'violet', w: 2.2 })}
    ${wire('M 84 551 Q 126 581 168 551', { tone: 'amber', w: 2.2, dash: '5 5' })}
    ${flow('M 120 498 L 82 535', 'violet', 's8-d0', '2 9', 2.6)}
    ${flow('M 132 498 L 170 535', 'violet', 's8-d1', '2 9', 2.6)}
    ${flow('M 84 551 Q 126 581 168 551', 'amber', 's8-d2', '4 7', 2.6)}
    ${ico('router', 126, 484, 34, 'violet')}
    ${txt(148, 486, 'Hub', { size: 10, tone: 'muted', weight: 700, anchor: 'start' })}
    ${ico('router', 72, 548, 30, 'violet')}
    ${txt(72, 572, 'Spoke A', { size: 10, tone: 'muted', weight: 700 })}
    ${ico('router', 180, 548, 30, 'violet')}
    ${txt(180, 572, 'Spoke B', { size: 10, tone: 'muted', weight: 700 })}
    ${facts(214, 478, [
      ['NHRP · distributed mapping database', 'of public IPs for all tunnel spokes.'],
      ['mGRE · one GRE interface supports', 'multiple IPsec tunnels.'],
      ['IPsec · secure transport of private', 'information over public networks.'],
    ], { size: 11, lh: 14.5, gap: 5, tone: 'violet' }).svg}

    <!-- VPN benefits -->
    ${panel(566, 426, 404, 166, { tone: 'accent', title: 'WHY VPNs WIN', right: 'four benefits', header: 34, titleSize: 11 })}
    ${benefitTile(578, 470, 186, 'Cost savings', ['Use broadband like DSL', 'for remote sites.'], 'teal')}
    ${benefitTile(772, 470, 186, 'Scalability', ['Add capacity with little', 'new infrastructure.'], 'accent')}
    ${benefitTile(578, 526, 186, 'Broadband compatibility', ['Mobile workers and', 'teleworkers use broadband.'], 'violet')}
    ${benefitTile(772, 526, 186, 'Security', ['Encrypt + authenticate', 'every packet in transit.'], 'rose')}

    ${path('s8-s2s-path', 'M 100 250 C 140 188 380 188 420 250')}
    ${path('s8-ra-path', 'M 604 214 C 652 180 846 180 886 214')}
    ${path('s8-dmvpn-path', 'M 126 484 L 72 548 Q 126 581 180 548')}
    ${pkt(238, 198, 'ENC', 'accent', 's8-enc', { size: 10, h: 20 })}
    ${pkt(668, 200, 'ENC', 'teal', 's8-enc2', { size: 10, h: 20 })}
    ${pkt(126, 520, 'ENC', 'violet', 's8-enc3', { size: 10, h: 19 })}
  `;

  return {
    svg,
    desc: 'A VPN is a private network created by tunnelling over a public network, usually the Internet; secure implementations use encryption such as IPsec. Site-to-site VPNs connect entire networks, such as a branch to headquarters: end hosts send ordinary TCP/IP traffic through a VPN gateway, which encapsulates and encrypts outbound traffic. Remote-access VPNs connect individual teleworkers, mobile users and extranet traffic securely using client software and a VPN gateway, which may be a router, firewall or ASA. DMVPN is a Cisco software solution combining NHRP, mGRE tunnels and IPsec. VPN benefits are cost savings, scalability, compatibility with broadband and security.',
    motion(a) {
      fitLoops(a, [['#s8-s2s-path'], ['#s8-ra-path'], ['#s8-dmvpn-path']]);
      return (p) => {
        a.flow('[data-flow="s8-s2s"]', p, 168);
        a.along('#s8-s2s-path', '[data-pkt="s8-enc"]', a.paced('#s8-s2s-path', p, { loop: true, phase: 0.08 }));
        a.flow('[data-flow="s8-ra"]', p, 156);
        a.along('#s8-ra-path', '[data-pkt="s8-enc2"]', a.paced('#s8-ra-path', p, { loop: true, phase: 0.16 }));
        a.flow('[data-flow="s8-d0"]', p, 44);
        a.flow('[data-flow="s8-d1"]', p, 44);
        a.flow('[data-flow="s8-d2"]', p, 64);
        a.along('#s8-dmvpn-path', '[data-pkt="s8-enc3"]', a.paced('#s8-dmvpn-path', p, { loop: true, phase: 0.2 }));
      };
    },
  };
}


/* ------------------------------------------------------------------ */
/*  Step 9 — Layer 2 encapsulation: HDLC and PPP                       */
/* ------------------------------------------------------------------ */

function s9(): Scene {
  const protoRow = (x: number, y: number, label: string, tone: string, ls: string[]) => {
    let s = rect(x, y, 112, 26, { rx: 7, fill: tone, stroke: tone, sw: 1.4, fo: 0.12 });
    s += txt(x + 56, y + 17, label, { size: 10, tone, weight: 700, mono: true });
    s += lines(x + 124, y + 12, ls, { size: 11, tone: 'ink', weight: 500, anchor: 'start', lh: 14 });
    return s;
  };
  const layer = (x: number, y: number, w: number, h: number, title: string, titleTone: string, tone: string, subs: string[]) => {
    let s = rect(x, y, w, h, { rx: 10, fill: tone, stroke: tone, sw: 1.6, fo: 0.14 });
    s += `<rect x="${x}" y="${y}" width="5" height="${h}" rx="2" class="${FILL[tone]}" opacity="0.8"/>`;
    s += txt(x + 16, y + 18, title, { size: 11, tone: titleTone, weight: 700, anchor: 'start', cap: true });
    subs.forEach((sub, i) => {
      s += txt(x + 16, y + 34 + i * 13, sub, { size: 10, tone: 'ink', weight: 500, anchor: 'start' });
    });
    return s;
  };
  const svg = `
    <!-- HDLC frame formats -->
    ${panel(30, 22, 940, 230, { tone: 'accent', title: 'HDLC · FRAME FORMATS AT LAYER 2', right: 'synchronous data-link protocol · ISO', header: 36, titleSize: 12 })}
    ${txt(48, 78, 'STANDARD HDLC', { size: 11, tone: 'muted', weight: 700, anchor: 'start', cap: true })}
    ${txt(952, 78, 'supports only single-protocol environments', { size: 10, tone: 'muted', weight: 600, anchor: 'end' })}
    ${segBar(48, 86, 36, [
      { label: 'Flag', w: 88, tone: 'slate', solid: true },
      { label: 'Address', w: 126, tone: 'slate', solid: true },
      { label: 'Control', w: 122, tone: 'slate', solid: true },
      { label: 'Data', w: 394, tone: 'sky', solid: true },
      { label: 'FCS', w: 66, tone: 'slate', solid: true },
      { label: 'Flag', w: 88, tone: 'slate', solid: true },
    ], { gap: 4, size: 12, rx: 8 })}
    ${txt(48, 141, 'Flag (frame delimiter) marks the beginning and end of each frame · flow and error control through acknowledgements.', { size: 11, tone: 'muted', weight: 500, anchor: 'start' })}

    ${txt(48, 164, 'CISCO HDLC', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${txt(952, 164, 'adds a Protocol field · Cisco devices only', { size: 10, tone: 'muted', weight: 600, anchor: 'end' })}
    ${segBar(48, 172, 36, [
      { label: 'Flag', w: 86, tone: 'slate', solid: true },
      { label: 'Address', w: 112, tone: 'slate', solid: true },
      { label: 'Control', w: 108, tone: 'slate', solid: true },
      { label: 'Protocol', w: 128, tone: 'accent', solid: true },
      { label: 'Data', w: 278, tone: 'sky', solid: true },
      { label: 'FCS', w: 82, tone: 'slate', solid: true },
      { label: 'Flag', w: 86, tone: 'slate', solid: true },
    ], { gap: 4, size: 12, rx: 8 })}
    ${txt(48, 228, 'The Protocol field lets a single serial link carry multiple network-layer protocols · default encapsulation between two Cisco routers.', { size: 11, tone: 'muted', weight: 500, anchor: 'start' })}
    <g data-move data-scan="0" opacity="0"><rect x="48" y="86" width="52" height="36" rx="8" class="fill-white"/></g>
    <g data-move data-scan="1" opacity="0"><rect x="48" y="172" width="52" height="36" rx="8" class="fill-white"/></g>

    <!-- Encapsulation protocol list -->
    ${panel(30, 266, 446, 326, { tone: 'border', title: 'WAN ENCAPSULATION PROTOCOLS', right: 'data is framed at Layer 2', header: 34, titleSize: 11 })}
    ${protoRow(46, 312, 'HDLC', 'ink', ['Default on point-to-point, dedicated', 'and circuit-switched links (two Cisco).'])}
    ${protoRow(46, 355, 'PPP', 'teal', ['Router-to-router / host-to-network;', 'sync or async; built-in PAP & CHAP.'])}
    ${protoRow(46, 398, 'SLIP', 'amber', ['Serial Line Internet Protocol;', 'displaced by PPP.'])}
    ${protoRow(46, 441, 'X.25 / LAPB', 'rose', ['Predecessor to Frame Relay.'])}
    ${protoRow(46, 484, 'FRAME RELAY', 'violet', ['Layer 2 protocol handling', 'multiple virtual circuits; after X.25.'])}
    ${protoRow(46, 527, 'ATM', 'accent', ['Cell relay with fixed 53-byte cells;', 'runs over E3, SONET and T3 media.'])}

    <!-- PPP architecture -->
    ${panel(492, 266, 478, 326, { tone: 'teal', title: 'PPP · ARCHITECTURE & COMPONENTS', right: 'LCP + NCPs', header: 34, titleSize: 11 })}
    ${lines(508, 318, ['PPP = HDLC-like framing + LCP + NCPs. Direct links', 'over serial, phone, trunk, cellular, radio or fiber.'], { size: 11, tone: 'ink', anchor: 'start', lh: 15 })}

    ${layer(508, 350, 282, 60, 'NETWORK LAYER · NCPs', 'accent', 'accent', ['IPv4 → IPCP · IPv6 → IPv6CP', 'codes: 8021 = IPCP · 8057 = IPv6CP'])}
    ${layer(508, 418, 282, 54, 'DATA LINK LAYER · LCP', 'teal', 'teal', ['Establish, configure & test the link;', 'agree auth, compression, error detection.'])}
    ${layer(508, 480, 282, 44, 'PHYSICAL LAYER', 'ink', 'sky', ['Full-duplex, sync or async bit-serial media'])}
    <rect data-move data-s9pulse="0" x="508" y="350" width="282" height="60" rx="10" fill="none" class="${STROKE.accent}" stroke-width="2" opacity="0"/>
    <rect data-move data-s9pulse="1" x="508" y="418" width="282" height="54" rx="10" fill="none" class="${STROKE.teal}" stroke-width="2" opacity="0"/>
    <rect data-move data-s9pulse="2" x="508" y="480" width="282" height="44" rx="10" fill="none" class="${STROKE.sky}" stroke-width="2" opacity="0"/>

    ${txt(878, 351, 'PPP OPTIONS', { size: 10, tone: 'teal', weight: 700, cap: true })}
    ${tag(878, 373, 'PAP / CHAP auth', { tone: 'teal', size: 10, h: 24 })}
    ${tag(878, 403, 'Compression', { tone: 'teal', size: 10, h: 24 })}
    ${txt(878, 426, 'Stacker or Predictor', { size: 10, tone: 'muted', weight: 500 })}
    ${tag(878, 449, 'Multilink', { tone: 'teal', size: 10, h: 24 })}
    ${lines(878, 473, ['Combines 2+ channels', 'to increase bandwidth.'], { size: 10, tone: 'muted', weight: 500, lh: 12 })}

    ${lines(508, 548, ['NCPs configure each network protocol separately.', 'Once NCP is done the link opens; LCP maintains it, and', 'when data transfer ends NCP closes first, then LCP.'], { size: 11, tone: 'ink', anchor: 'start', lh: 14 })}
  `;

  return {
    svg,
    desc: 'HDLC is a synchronous Layer 2 protocol from ISO with flow and error control through acknowledgements. A standard HDLC frame has Flag, Address, Control, Data, FCS and Flag fields. Cisco HDLC adds a Protocol field so one serial link can carry multiple network-layer protocols, and is the default serial encapsulation between two Cisco routers. PPP is used for non-Cisco links and has three components: HDLC-like framing, LCP to establish, configure and test the data-link connection, and NCPs such as IPCP for IPv4 and IPv6CP for IPv6. PPP supports PAP/CHAP authentication, Stacker/Predictor compression and Multilink. Other WAN protocols include SLIP, X.25/LAPB, Frame Relay and ATM.',
    motion(a) {
      const scans = [0, 1].map((i) => a.q(`[data-scan="${i}"]`));
      const pulses = [0, 1, 2].map((i) => a.q(`[data-s9pulse="${i}"]`));
      return (p) => {
        const elapsed = a.baseElapsed(p);
        const scanTravel = a.distanceTime(846);
        scans.forEach((el, i) => {
          if (!el) return;
          const pos = scanTravel > 0 ? cyc(elapsed / scanTravel + i * 0.35) : 0;
          el.style.transform = `translateX(${(pos * 846).toFixed(1)}px)`;
          el.style.opacity = '0.18';
          el.dataset.move = '1';
        });
        pulses.forEach((el, i) => {
          if (!el) return;
          const ph = p * 3 - i;
          const a0 = ph < 0 || ph > 1 ? 0 : Math.sin(Math.PI * ph);
          el.style.opacity = String(a0 * 0.85);
          el.dataset.move = '1';
        });
      };
    },
  };
}


/* ------------------------------------------------------------------ */
/*  Step 10 — PPP session lifecycle and PPPoE                          */
/* ------------------------------------------------------------------ */

function s10(): Scene {
  const track = (y: number, o: Options = {}) => {
    const { tone = 'accent', label = '', dir = 'right', dash = '', back = false, labelDy = -5 } = o;
    let s = '';
    if (dir === 'both') {
      s += wire(`M 166 ${y} L 486 ${y}`, { tone, w: 2.4, dash, arrow: true, back: true });
    } else if (dir === 'right') {
      s += wire(`M 166 ${y} L 486 ${y}`, { tone, w: 2.4, dash, arrow: true });
    } else {
      s += wire(`M 486 ${y} L 166 ${y}`, { tone, w: 2.4, dash, arrow: true });
    }
    if (label) {
      s += txt(326, y + labelDy, label, { size: 10, tone, weight: 600, mono: true });
    }
    return s;
  };
  const phaseRow = (y: number, h: number, n: number, tone: string, title: string, notes: string[], body: string, noteOpt: Options = {}) => {
    const { noteY = 42, noteLH = 14 } = noteOpt;
    let s = rect(46, y, 552, h, { rx: 12, fill: 'bg', stroke: 'border', sw: 1.1 });
    s += `<rect x="46" y="${y + 12}" width="4" height="${h - 24}" rx="2" class="${FILL[tone]}" opacity="0.8"/>`;
    s += nb(68, y + 20, n, { tone, r: 10, size: 10 });
    s += txt(84, y + 24, title, { size: 11, tone, weight: 700, anchor: 'start', cap: true });
    notes.forEach((note, i) => {
      s += txt(62, y + noteY + i * noteLH, note, { size: 11, tone: 'ink', weight: 500, anchor: 'start' });
    });
    return s + body;
  };
  const highlight = (id: string, d: string, tone: string) =>
    `<g data-move data-hl="${id}" opacity="0">${wire(d, { tone, w: 3.6 })}</g>`;

  const svg = `
    <!-- PPP session panel -->
    ${panel(30, 22, 584, 570, { tone: 'accent', title: 'ESTABLISHING A PPP SESSION', right: 'LCP then NCP', header: 38, titleSize: 12 })}
    ${ico('router', 102, 100, 44, 'accent')}
    ${txt(102, 134, 'Initiating router', { size: 11, tone: 'muted', weight: 600 })}
    ${ico('router', 544, 100, 44, 'accent')}
    ${txt(544, 134, 'Responding router', { size: 11, tone: 'muted', weight: 600 })}

    ${phaseRow(148, 100, 1, 'accent', 'PHASE 1 · LINK ESTABLISHMENT & CONFIGURATION NEGOTIATION', [
      'LCP opens the link and negotiates options; complete on receiving Configure-Ack.',
    ], `
      ${track(216, { tone: 'accent', label: 'LCP Configure-Request', dir: 'right' })}
      ${track(236, { tone: 'accent', label: 'LCP Configure-Ack', dir: 'left' })}
    `)}
    ${phaseRow(257, 100, 2, 'amber', 'PHASE 2 · LINK QUALITY DETERMINATION (OPTIONAL)', [
      'LCP tests link quality to decide whether network-layer protocols can come up.',
    ], `
      ${track(327, { tone: 'amber', label: 'LCP link-quality test (optional)', dir: 'both', dash: '5 6' })}
    `)}
    ${phaseRow(366, 100, 3, 'violet', 'PHASE 3 · NETWORK-LAYER PROTOCOL CONFIGURATION (NCP)', [
      'Each network protocol has its own NCP: IPCP for IPv4, IPv6CP for IPv6.',
    ], `
      ${track(434, { tone: 'violet', label: 'NCP Configure-Request', dir: 'right' })}
      ${track(454, { tone: 'violet', label: 'NCP Configure-Ack', dir: 'left' })}
    `)}
    ${phaseRow(475, 100, 4, 'teal', 'OPEN STATE · LINK MAINTENANCE · TERMINATION', [
      'OPEN: data flows; LCP maintains. CLOSE: NCP ends, then LCP terminates PPP.',
    ], `
      ${track(553, { tone: 'teal', label: 'Data transfer  ⇄  LCP link maintenance', dir: 'both', labelDy: -13 })}
    `)}

    <!-- Animated message highlights -->
    ${highlight('r1a', 'M 166 216 L 486 216', 'accent')}
    ${highlight('r1b', 'M 486 236 L 166 236', 'accent')}
    ${highlight('r2', 'M 166 327 L 486 327', 'amber')}
    ${highlight('r3a', 'M 166 434 L 486 434', 'violet')}
    ${highlight('r3b', 'M 486 454 L 166 454', 'violet')}
    ${highlight('r4', 'M 166 553 L 486 553', 'teal')}

    <!-- PPPoE panel -->
    ${panel(628, 22, 342, 570, { tone: 'violet', title: 'PPPoE · PPP OVER ETHERNET', header: 38, titleSize: 12 })}
    ${lines(644, 86, [
      'Ethernet links do not natively support PPP.',
      'PPPoE creates a PPP tunnel over Ethernet,',
      'so PPP frames travel across the Ethernet',
      'cable from the customer\'s router to the ISP.',
    ], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 18 })}

    ${rect(644, 160, 310, 162, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 })}
    ${pill(799, 179, 'PPPoE tunnel over Ethernet', { tone: 'violet', size: 10, h: 24 })}
    ${wire('M 696 210 L 728 210', { tone: 'violet', w: 2.4 })}
    <path d="M 770 210 H 878" fill="none" class="${STROKE.violet}" stroke-width="11" stroke-linecap="round" opacity="0.15"/>
    ${wire('M 770 210 L 878 210', { tone: 'violet', w: 2.6 })}
    ${flow('M 696 210 L 728 210', 'violet', 's10-e0', '2 7', 2.4)}
    ${flow('M 770 210 L 878 210', 'violet', 's10-e1', '3 11', 3.4)}
    ${ico('laptop', 676, 210, 38, 'ink')}
    ${txt(676, 236, 'PC1', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('router', 750, 210, 40, 'violet')}
    ${txt(750, 236, 'Customer router', { size: 10, tone: 'muted', weight: 600 })}
    ${ico('router', 898, 210, 40, 'accent')}
    ${txt(898, 236, 'ISP router', { size: 10, tone: 'muted', weight: 600 })}
    ${segBar(658, 268, 28, [
      { label: 'Ethernet', w: 96, tone: 'slate', solid: true },
      { label: 'PPP', w: 66, tone: 'violet', solid: true },
      { label: 'IP packet', w: 110, tone: 'accent', solid: true },
    ], { gap: 4, size: 11, rx: 7 })}
    ${txt(799, 313, 'Ethernet carries the PPP frame to the ISP', { size: 10, tone: 'muted', weight: 600 })}

    ${txt(644, 348, 'WHY PPPoE?', { size: 11, tone: 'violet', weight: 700, anchor: 'start', cap: true })}
    ${facts(644, 368, [
      ['PPP works on serial links — including', 'dial-up analog and ISDN modems.'],
      ['ISPs often run PPP over broadband to', 'assign each customer one public IPv4', 'address and support CHAP authentication.'],
      ['Ethernet does not natively support PPP;', 'PPPoE provides the solution.'],
    ], { size: 12, lh: 18, gap: 6, tone: 'violet' }).svg}
    ${rect(644, 516, 310, 60, { rx: 10, fill: 'violet', stroke: 'violet', sw: 1.3, fo: 0.08 })}
    ${txt(658, 536, 'PPP TUNNEL INSIDE ETHERNET', { size: 10, tone: 'violet', weight: 700, anchor: 'start', cap: true })}
    ${lines(658, 553, ['Ethernet  |  PPP  |  IP packet — PPP frames', 'sent across the Ethernet cable to the ISP.'], { size: 11, tone: 'ink', weight: 500, anchor: 'start', lh: 14 })}

    ${path('s10-pppoe-path', 'M 676 210 L 750 210 L 898 210')}
    ${pkt(814, 210, 'PPP', 'violet', 's10-ppp', { size: 10, h: 19 })}
    ${path('s10-pppoe-a', 'M 166 553 L 486 553')}
    <g data-move data-pkt="s10-data" transform="translate(326 553)" opacity="0">${chip('DATA', 'teal', { size: 10, h: 16 })}</g>
  `;

  return {
    svg,
    desc: 'PPP sessions proceed in phases. Phase 1 uses LCP to establish and configure the link, completing when the responding router returns a Configure-Ack. Phase 2 is an optional LCP link-quality test. Phase 3 uses NCPs, such as IPCP for IPv4 and IPv6CP for IPv6, to configure each network-layer protocol separately. The link then enters the open state for data transfer with LCP link maintenance; at teardown NCP terminates the protocol link and LCP terminates the PPP connection. PPPoE solves Ethernet\'s lack of native PPP support by creating a PPP tunnel over Ethernet, letting PPP frames reach the ISP from the customer\'s router; ISPs use PPP to assign a public IPv4 address and support CHAP authentication.',
    motion(a) {
      // The open phase occupies 17% of the step. Allow one complete DATA trip.
      a.setBaseDuration(Math.max(5500, a.travelTime('#s10-pppoe-path'), a.travelTime('#s10-pppoe-a') / 0.17));
      const hl = ['r1a', 'r1b', 'r2', 'r3a', 'r3b', 'r4'].map((k) => a.q(`[data-hl="${k}"]`));
      const data = a.q('[data-pkt="s10-data"]');
      const windows: [number, number][] = [[0.02, 0.16], [0.17, 0.31], [0.34, 0.46], [0.5, 0.64], [0.65, 0.78], [0.8, 0.97]];
      return (p) => {
        hl.forEach((el, i) => {
          if (!el) return;
          const [t0, t1] = windows[i]!;
          const v = span(p, t0, t1);
          el.style.opacity = String(v > 0.04 ? Math.min(1, v * 1.6) : 0);
          el.dataset.move = '1';
        });
        if (data) {
          const open = p >= 0.8 && p < 0.97;
          if (open) {
            data.style.opacity = '1';
            data.dataset.move = '1';
            a.along('#s10-pppoe-a', data, a.paced('#s10-pppoe-a', p, { start: 0.8 }));
          } else {
            data.style.opacity = '0';
          }
        }
        a.flow('[data-flow="s10-e0"]', p, 28);
        a.flow('[data-flow="s10-e1"]', p, 120);
        a.along('#s10-pppoe-path', '[data-pkt="s10-ppp"]', a.paced('#s10-pppoe-path', p, { loop: true, phase: 0.08 }));
      };
    },
  };
}


/* ------------------------------------------------------------------ */
/*  Step 11 — Choosing a WAN service                                   */
/* ------------------------------------------------------------------ */

function s11(): Scene {
  const tiles: [number, number, number, number, string][] = [
    [300, 98, 188, 164, 'accent'],
    [500, 98, 190, 164, 'teal'],
    [702, 98, 256, 164, 'violet'],
    [300, 360, 318, 112, 'teal'],
    [632, 360, 326, 112, 'accent'],
    [300, 484, 658, 94, 'teal'],
  ];
  const optionBlock = (x: number, y: number, w: number, h: number, title: string, tone: string, linesArr: string[], iconName: string | null) => {
    let s = rect(x, y, w, h, { rx: 11, fill: 'bg', stroke: 'border', sw: 1.2 });
    if (iconName) s += ico(iconName, x + 24, y + 22, 24, tone);
    s += txt(x + (iconName ? 46 : 14), y + 21, title, { size: 11, tone, weight: 700, anchor: 'start', cap: true });
    if (iconName) s += txt(x + 46, y + 35, linesArr[0], { size: 10, tone: 'muted', weight: 500, anchor: 'start' });
    return s;
  };

  const svg = `
    <!-- Left: define the need -->
    ${panel(28, 24, 244, 568, { tone: 'accent', title: 'START · DEFINE THE NEED', header: 36, titleSize: 11 })}
    ${lines(44, 84, ['Ask what the WAN must do', 'before choosing technology.'], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 17 })}

    ${nb(54, 140, 1, { tone: 'accent', r: 11, size: 10 })}
    ${txt(72, 144, 'PURPOSE', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${lines(44, 168, ['Internal or external staff,', 'customers or partners? One', 'branch, several branches or', 'a distributed network?'], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 17 })}

    ${nb(54, 244, 2, { tone: 'accent', r: 11, size: 10 })}
    ${txt(72, 248, 'GEOGRAPHIC SCOPE', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${lines(44, 272, ['Local, regional or global?', 'One-to-one, one-to-many, or', 'many-to-many (distributed)?'], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 17 })}

    ${nb(54, 340, 3, { tone: 'accent', r: 11, size: 10 })}
    ${txt(72, 344, 'TRAFFIC & QUALITY', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
    ${lines(44, 368, ['Data, voice or video? What', 'quality and performance are', 'required? What Quality of', 'Service (QoS) is needed?'], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 17 })}

    ${rect(40, 468, 220, 106, { rx: 11, fill: 'amber', stroke: 'amber', sw: 1.3, fo: 0.09 })}
    ${txt(54, 490, 'DON\'T FORGET', { size: 10, tone: 'amber', weight: 700, anchor: 'start', cap: true })}
    ${lines(54, 511, ['Which options are available', 'locally — and what does each', 'connection option cost?'], { size: 11, tone: 'ink', weight: 500, anchor: 'start', lh: 16 })}
    <g data-move data-qping="0" opacity="0"><circle cx="54" cy="140" r="14" fill="none" class="${STROKE.accent}" stroke-width="1.8"/></g>
    <g data-move data-qping="1" opacity="0"><circle cx="54" cy="244" r="14" fill="none" class="${STROKE.accent}" stroke-width="1.8"/></g>
    <g data-move data-qping="2" opacity="0"><circle cx="54" cy="340" r="14" fill="none" class="${STROKE.accent}" stroke-width="1.8"/></g>

    ${wire('M 272 132 L 284 132', { tone: 'accent', w: 2.4, arrow: true })}
    ${wire('M 272 412 L 284 412', { tone: 'teal', w: 2.4, arrow: true })}

    <!-- Private WAN -->
    ${panel(286, 24, 686, 252, { tone: 'accent', title: 'PRIVATE WAN INFRASTRUCTURE', right: 'offers the best security', header: 36, titleSize: 12 })}
    ${txt(302, 82, 'Dedicated or switched? Pick the private option that fits the sites and traffic.', { size: 12, tone: 'muted', weight: 500, anchor: 'start' })}

    ${optionBlock(300, 98, 188, 164, 'DEDICATED', 'accent', ['always-on path'], 'router')}
    ${lines(312, 160, ['Leased lines — T1/E1 or', 'T3/E3 · pre-established', 'path from the premises', 'into the provider.'], { size: 11, tone: 'ink', weight: 500, anchor: 'start', lh: 15.5 })}
    ${tag(394, 238, 'dedicated path', { tone: 'accent', size: 10, h: 24 })}

    ${optionBlock(500, 98, 190, 164, 'CIRCUIT-SWITCHED', 'teal', ['reserve, then send'], 'modem')}
    ${lines(512, 160, ['PSTN and ISDN dial or', 'digital circuits. A path', 'is reserved before', 'communication can begin.'], { size: 11, tone: 'ink', weight: 500, anchor: 'start', lh: 15.5 })}
    ${tag(595, 238, 'reserved circuit', { tone: 'teal', size: 10, h: 24 })}

    ${optionBlock(702, 98, 256, 164, 'PACKET / LABEL SWITCHED', 'violet', ['shared provider network'], 'cloud')}
    ${lines(714, 160, ['Ethernet WAN, Frame Relay, ATM and', 'MPLS: shared or label-switched', 'paths, carrying many protocols and', 'different access technologies.', 'VSAT reaches sites with no service', 'provider available.'], { size: 11, tone: 'ink', weight: 500, anchor: 'start', lh: 14.5 })}

    <!-- Public WAN -->
    ${panel(286, 288, 686, 304, { tone: 'teal', title: 'PUBLIC WAN INFRASTRUCTURE', right: 'flexibility · lowest ongoing expense', header: 36, titleSize: 12 })}
    ${txt(302, 346, 'Not as secure as a private WAN — protect traffic over the Internet with VPNs.', { size: 12, tone: 'muted', weight: 500, anchor: 'start' })}

    ${optionBlock(300, 360, 318, 112, 'BROADBAND INTERNET ACCESS', 'teal', [''], null)}
    ${lines(312, 398, ['DSL · Cable · Cellular/mobile · Satellite', 'Cable is shared; DSL is distance-sensitive;', 'cellular coverage varies; satellite costly', 'with limited capacity per subscriber.'], { size: 11, tone: 'ink', weight: 500, anchor: 'start', lh: 15.5 })}

    ${optionBlock(632, 360, 326, 112, 'PROTECT IT WITH VPNs', 'accent', [''], 'firewall')}
    ${lines(646, 408, ['Data between corporate sites over a', 'public WAN should be protected using', 'VPNs: encrypted tunnels over the', 'Internet, site-to-site or remote-access.'], { size: 11, tone: 'ink', weight: 500, anchor: 'start', lh: 14.5 })}

    ${optionBlock(300, 484, 658, 94, 'NEXT QUESTIONS', 'teal', [''], null)}
    ${facts(312, 524, [
      'Private WAN: dedicated or switched? (leased line, circuit, packet, MPLS, VSAT)',
      'Public WAN: which VPN access is needed? (site-to-site or remote-access)',
      'Locally: which connection options are available, and what do they cost?',
    ], { size: 11, lh: 17, gap: 2, tone: 'teal' }).svg}

    ${tiles.map(([x, y, w, h, tone], i) => `<rect data-move data-tile="${i}" x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="none" class="${STROKE[tone] || STROKE.accent}" stroke-width="2.2" opacity="0"/>`).join('')}
  `;

  return {
    svg,
    desc: 'Choosing a WAN service starts with purpose, geographic scope (local, regional or global; one-to-one, one-to-many or many-to-many) and traffic requirements including quality and QoS. Private WAN infrastructure offers the best security and asks whether the service should be dedicated (leased lines) or switched (circuit-switched PSTN or ISDN; packet-switched Ethernet WAN, Frame Relay, ATM; label-switched MPLS; or VSAT satellite). Public WAN infrastructure using the Internet is less secure but offers the most flexibility and lowest ongoing expense, so traffic should be protected with VPNs. Finally, check which connection options are available locally and what each costs.',
    motion(a) {
      const q = [0, 1, 2].map((i) => a.q(`[data-qping="${i}"]`));
      const tl = tiles.map((_, i) => a.q(`[data-tile="${i}"]`));
      return (p) => {
        q.forEach((el, i) => {
          if (!el) return;
          const ph = p * 3 - i;
          el.style.opacity = String(ph >= 0 && ph <= 1 ? Math.sin(Math.PI * ph) : 0);
          el.dataset.move = '1';
        });
        tl.forEach((el, i) => {
          if (!el) return;
          const ph = p * 6 - i;
          el.style.opacity = String(ph >= 0 && ph <= 1 ? Math.sin(Math.PI * ph) * 0.95 : 0);
          el.dataset.move = '1';
        });
      };
    },
  };
}

/* __SCENES__ */

/* ------------------------------------------------------------------ */
/*  Lesson export                                                      */
/* ------------------------------------------------------------------ */

export const lesson = {
  id: 'wan',
  title: 'How WANs Work',
  subtitle:
    'Service-provider networks that link LANs across distance — topologies, switching, access technologies, VPNs and PPP',
  sources: [
    'Lecture 6 — WAN Concepts (IIN3502_07_WAN_Concepts.pdf), slides 2–10: purpose of WANs, topologies, SPAN Engineering growth',
    'Lecture 6 — WAN Concepts (IIN3502_07_WAN_Concepts.pdf), slides 11–17: WANs in the OSI model, terminology, WAN devices, circuit and packet switching',
    'Lecture 6 — WAN Concepts (IIN3502_07_WAN_Concepts.pdf), slides 19, 21–29: WAN link options, leased lines, dialup, ISDN, Frame Relay, ATM, Ethernet WAN, MPLS and VSAT',
    'Lecture 6 — WAN Concepts (IIN3502_07_WAN_Concepts.pdf), slides 30–36: DSL, cable, wireless, 3G/4G cellular and VPN technology',
    'Lecture 6 — WAN Concepts (IIN3502_07_WAN_Concepts.pdf), slides 37–38: choosing a WAN link connection',
    'Lecture 7 — WAN Connectivity (IIN3502_08_WAN_Connectivity.pdf), slides 2–7: point-to-point links, serial bandwidth, WAN encapsulation protocols and HDLC frame formats',
    'Lecture 7 — WAN Connectivity (IIN3502_08_WAN_Connectivity.pdf), slides 9–16: PPP components, layered architecture, LCP, NCP, PPP sessions and configuration options',
    'Lecture 7 — WAN Connectivity (IIN3502_08_WAN_Connectivity.pdf), slides 18–23: DSL, wireless broadband, comparing broadband and PPPoE',
    'Lecture 7 — WAN Connectivity (IIN3502_08_WAN_Connectivity.pdf), slides 25–29: VPN fundamentals, benefits, site-to-site, remote-access and DMVPN',
  ],
  steps: [
    {
      title: 'When one office becomes many',
      description:
        'An organisation usually owns its local area network (LAN). It pays a provider to carry data, voice and video to distant branches and remote workers over a wide area network (WAN). Follow the fictional SPAN Engineering: in year 4, 15 people share one LAN with DSL. By year 9, the campus spans several floors. By year 15, private leased lines and the Internet link branches. By year 20, SPAN needs to cut worldwide network costs.',
    },
    {
      title: 'Four ways to connect sites',
      description:
        'Point-to-point gives two sites a dedicated circuit, often a leased T1/E1 line that looks like a direct physical link. In hub-and-spoke, all traffic passes through one hub. Routed subinterfaces let the spokes share one hub interface via virtual circuits. A full mesh connects every pair directly but leaves many virtual circuits to set up and maintain. A dual-homed network uses two hubs to share the load and provide backup. Extra routers and switches add cost and complexity.',
    },
    {
      title: 'From the customer router to the backbone',
      description:
        'OSI Layer 1 provides the physical connection. Layer 2 handles physical addressing, flow control and wrapping data in frames. Customer premises equipment (CPE) includes devices and inside wiring. The router (DTE) hands data to a modem or CSU/DSU (DCE). It sends data over the copper or fibre local loop to the provider’s central office (CO). The demarcation point marks where customer equipment ends and provider equipment begins. The CO connects the site to the provider’s network, whose long-distance digital fibre backbone is the toll network.',
    },
    {
      title: 'Reserve a circuit or share a network?',
      description:
        'Circuit switching reserves a channel before communication starts, as when you dial a number. PSTN and ISDN use this approach. Packet switching shares a network without reserving a circuit. On a connectionless network like the Internet, each packet carries full addressing details. On a connection-oriented network, an identifier such as a Frame Relay DLCI points to a preset route. Packet switching costs less but increases delay (latency) and variation in delay (jitter).',
    },
    {
      title: 'Leased lines, dialup and ISDN',
      description:
        'A leased line dedicates a permanent path between two sites through a provider, often T1/E1 or T3/E3. In North America, 24 DS0 channels at 64 kb/s form a T1/DS1 (1.544 Mb/s). A T3/DS3 combines 28 DS1s. Where other options are unavailable, dialup uses an analogue phone line on demand. The local loop and PSTN keep speeds below 56 kb/s. ISDN shares the PSTN loop by giving digital channels time slots. BRI has two 64 kb/s B channels and one 16 kb/s D channel. North American PRI has 23 B channels and one 64 kb/s D channel (up to 1.544 Mb/s). ISDN adds capacity or backs up leased lines. Its use fell as DSL and other broadband grew.',
    },
    {
      title: 'How private WANs carry traffic',
      description:
        'Frame Relay lets one router interface reach many sites. Each permanent virtual circuit (PVC) has an identifier (DLCI). This Layer 2 non-broadcast multi-access service reaches 4 Mb/s. ATM suits voice and video. Its 53-byte cells hold a 5-byte header and 48 bytes of data. It needs almost 20% more bandwidth than Frame Relay for the same traffic. Fibre Ethernet often replaces both, reaching 5 km (10000BASE-LX) or 70 km (1000BASE-ZX). MPLS uses short labels to guide routers. Sites can mix access technologies: IP, Ethernet, ATM, DSL and Frame Relay. Where no provider serves a site, VSAT uses a geosynchronous satellite about 35,786 km away.',
    },
    {
      title: 'Compare broadband connections',
      description:
        'DSL gives each modem an always-on IP connection over its own twisted-pair phone line. At the central office, a DSLAM combines lines onto one high-capacity link to the Internet provider. ADSL downloads faster than it uploads and needs a loop under 3.39 miles (5.46 km). Cable modems share bandwidth over coaxial cable to the headend’s CMTS, so speeds can drop at peak times. Wireless choices include municipal Wi-Fi mesh, WiMAX (largely replaced by LTE, cable and DSL) and cellular 3G/4G/LTE. LTE Category 10 reaches 450 Mb/s down and 100 Mb/s up. Satellite needs a clear view towards the equator, costs more and limits capacity per subscriber.',
    },
    {
      title: 'Connect a whole site or one remote user',
      description:
        'A virtual private network (VPN) creates a tunnel across a public network, usually the Internet. IPsec can secure it. A site-to-site VPN links whole networks, such as a branch and headquarters. Computers send ordinary TCP/IP traffic to a gateway that wraps and encrypts it. Remote-access VPNs use client software for teleworkers, mobile users and extranet access. The gateway can be a router, firewall or ASA. Cisco’s DMVPN combines NHRP, mGRE tunnels and IPsec. VPNs work over broadband, scale easily, improve security and can cut costs.',
    },
    {
      title: 'How HDLC and PPP frame data',
      description:
        'Layer 2 wraps data in frames before it crosses a WAN link. HDLC is a synchronous ISO protocol that uses acknowledgements for flow and error control. Its fields are Flag, Address, Control, Data, FCS and Flag, in order. Cisco adds a Protocol field so several network-layer protocols can share one serial link. PPP works with non-Cisco routers on synchronous or asynchronous links. It uses HDLC-like frames, LCP to set up and test the link, and NCPs to configure IPv4 (IPCP) or IPv6 (IPv6CP). Options include PAP/CHAP authentication, Stacker/Predictor compression and Multilink. Other protocols include SLIP, X.25/LAPB, Frame Relay and ATM.',
    },
    {
      title: 'How a PPP session starts and ends',
      description:
        'First, LCP sets up the link and negotiates settings. The other router confirms with Configure-Ack. Second, LCP can test link quality. Third, NCPs configure each protocol separately: IPCP for IPv4 and IPv6CP for IPv6. LCP maintains the open link. To disconnect, NCP closes the protocol link, then LCP ends PPP. Ethernet lacks native PPP support, so PPPoE tunnels PPP frames over Ethernet from the customer’s router to the Internet provider. Providers use PPP to assign one public IPv4 address per customer and support CHAP authentication.',
    },
    {
      title: 'Choose a WAN service for your sites',
      description:
        'What must the WAN do? Decide how far it must reach (local, regional or global) and who connects to whom (one-to-one, one-to-many or many-to-many). List traffic and quality of service (QoS) needs. Private networks offer the strongest security. Compare leased lines, circuit switching (PSTN or ISDN), packet switching (Ethernet WAN, Frame Relay or ATM), label switching (MPLS) and satellite (VSAT). The public Internet offers the most flexibility and lowest running costs but less security. Use site-to-site VPNs for offices and remote-access VPNs for individuals. Check local availability and prices.',
    },
  ],
  render: makeRenderer([s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11]),
};
