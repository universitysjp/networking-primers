import { travelMs } from '../../shared/motion.js';

/**
 * DN diagram kit — original SVG primitives for the Distributed Networks lessons.
 * Styling is expressed with static Tailwind utility classes plus the shared
 * design tokens (--bg, --panel, --text, --muted, --border, --accent).
 * No runtime dependencies.
 */

const SIZE: Record<string, string> = {
  10: 'text-[10px]',
  11: 'text-[11px]',
  12: 'text-[12px]',
  13: 'text-[13px]',
  14: 'text-[14px]',
  15: 'text-[15px]',
  16: 'text-[16px]',
  17: 'text-[17px]',
  18: 'text-[18px]',
  19: 'text-[19px]',
  20: 'text-[20px]',
  22: 'text-[22px]',
  24: 'text-[24px]',
  26: 'text-[26px]',
  28: 'text-[28px]',
  32: 'text-[32px]',
  36: 'text-[36px]',
  40: 'text-[40px]',
  48: 'text-[48px]',
  56: 'text-[56px]',
  64: 'text-[64px]',
};

const WEIGHT: Record<string, string> = {
  400: 'font-normal',
  500: 'font-medium',
  600: 'font-semibold',
  700: 'font-bold',
  800: 'font-extrabold',
};

/* Solid fills used on canvas shapes (markers, dots, icon fills). */
const FILL: Record<string, string> = {
  panel: 'fill-[var(--panel,#ffffff)]',
  bg: 'fill-[var(--bg,#f8fafc)]',
  none: 'fill-none',
  ink: 'fill-[var(--text,#0f172a)]',
  muted: 'fill-[var(--muted,#64748b)]',
  accent: 'fill-[var(--accent,#2563eb)]',
  teal: 'fill-[#0d9488]',
  amber: 'fill-[#d97706]',
  rose: 'fill-[#e11d48]',
  violet: 'fill-[#7c3aed]',
  sky: 'fill-[#0284c7]',
  slate: 'fill-[#64748b]',
  white: 'fill-white',
  navy: 'fill-[#0f172a]',
  cream: 'fill-[#f1f5f9]',
  mint: 'fill-[#ccfbf1]',
  sand: 'fill-[#fef3c7]',
  blush: 'fill-[#ffe4e6]',
  lilac: 'fill-[#ede9fe]',
  ice: 'fill-[#e0f2fe]',
};

/* Strokes used on lines, wires and outlines. */
const STROKE: Record<string, string> = {
  none: 'stroke-none',
  border: 'stroke-[var(--border,#cbd5e1)]',
  ink: 'stroke-[var(--text,#0f172a)]',
  muted: 'stroke-[var(--muted,#64748b)]',
  accent: 'stroke-[var(--accent,#2563eb)]',
  teal: 'stroke-[#0d9488]',
  amber: 'stroke-[#d97706]',
  rose: 'stroke-[#e11d48]',
  violet: 'stroke-[#7c3aed]',
  sky: 'stroke-[#0284c7]',
  slate: 'stroke-[#64748b]',
  white: 'stroke-white',
  navy: 'stroke-[#0f172a]',
};

/* Text fills for SVG <text>. */
const TXT: Record<string, string> = {
  ink: 'fill-[var(--text,#0f172a)]',
  muted: 'fill-[var(--muted,#64748b)]',
  accent: 'fill-[var(--accent,#2563eb)]',
  white: 'fill-white',
  teal: 'fill-[#0f766e]',
  amber: 'fill-[#b45309]',
  rose: 'fill-[#be123c]',
  violet: 'fill-[#6d28d9]',
  navy: 'fill-[#0f172a]',
  chalk: 'fill-[#e2e8f0]',
  dim: 'fill-[#94a3b8]',
  sky: 'fill-[#93c5fd]',
  mint: 'fill-[#5eead4]',
  gold: 'fill-[#fcd34d]',
  coral: 'fill-[#fda4af]',
  lilac: 'fill-[#c4b5fd]',
};

/* Solid, dark chip fills that keep white text legible in light and dark themes. */
export const CHIP: Record<string, string> = {
  accent: 'fill-[var(--accent,#2563eb)]',
  blue: 'fill-[#1d4ed8]',
  slate: 'fill-[#475569]',
  ink: 'fill-[#0f172a]',
  teal: 'fill-[#0f766e]',
  amber: 'fill-[#b45309]',
  rose: 'fill-[#be123c]',
  violet: 'fill-[#6d28d9]',
  sky: 'fill-[#0369a1]',
  green: 'fill-[#15803d]',
  navy: 'fill-[#1e293b]',
};

export const TONES = ['ink', 'muted', 'accent', 'teal', 'amber', 'rose', 'violet', 'sky', 'slate', 'white', 'green'];

type ShapeOptions = {
  size?: number; tone?: string; weight?: number; anchor?: string; op?: number; mono?: boolean; cap?: boolean; cls?: string;
  lh?: number; rx?: number; fill?: string; stroke?: string; sw?: number; fo?: number; so?: number; dash?: string;
  w?: number; h?: number; arrow?: boolean; back?: boolean; data?: string; padX?: number; solid?: boolean; minW?: number;
  shadow?: boolean; title?: string; titleSize?: number; header?: number; pad?: number; gap?: number; showSub?: boolean;
  headerH?: number; highlight?: number; align?: string[] | null; monoCols?: number[]; rowTones?: Record<number, string>;
  active?: boolean; halo?: boolean; sub?: string; sub2?: string; nameDy?: number | null; subSize?: number; subDy?: number;
  nameTone?: string; labelSize?: number; dim?: boolean; windows?: boolean; label?: string; r?: number;
  to?: number; rise?: boolean; extra?: string;
};
type TermRow = string | { t: string; tone?: string; weight?: number; note?: string; noteTone?: string };
type Segment = { w: number; tone?: string; solid?: boolean; label?: string | number; sub?: string; size?: number; weight?: number; mono?: boolean };
type TableCell = string | number | { t: string | number; align?: string; size?: number; tone?: string; dim?: boolean; strong?: boolean; weight?: number; mono?: boolean; op?: number };

const esc = (s: unknown) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export { esc, FILL, STROKE, TXT };

/* ------------------------------------------------------------------ */
/*  Primitives                                                         */
/* ------------------------------------------------------------------ */

export function txt(x: number, y: number, s: unknown, o: ShapeOptions = {}) {
  const { size = 16, tone = 'ink', weight = 600, anchor = 'middle', op, mono = false, cap = false, cls = '' } = o;
  const sizeCls = SIZE[size] || SIZE[16];
  const weightCls = WEIGHT[weight] || WEIGHT[600];
  const toneCls = TXT[tone] || TXT.ink;
  const capCls = cap ? ' tracking-[0.12em]' : '';
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${sizeCls} ${weightCls} ${toneCls}${capCls}${mono ? ' font-mono' : ''}${cls ? ' ' + cls : ''}"${op !== undefined ? ` opacity="${op}"` : ''}>${esc(s)}</text>`;
}

