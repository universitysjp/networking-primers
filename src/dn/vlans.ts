import { txt, rect, wire, pill, tag, check, cross } from './lib/kit.js';
import { icon } from '../utils/diagram-icons.js';
import { content } from './content/vlans.js';
import type { DrawFlow } from './lib/animation.js';
import { animatedLesson, station } from './lib/animation.js';

/* ================================================================== */
/*  VLANs — access ports, DTP, tagged trunk and router-on-a-stick      */
/*  IIN3502 Lecture 2 (Scaling VLANs), pp. 2–7, 26, 30, 32, 38–41      */
/*  Stable 1000×620 schematic; flows follow the map hop labels.       */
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

type Tone = keyof typeof IC_TONE;
type Chip = { x: number; y: number; tone?: string; size?: number; h?: number; outline?: boolean };
type Dtp = { a: string; b: string; action: string; sub: string; trunk: boolean };

const ic = (name: string, x: number, y: number, size = 44, tone: Tone = 'ink') =>
  `<g class="${IC_TONE[tone] || IC_TONE.ink}">${icon(name, x, y, size)}</g>`;

const shadow = (x: number, y: number, w: number, h: number, rx: number) =>
  `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="${rx}" class="fill-[#0f172a]" fill-opacity="0.08"/>`;

function panelBox(x: number, y: number, w: number, h: number) {
  return (
    shadow(x, y, w, h, 18) + rect(x, y, w, h, { rx: 18, fill: 'panel', stroke: 'border', sw: 1.6 })
  );
}

function switchTile(cx: number, cy: number, name: string, tone: Tone = 'accent') {
  const w = 170;
  const h = 112;
  const x = cx - w / 2;
  const y = cy - h / 2;
  let s = shadow(x, y, w, h, 18);
  s += rect(x, y, w, h, { rx: 18, fill: 'panel', stroke: tone, sw: 2 });
  s += ic('switch', cx, cy - 16, 44, tone);
  s += txt(cx, cy + 21, name, { size: 16, weight: 700 });
  return s;
}

function pcTile(cx: number, cy: number, name: string, vlanLabel: string, tone: Tone) {
  const w = 112;
  const h = 104;
  const x = cx - w / 2;
  const y = cy - h / 2;
  let s = shadow(x, y, w, h, 16);
  s += rect(x, y, w, h, { rx: 16, fill: 'panel', stroke: tone, sw: 1.9 });
  s += ic('pc', cx, cy - 16, 40, tone);
  s += txt(cx, cy + 19, name, { size: 15, weight: 700 });
  s += pill(cx, cy + 38, vlanLabel, { tone, size: 10, h: 20 });
  return s;
}

function routerTile(cx: number, cy: number, tone: Tone = 'accent') {
  const w = 170;
  const h = 100;
  const x = cx - w / 2;
  const y = cy - h / 2;
  let s = shadow(x, y, w, h, 18);
  s += rect(x, y, w, h, { rx: 18, fill: 'panel', stroke: tone, sw: 2 });
  s += ic('router', cx, cy - 16, 42, tone);
  s += txt(cx, cy + 21, 'Router', { size: 16, weight: 700 });
  s += txt(cx, cy + 39, 'On a stick', { size: 12, tone: 'muted', weight: 600 });
  return s;
}

// Append a short label chip inside the flow group so the arrow keeps one
// inspection target and the exact signal label.
function addFlow(flow: DrawFlow, label: string, d: string, start: number, end: number, tone: string, chip?: Chip) {
  let out = flow(label, d, start, end, tone);
  if (!chip) return out;
  const chipTone = chip.tone || tone;
  const badge = chip.outline
    ? tag(chip.x, chip.y, label, { tone: chipTone, size: chip.size || 11, h: chip.h || 23 })
    : pill(chip.x, chip.y, label, { tone: chipTone, size: chip.size || 11, h: chip.h || 24 });
  return out.replace(/<\/g>$/, () => `${badge}</g>`);
}