export function lines(x: number, y: number, arr: string[], o: ShapeOptions = {}) {
  const { lh = 20, ...rest } = o;
  return arr.map((line, i) => txt(x, y + i * lh, line, rest)).join('');
}

export function rect(x: number, y: number, w: number, h: number, o: ShapeOptions = {}) {
  const { rx = 14, fill = 'panel', stroke = 'border', sw = 1.5, fo, so, dash, op, cls = '' } = o;
  let attrs = '';
  if (stroke === 'none') attrs += ' stroke="none"';
  else attrs += ` stroke-width="${sw}"`;
  if (fo !== undefined) attrs += ` fill-opacity="${fo}"`;
  if (so !== undefined) attrs += ` stroke-opacity="${so}"`;
  if (dash) attrs += ` stroke-dasharray="${dash}"`;
  if (op !== undefined) attrs += ` opacity="${op}"`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${FILL[fill] || FILL.panel} ${STROKE[stroke] || STROKE.border}${cls ? ' ' + cls : ''}"${attrs}/>`;
}

export function circle(cx: number, cy: number, r: number, o: ShapeOptions = {}) {
  const { fill = 'panel', stroke = 'border', sw = 1.5, fo, so, op, dash, cls = '' } = o;
  let attrs = '';
  if (stroke === 'none') attrs += ' stroke="none"';
  else attrs += ` stroke-width="${sw}"`;
  if (fo !== undefined) attrs += ` fill-opacity="${fo}"`;
  if (so !== undefined) attrs += ` stroke-opacity="${so}"`;
  if (dash) attrs += ` stroke-dasharray="${dash}"`;
  if (op !== undefined) attrs += ` opacity="${op}"`;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" class="${FILL[fill] || FILL.panel} ${STROKE[stroke] || STROKE.border}${cls ? ' ' + cls : ''}"${attrs}/>`;
}

export function wire(d: string, o: Omit<ShapeOptions, 'w'> & { w?: number | number[] } = {}) {
  const { tone = 'ink', w = 2.4, dash, arrow = false, back = false, op = 1, cls = '', data = '' } = o;
  const size = Array.isArray(w) ? w : [w, w];
  let attrs = '';
  if (arrow) attrs += ` marker-end="url(#dn-ar-${tone})"`;
  if (back) attrs += ` marker-start="url(#dn-ar-${tone})"`;
  if (dash) attrs += ` stroke-dasharray="${dash}"`;
  if (op !== 1) attrs += ` opacity="${op}"`;
  return `<path d="${d}" fill="none" stroke-width="${size[0]}" class="${STROKE[tone] || STROKE.ink}${cls ? ' ' + cls : ''}" stroke-linecap="round" stroke-linejoin="round"${attrs}${data ? ' ' + data : ''}/>`;
}

export const line = (x1: number, y1: number, x2: number, y2: number, o: ShapeOptions = {}) => wire(`M${x1} ${y1} L${x2} ${y2}`, o);

export function arrowD(x1: number, y1: number, x2: number, y2: number) {
  return `M${x1} ${y1} L${x2} ${y2}`;
}

/* Slightly bowed line from A to B; bend > 0 bows to the right of travel. */
export function bowD(x1: number, y1: number, x2: number, y2: number, bend = 0) {
  if (!bend) return `M${x1} ${y1} L${x2} ${y2}`;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return `M${x1} ${y1} Q${mx + nx * bend} ${my + ny * bend} ${x2} ${y2}`;
}

/* Rounded pill, centered on (cx, cy). */
export function pill(cx: number, cy: number, label: string, o: ShapeOptions = {}) {
  const { tone = 'slate', size = 13, h, padX = 11, solid = true, mono = false, anchor = 'middle', minW = 0 } = o;
  const hh = h || Math.round(size * 1.85);
  const cw = mono ? 0.62 : 0.6;
  const w = Math.max(minW, hh + 4, Math.round(label.length * size * cw + padX * 2));
  const x = anchor === 'start' ? cx : anchor === 'end' ? cx - w : cx - w / 2;
  const y = cy - hh / 2;
  if (solid) {
    return `<g><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${hh / 2}" class="${CHIP[tone] || CHIP.slate}"/>${txt(x + w / 2, y + hh / 2 + size * 0.36, label, { size, tone: 'white', weight: 700, mono })}</g>`;
  }
  return `<g>${rect(x, y, w, hh, { rx: hh / 2, fill: 'panel', stroke: tone === 'slate' ? 'muted' : tone, sw: 1.6 })}${txt(x + w / 2, y + hh / 2 + size * 0.36, label, { size, tone: tone === 'muted' || tone === 'slate' ? 'muted' : tone, weight: 700, mono })}</g>`;
}

/* Small outlined tag with ink text — for statuses that must stay readable in any theme. */
export function tag(cx: number, cy: number, label: string, o: ShapeOptions = {}) {
  const { tone = 'accent', size = 12, anchor = 'middle', padX = 9, h } = o;
  const hh = h || Math.round(size * 1.8);
  const w = Math.max(hh + 4, Math.round(label.length * size * 0.6 + padX * 2));
  const x = anchor === 'start' ? cx : anchor === 'end' ? cx - w : cx - w / 2;
  const y = cy - hh / 2;
  return `<g>${rect(x, y, w, hh, { rx: 8, fill: 'panel', stroke: tone === 'slate' ? 'muted' : tone, sw: 1.6 })}${txt(x + w / 2, y + hh / 2 + size * 0.36, label, { size, tone: 'ink', weight: 700 })}</g>`;
}

export function dot(cx: number, cy: number, r: number, tone = 'accent', o: ShapeOptions = {}) {
  return circle(cx, cy, r, { fill: tone, stroke: o.stroke || 'none', sw: o.sw || 0, ...o });
}

/* Rounded card with a soft offset shadow and optional coloured header strip. */
export function card(x: number, y: number, w: number, h: number, o: ShapeOptions = {}) {
  const { tone = 'border', rx = 16, fill = 'panel', shadow = true, title, titleSize = 12, header = 34, dash, fo = 1, cls = '' } = o;
  let out = '';
  if (shadow) out += `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="${rx}" class="fill-[#0f172a]" fill-opacity="0.07"/>`;
  out += rect(x, y, w, h, { rx, fill, stroke: tone === 'border' ? 'border' : tone, sw: 1.6, dash, fo, cls });
  if (title) {
    const barTone = tone === 'border' || tone === 'muted' ? 'slate' : tone;
    out += `<path d="M${x + rx} ${y} H${x + w - rx} A${rx} ${rx} 0 0 1 ${x + w} ${y + rx} V${y + header} H${x} V${y + rx} A${rx} ${rx} 0 0 1 ${x + rx} ${y} Z" class="${CHIP[barTone] || CHIP.slate}"/>`;
    out += txt(x + 14, y + header / 2 + titleSize * 0.36, title, { size: titleSize, tone: 'white', weight: 700, anchor: 'start', cap: true });
  }
  return out;
}

/* Dark terminal card — always dark so it reads identically in every theme. */
export function term(x: number, y: number, w: number, rows: TermRow[], o: ShapeOptions = {}) {
  const { title = 'CLI', size = 14, lh = 22, pad = 16, header = 32 } = o;
  const h = header + pad + rows.length * lh + pad - 4;
  let out = `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="14" class="fill-[#0f172a]" fill-opacity="0.12"/>`;
  out += rect(x, y, w, h, { rx: 14, fill: 'navy', stroke: 'none' });
  out += `<path d="M${x + 14} ${y} H${x + w - 14} A14 14 0 0 1 ${x + w} ${y + 14} V${y + header} H${x} V${y + 14} A14 14 0 0 1 ${x + 14} ${y} Z" class="fill-[#1e293b]"/>`;
  out += `<circle cx="${x + 18}" cy="${y + header / 2}" r="4" class="fill-[#f87171]"/><circle cx="${x + 32}" cy="${y + header / 2}" r="4" class="fill-[#fbbf24]"/><circle cx="${x + 46}" cy="${y + header / 2}" r="4" class="fill-[#34d399]"/>`;
  out += txt(x + 62, y + header / 2 + 4, title, { size: 12, tone: 'chalk', weight: 600, anchor: 'start', mono: true });
  rows.forEach((row, i) => {
    const r = typeof row === 'string' ? { t: row, tone: 'chalk' } : row;
    const ry = y + header + pad + i * lh;
    out += txt(x + pad, ry, r.t, { size, tone: r.tone || 'chalk', weight: r.weight || 500, anchor: 'start', mono: true });
    if (r.note) out += txt(x + w - pad, ry, r.note, { size: size - 1, tone: r.noteTone || 'dim', weight: 600, anchor: 'end' });
  });
  return out;
}

/* Horizontal segmented bar (frame layouts, channel strips, byte maps). */
export function segBar(x: number, y: number, h: number, segs: Segment[], o: ShapeOptions = {}) {
  const { size = 13, gap = 0, rx = 10, showSub = true } = o;
  const total = segs.reduce((a, s) => a + s.w, 0) + gap * (segs.length - 1);
  let out = '';
  let cx = x;
  segs.forEach((s, i) => {
    const tone = s.tone || 'slate';
    const first = i === 0;
    const last = i === segs.length - 1;
    const r = Math.min(rx, s.w / 2, h / 2);
    if (s.solid) {
      out += `<rect x="${cx}" y="${y}" width="${s.w}" height="${h}" rx="${r}" class="${CHIP[tone] || CHIP.slate}"/>`;
    } else {
      out += rect(cx, y, s.w, h, { rx: r, fill: tone, stroke: tone, sw: 1.7, fo: 0.13 });
    }
    const inkTone = s.solid ? 'white' : 'ink';
    const linesArr = s.label !== undefined ? String(s.label).split('\n') : [];
    const sub = showSub && s.sub ? String(s.sub) : '';
    const n = linesArr.length + (sub ? 1 : 0);
    const lh = size + 3;
    const startY = y + h / 2 - ((n - 1) * lh) / 2 + size * 0.36;
    linesArr.forEach((ln, j) => {
      out += txt(cx + s.w / 2, startY + j * lh, ln, { size: s.size || size, tone: inkTone, weight: 700 === s.weight ? 700 : 600, mono: !!s.mono });
    });
    if (sub) out += txt(cx + s.w / 2, startY + linesArr.length * lh, sub, { size: Math.max(11, (s.size || size) - 2), tone: 'muted', weight: 600 });
    cx += s.w + gap;
  });
  return out;
}

/* Simple SVG table. rows[0] is the header unless header === false. */
export function table(x: number, y: number, colW: number[], rowH: number, rows: TableCell[][], o: ShapeOptions = {}) {
  const { size = 15, headerH = rowH, highlight = -1, tone = 'accent', align = null, monoCols = [], pad = 12, rowTones = {} } = o;
  const W = colW.reduce((a, b) => a + b, 0);
  let cy = y;
  let out = '';
  rows.forEach((row, ri) => {
    const h = ri === 0 ? headerH : rowH;
    const isHead = ri === 0;
    let cx = x;
    if (isHead) {
      out += `<path d="M${x + 12} ${cy} H${x + W - 12} A12 12 0 0 1 ${x + W} ${cy + 12} V${cy + h} H${x} V${cy + 12} A12 12 0 0 1 ${x + 12} ${cy} Z" class="${CHIP.slate}"/>`;
    } else {
      const isHi = ri === highlight;
      const rowTone = rowTones[ri];
      out += `<rect x="${x}" y="${cy}" width="${W}" height="${h}" class="${isHi ? CHIP[tone] || CHIP.accent : rowTone ? CHIP[rowTone] : ri % 2 === 0 ? FILL.panel : FILL.bg}" ${isHi || rowTone ? 'fill-opacity="0.92"' : ''}/>`;
      out += `<rect x="${x}" y="${cy}" width="${W}" height="${h}" fill="none" class="${STROKE.border}" stroke-width="1"/>`;
      if (isHi) out += `<rect x="${x}" y="${cy}" width="6" height="${h}" class="${CHIP[tone] || CHIP.accent}"/>`;
    }
    row.forEach((cell, ci) => {
      const c = typeof cell === 'object' && cell !== null ? cell : { t: cell };
      const a = c.align || (align && align[ci]) || 'start';
      const tx = a === 'center' ? cx + colW[ci]! / 2 : a === 'end' ? cx + colW[ci]! - pad : cx + pad;
      const cellLines = String(c.t).split('\n');
      const fs = c.size || size;
      const lh = fs + 4;
      const totalH = cellLines.length * lh;
      const top = cy + (h - totalH) / 2 + fs * 0.82;
      const cellTone = isHead || (highlight === ri && !c.tone) || rowTones[ri] ? 'white' : c.tone || 'ink';
      cellLines.forEach((ln, j) => {
        out += txt(tx, top + j * lh, ln, {
          size: fs,
          tone: c.dim && !isHead ? 'white' : cellTone,
          weight: c.strong || isHead || ri === highlight ? 700 : c.weight || 500,
          anchor: a,
          mono: !!c.mono || monoCols.includes(ci),
          op: c.op,
        });
      });
      cx += colW[ci]!;
    });
    cy += h;
  });
  return out;
}

/* ------------------------------------------------------------------ */
/*  Hardware nodes                                                     */
/* ------------------------------------------------------------------ */