function broadcastPanel() {
  const x = 390;
  const y = 54;
  const w = 450;
  const h = 130;
  let s = panelBox(x, y, w, h);
  s += txt(x + 22, y + 26, 'BROADCAST DOMAINS', {
    size: 11,
    tone: 'accent',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  s += pill(x + 62, y + 56, 'VLAN 2', { tone: 'sky', size: 12, h: 26 });
  s += txt(x + 108, y + 61, 'PC A · Switch A · Switch B · PC B', {
    size: 13,
    weight: 600,
    anchor: 'start',
  });
  s += pill(x + 62, y + 86, 'VLAN 1', { tone: 'amber', size: 12, h: 26 });
  s += txt(x + 108, y + 91, 'PC C · VLAN 1', { size: 13, weight: 600, anchor: 'start' });
  s += check(x + 33, y + 110, 9, 'teal');
  s += txt(x + 50, y + 115, 'Broadcast stays in VLAN 2', {
    size: 12,
    weight: 600,
    anchor: 'start',
  });
  return s;
}

function dtpPanel({ action, sub, trunk }: Dtp) {
  const x = 390;
  const y = 54;
  const w = 450;
  const h = 118;
  const cxR = x + w - 86;
  let s = panelBox(x, y, w, h);
  s += txt(x + 22, y + 27, 'DTP · LINK RESULT', {
    size: 11,
    tone: 'accent',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  s += txt(x + 22, y + 59, action, { size: 20, weight: 700, anchor: 'start' });
  s += txt(x + 22, y + 85, sub, { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
  if (trunk) s += check(cxR - 58, y + 46, 11, 'teal');
  else s += cross(cxR - 58, y + 46, 11, 'rose');
  s += pill(cxR, y + 46, trunk ? 'TRUNK' : 'ACCESS', {
    tone: trunk ? 'teal' : 'rose',
    size: 15,
    h: 36,
  });
  if (trunk) {
    s += pill(cxR - 32, y + 86, 'VLAN 2', { tone: 'sky', size: 10, h: 21 });
    s += pill(cxR + 32, y + 86, 'VLAN 1', { tone: 'amber', size: 10, h: 21 });
  } else {
    s += txt(cxR, y + 86, 'access mode', { size: 11, tone: 'muted', weight: 600 });
  }
  return s;
}

function tagPanel() {
  const x = 390;
  const y = 54;
  const w = 450;
  const h = 118;
  let s = panelBox(x, y, w, h);
  s += txt(x + 22, y + 26, 'TRUNK TAG · VLAN 2', {
    size: 11,
    tone: 'accent',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  s += rect(412, 92, 186, 46, { rx: 12, fill: 'panel', stroke: 'sky', sw: 1.8 });
  s += `<line x1="478" y1="100" x2="478" y2="130" class="stroke-[var(--border,#cbd5e1)]" stroke-width="1.4"/>`;
  s += txt(445, 120, 'FRAME', { size: 10, tone: 'muted', weight: 700, cap: true });
  s += pill(538, 115, 'VLAN 2 tag', { tone: 'sky', size: 13, h: 28 });
  s += wire('M610 115 H636', { tone: 'accent', w: 2.4, arrow: true });
  s += pill(672, 115, 'VLAN 2', { tone: 'sky', size: 12, h: 26 });
  s += check(724, 115, 10, 'teal');
  s += txt(740, 120, 'PC B · VLAN 2', { size: 12, weight: 700, anchor: 'start' });
  s += txt(412, 154, 'Switch B forwards to PC B', {
    size: 12,
    tone: 'muted',
    weight: 600,
    anchor: 'start',
  });
  return s;
}

function routePanel() {
  const x = 390;
  const y = 54;
  const w = 450;
  const h = 118;
  let s = panelBox(x, y, w, h);
  s += txt(x + 22, y + 26, 'INTER-VLAN ROUTING', {
    size: 11,
    tone: 'accent',
    weight: 700,
    anchor: 'start',
    cap: true,
  });
  s += pill(452, 116, 'VLAN 2', { tone: 'sky', size: 12, h: 28 });
  s += wire('M490 116 H516', { tone: 'accent', w: 2.4, arrow: true });
  s += pill(556, 116, 'Router', { tone: 'blue', size: 12, h: 28 });
  s += wire('M594 116 H620', { tone: 'amber', w: 2.4, arrow: true });
  s += pill(658, 116, 'VLAN 1', { tone: 'amber', size: 12, h: 28 });
  s += check(716, 116, 10, 'teal');
  s += txt(734, 120, 'PC C · VLAN 1', { size: 12, weight: 700, anchor: 'start' });
  s += txt(412, 154, 'One trunk, both directions', {
    size: 12,
    tone: 'muted',
    weight: 600,
    anchor: 'start',
  });
  return s;
}

function portBadges() {
  let s = '';
  s += tag(88, 272, 'VLAN 2 port', { tone: 'sky', size: 10, h: 22, padX: 8 });
  s += tag(88, 550, 'VLAN 1 port', { tone: 'amber', size: 10, h: 22, padX: 8 });
  s += tag(912, 272, 'VLAN 2 port', { tone: 'sky', size: 10, h: 22, padX: 8 });
  return s;
}

const DTP_AB = 'M338 330 Q485 312 632 330';
const DTP_BA = 'M632 330 Q485 348 338 330';

const DTP = [
  null,
  { a: 'Auto', b: 'Auto', action: 'Both Auto', sub: 'Neither asks to trunk', trunk: false },
  {
    a: 'Desirable',
    b: 'Auto',
    action: 'A proposes',
    sub: 'B accepts the proposal',
    trunk: true,
  },
  {
    a: 'Auto',
    b: 'Desirable',
    action: 'B proposes',
    sub: 'A accepts the proposal',
    trunk: true,
  },
  {
    a: 'Desirable',
    b: 'Desirable',
    action: 'Both propose',
    sub: 'Both agree to trunk',
    trunk: true,
  },
];

function modeChip(cx: number, cy: number, mode: string) {
  return pill(cx, cy, mode, {
    tone: mode === 'Auto' ? 'slate' : 'blue',
    size: 12,
    h: 26,
  });
}

export const lesson = animatedLesson(content, (i, flow) => {
  const fl = (label: string, d: string, start: number, end: number, tone: string, chip?: Chip) => addFlow(flow, label, d, start, end, tone, chip);

  const trunkAB = i !== 1;
  let s = '';

  // Top status panel
  if (i === 0) s += broadcastPanel();
  else if (i >= 1 && i <= 4) s += dtpPanel(DTP[i]!);
  else if (i === 5) s += tagPanel();
  else s += routePanel();

  // Base cables
  s += wire('M144 214 L163 297', { tone: 'sky', w: 2.6 });
  s += wire('M805 297 L856 216', { tone: 'sky', w: 2.6 });
  s += wire('M190 386 L144 470', { tone: 'amber', w: 2.6 });
  if (i === 6) {
    s += wire('M250 155 L250 274', { tone: 'accent', w: 3.2 });
  } else {
    s += wire('M250 155 L250 274', { tone: 'muted', w: 2.2, dash: '5 6', op: 0.7 });
  }
  s += wire('M335 330 L635 330', {
    tone: trunkAB ? 'accent' : 'slate',
    w: 3.2,
  });

  // Link result badge on the inter-switch link
  s += pill(485, 300, trunkAB ? 'Trunk' : 'Access', {
    tone: trunkAB ? 'teal' : 'rose',
    size: 12,
    h: 25,
  });

  // Step-specific flow animations (labels match the map hop labels)
  if (i === 0) {
    s += fl('ARP request', 'M144 214 L162 297', 0.04, 0.28, 'violet', {
      x: 196,
      y: 250,
      tone: 'violet',
    });
    s += fl('ARP request', 'M338 330 L632 330', 0.34, 0.64, 'violet', {
      x: 485,
      y: 364,
      tone: 'violet',
    });
    s += fl('ARP request', 'M806 297 L854 218', 0.7, 0.94, 'violet');
  } else if (i === 1) {
    s += fl('DTP Auto', 'M338 330 L632 330', 0.12, 0.86, 'muted', {
      x: 485,
      y: 364,
      tone: 'slate',
    });
  } else if (i === 2) {
    s += fl('DTP proposal', DTP_AB, 0.06, 0.42, 'accent', {
      x: 408,
      y: 364,
      tone: 'blue',
    });
    s += fl('DTP reply', DTP_BA, 0.54, 0.9, 'teal', {
      x: 562,
      y: 364,
      tone: 'teal',
    });
  } else if (i === 3) {
    s += fl('DTP proposal', DTP_BA, 0.06, 0.42, 'accent', {
      x: 562,
      y: 364,
      tone: 'blue',
    });
    s += fl('DTP reply', DTP_AB, 0.54, 0.9, 'teal', {
      x: 408,
      y: 364,
      tone: 'teal',
    });
  } else if (i === 4) {
    s += fl('DTP proposal', DTP_AB, 0.06, 0.38, 'accent', {
      x: 400,
      y: 364,
      tone: 'blue',
    });
    s += fl('DTP proposal', DTP_BA, 0.56, 0.88, 'teal', {
      x: 570,
      y: 364,
      tone: 'teal',
    });
  } else if (i === 5) {
    s += fl('PC A frame', 'M144 214 L162 297', 0.04, 0.26, 'accent', {
      x: 192,
      y: 250,
      tone: 'blue',
    });
    s += fl('Tag 2', 'M338 330 L632 330', 0.34, 0.64, 'sky', {
      x: 485,
      y: 364,
      tone: 'sky',
    });
    s += fl('To PC B', 'M806 297 L854 218', 0.72, 0.94, 'sky', {
      x: 912,
      y: 122,
      tone: 'sky',
    });
  } else {
    s += fl('To router', 'M144 214 L162 297', 0.03, 0.18, 'sky', {
      x: 192,
      y: 252,
      tone: 'sky',
    });
    s += fl('To router', 'M241 272 L241 158', 0.22, 0.4, 'sky', {
      x: 194,
      y: 222,
      tone: 'sky',
    });
    s += fl('Into VLAN 1', 'M259 158 L259 272', 0.5, 0.68, 'amber', {
      x: 330,
      y: 226,
      tone: 'amber',
    });
    s += fl('To PC C', 'M190 386 L144 470', 0.76, 0.94, 'amber', {
      x: 198,
      y: 432,
      tone: 'amber',
    });
  }

  // Hardware stations (ids match the switching scenes)
  s += station('router', routerTile(250, 105, i === 6 ? 'accent' : 'muted'));
  s += station('swA', switchTile(250, 330, 'Switch A'));
  s += station('swB', switchTile(720, 330, 'Switch B'));
  s += station('pcA', pcTile(88, 200, 'PC A', 'VLAN 2', 'sky'));
  s += station('pcC', pcTile(88, 478, 'PC C', 'VLAN 1', 'amber'));
  s += station('pcB', pcTile(912, 200, 'PC B', 'VLAN 2', 'sky'));

  // Port labels and DTP mode chips
  s += portBadges();
  if (i >= 1 && i <= 4) {
    s += modeChip(250, 406, DTP[i]!.a);
    s += modeChip(720, 406, DTP[i]!.b);
  }
  if (i === 6) {
    s += pill(205, 176, 'VLAN 2', { tone: 'sky', size: 11, h: 24 });
    s += pill(295, 176, 'VLAN 1', { tone: 'amber', size: 11, h: 24 });
  }

  return s;
});