export function switchIcon(cx: number, cy: number, o: ShapeOptions = {}) {
  const { w = 92, tone = 'ink', active = false, halo = false } = o;
  const h = Math.round(w * 0.62);
  const x = cx - w / 2;
  const y = cy - h / 2;
  const chipTone = tone === 'ink' || tone === 'muted' || tone === 'white' ? 'slate' : tone;
  const p = Math.max(6, Math.round(w * 0.09));
  const gp = 4;
  const portsW = p * 4 + gp * 3;
  const px = x + 12;
  const py = cy - (p * 2 + gp) / 2 + 3;
  let out = '';
  if (halo) out += rect(x - 7, y - 7, w + 14, h + 14, { rx: 17, fill: tone === 'ink' ? 'accent' : tone, stroke: tone === 'ink' ? 'accent' : tone, sw: 1.6, fo: 0.1, dash: '5 6' });
  out += `<rect x="${x}" y="${y + 3}" width="${w}" height="${h}" rx="12" class="fill-[#0f172a]" fill-opacity="0.08"/>`;
  out += rect(x, y, w, h, { rx: 12, fill: 'panel', stroke: tone, sw: 2.2 });
  out += `<line x1="${x + 12}" y1="${y + 11}" x2="${x + w - 12}" y2="${y + 11}" class="${STROKE.border}" stroke-width="1.5"/>`;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      out += rect(px + c * (p + gp), py + r * (p + gp), p, p, { rx: 2, fill: tone === 'white' ? 'slate' : tone === 'muted' ? 'slate' : tone === 'ink' ? 'accent' : tone, stroke: 'none', fo: r === 0 ? 0.9 : 0.45 });
    }
  }
  const ax = x + w * 0.6;
  const ay = cy + 4;
  const len = Math.max(12, w * 0.3 - 4);
  out += handArrow(ax + 4, ay - 8, len, 'right', tone === 'ink' ? 'accent' : tone);
  out += handArrow(ax + 4 + len, ay + 8, len, 'left', tone === 'ink' ? 'accent' : tone);
  return `<g>${out}</g>`;
}

/* Tiny horizontal arrow used inside hardware glyphs. */
function handArrow(x: number, y: number, len: number, dir: string, tone: string) {
  const x2 = dir === 'right' ? x + len : x - len;
  const head = dir === 'right' ? x2 - 7 : x2 + 7;
  return `<path d="M${x} ${y} H${x2} M${head} ${y - 5} L${x2} ${y} L${head} ${y + 5}" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="${STROKE[tone] || STROKE.ink}"/>`;
}

export function sw(cx: number, cy: number, name: string, o: ShapeOptions = {}) {
  const { sub, sub2, tone = 'ink', w = 92, active = false, halo = false, nameDy = null, size = 19, subSize = 14, subDy = 0, nameTone = 'ink' } = o;
  const h = Math.round(w * 0.62);
  const ny = cy + h / 2 + (nameDy ?? 25);
  let out = switchIcon(cx, cy, { w, tone, active, halo });
  if (name) out += txt(cx, ny, name, { size, weight: 700, tone: nameTone });
  if (sub) out += txt(cx, ny + 19 + subDy, sub, { size: subSize, tone: 'muted', weight: 600 });
  if (sub2) out += txt(cx, ny + 37 + subDy, sub2, { size: subSize, tone: 'muted', weight: 600 });
  return out;
}

export function routerIcon(cx: number, cy: number, o: ShapeOptions = {}) {
  const { w = 86, tone = 'ink', active = false, halo = false } = o;
  const h = Math.round(w * 0.6);
  const x = cx - w / 2;
  const y = cy - h / 2;
  const arrowTone = tone === 'ink' || tone === 'muted' || tone === 'white' ? 'accent' : tone;
  let out = '';
  if (halo) out += rect(x - 7, y - 7, w + 14, h + 14, { rx: 17, fill: arrowTone, stroke: arrowTone, sw: 1.6, fo: 0.1, dash: '5 6' });
  out += `<rect x="${x}" y="${y + 3}" width="${w}" height="${h}" rx="14" class="fill-[#0f172a]" fill-opacity="0.08"/>`;
  out += rect(x, y, w, h, { rx: 14, fill: 'panel', stroke: tone === 'muted' ? 'muted' : tone, sw: 2.2 });
  // original router glyph: two opposing arrows
  out += `<path d="M${cx - w * 0.27} ${cy - 9} H${cx + w * 0.25} M${cx + w * 0.25 - 8} ${cy - 15} L${cx + w * 0.25} ${cy - 9} L${cx + w * 0.25 - 8} ${cy - 3}" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="${STROKE[arrowTone]}"/>`;
  out += `<path d="M${cx + w * 0.27} ${cy + 11} H${cx - w * 0.25} M${cx - w * 0.25 + 8} ${cy + 5} L${cx - w * 0.25} ${cy + 11} L${cx - w * 0.25 + 8} ${cy + 17}" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="${STROKE[arrowTone]}"/>`;
  out += `<circle cx="${cx + w * 0.02}" cy="${cy}" r="2.6" class="${FILL[arrowTone]}"/>`;
  return `<g>${out}</g>`;
}

export function router(cx: number, cy: number, name: string, o: ShapeOptions = {}) {
  const { sub, sub2, tone = 'ink', w = 86, halo = false, size = 19, subSize = 14, nameDy = null, nameTone = 'ink' } = o;
  const h = Math.round(w * 0.6);
  const ny = cy + h / 2 + (nameDy ?? 25);
  let out = routerIcon(cx, cy, { w, tone, halo });
  if (name) out += txt(cx, ny, name, { size, weight: 700, tone: nameTone });
  if (sub) out += txt(cx, ny + 19, sub, { size: subSize, tone: 'muted', weight: 600 });
  if (sub2) out += txt(cx, ny + 37, sub2, { size: subSize, tone: 'muted', weight: 600 });
  return out;
}

export function pcIcon(cx: number, cy: number, o: ShapeOptions = {}) {
  const { w = 64, tone = 'ink', halo = false } = o;
  const h = Math.round(w * 0.68);
  const x = cx - w / 2;
  const y = cy - h / 2 - 6;
  const strokeTone = tone === 'white' ? 'white' : tone === 'muted' ? 'muted' : tone;
  const tintTone = tone === 'ink' || tone === 'white' || tone === 'muted' ? 'accent' : tone;
  let out = '';
  if (halo) out += rect(x - 8, y - 8, w + 16, h + 30, { rx: 14, fill: tintTone, stroke: tintTone, sw: 1.6, fo: 0.1, dash: '5 6' });
  out += rect(x, y, w, h, { rx: 8, fill: 'panel', stroke: strokeTone, sw: 2.2 });
  out += rect(x + 6, y + 6, w - 12, h - 16, { rx: 3, fill: tintTone, stroke: 'none', fo: 0.14 });
  out += `<path d="M${cx - 10} ${y + h} L${cx - 5} ${y + h + 7} H${cx + 5} L${cx + 10} ${y + h} M${cx - 20} ${y + h + 8} H${cx + 20}" fill="none" stroke-width="2.2" stroke-linecap="round" class="${STROKE[strokeTone] || STROKE.ink}"/>`;
  return `<g>${out}</g>`;
}

export function pc(cx: number, cy: number, name: string, o: ShapeOptions = {}) {
  const { sub, tone = 'ink', w = 64, halo = false, size = 17, subSize = 14, nameDy = 0, nameTone = 'ink' } = o;
  const h = Math.round(w * 0.68);
  const ny = cy + h / 2 + 22 + nameDy!;
  let out = pcIcon(cx, cy, { w, tone, halo });
  if (name) out += txt(cx, ny, name, { size, weight: 700, tone: nameTone });
  if (sub) out += txt(cx, ny + 18, sub, { size: subSize, tone: 'muted', weight: 600 });
  return out;
}

export function serverIcon(cx: number, cy: number, o: ShapeOptions = {}) {
  const { w = 54, tone = 'ink', halo = false } = o;
  const h = Math.round(w * 1.32);
  const x = cx - w / 2;
  const y = cy - h / 2;
  let out = '';
  if (halo) out += rect(x - 7, y - 7, w + 14, h + 14, { rx: 14, fill: tone === 'ink' ? 'accent' : tone, stroke: tone === 'ink' ? 'accent' : tone, sw: 1.6, fo: 0.1, dash: '5 6' });
  out += `<rect x="${x}" y="${y + 3}" width="${w}" height="${h}" rx="9" class="fill-[#0f172a]" fill-opacity="0.08"/>`;
  out += rect(x, y, w, h, { rx: 9, fill: 'panel', stroke: tone === 'muted' ? 'muted' : tone, sw: 2.2 });
  const toneDot = tone === 'ink' || tone === 'muted' || tone === 'white' ? 'accent' : tone;
  for (let i = 0; i < 3; i++) {
    const sy = y + 12 + i * (h - 24) / 3;
    const sh = (h - 24) / 3 - 6;
    out += rect(x + 8, sy, w - 16, sh, { rx: 4, fill: 'bg', stroke: 'border', sw: 1.2 });
    out += `<circle cx="${x + 15}" cy="${sy + sh / 2}" r="2.6" class="${FILL[toneDot]}"/>`;
    out += `<line x1="${x + 22}" y1="${sy + sh / 2}" x2="${x + w - 13}" y2="${sy + sh / 2}" class="${STROKE.border}" stroke-width="2"/>`;
  }
  return `<g>${out}</g>`;
}

export function server(cx: number, cy: number, name: string, o: ShapeOptions = {}) {
  const { sub, tone = 'ink', w = 54, halo = false, size = 16, subSize = 13, nameDy = 0, nameTone = 'ink' } = o;
  const h = Math.round(w * 1.32);
  const ny = cy + h / 2 + 22 + nameDy!;
  let out = serverIcon(cx, cy, { w, tone, halo });
  if (name) out += txt(cx, ny, name, { size, weight: 700, tone: nameTone });
  if (sub) out += txt(cx, ny + 17, sub, { size: subSize, tone: 'muted', weight: 600 });
  return out;
}

export function dbIcon(cx: number, cy: number, o: ShapeOptions = {}) {
  const { w = 86, h = 86, tone = 'violet', halo = false } = o;
  const rx = w / 2;
  const ry = 10;
  const top = cy - h / 2 + ry;
  const bot = cy + h / 2 - ry;
  let out = '';
  if (halo) out += rect(cx - rx - 8, cy - h / 2 - 6, w + 16, h + 12, { rx: 18, fill: tone, stroke: tone, sw: 1.6, fo: 0.08, dash: '5 6' });
  out += `<path d="M${cx - rx} ${top} V${bot} A${rx} ${ry} 0 0 0 ${cx + rx} ${bot} V${top} Z" class="${FILL.panel}" fill-opacity="1"/>`;
  out += `<rect x="${cx - rx + 2}" y="${top}" width="${w - 4}" height="${bot - top}" class="${FILL[tone]}" fill-opacity="0.1"/>`;
  out += `<path d="M${cx - rx} ${top} V${bot} A${rx} ${ry} 0 0 0 ${cx + rx} ${bot} V${top}" fill="none" class="${STROKE[tone]}" stroke-width="2.2"/>`;
  out += `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" class="${FILL[tone]}" fill-opacity="0.18" stroke-width="2.2"/>`;
  out += `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="none" class="${STROKE[tone]}" stroke-width="2.2"/>`;
  out += `<path d="M${cx - rx} ${top + (bot - top) * 0.42} A${rx} ${ry} 0 0 0 ${cx + rx} ${top + (bot - top) * 0.42}" fill="none" class="${STROKE[tone]}" stroke-width="1.6" opacity="0.5"/>`;
  return `<g>${out}</g>`;
}

export function hubIcon(cx: number, cy: number, o: ShapeOptions = {}) {
  const { w = 86, tone = 'ink' } = o;
  const h = 30;
  const x = cx - w / 2;
  const y = cy - h / 2;
  let out = `<rect x="${x}" y="${y + 3}" width="${w}" height="${h}" rx="8" class="fill-[#0f172a]" fill-opacity="0.08"/>`;
  out += rect(x, y, w, h, { rx: 8, fill: 'panel', stroke: tone === 'muted' ? 'muted' : tone, sw: 2.2 });
  for (let i = 0; i < 6; i++) out += `<circle cx="${x + 15 + i * (w - 30) / 5}" cy="${cy}" r="3.4" class="${FILL[tone === 'ink' ? 'amber' : tone]}"/>`;
  return `<g>${out}</g>`;
}

/* Original cloud silhouette, labelled in the middle. */
export function cloud(cx: number, cy: number, label: string, o: ShapeOptions = {}) {
  const { sub, w = 240, h = 128, tone = 'ink', labelSize = 20, subSize = 14, halo = false, fill = 'panel', nameDy = 2, dim = false } = o;
  const rx = w / 2;
  const ry = h / 2;
  const d = [
    `M${cx - rx * 0.6} ${cy + ry * 0.56}`,
    `C${cx - rx * 0.98} ${cy + ry * 0.56} ${cx - rx * 1.02} ${cy + ry * 0.04} ${cx - rx * 0.74} ${cy - ry * 0.06}`,
    `C${cx - rx * 0.82} ${cy - ry * 0.56} ${cx - rx * 0.3} ${cy - ry * 0.68} ${cx - rx * 0.08} ${cy - ry * 0.4}`,
    `C${cx + rx * 0.16} ${cy - ry * 0.84} ${cx + rx * 0.66} ${cy - ry * 0.64} ${cx + rx * 0.62} ${cy - ry * 0.16}`,
    `C${cx + rx * 1.02} ${cy - ry * 0.12} ${cx + rx * 1.0} ${cy + ry * 0.52} ${cx + rx * 0.56} ${cy + ry * 0.56}`,
    'Z',
  ].join(' ');
  let out = '';
  if (halo) out += `<path d="${d}" fill="none" class="${STROKE[tone === 'ink' ? 'accent' : tone]}" stroke-width="10" opacity="0.14"/>`;
  out += `<path d="${d}" class="${FILL[fill]} ${STROKE[tone === 'muted' ? 'muted' : tone]}" stroke-width="2.4" stroke-linejoin="round"/>`;
  if (label) {
    const ly = cy + (sub ? -2 : 7) + nameDy!;
    const ll = String(label).split('\n');
    ll.forEach((ln, i) => {
      out += txt(cx, ly + i * (labelSize + 3), ln, { size: labelSize, weight: 700, tone: tone === 'white' ? 'white' : 'ink' });
    });
    if (sub) {
      const sy = ly + (ll.length - 1) * (labelSize + 3) + subSize + 6;
      out += txt(cx, sy, sub, { size: subSize, weight: 600, tone: 'muted' });
    }
  }
  return `<g${dim ? ' opacity="0.5"' : ''}>${out}</g>`;
}

/* Simplified building block for sites. */
export function building(cx: number, cy: number, o: ShapeOptions = {}) {
  const { w = 78, h = 92, tone = 'accent', windows = true, label = '' } = o;
  const x = cx - w / 2;
  const y = cy - h / 2;
  let out = `<rect x="${x}" y="${y + 4}" width="${w}" height="${h}" rx="7" class="fill-[#0f172a]" fill-opacity="0.08"/>`;
  out += rect(x, y, w, h, { rx: 7, fill: 'panel', stroke: tone === 'slate' ? 'muted' : tone, sw: 2.2 });
  if (windows) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        out += rect(x + 11 + c * ((w - 22) / 3), y + 14 + r * ((h - 30) / 3), (w - 22) / 3 - 6, (h - 30) / 3 - 8, { rx: 2, fill: tone === 'slate' ? 'slate' : tone, stroke: 'none', fo: 0.28 });
      }
    }
  }
  out += rect(cx - 8, y + h - 17, 16, 17, { rx: 2, fill: tone === 'slate' ? 'slate' : tone, stroke: 'none', fo: 0.75 });
  if (label) out += txt(cx, y + h + 22, label, { size: 16, weight: 700 });
  return `<g>${out}</g>`;
}

/* Cross / check markers. */
export function cross(cx: number, cy: number, r = 11, tone = 'rose') {
  return `<g>${circle(cx, cy, r, { fill: 'rose', stroke: 'white', sw: 2 })}<path d="M${cx - r * 0.42} ${cy - r * 0.42} L${cx + r * 0.42} ${cy + r * 0.42} M${cx + r * 0.42} ${cy - r * 0.42} L${cx - r * 0.42} ${cy + r * 0.42}" fill="none" stroke-width="2.8" stroke-linecap="round" class="${STROKE.white || 'stroke-white'}"/></g>`;
}

export function check(cx: number, cy: number, r = 11, tone = 'green') {
  return `<g>${circle(cx, cy, r, { fill: tone, stroke: 'white', sw: 2 })}<path d="M${cx - r * 0.45} ${cy + r * 0.02} L${cx - r * 0.1} ${cy + r * 0.36} L${cx + r * 0.48} ${cy - r * 0.32}" fill="none" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" class="stroke-white"/></g>`;
}

/* Blocked-port disc (red ring + bar). */
export function blockMark(cx: number, cy: number, r = 12) {
  return `<g>${circle(cx, cy, r, { fill: 'panel', stroke: 'rose', sw: 3.2 })}<line x1="${cx - r * 0.45}" y1="${cy - r * 0.45}" x2="${cx + r * 0.45}" y2="${cy + r * 0.45}" class="${STROKE.rose}" stroke-width="3.2" stroke-linecap="round"/></g>`;
}

/* ------------------------------------------------------------------ */
/*  Scene shell + animation driver                                     */
/* ------------------------------------------------------------------ */

const GRID = `<pattern id="dn-grid" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.25" class="fill-[var(--border,#cbd5e1)]"/></pattern>`;

export function defs() {
  const markers = Object.keys(STROKE)
    .filter((k) => !['none', 'border'].includes(k))
    .map(
      (k) =>
        `<marker id="dn-ar-${k}" viewBox="0 0 10 10" refX="8.4" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0.6 L9.6 5 L0 9.4 Z" class="${FILL[k] || FILL.ink}"/></marker>`,
    )
    .join('');
  return `<defs>${GRID}${markers}</defs>`;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInOut = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export { clamp01 };

/* Window of progress between `at` and `at + span`, eased. */
export const span = (p: number, at: number, to: number, ease = easeInOut) => ease(clamp01((p - at) / Math.max(0.0001, to - at)));

const OVERLAY_LEGEND: Record<string, string> = {
  accent: 'bg-[var(--accent,#2563eb)]',
  teal: 'bg-[#0d9488]',
  amber: 'bg-[#d97706]',
  rose: 'bg-[#e11d48]',
  violet: 'bg-[#7c3aed]',
  sky: 'bg-[#0284c7]',
  slate: 'bg-[#64748b]',
  ink: 'bg-[var(--text,#0f172a)]',
};

type Selector = string | SVGPathElement;
type MoveOptions = { scale?: number; opacity?: number; t0?: number; t1?: number };
type PaceOptions = { start?: number; phase?: number; loop?: boolean; from?: number; to?: number };
type RenderOptions = { playing?: boolean; speed?: number; duration?: number; reducedMotion?: boolean; progress?: number; setBaseDuration?: (ms: number) => number };
export type MotionApi = {
  root: Element;
  q: (sel: string) => SVGPathElement;
  qa: (sel: string) => SVGPathElement[];
  setBaseDuration: (ms: number) => number;
  baseDuration: () => number;
  baseElapsed: (p: number) => number;
  renderedLength: (sel: Selector) => number;
  renderedDistance: (units?: number) => number;
  travelTime: (sel: Selector, fraction?: number) => number;
  distanceTime: (units?: number) => number;
  paced: (sel: Selector, p: number, o?: PaceOptions) => number;
  place: (sel: Selector, x: number, y: number, o?: MoveOptions) => void;
  along: (pathEl: Selector, el: Selector, t: number, o?: MoveOptions) => void;
  reveal: (sel: Selector, p: number, t0: number, t1?: number) => void;
  conceal: (sel: Selector, p: number, t0: number, t1?: number) => void;
  flow: (sel: Selector, p: number, distance?: number) => void;
  setAttr: (sel: Selector, name: string, value: string) => void;
  setText: (sel: Selector, value: string) => void;
  span: typeof span; easeOut: typeof easeOut; easeInOut: typeof easeInOut; clamp01: typeof clamp01;
};
export type Scene = { title?: string; desc?: string; svg: string; legend?: { tone: string; label: string }[]; motion?: (api: MotionApi) => ((progress: number) => void) | void };

function overlay(def: Scene) {
  if (!def.legend || !def.legend.length) return '';
  const items = def.legend
    .map(
      (it) =>
        `<span class="inline-flex items-center gap-1.5 rounded-full border border-[var(--border,#cbd5e1)] bg-[var(--panel,#ffffff)] px-2.5 py-1 text-[11px] font-semibold leading-none text-[var(--text,#0f172a)] shadow-sm"><span class="inline-block h-2 w-2 rounded-full ${OVERLAY_LEGEND[it.tone] || OVERLAY_LEGEND.accent}"></span>${esc(it.label)}</span>`,
    )
    .join('');
  return `<div class="pointer-events-none absolute right-3 top-3 z-10 flex max-w-[70%] flex-wrap justify-end gap-1.5" aria-hidden="true">${items}</div>`;
}

const ACTIVE = new WeakMap<HTMLElement, () => void>();

/**
 * Build a `render(container, stepIndex, options)` function from an array of scene factories.
 * Each factory receives the (clamped) step index and returns:
 *   { svg, desc, legend?, motion?: (a) => (p) => void }
 */
export function makeRenderer(scenes: (() => Scene)[]) {
  return function render(container: HTMLElement, stepIndex: number, options: RenderOptions = {}) {
    if (!container) return undefined;
    const previous = ACTIVE.get(container);
    if (previous) {
      try {
        previous();
      } catch {
        /* ignore */
      }
    }

    const idx = Math.max(0, Math.min(scenes.length - 1, Number.isInteger(stepIndex) ? stepIndex : 0));
    const opts = options || {};
    const playing = !!opts.playing;
    const speed = Number(opts.speed) > 0 && Number.isFinite(Number(opts.speed)) ? Number(opts.speed) : 1;
    const givenDuration = Number(opts.duration);
    let duration = Number.isFinite(givenDuration) && givenDuration > 0 ? givenDuration : 5200;
    const prefersReduced = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reducedMotion = opts.reducedMotion ?? prefersReduced;

    const def = scenes[idx]!();
    const desc = def.desc || '';

    container.innerHTML = `<div class="relative h-full min-h-[260px] w-full overflow-hidden rounded-[inherit] bg-[var(--bg,#f8fafc)] text-[var(--text,#0f172a)]" data-dn-root>
  <div class="h-full w-full" data-dn-scroll>
    <div class="relative h-full w-full" data-dn-stage>
      <svg viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid meet" class="absolute inset-0 block h-full w-full" role="group" aria-labelledby="dn-fig-title" aria-describedby="dn-fig-desc" data-dn-svg>
        <title id="dn-fig-title">${esc(def.title || 'Distributed Networks diagram')}</title>
        <desc id="dn-fig-desc">${esc(desc)} Use the Diagram zoom controls to enlarge the figure and scroll to inspect its labels.</desc>
        ${defs()}
        <rect x="0" y="0" width="1000" height="620" fill="url(#dn-grid)" opacity="0.5"/>
        ${def.svg}
      </svg>
      <p class="sr-only" data-dn-live aria-live="polite">${esc(desc)}</p>
    </div>
  </div>
  ${overlay(def)}
</div>`;

    const root = container.firstElementChild!;
    let raf = 0;
    let stopped = false;

    const cleanup = () => {
      stopped = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (ACTIVE.get(container) === cleanup) ACTIVE.delete(container);
    };
    ACTIVE.set(container, cleanup);

    const hasReveal = root.querySelector('[data-at]') !== null;
    const progress = clamp01(Number(opts.progress) || 0);
    if ((!playing && (progress === 0 || progress === 1)) || reducedMotion || (!def.motion && !hasReveal)) {
      return cleanup;
    }

    const revealNodes = Array.from(root.querySelectorAll<SVGElement>('[data-at]'));
    const applyReveal = (p: number) => {
      for (const el of revealNodes) {
        const at = parseFloat(el.getAttribute('data-at') ?? '') || 0;
        const to = parseFloat(el.getAttribute('data-to') ?? '') || Math.min(1, at + 0.16);
        const q = easeOut(clamp01((p - at) / Math.max(0.0001, to - at)));
        el.style.opacity = q >= 0.999 ? '' : String(q);
        if (el.hasAttribute('data-rise')) {
          el.style.transform = q >= 0.999 ? '' : `translateY(${((1 - q) * 9).toFixed(2)}px)`;
        }
      }
    };

    /* Helpers handed to scene motion functions. */
    const lenCache = new Map<SVGPathElement, number>();
    const pathLen = (el: SVGPathElement) => {
      if (!lenCache.has(el)) {
        let l = 0;
        try {
          l = el.getTotalLength();
        } catch {
          l = 0;
        }
        lenCache.set(el, l);
      }
      return lenCache.get(el)!;
    };
    const svgEl = root.querySelector<SVGSVGElement>('[data-dn-svg]') || root.querySelector('svg');
    const fittedScale = (el: SVGGraphicsElement | null) => {
      try {
        const m = typeof el?.getCTM === 'function' ? el.getCTM() : null;
        if (m) {
          const s = Math.hypot(Number(m.a) || 0, Number(m.b) || 0);
          if (s > 0 && Number.isFinite(s)) return s;
        }
      } catch {
        /* ignore */
      }
      try {
        const r = svgEl && typeof svgEl.getBoundingClientRect === 'function' ? svgEl.getBoundingClientRect() : null;
        if (r && r.width > 0 && r.height > 0) return Math.min(r.width / 1000, r.height / 620);
      } catch {
        /* ignore */
      }
      const w = Number(container.clientWidth) || 0;
      if (w > 0) return w / 1000;
      return 1;
    };
    const baseDuration = () => duration * speed;
    const api: MotionApi = {
      root,
      q: (sel) => root.querySelector<SVGPathElement>(sel)!,
      qa: (sel) => Array.from(root.querySelectorAll<SVGPathElement>(sel)),
      /** Change the measured 1× step length; uses the shell's scaled return value. */
      setBaseDuration(ms) {
        const requested = Number(ms);
        if (!Number.isFinite(requested) || requested <= 0) return duration;
        if (typeof opts.setBaseDuration === 'function') {
          try {
            const actual = Number(opts.setBaseDuration(requested));
            if (Number.isFinite(actual) && actual > 0) duration = actual;
          } catch {
            /* keep the existing duration when the shell cannot rescale */
          }
        }
        return duration;
      },
      /** Current 1× step length in ms, independent of playback speed. */
      baseDuration,
      /** 1× elapsed ms at a progress fraction. */
      baseElapsed(p) {
        return clamp01(Number(p) || 0) * baseDuration();
      },
      /** Path length as rendered on the fitted stage, in CSS pixels. */
      renderedLength(sel) {
        const el = typeof sel === 'string' ? root.querySelector<SVGPathElement>(sel) : sel;
        if (!el) return 0;
        return pathLen(el) * fittedScale(el);
      },
      /** SVG user-unit distance converted to fitted-stage CSS pixels. */
      renderedDistance(units = 1) {
        return Math.abs(units) * fittedScale(svgEl);
      },
      /** 1× travel time for all or part of a rendered path. */
      travelTime(sel, fraction = 1) {
        const dist = this.renderedLength(sel) * Math.abs(fraction);
        return dist > 0 ? travelMs(dist) : 0;
      },
      /** 1× travel time for a distance expressed in SVG user units. */
      distanceTime(units = 1) {
        const dist = this.renderedDistance(units);
        return dist > 0 ? travelMs(dist) : 0;
      },
      /**
       * Linear path fraction after `start` (step fraction), at 110 CSS px/s
       * on the fitted stage (1×). `from`/`to` limit the traversed sub-path.
       */
      paced(sel, p, o = {}) {
        const { start = 0, phase = 0, loop = false, from = 0, to = 1 } = o;
        const tt = this.travelTime(sel, to - from);
        if (!(tt > 0)) return 0;
        const t = this.baseElapsed(p) - start * baseDuration();
        let q = t / tt + phase;
        if (loop) {
          if (q < 0) return 0;
          return q - Math.floor(q);
        }
        return q <= 0 ? 0 : q >= 1 ? 1 : q;
      },
      /** Move an element to (x, y) user units and optionally set opacity/scale. */
      place(sel, x, y, o = {}) {
        const el = typeof sel === 'string' ? root.querySelector<SVGPathElement>(sel) : sel;
        if (!el) return;
        const s = o.scale === undefined ? '' : ` scale(${o.scale})`;
        el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)${s}`;
        el.dataset.move = '1';
        if (o.opacity !== undefined) el.style.opacity = String(clamp01(o.opacity));
      },
      /** Position `el` along a path between t0 and t1 (0..1 of path length). */
      along(pathEl, el, t, o = {}) {
        const pEl = typeof pathEl === 'string' ? root.querySelector<SVGPathElement>(pathEl) : pathEl;
        const eEl = typeof el === 'string' ? root.querySelector<SVGPathElement>(el) : el;
        if (!pEl || !eEl) return;
        const L = pathLen(pEl);
        const t0 = o.t0 ?? 0;
        const t1 = o.t1 ?? 1;
        const tt = clamp01(t0 + (t1 - t0) * clamp01(t));
        const pt = pEl.getPointAtLength(L * tt);
        const s = o.scale === undefined ? '' : ` scale(${o.scale})`;
        eEl.style.transform = `translate(${pt.x.toFixed(2)}px, ${pt.y.toFixed(2)}px)${s}`;
        eEl.dataset.move = '1';
        if (o.opacity !== undefined) eEl.style.opacity = String(clamp01(o.opacity));
      },
      /** Show an element from t0 to t1 of the step timeline. */
      reveal(sel, p, t0, t1 = Math.min(1, t0 + 0.14)) {
        const el = typeof sel === 'string' ? root.querySelector<SVGPathElement>(sel) : sel;
        if (!el) return;
        const q = easeOut(clamp01((p - t0) / Math.max(0.0001, t1 - t0)));
        el.style.opacity = q >= 0.999 ? '' : String(q);
        el.dataset.move = '1';
      },
      /** Hide an element from t0 to t1 of the step timeline. */
      conceal(sel, p, t0, t1 = Math.min(1, t0 + 0.14)) {
        const el = typeof sel === 'string' ? root.querySelector<SVGPathElement>(sel) : sel;
        if (!el) return;
        const q = easeOut(clamp01((p - t0) / Math.max(0.0001, t1 - t0)));
        el.style.opacity = q <= 0.001 ? '' : String(1 - q);
        el.dataset.move = '1';
      },
      /** Dash-offset flow on a wire. */
      flow(sel, p, distance = 60) {
        const el = typeof sel === 'string' ? root.querySelector<SVGPathElement>(sel) : sel;
        if (!el) return;
        el.style.strokeDashoffset = String(-(p * distance).toFixed(2));
        el.dataset.move = '1';
      },
      setAttr(sel, name, value) {
        const el = typeof sel === 'string' ? root.querySelector<SVGPathElement>(sel) : sel;
        if (!el) return;
        el.setAttribute(name, value);
      },
      setText(sel, value) {
        const el = typeof sel === 'string' ? root.querySelector<SVGPathElement>(sel) : sel;
        if (!el) return;
        el.textContent = value;
      },
      span,
      easeOut,
      easeInOut,
      clamp01,
    };

    let stepFn: ((progress: number) => void) | void | null = null;
    if (def.motion) {
      try {
        stepFn = def.motion(api);
      } catch {
        stepFn = null;
      }
    }

    /* A pause or speed change can remount the scene mid-step. */
    applyReveal(progress);
    if (stepFn) {
      try {
        stepFn(progress);
      } catch {
        /* ignore */
      }
    }

    if (!playing) return cleanup;
    const start = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - duration * progress;
    const finish = () => {
      for (const el of root.querySelectorAll<SVGElement>('[data-at], [data-move]')) {
        el.style.opacity = '';
        el.style.transform = '';
        el.style.strokeDashoffset = '';
      }
    };

    const frame = (now: number) => {
      if (stopped || !container.contains(root)) return;
      const p = clamp01((now - start) / duration);
      applyReveal(p);
      if (stepFn) {
        try {
          stepFn(p);
        } catch {
          /* ignore */
        }
      }
      if (p < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        finish();
      }
    };
    raf = requestAnimationFrame(frame);
    return cleanup;
  };
}

/* Convenience: attach data-at / data-to to a group. */
export function at(content: string, t: number, o: ShapeOptions = {}) {
  const { to, rise = false, extra = '' } = o;
  const toAttr = to !== undefined ? ` data-to="${to}"` : '';
  return `<g data-at="${t}"${toAttr}${rise ? ' data-rise=""' : ''}${extra ? ' ' + extra : ''}>${content}</g>`;
}

/* A complete panel background inside the SVG canvas (optional helper). */
export function board(x: number, y: number, w: number, h: number, o: ShapeOptions = {}) {
  const { tone = 'border', fill = 'panel', rx = 18, fo = 1, dash } = o;
  return (
    `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="${rx}" class="fill-[#0f172a]" fill-opacity="0.06"/>` +
    rect(x, y, w, h, { rx, fill, stroke: tone, sw: 1.5, fo, dash })
  );
}

/* Small numbered step marker used inside diagrams. */
export function numBadge(cx: number, cy: number, n: number | string, o: ShapeOptions = {}) {
  const { tone = 'accent', r = 15, size = 14 } = o;
  return `<g>${circle(cx, cy, r, { fill: tone, stroke: 'white', sw: 2.5 })}${txt(cx, cy + size * 0.36, String(n), { size, tone: 'white', weight: 700 })}</g>`;
}
