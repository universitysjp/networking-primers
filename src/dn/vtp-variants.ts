import type { MotionApi, Scene } from './lib/kit.js';
/**
 * Distributed Networks (IIN3502) — VTP variants: versions, modes and their interactions.
 *
 * Scope is deliberately limited to what Lecture 2 (Scaling VLANs) says about VTP
 * versions, the three operating modes, advertisements between modes, extended
 * VLANs and restart persistence. Base VTP operation lives in its own lesson.
 *
 * Every page reference is a PDF page of IIN3502_02_Scaling_VLANs.pdf (the slide
 * numbers in the footer match the PDF pages in this deck).
 */
import {
  txt,
  lines,
  rect,
  circle,
  wire,
  pill,
  tag,
  at,
  clamp01,
  cross,
  blockMark,
  makeRenderer,
  CHIP,
} from './lib/kit.js';
import { icon } from '../utils/diagram-icons.js';

/* ------------------------------------------------------------------ */
/*  Palette + small shared helpers                                     */
/* ------------------------------------------------------------------ */

/* Solid chip fills that keep white text legible in both themes. */
const SOLID: Record<string, string> = {
  accent: 'blue',
  teal: 'teal',
  amber: 'amber',
  rose: 'rose',
  violet: 'violet',
  sky: 'sky',
  slate: 'slate',
  green: 'green',
};

/* Adaptive tone colours: fixed hue mixed toward the theme's ink colour. */
const ACC: Record<string, string> = {
  accent: 'var(--accent, #2563eb)',
  teal: 'color-mix(in srgb, #0d9488 72%, var(--text, #0f172a))',
  amber: 'color-mix(in srgb, #d97706 78%, var(--text, #0f172a))',
  rose: 'color-mix(in srgb, #e11d48 78%, var(--text, #0f172a))',
  violet: 'color-mix(in srgb, #7c3aed 80%, var(--text, #0f172a))',
  sky: 'color-mix(in srgb, #0284c7 78%, var(--text, #0f172a))',
  slate: 'var(--muted, #64748b)',
  ink: 'var(--text, #0f172a)',
};

/* Raw hues for translucent highlight bars. */
const HL: Record<string, string> = {
  accent: 'var(--accent, #2563eb)',
  teal: '#0d9488',
  amber: '#d97706',
  sky: '#0284c7',
  rose: '#e11d48',
  violet: '#7c3aed',
  slate: '#64748b',
};

/* Text in an adaptive tone (overrides the utility fill with an inline style). */
type Options = { size?: number; weight?: number; anchor?: string; cap?: boolean; mono?: boolean; lh?: number; ref?: string; dy?: number; rx?: number; header?: number; titleSize?: number; glyph?: string; tone?: string; r?: number; iconSize?: number; role?: string; sub?: string; halo?: boolean; nameSize?: number; roleSize?: number; subSize?: number; roleTone?: string | null; showName?: boolean; dim?: boolean; valueTone?: string; h?: number; strong?: boolean; note?: string; mark?: string | null; idW?: number; chipW?: number; id?: string; w?: number; badge?: string; badgeW?: number; compact?: boolean };

function ct(x: number, y: number, s: string, tone: string, o: Options = {}) {
  return txt(x, y, s, { ...o, tone: 'ink' }).replace(
    'class="',
    `style="fill:${ACC[tone] || ACC.accent}" class="`,
  );
}

/* Top-left eyebrow label inside the canvas. */
const kicker = (s: string, tone = 'accent') =>
  ct(34, 46, s, tone, { size: 12, weight: 700, anchor: 'start', cap: true });

/* Footer takeaway line. */
const footer = (s: string) => txt(500, 604, s, { size: 13, tone: 'muted', weight: 600 });

/* Card frame with a small colour tick and title (no body). */
function frameCard(x: number, y: number, w: number, h: number, title: string, tone = 'accent', ref = '') {
  let s = `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="14" class="fill-[#0f172a]" fill-opacity="0.06"/>`;
  s += rect(x, y, w, h, { rx: 14, fill: 'panel', stroke: 'border', sw: 1.5 });
  s += rect(x, y + 13, 4, 20, { rx: 2, fill: tone, stroke: 'none' });
  if (title) s += ct(x + 16, y + 26, title, tone, { size: 12, weight: 700, anchor: 'start', cap: true });
  if (ref) s += txt(x + w - 12, y + 26, ref, { size: 12, tone: 'muted', weight: 600, anchor: 'end' });
  return s;
}

/* Card frame with body lines (left aligned, ink). */
function noteCard(x: number, y: number, w: number, h: number, title: string, tone: string, body: string[], o: Options = {}) {
  const { size = 13, lh = 19, ref = '', dy = 50 } = o;
  let s = frameCard(x, y, w, h, title, tone, ref);
  if (body && body.length) {
    s += lines(x + 16, y + dy, body, { size, tone: 'ink', anchor: 'start', lh, weight: 500 });
  }
  return s;
}

/* Panel with a solid header strip (white title, readable in both themes). */
function panel(x: number, y: number, w: number, h: number, title: string, tone = 'accent', o: Options = {}) {
  const { rx = 16, header = 34, titleSize = 12 } = o;
  const solid = SOLID[tone] || 'slate';
  let s = `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="${rx}" class="fill-[#0f172a]" fill-opacity="0.07"/>`;
  s += rect(x, y, w, h, { rx, fill: 'panel', stroke: 'border', sw: 1.5 });
  s += `<path d="M${x + rx} ${y} H${x + w - rx} A${rx} ${rx} 0 0 1 ${x + w} ${y + rx} V${y + header} H${x} V${y + rx} A${rx} ${rx} 0 0 1 ${x + rx} ${y} Z" class="${CHIP[solid]}"/>`;
  if (title) {
    s += txt(x + 14, y + header / 2 + titleSize * 0.36, title, {
      size: titleSize,
      tone: 'white',
      weight: 700,
      anchor: 'start',
      cap: true,
    });
  }
  return s;
}

/* Tinted takeaway strip along the bottom of a scene. */
function strip(x: number, y: number, w: number, h: number, title: string, tone: string, body: string[], o: Options = {}) {
  const { size = 12, lh = 18 } = o;
  let s = rect(x, y, w, h, { rx: 14, fill: tone, stroke: tone, sw: 1.3, fo: 0.08 });
  s += rect(x, y + 12, 4, h - 24, { rx: 2, fill: tone, stroke: 'none' });
  s += ct(x + 18, y + 25, title, tone, { size: 12, weight: 700, anchor: 'start', cap: true });
  if (body && body.length) {
    s += lines(x + 18, y + 48, body, { size, tone: 'ink', anchor: 'start', lh, weight: 500 });
  }
  return s;
}

/* Solid pill anchored at its left edge. */
const pillL = (x: number, y: number, label: string, tone = 'accent', size = 12, h = 26) =>
  pill(x, y, label, { tone: SOLID[tone] || 'slate', size, h, anchor: 'start' });

/* Device node: circular plate with a shared icon, name, role and sub-line. */
function device(x: number, y: number, name: string, o: Options = {}) {
  const {
    glyph = 'switch',
    tone = 'accent',
    r = 40,
    iconSize = 50,
    role = '',
    sub = '',
    halo = false,
    nameSize = 18,
    roleSize = 12,
    subSize = 12,
    roleTone = null,
    showName = true,
    dim = false,
  } = o;
  const c = ACC[tone] || ACC.accent;
  let s = '';
  if (halo) {
    s += circle(x, y, r + 8, {
      fill: 'none',
      stroke: tone === 'slate' ? 'muted' : tone,
      sw: 1.8,
      dash: '5 6',
      so: 0.85,
    });
  }
  s += `<circle cx="${x}" cy="${y + 4}" r="${r}" class="fill-[#0f172a]" fill-opacity="0.08"/>`;
  s += circle(x, y, r, { fill: 'panel', stroke: 'border', sw: 1.6 });
  s += circle(x, y, r - 4, { fill: tone === 'slate' ? 'slate' : tone, stroke: 'none', fo: 0.1 });
  s += `<g style="color:${c}">${icon(glyph, x, y, iconSize)}</g>`;
  let ty = y + r + 24;
  if (showName) {
    s += txt(x, ty, name, { size: nameSize, weight: 700, tone: 'ink' });
    ty += 20;
  }
  if (role) {
    s += ct(x, ty, role, roleTone || tone, { size: roleSize, weight: 700, cap: true });
    ty += 18;
  }
  if (sub) s += txt(x, ty, sub, { size: subSize, weight: 600, tone: 'muted' });
  return `<g${dim ? ' opacity="0.55"' : ''}>${s}</g>`;
}

/* Terminal frame (dark in both themes). */
function termFrame(x: number, y: number, w: number, h: number, title: string, rightNote = '') {
  let s = `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="16" class="fill-[#0f172a]" fill-opacity="0.14"/>`;
  s += rect(x, y, w, h, { rx: 16, fill: 'navy', stroke: 'none' });
  s += `<path d="M${x + 16} ${y} H${x + w - 16} A16 16 0 0 1 ${x + w} ${y + 16} V${y + 36} H${x} V${y + 16} A16 16 0 0 1 ${x + 16} ${y} Z" class="fill-[#1e293b]"/>`;
  s += `<circle cx="${x + 18}" cy="${y + 18}" r="4" class="fill-[#f87171]"/><circle cx="${x + 32}" cy="${y + 18}" r="4" class="fill-[#fbbf24]"/><circle cx="${x + 46}" cy="${y + 18}" r="4" class="fill-[#34d399]"/>`;
  s += txt(x + 62, y + 22, title, { size: 12, tone: 'chalk', weight: 600, anchor: 'start', mono: true });
  if (rightNote) s += txt(x + w - 16, y + 22, rightNote, { size: 11, tone: 'dim', weight: 600, anchor: 'end' });
  return s;
}

/* One `show vtp status` row inside a dark terminal, with optional highlight. */
function statusRow(x: number, y: number, w: number, label: string, value: string, o: Omit<Options, 'tone'> & { tone?: string | null } = {}) {
  const { tone = null, valueTone = 'chalk', h = 32, size = 14, strong = false } = o;
  let s = '';
  if (tone) {
    const bg = HL[tone] || HL.sky;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${bg}" fill-opacity="0.16"/>`;
    s += `<rect x="${x}" y="${y + 5}" width="4" height="${h - 10}" rx="2" fill="${bg}"/>`;
  }
  const by = y + h / 2 + size * 0.34;
  s += txt(x + 14, by, label, {
    size,
    tone: 'chalk',
    weight: tone || strong ? 700 : 500,
    anchor: 'start',
    mono: true,
  });
  if (value) {
    s += txt(x + w - 14, by, value, { size, tone: valueTone, weight: 700, anchor: 'end', mono: true });
  }
  return s;
}

/* Key/value row inside a light panel. */
function kvRow(x: number, y: number, w: number, label: string, value: string, o: Omit<Options, 'tone'> & { tone?: string | null } = {}) {
  const { tone = null, h = 26, size = 12, valueTone = 'ink' } = o;
  let s = '';
  if (tone) {
    const bg = HL[tone] || HL.sky;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${bg}" fill-opacity="0.12"/>`;
    s += `<rect x="${x}" y="${y + 4}" width="3.5" height="${h - 8}" rx="1.75" fill="${bg}"/>`;
  }
  const by = y + h / 2 + size * 0.34;
  s += txt(x + 12, by, label, { size, tone: 'muted', weight: 600, anchor: 'start', mono: true });
  if (value !== undefined && value !== '') {
    if (valueTone === 'ink') {
      s += txt(x + w - 12, by, value, { size, tone: 'ink', weight: 700, anchor: 'end', mono: true });
    } else {
      s += ct(x + w - 12, by, value, valueTone, { size, weight: 700, anchor: 'end', mono: true });
    }
  }
  return s;
}

/* VLAN table row. */
function vlanRow(x: number, y: number, w: number, id: string, name: string, tone: string, o: Options = {}) {
  const { h = 40, note = '', mark = null, idW = 82 } = o;
  let s = rect(x, y, w, h, { rx: 10, fill: 'bg', stroke: 'border', sw: 1.2 });
  s += rect(x, y + 5, 4, h - 10, { rx: 2, fill: tone === 'slate' ? 'slate' : tone, stroke: 'none' });
  s += txt(x + 14, y + h / 2 + 4.6, id, { size: 13, tone: 'ink', weight: 700, anchor: 'start', mono: true });
  s += txt(x + 14 + idW, y + h / 2 + 4.6, name, { size: 14, tone: 'ink', weight: 600, anchor: 'start' });
  if (mark === 'check') s += checkMark(x + w - 22, y + h / 2, 9);
  else if (mark === 'cross') s += cross(x + w - 22, y + h / 2, 9);
  else if (note) {
    s += txt(x + w - 12, y + h / 2 + 4, note, { size: 12, tone: 'muted', weight: 600, anchor: 'end' });
  }
  return s;
}

/* Memory module: IC chip silhouette plus two short caption lines. */
function memBlock(x: number, y: number, w: number, h: number, label: string, tone: string, body: string[], o: Options = {}) {
  const { chipW = 78, size = 12 } = o;
  const c = ACC[tone];
  const cy = y + h / 2;
  let s = '';
  for (let i = 0; i < 3; i++) {
    const py = y + 9 + i * ((h - 22) / 2);
    s += rect(x + 4, py, 5, 4, { rx: 1.5, fill: tone, stroke: 'none' });
    s += rect(x + 9 + chipW + 5, py, 5, 4, { rx: 1.5, fill: tone, stroke: 'none' });
  }
  s += rect(x + 9, y + 4, chipW, h - 8, { rx: 10, fill: tone, stroke: tone, sw: 1.8, fo: 0.13 });
  s += ct(x + 9 + chipW / 2, cy + 5, label, tone, { size: 15, weight: 700, mono: true });
  const tx = x + 9 + chipW + 22;
  const lh = 16;
  const start = cy - ((body.length - 1) * lh) / 2 + 4;
  body.forEach((ln, i) => {
    s += txt(tx, start + i * lh, ln, { size, tone: 'ink', weight: 600, anchor: 'start' });
  });
  return `<g style="--mem:${c}">${s}</g>`;
}

/* Small lock glyph (own drawing, uses currentColor). */
function lockGlyph(x: number, y: number, tone = 'teal', s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})" style="color:${ACC[tone]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="-8" y="-2" width="16" height="12" rx="2.5"/><path d="M-5 -2V-5a5 5 0 0 1 10 0v3"/><circle cx="0" cy="4" r="1.7" fill="currentColor" stroke="none"/></g>`;
}

/* Green tick used in rows and checklists (solid fill + white stroke in both themes). */
function checkMark(cx: number, cy: number, r = 9) {
  return `<g><circle cx="${cx}" cy="${cy}" r="${r}" class="${CHIP.green}"/><path d="M${cx - r * 0.45} ${cy + r * 0.02} L${cx - r * 0.1} ${cy + r * 0.36} L${cx + r * 0.48} ${cy - r * 0.32}" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}

/* VTP advertisement chip, authored at its resting point and moved via CSS transforms. */
function adChip(x: number, y: number, title: string, sub: string, tone: string, o: Options = {}) {
  const { id = '', w = 214, h = 44, badge = 'VTP', badgeW = 36, compact = false } = o;
  const tx = -w / 2 + badgeW + (compact ? 13 : 17);
  let g = `<rect x="${-w / 2 + 1}" y="${-h / 2 + 4}" width="${w}" height="${h}" rx="12" class="fill-[#0f172a]" fill-opacity="0.13"/>`;
  g += rect(-w / 2, -h / 2, w, h, { rx: 12, fill: 'panel', stroke: tone, sw: 2 });
  g += `<rect x="${-w / 2 + 7}" y="${-h / 2 + 8}" width="${badgeW}" height="${h - 16}" rx="6" class="${CHIP[SOLID[tone]!]}"/>`;
  g += txt(-w / 2 + 7 + badgeW / 2, 3.5, badge, { size: 10, tone: 'white', weight: 700 });
  g += txt(tx, -2, title, { size: compact ? 10 : 11, tone: 'ink', weight: 700, anchor: 'start' });
  g += txt(tx, 13, sub, { size: 11, tone: 'muted', weight: 600, anchor: 'start' });
  return `<g data-pkt="${id}" transform="translate(${x} ${y})">${g}</g>`;
}

/* Moving dashed flow overlay. */
const flowLine = (d: string, tone: string, id: string, dash = '2 16', w = 4) =>
  wire(d, { tone, w, dash, data: `data-flow="${id}"` }).replace(
    'stroke-linecap="round"',
    'stroke-linecap="round" stroke-dashoffset="0"',
  );

/* Move a chip along a hidden path during [t0, t1]. */
function travel(a: MotionApi, pathSel: string, chipSel: string, p: number, t0: number, t1: number) {
  const t = a.paced(pathSel, p, { start: t0 });
  a.along(pathSel, chipSel, t, { opacity: p < t0 ? 0 : 1 });
}

function fitTravel(a: MotionApi, specs: [string, number, number][]) {
  let need = a.baseDuration();
  for (const [pathSel, t0, t1] of specs) {
    const travelMs = a.travelTime(pathSel);
    if (travelMs > 0) need = Math.max(need, travelMs / Math.max(0.0001, t1 - t0));
  }
  a.setBaseDuration(need);
}

/* ------------------------------------------------------------------ */
/*  Step 1 — versions vs modes                                         */
/* ------------------------------------------------------------------ */

function s1(): Scene {
  const tx = 34;
  const ty = 76;
  const tw = 600;
  const th = 322;
  const rows = [
    { label: 'VTP Version capable', value: '1 to 3', hl: 'sky', valueTone: 'mint' },
    { label: 'VTP Version running', value: '1', hl: 'sky', valueTone: 'mint' },
    { label: 'VTP Domain Name', value: '' },
    { label: 'VTP Operating Mode', value: 'Transparent', hl: 'amber', valueTone: 'gold' },
    { label: 'VTP Pruning Mode', value: 'Disabled' },
    { label: 'Configuration Revision', value: '0' },
    { label: 'Number of existing VLANs', value: '12' },
  ];
  let term = termFrame(tx, ty, tw, th, 'S1# show vtp status', 'default output · p.16');
  rows.forEach((r, i) => {
    term += statusRow(tx + 12, ty + 42 + i * 38, tw - 24, r.label, r.value, {
      tone: r.hl,
      valueTone: r.valueTone || 'chalk',
      h: 34,
    });
  });

  /* Version card */
  let ver = frameCard(656, 76, 310, 160, 'VTP VERSION', 'sky', 'p.16');
  ver += txt(674, 124, 'Protocol version', { size: 13, tone: 'muted', weight: 600, anchor: 'start' });
  const vChips = [
    { cx: 750, n: '1', on: true, lab: 'running' },
    { cx: 811, n: '2', on: false, lab: 'capable' },
    { cx: 872, n: '3', on: false, lab: 'capable' },
  ];
  vChips.forEach((c) => {
    if (c.on) {
      ver += `<rect x="${c.cx - 22}" y="138" width="44" height="38" rx="10" class="${CHIP.sky}"/>`;
      ver += txt(c.cx, 163, c.n, { size: 18, tone: 'white', weight: 700 });
    } else {
      ver += rect(c.cx - 22, 138, 44, 38, { rx: 10, fill: 'panel', stroke: 'sky', sw: 1.6, dash: '4 4' });
      ver += ct(c.cx, 163, c.n, 'sky', { size: 18, weight: 700 });
    }
    ver += ct(c.cx, 196, c.lab, c.on ? 'sky' : 'slate', {
      size: 11,
      weight: 700,
      cap: true,
    });
  });
  ver += txt(811, 220, 'capable 1 to 3 · running 1', {
    size: 12,
    tone: 'muted',
    weight: 600,
    mono: true,
  });

  /* Mode card */
  let mode = frameCard(656, 250, 310, 190, 'VTP MODE', 'amber', 'p.12–14');
  mode += txt(674, 298, 'Operating role — one of three', { size: 13, tone: 'muted', weight: 600, anchor: 'start' });
  const mRows: [string, string, string][] = [
    ['Server', 'accent', 'manages domain VLANs'],
    ['Client', 'teal', 'applies; cannot edit'],
    ['Transparent', 'amber', 'forwards; local only'],
  ];
  mRows.forEach(([lab, tone, desc], i) => {
    const cy = 324 + i * 30;
    mode += pillL(674, cy, lab, tone, 12, 26);
    mode += txt(790, cy + 4, desc, { size: 12, tone: 'ink', weight: 500, anchor: 'start' });
  });
  mode += txt(674, 418, 'vtp mode ? also lists: off (p.18)', {
    size: 11,
    tone: 'muted',
    weight: 600,
    anchor: 'start',
    mono: true,
  });

  /* Default vs configured comparison */
  let cmp = rect(34, 452, 932, 130, { rx: 14, fill: 'panel', stroke: 'border', sw: 1.5 });
  cmp += ct(52, 476, 'MODE CHANGES · VERSION STAYS', 'accent', { size: 12, weight: 700, anchor: 'start', cap: true });
  cmp += txt(966 - 14, 476, 'show vtp status', { size: 11, tone: 'muted', weight: 600, anchor: 'end', mono: true });
  cmp += wire('M 344 488 L 344 566', { tone: 'border', w: 1.4 });
  cmp += wire('M 648 488 L 648 566', { tone: 'border', w: 1.4 });
  const miniCol = (x: number, w: number, label: string, modeVal: string, modeTone: string, vlans: string) => {
    let s = txt(x, 498, label, { size: 11, tone: 'muted', weight: 700, anchor: 'start', cap: true });
    s += txt(x, 522, 'Operating Mode', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
    s += ct(x + w, 522, modeVal, modeTone, { size: 13, weight: 700, anchor: 'end', mono: true });
    s += txt(x, 544, 'Version running', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
    s += txt(x + w, 544, '1', { size: 13, tone: 'ink', weight: 700, anchor: 'end', mono: true });
    s += txt(x, 566, 'Existing VLANs', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
    s += txt(x + w, 566, vlans, { size: 12, tone: 'ink', weight: 700, anchor: 'end', mono: true });
    return s;
  };
  cmp += miniCol(54, 270, 'DEFAULT OUTPUT · p.16', 'Transparent', 'amber', '12 · revision 0');
  cmp += miniCol(672, 274, 'AFTER COMMAND · p.18', 'Server', 'accent', '5 · revision 0');
  cmp += rect(384, 500, 224, 38, { rx: 10, fill: 'navy', stroke: 'none' });
  cmp += txt(496, 524, 'vtp mode server', { size: 13, tone: 'chalk', weight: 600, mono: true });
  cmp += txt(496, 558, 'S1(config)#', { size: 11, tone: 'muted', weight: 600, mono: true });
  cmp += txt(364, 526, '→', { size: 16, tone: 'muted', weight: 700 });
  cmp += txt(628, 526, '→', { size: 16, tone: 'muted', weight: 700 });

  const svg = `
    ${kicker('SHOW VTP STATUS · TWO SEPARATE FIELDS')}
    <g data-at="0.01" data-to="0.12" data-rise>${term}</g>
    <g data-at="0.08" data-to="0.26" data-rise>${ver}</g>
    <g data-at="0.24" data-to="0.42" data-rise>${mode}</g>
    <g data-at="0.5" data-to="0.72" data-rise>${cmp}</g>
    ${footer('Version = which VTP protocol runs (capable 1 to 3, running 1). Mode = the switch’s role: server, client or transparent.')}
  `;
  return {
    title: 'VTP version and VTP mode are separate fields',
    svg,
    desc: 'A show vtp status terminal lists VTP Version capable 1 to 3 and VTP Version running 1 (highlighted as the version fields) and VTP Operating Mode Transparent (highlighted as the mode field), plus revision 0 and 12 existing VLANs. A VTP version card shows version 1 running with 2 and 3 capable. A VTP mode card lists Server, Client and Transparent, and notes that vtp mode ? also lists off. A comparison strip shows that the default output (mode Transparent, version running 1, 12 VLANs, revision 0) becomes mode Server with 5 VLANs and revision 0 after vtp mode server, while version running stays 1.',
  };
}

/* ------------------------------------------------------------------ */
/*  Step 2 — VTP vs VLAN tagging                                       */
/* ------------------------------------------------------------------ */

function s2(): Scene {
  const adLane = 'M 176 168 L 824 168';
  const frLane = 'M 176 366 L 824 366';
  const svg = `
    ${kicker('VTP vs TAGGING · CONFIGURATION vs FRAME LABEL')}
    ${wire('M 146 280 L 854 280', { tone: 'ink', w: 2.6 })}
    ${wire(adLane, { tone: 'accent', w: 2, dash: '3 9', op: 0.45, arrow: true })}
    ${flowLine(adLane, 'accent', 's2-fa', '2 16', 4)}
    ${wire(frLane, { tone: 'sky', w: 2, dash: '3 9', op: 0.45, arrow: true })}
    ${flowLine(frLane, 'sky', 's2-ff', '2 16', 4)}
    <path id="s2-p-ad" d="M 283 168 L 688 168" fill="none" stroke="none"/>
    <path id="s2-p-fr" d="M 283 366 L 676 366" fill="none" stroke="none"/>
    ${pill(500, 280, 'TRUNK LINK', { tone: 'slate', size: 12, h: 26 })}
    <g data-at="0.02" data-to="0.2" data-rise>
      ${ct(500, 114, 'VTP ADVERTISEMENT · SWITCH TO SWITCH', 'accent', { size: 12, weight: 700, cap: true })}
      ${txt(500, 135, 'synchronises the VLAN database across the domain', { size: 13, tone: 'muted', weight: 600 })}
      ${ct(500, 314, 'TRUNKED USER FRAME', 'sky', { size: 12, weight: 700, cap: true })}
      ${txt(500, 335, 'each frame carries a tag identifying which VLAN it belongs to', { size: 13, tone: 'muted', weight: 600 })}
    </g>
    ${adChip(688, 168, 'VTP ADVERTISEMENT', 'VLAN database · CCNA', 'accent', { id: 's2-ad', w: 214, h: 44 })}
    ${adChip(676, 366, 'TRUNKED FRAME', 'tag: VLAN 10 · SALES', 'sky', { id: 's2-fr', w: 214, h: 44, badge: 'TAG' })}
    <g data-at="0.02" data-to="0.14" data-rise>
      ${device(104, 280, 'S1', { tone: 'accent', role: 'VTP SERVER', sub: 'domain CCNA' })}
      ${device(896, 280, 'S2', { tone: 'teal', role: 'VTP CLIENT', sub: 'domain CCNA' })}
    </g>
    <g data-at="0.34" data-to="0.54" data-rise>
      ${noteCard(
        34,
        460,
        452,
        126,
        'VTP · CONFIGURES THE VLAN DATABASE',
        'accent',
        [
          'Cisco proprietary. A server synchronises VLAN',
          'additions, deletions and renames over trunk links to',
          'VTP-enabled switches in the domain.',
        ],
        { ref: 'p.11–12', size: 13, lh: 19 },
      )}
    </g>
    <g data-at="0.46" data-to="0.66" data-rise>
      ${noteCard(
        514,
        460,
        452,
        126,
        'VLAN TAG · LABELS EACH FRAME',
        'sky',
        [
          "Trunks carry frames from all or a subset of a",
          "switch’s VLANs. Each frame carries a tag identifying",
          'which VLAN it belongs to — VTP does not tag frames.',
        ],
        { ref: 'p.7', size: 13, lh: 19 },
      )}
    </g>
    ${footer('VTP synchronises which VLANs exist. A VLAN tag tells a trunk which VLAN each frame belongs to.')}
  `;
  return {
    title: 'VTP advertisements versus VLAN-tagged frames',
    svg,
    desc: 'Two switches, S1 (VTP server) and S2 (VTP client) in domain CCNA, are joined by a trunk link. Above the trunk, a VTP advertisement chip labelled VLAN database CCNA travels from S1 to S2: VTP is Cisco proprietary and synchronises VLAN additions, deletions and renames across the domain. Below the trunk, a tagged frame chip labelled tag VLAN 10 SALES travels from S1 to S2: each frame on a trunk carries a tag that identifies which VLAN it belongs to.',
    legend: [
      { tone: 'accent', label: 'VTP advertisement' },
      { tone: 'sky', label: 'Tagged frame' },
    ],
    motion(a) {
      fitTravel(a, [
        ['#s2-p-ad', 0.06, 0.48],
        ['#s2-p-fr', 0.3, 0.74],
      ]);
      return (p) => {
        a.flow('[data-flow="s2-fa"]', p, 260);
        a.flow('[data-flow="s2-ff"]', p, 260);
        travel(a, '#s2-p-ad', '[data-pkt="s2-ad"]', p, 0.06, 0.48);
        travel(a, '#s2-p-fr', '[data-pkt="s2-fr"]', p, 0.3, 0.74);
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Step 3 — server mode                                               */
/* ------------------------------------------------------------------ */

function s3(): Scene {
  const dbX = 380;
  const rowX = 396;
  const rowW = 284;
  const rows = [
    { id: '1', name: 'default', tone: 'slate', note: 'fixed' },
    { id: '10', name: 'SALES', tone: 'accent', note: 'added', t: 0.08 },
    { id: '20', name: 'MARKETING', tone: 'accent', note: 'added', t: 0.16 },
    { id: '30', name: 'ACCOUNTING', tone: 'accent', note: 'added', t: 0.24 },
    { id: '1002–1005', name: 'defaults', tone: 'slate', note: 'fixed' },
  ];
  let db = panel(dbX, 76, 316, 420, 'S1 · VLAN DATABASE · DOMAIN-WIDE', 'accent');
  db += ct(rowX, 134, 'CREATE · RENAME · DELETE', 'accent', { size: 12, weight: 700, anchor: 'start', cap: true });
  rows.forEach((r, i) => {
    const row = vlanRow(rowX, 148 + i * 56, rowW, r.id, r.name, r.tone, { h: 48, note: r.note, idW: 82 });
    db += r.t ? at(row, r.t, { to: r.t + 0.1, rise: true }) : row;
  });
  db += txt(rowX, 448, 'VLAN 10, 20, 30 are created on the server (p.21).', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
  db += txt(rowX, 468, 'Default VLANs cannot be deleted (p.36).', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });

  const svg = `
    ${kicker('MODE 1 · SERVER — MANAGES AND ADVERTISES THE DOMAIN')}
    ${flowLine('M 248 156 L 372 156', 'accent', 's3-flow', '2 13', 3.8)}
    ${wire('M 248 156 L 372 156', { tone: 'accent', w: 2, dash: '2 8', op: 0.35, arrow: true })}
    <g data-at="0.01" data-to="0.12" data-rise>
      ${device(197, 156, 'S1', { tone: 'accent', role: 'VTP SERVER', sub: 'domain CCNA', r: 42, iconSize: 54, halo: true })}
    </g>
    <g data-at="0.28" data-to="0.44" data-rise>
      ${rect(34, 282, 326, 100, { rx: 14, fill: 'panel', stroke: 'border', sw: 1.5 })}
      ${memBlock(46, 300, 302, 64, 'NVRAM', 'accent', ['Domain VLANs in NVRAM', 'Preserved on restart'])}
    </g>
    <g data-at="0.36" data-to="0.52" data-rise>
      ${noteCard(
        34,
        394,
        326,
        104,
        'ALSO TRUE OF SERVERS',
        'accent',
        [
          '• Multiple VTP servers allowed (p.14)',
          '• Participates fully in advertisements',
          '• Updates other switches: Yes (p.14)',
        ],
        { ref: 'p.14', size: 12, lh: 18, dy: 48 },
      )}
    </g>
    <g data-at="0.04" data-to="0.16" data-rise>${db}</g>
    <g data-at="0.34" data-to="0.52" data-rise>
      ${noteCard(
        712,
        76,
        254,
        136,
        'ADVERTISES DOMAIN',
        'accent',
        ['VTP servers advertise the', "domain’s VLAN information to", 'other VTP-enabled switches in', 'the same VTP domain.'],
        { ref: 'p.13', size: 12, lh: 18 },
      )}
    </g>
    <g data-at="0.44" data-to="0.62" data-rise>
      ${noteCard(
        712,
        224,
        254,
        148,
        'DELETES PROPAGATE',
        'rose',
        ['Deleting a VLAN on a VTP', 'server removes it from all', 'switches in the VTP domain.'],
        { ref: 'p.36', size: 12, lh: 18 },
      )}
      ${tag(728, 344, 'no vlan 99 → removed domain-wide', { tone: 'rose', size: 11, h: 24, anchor: 'start' })}
    </g>
    <g data-at="0.54" data-to="0.72" data-rise>
      ${noteCard(
        712,
        384,
        254,
        112,
        'MULTIPLE SERVERS OK',
        'accent',
        ['More than one VTP server can', 'be configured in the domain.'],
        { ref: 'p.14', size: 12, lh: 18 },
      )}
    </g>
    <g data-at="0.58" data-to="0.76" data-rise>
      ${strip(
        34,
        512,
        932,
        76,
        'DEFAULT VLANs ARE PROTECTED',
        'amber',
        [
          'You cannot delete the default VLANs (VLAN 1, 1002–1005). Ports assigned to a deleted VLAN become inactive',
          'until assigned to a new VLAN. Deleting a VLAN on a server removes it from all switches in the VTP domain.',
        ],
        { size: 13, lh: 19 },
      )}
    </g>
    ${footer('A server can create, rename or delete VLANs, advertises them to the domain and keeps the database in NVRAM.')}
  `;
  return {
    title: 'VTP server mode: manages the domain VLAN database',
    svg,
    desc: 'S1 is a VTP server in domain CCNA. Its domain-wide VLAN database contains default VLAN 1, added VLANs 10 SALES, 20 MARKETING and 30 ACCOUNTING, and defaults 1002 to 1005. A server may create, rename and delete VLANs for the domain, stores the domain VLAN information in NVRAM so it is preserved on restart, advertises the domain VLAN information to other VTP-enabled switches, participates fully, updates other switches, and multiple VTP servers can be configured. Deleting a VLAN on the server removes it from all switches in the domain, but default VLANs 1 and 1002 to 1005 cannot be deleted; ports assigned to a deleted VLAN become inactive until assigned to a new VLAN.',
    legend: [
      { tone: 'accent', label: 'Server · domain-wide' },
      { tone: 'slate', label: 'Fixed default VLANs' },
    ],
    motion(a) {
      return (p) => {
        a.flow('[data-flow="s3-flow"]', p, 124);
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Step 4 — client mode                                               */
/* ------------------------------------------------------------------ */

function s4(): Scene {
  const rowX = 396;
  const rowW = 284;
  const rows = [
    { id: '1', name: 'default', tone: 'slate', note: 'fixed' },
    { id: '10', name: 'SALES', tone: 'teal', mark: 'check', t: 0.34 },
    { id: '20', name: 'MARKETING', tone: 'teal', mark: 'check', t: 0.42 },
    { id: '30', name: 'ACCOUNTING', tone: 'teal', mark: 'check', t: 0.5 },
    { id: '1002–1005', name: 'defaults', tone: 'slate', note: 'fixed' },
  ];
  let db = panel(380, 76, 316, 426, 'S2 · CLIENT VLAN DATABASE', 'teal');
  db += `<g data-at="0.52" data-to="0.68" data-rise>${lockGlyph(399, 130, 'teal', 0.9)}${ct(416, 134, 'READ-ONLY · CANNOT EDIT', 'teal', { size: 12, weight: 700, anchor: 'start', cap: true })}</g>`;
  db += txt(396, 154, 'cannot create, change or delete VLANs (p.13)', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
  rows.forEach((r, i) => {
    const row = vlanRow(rowX, 166 + i * 45, rowW, r.id, r.name, r.tone, { h: 40, note: r.note || '', mark: r.mark || null, idW: 82 });
    db += r.t ? at(row, r.t, { to: r.t + 0.08, rise: true }) : row;
  });
  db += `<g data-at="0.56" data-to="0.74" data-rise>${memBlock(396, 398, 284, 60, 'RAM', 'rose', ['RAM only — a reset', 'deletes VLAN info'])}</g>`;
  db += txt(396, 482, 'Reset deletes VLAN info (p.13).', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });

  const cmds = [
    ['S2(config)#', 'vtp mode client'],
    ['S2(config)#', 'vtp domain CCNA'],
    ['S2(config)#', 'vtp password cisco12345'],
  ];
  let term = termFrame(34, 276, 326, 134, 'S2(config)#', 'p.20');
  cmds.forEach(([prompt, cmd], i) => {
    const y = 322 + i * 28;
    term += txt(48, y, prompt, { size: 11, tone: 'dim', weight: 600, anchor: 'start', mono: true });
    term += txt(136, y, cmd, { size: 12, tone: 'chalk', weight: 600, anchor: 'start', mono: true });
  });

  let stat = panel(712, 76, 254, 300, 'S2# show vtp status', 'teal');
  const sRows: [string, string, string | null][] = [
    ['VTP Version capable', '1 to 3', 'sky'],
    ['VTP Version running', '1', 'sky'],
    ['VTP Domain Name', 'CCNA', null],
    ['VTP Operating Mode', 'Client', 'teal'],
    ['Number of existing VLANs', '8', null],
    ['Configuration Revision', '6', null],
  ];
  sRows.forEach(([k, v, hl], i) => {
    stat += kvRow(722, 122 + i * 31, 234, k, v, { tone: hl, h: 26, size: 12 });
  });
  stat += txt(836, 334, 'Lecture client example (p.22)', { size: 12, tone: 'muted', weight: 600 });
  stat += tag(836, 358, '8 existing VLANs · revision 6', { tone: 'teal', size: 11, h: 24 });

  const svg = `
    ${kicker('MODE 2 · CLIENT — RECEIVES AND APPLIES, READ-ONLY')}
    ${wire('M 228 150 L 376 150', { tone: 'teal', w: 2, dash: '3 8', op: 0.45, arrow: true })}
    ${flowLine('M 228 150 L 376 150', 'teal', 's4-flow', '2 14', 3.8)}
    <path id="s4-p-ad" d="M 234 150 L 302 150" fill="none" stroke="none"/>
    ${adChip(302, 150, 'ADVERTISEMENT', 'VLAN 10, 20, 30', 'teal', { id: 's4-ad', w: 148, h: 42, badgeW: 26, compact: true })}
    <g data-at="0.01" data-to="0.12" data-rise>
      ${device(177, 150, 'S2', { tone: 'teal', role: 'VTP CLIENT', sub: 'domain CCNA', r: 42, iconSize: 54, halo: true })}
    </g>
    <g data-at="0.04" data-to="0.16" data-rise>${term}</g>
    <g data-at="0.2" data-to="0.36" data-rise>
      ${noteCard(
        34,
        424,
        326,
        78,
        'BEFORE A CLIENT ACCEPTS',
        'teal',
        ["Set vtp mode client + the server’s", 'domain name and password (p.19–20).'],
        { ref: 'p.19–20', size: 12, lh: 18, dy: 46 },
      )}
    </g>
    <g data-at="0.04" data-to="0.16" data-rise>${db}</g>
    <g data-at="0.12" data-to="0.28" data-rise>${stat}</g>
    <g data-at="0.6" data-to="0.76" data-rise>
      ${noteCard(
        712,
        388,
        254,
        114,
        'PARTICIPATES FULLY',
        'teal',
        ['• Participates fully in ads.', '• Updates others: Yes (p.14).', '• Restart: config lost (RAM).'],
        { ref: 'p.14', size: 12, lh: 18 },
      )}
    </g>
    <g data-at="0.62" data-to="0.8" data-rise>
      ${strip(
        34,
        514,
        932,
        76,
        'RAM ONLY · LOST ON RESET',
        'rose',
        [
          'A VTP client only stores the VLAN information for the entire domain while the switch is on (p.13).',
          'A switch reset deletes the VLAN information — the client receives it again through VTP advertisements.',
        ],
        { size: 13, lh: 19 },
      )}
    </g>
    ${footer('Clients function like servers for advertisements, but cannot create, change or delete VLANs.')}
  `;
  return {
    title: 'VTP client mode: applies advertisements, stores VLANs in RAM only',
    svg,
    desc: 'S2 is a VTP client in domain CCNA, configured with vtp mode client, vtp domain CCNA and vtp password cisco12345. A VTP advertisement for VLAN 10, 20 and 30 travels from the server side into S2, and S2’s read-only VLAN database shows VLAN 10 SALES, 20 MARKETING and 30 ACCOUNTING with check marks, alongside fixed default VLANs. The client’s show vtp status output shows version capable 1 to 3, version running 1, domain CCNA, operating mode Client, 8 existing VLANs and revision 6. A client cannot create, change or delete VLANs, stores VLAN information in RAM only so a switch reset deletes it, but participates fully in advertisements and updates other VTP-enabled switches.',
    legend: [
      { tone: 'teal', label: 'Client · receives and applies' },
      { tone: 'rose', label: 'RAM only · lost on reset' },
    ],
    motion(a) {
      fitTravel(a, [['#s4-p-ad', 0.05, 0.3]]);
      return (p) => {
        a.flow('[data-flow="s4-flow"]', p, 110);
        travel(a, '#s4-p-ad', '[data-pkt="s4-ad"]', p, 0.05, 0.3);
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Step 5 — transparent mode                                          */
/* ------------------------------------------------------------------ */

const ARC = 'M 232 178 Q 500 48 768 178';
/* Exact sub-arc of ARC from t=0.08 to t=0.78; ends at the chip resting point. */
const ARC_MOVE = 'M 274.88 158.86 Q 462.5 82.42 650.12 133.38';
const ARC_REST = [650.12, 133.38] as const;

function s5(): Scene {
  let db1 = panel(34, 310, 288, 172, 'S1 · SERVER · CCNA', 'accent');
  ['10', '20', '30'].forEach((id, i) => {
    db1 += vlanRow(48, 354 + i * 36, 260, id, ['SALES', 'MARKETING', 'ACCOUNTING'][i]!, 'accent', { h: 32, idW: 60 });
  });

  let db2 = panel(356, 310, 288, 172, 'S3 · TRANSPARENT · LOCAL', 'amber');
  db2 += vlanRow(370, 350, 260, '1', 'default', 'slate', { h: 34, idW: 60, note: 'fixed' });
  db2 += at(vlanRow(370, 390, 260, '2000', 'VLAN2000', 'violet', { h: 34, idW: 60, note: 'local only' }), 0.26, { to: 0.4, rise: true });
  db2 += txt(372, 448, 'No domain VLANs learned from ads.', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
  db2 += txt(372, 468, 'VLAN 2000 = extended VLAN.', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });

  let db3 = panel(678, 310, 288, 172, 'S2 · CLIENT · CCNA', 'teal');
  ['10', '20', '30'].forEach((id, i) => {
    const row = vlanRow(692, 354 + i * 36, 260, id, ['SALES', 'MARKETING', 'ACCOUNTING'][i]!, 'teal', { h: 32, idW: 60, mark: 'check' });
    db3 += at(row, 0.66 + i * 0.08, { to: 0.74 + i * 0.08, rise: true });
  });

  const svg = `
    ${kicker('MODE 3 · TRANSPARENT — FORWARDS ADS, KEEPS LOCAL VLANs LOCAL')}
    ${wire('M 214 200 L 786 200', { tone: 'ink', w: 2.6 })}
    ${wire(ARC, { tone: 'amber', w: 2.2, dash: '5 8', op: 0.65, arrow: true })}
    ${flowLine(ARC, 'amber', 's5-flow', '2 16', 4)}
    <path id="s5-arc" d="${ARC_MOVE}" fill="none" stroke="none"/>
    <g data-at="0.02" data-to="0.14" data-rise>
      ${device(178, 200, 'S1', { tone: 'accent', role: 'SERVER', r: 36, iconSize: 48 })}
      ${device(822, 200, 'S2', { tone: 'teal', role: 'CLIENT', r: 36, iconSize: 48 })}
    </g>
    <g data-at="0.02" data-to="0.14" data-rise>
      ${device(500, 200, 'S3', { tone: 'amber', role: 'VTP TRANSPARENT', r: 40, iconSize: 54, halo: true })}
    </g>
    <g data-at="0.16" data-to="0.32" data-rise>
      ${tag(500, 74, 'S3 FORWARDS · DOES NOT APPLY', { tone: 'amber', size: 12, h: 26 })}
    </g>
    ${adChip(ARC_REST[0], ARC_REST[1], 'VTP ADVERTISEMENT', 'VLAN 10 · 20 · 30 · CCNA', 'accent', { id: 's5-ad', w: 224, h: 42 })}
    <g data-at="0.04" data-to="0.16" data-rise>${db1}</g>
    <g data-at="0.16" data-to="0.3" data-rise>${db2}</g>
    <g data-at="0.04" data-to="0.16" data-rise>${db3}</g>
    <g data-at="0.52" data-to="0.72" data-rise>
      ${strip(
        34,
        494,
        932,
        92,
        'EXTENDED VLANs · 1006–4094 · THE RULE',
        'violet',
        [
          'VTP versions 1 or 2: creating an extended VLAN requires a VTP transparent switch (p.13).',
          'On a 2960, configure extended VLANs in VTP transparent mode — example: vlan 2000 (p.28).',
          'VTP does not learn extended VLANs (p.24, 50). Normal 1–1005 → vlan.dat; extended 1006–4094 → not in vlan.dat (p.24).',
        ],
        { size: 12, lh: 17.5 },
      )}
    </g>
    ${footer('S3 forwards S1’s advertisements to S2 without applying them; its own VLANs are never shared.')}
  `;
  return {
    title: 'VTP transparent mode: forwards advertisements but keeps local VLANs local',
    svg,
    desc: 'S1 (server) and S2 (client) are joined through S3, a VTP transparent switch. A VTP advertisement for VLAN 10, 20 and 30 bypasses S3 along an amber arc: S3 forwards it without applying it. S1’s database holds VLANs 10, 20 and 30; S2’s client database receives them; S3’s local database holds only default VLAN 1 and extended VLAN 2000, marked local only. A rule strip states: with VTP versions 1 or 2, creating an extended VLAN requires a VTP transparent switch; on a 2960, extended VLANs (1006–4094) are configured in transparent mode, for example vlan 2000; VTP does not learn extended VLANs, normal range 1–1005 is stored in vlan.dat and extended range 1006–4094 is not.',
    legend: [
      { tone: 'amber', label: 'Transparent · forwards only' },
      { tone: 'violet', label: 'Local extended VLAN' },
    ],
    motion(a) {
      fitTravel(a, [['#s5-arc', 0.06, 0.6]]);
      return (p) => {
        a.flow('[data-flow="s5-flow"]', p, 300);
        travel(a, '#s5-arc', '[data-pkt="s5-ad"]', p, 0.06, 0.6);
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Step 6 — domain/password gate and advertisement types              */
/* ------------------------------------------------------------------ */

function s6(): Scene {
  const l1 = 'M 156 120 L 508 120';
  const l2 = 'M 508 176 L 156 176';
  const l3 = 'M 156 232 L 508 232';

  let gate = frameCard(34, 318, 292, 172, 'S2 ACCEPTS ONLY IF', 'teal', 'p.12–20');
  const gateRows = [
    'same domain as the server (p.19)',
    'same password as server (p.20)',
    'trunk not misconfigured (p.12)',
  ];
  gateRows.forEach((t, i) => {
    const cy = 382 + i * 38;
    gate += `<g data-at="${0.06 + i * 0.05}" data-to="${0.18 + i * 0.05}" data-rise>${checkMark(58, cy, 9)}${txt(76, cy + 4, t, { size: 12, tone: 'ink', weight: 600, anchor: 'start' })}</g>`;
  });

  let synced = panel(338, 318, 300, 172, 'S2 · AFTER SYNC', 'teal');
  ['10', '20', '30'].forEach((id, i) => {
    const row = vlanRow(354, 356 + i * 34, 268, id, ['SALES', 'MARKETING', 'ACCOUNTING'][i]!, 'teal', { h: 30, idW: 56, mark: 'check' });
    synced += at(row, 0.74 + i * 0.06, { to: 0.8 + i * 0.06, rise: true });
  });
  synced += txt(354, 474, '8 existing VLANs · revision 6', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
  synced += txt(630, 474, 'p.22', { size: 12, tone: 'muted', weight: 600, anchor: 'end' });

  let types = frameCard(654, 76, 312, 208, 'THREE ADVERTISEMENT TYPES', 'accent', 'p.15');
  const typeRows: [string, string, string[], number][] = [
    ['SUMMARY', 'accent', ['domain name + configuration', 'revision number'], 136],
    ['REQUEST', 'amber', ['sent when the summary has a', 'higher revision than current'], 188],
    ['SUBSET', 'teal', ['VLAN information including', 'any changes'], 240],
  ];
  typeRows.forEach(([lab, tone, body, cy]) => {
    types += pillL(672, cy, lab, tone, 11, 24);
    types += lines(750, cy - 4, body, { size: 12, tone: 'ink', anchor: 'start', lh: 16, weight: 500 });
  });

  let bounds = frameCard(654, 298, 312, 192, 'BOUNDARIES & BLOCKERS', 'rose', 'p.12');
  bounds += lines(670, 348, ['• Different domains do not exchange'], { size: 12, tone: 'ink', anchor: 'start', weight: 500 });
  bounds += lines(682, 366, ['VTP messages.'], { size: 12, tone: 'muted', anchor: 'start', weight: 500 });
  bounds += lines(670, 388, ['• A router or Layer 3 switch defines'], { size: 12, tone: 'ink', anchor: 'start', weight: 500 });
  bounds += lines(682, 406, ['each domain boundary.'], { size: 12, tone: 'muted', anchor: 'start', weight: 500 });
  bounds += lines(670, 428, ['• Inactive or misconfigured trunk:'], { size: 12, tone: 'ink', anchor: 'start', weight: 500 });
  bounds += lines(682, 446, ['no advertisements exchanged.'], { size: 12, tone: 'muted', anchor: 'start', weight: 500 });
  bounds += tag(726, 468, 'CCNA', { tone: 'accent', size: 11, h: 24 });
  bounds += `<g style="color:${ACC.slate}">${icon('router', 800, 468, 30)}</g>`;
  bounds += tag(880, 468, 'OTHER', { tone: 'rose', size: 11, h: 24 });

  const svg = `
    ${kicker('VTP DOMAIN · WHO ACCEPTS AN ADVERTISEMENT?')}
    ${wire(l1, { tone: 'accent', w: 2, dash: '3 8', op: 0.45, arrow: true })}
    ${flowLine(l1, 'accent', 's6-f1', '2 15', 3.8)}
    ${wire(l2, { tone: 'amber', w: 2, dash: '3 8', op: 0.45, arrow: true })}
    ${flowLine(l2, 'amber', 's6-f2', '2 15', 3.8)}
    ${wire(l3, { tone: 'teal', w: 2, dash: '3 8', op: 0.45, arrow: true })}
    ${flowLine(l3, 'teal', 's6-f3', '2 15', 3.8)}
    <path id="s6-p1" d="M 274 120 L 390 120" fill="none" stroke="none"/>
    <path id="s6-p2" d="M 390 176 L 274 176" fill="none" stroke="none"/>
    <path id="s6-p3" d="M 274 232 L 390 232" fill="none" stroke="none"/>
    ${adChip(390, 120, 'SUMMARY ADVERTISEMENT', 'domain CCNA · revision 6', 'accent', { id: 's6-sum', w: 236, h: 44 })}
    ${adChip(274, 176, 'ADVERTISEMENT REQUEST', 'summary revision is higher', 'amber', { id: 's6-req', w: 236, h: 44 })}
    ${adChip(390, 232, 'SUBSET ADVERTISEMENT', 'VLAN 10, 20, 30 + changes', 'teal', { id: 's6-sub', w: 236, h: 44 })}
    <g data-at="0.01" data-to="0.12" data-rise>
      ${device(104, 176, 'S1', { tone: 'accent', role: 'VTP SERVER', r: 38, iconSize: 48 })}
      ${tag(104, 286, 'CCNA · cisco12345', { tone: 'accent', size: 11, h: 24 })}
      ${device(560, 176, 'S2', { tone: 'teal', role: 'VTP CLIENT', r: 38, iconSize: 48 })}
      ${tag(560, 286, 'CCNA · cisco12345', { tone: 'teal', size: 11, h: 24 })}
    </g>
    <g data-at="0.04" data-to="0.16" data-rise>${gate}</g>
    <g data-at="0.04" data-to="0.16" data-rise>${synced}</g>
    <g data-at="0.12" data-to="0.3" data-rise>${types}</g>
    <g data-at="0.24" data-to="0.42" data-rise>${bounds}</g>
    <g data-at="0.46" data-to="0.64" data-rise>
      ${strip(
        34,
        504,
        932,
        82,
        'SUMMARY → REQUEST → SUBSET',
        'accent',
        [
          '① S1 → S2: SUMMARY advertisement carrying the domain name and configuration revision number (p.15).',
          '② S2 → S1: REQUEST when the summary revision is higher than current · ③ S1 → S2: SUBSET with VLAN info and changes.',
        ],
        { size: 12, lh: 18 },
      )}
    </g>
    ${footer('A client must share the server’s domain name and password before it will accept VTP advertisements.')}
  `;
  return {
    title: 'VTP domain and password gate, and the three advertisement types',
    svg,
    desc: 'S1, a VTP server in domain CCNA with password cisco12345, exchanges advertisements with S2, a client in the same domain with the same password. A summary advertisement (domain name and configuration revision) travels from S1 to S2; S2 replies with an advertisement request because the summary revision is higher than its current value; S1 answers with a subset advertisement carrying VLAN information and changes. S2 accepts only if it has the same domain name, the same password and a trunk that is not misconfigured, after which it holds VLAN 10 SALES, 20 MARKETING and 30 ACCOUNTING, 8 existing VLANs and revision 6. Switches in different domains do not exchange VTP messages, a router or Layer 3 switch defines the boundary of each domain, and advertisements are not exchanged over an inactive or misconfigured trunk.',
    legend: [
      { tone: 'accent', label: 'Summary' },
      { tone: 'amber', label: 'Request' },
      { tone: 'teal', label: 'Subset' },
    ],
    motion(a) {
      fitTravel(a, [
        ['#s6-p1', 0.04, 0.22],
        ['#s6-p2', 0.3, 0.46],
        ['#s6-p3', 0.54, 0.72],
      ]);
      return (p) => {
        a.flow('[data-flow="s6-f1"]', p, 200);
        a.flow('[data-flow="s6-f2"]', p, 200);
        a.flow('[data-flow="s6-f3"]', p, 200);
        travel(a, '#s6-p1', '[data-pkt="s6-sum"]', p, 0.04, 0.22);
        travel(a, '#s6-p2', '[data-pkt="s6-req"]', p, 0.3, 0.46);
        travel(a, '#s6-p3', '[data-pkt="s6-sub"]', p, 0.54, 0.72);
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Step 7 — transparent in the middle                                 */
/* ------------------------------------------------------------------ */

function s7(): Scene {
  let db1 = panel(34, 310, 288, 172, 'S1 · SERVER · CCNA', 'accent');
  ['10', '20', '30'].forEach((id, i) => {
    db1 += vlanRow(48, 354 + i * 36, 260, id, ['SALES', 'MARKETING', 'ACCOUNTING'][i]!, 'accent', { h: 32, idW: 60 });
  });

  let db2 = panel(356, 310, 288, 172, 'S3 · TRANSPARENT · LOCAL', 'amber');
  db2 += vlanRow(370, 350, 260, '1', 'default', 'slate', { h: 34, idW: 60, note: 'fixed' });
  db2 += vlanRow(370, 390, 260, '2000', 'VLAN2000', 'violet', { h: 34, idW: 60, note: 'local only' });
  db2 += txt(372, 448, 'No domain VLANs learned from ads.', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
  db2 += txt(372, 468, 'VLAN 2000 = extended VLAN.', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });

  let db3 = panel(678, 310, 288, 172, 'S2 · CLIENT · CCNA', 'teal');
  ['10', '20', '30'].forEach((id, i) => {
    const row = vlanRow(692, 354 + i * 36, 260, id, ['SALES', 'MARKETING', 'ACCOUNTING'][i]!, 'teal', { h: 32, idW: 60, mark: 'check' });
    db3 += at(row, 0.64 + i * 0.08, { to: 0.72 + i * 0.08, rise: true });
  });

  const svg = `
    ${kicker('INTERACTION · SERVER → TRANSPARENT → CLIENT')}
    ${wire('M 214 200 L 786 200', { tone: 'ink', w: 2.6 })}
    ${wire(ARC, { tone: 'amber', w: 2.2, dash: '5 8', op: 0.65, arrow: true })}
    ${flowLine(ARC, 'amber', 's7-flow', '2 16', 4)}
    <path id="s7-arc" d="${ARC_MOVE}" fill="none" stroke="none"/>
    <g data-at="0.02" data-to="0.14" data-rise>
      ${device(178, 200, 'S1', { tone: 'accent', role: 'SERVER', r: 36, iconSize: 48 })}
      ${device(822, 200, 'S2', { tone: 'teal', role: 'CLIENT', r: 36, iconSize: 48 })}
      ${device(500, 200, 'S3', { tone: 'amber', role: 'VTP TRANSPARENT', r: 40, iconSize: 54, halo: true })}
    </g>
    <g data-at="0.14" data-to="0.3" data-rise>
      ${tag(500, 74, 'S3 FORWARDS · DOES NOT APPLY', { tone: 'amber', size: 12, h: 26 })}
    </g>
    ${adChip(ARC_REST[0], ARC_REST[1], 'VTP ADVERTISEMENT', 'VLAN 10 · 20 · 30 · CCNA', 'accent', { id: 's7-ad', w: 224, h: 42 })}
    ${wire('M 532 230 Q 548 248 588 258', { tone: 'violet', w: 2, dash: '3 6', op: 0.75, arrow: true })}
    <g data-at="0.34" data-to="0.5" data-rise>
      ${blockMark(562, 252, 11)}
      ${tag(686, 262, 'VLAN 2000 · local only', { tone: 'violet', size: 11, h: 26 })}
    </g>
    <g data-at="0.04" data-to="0.16" data-rise>${db1}</g>
    <g data-at="0.04" data-to="0.16" data-rise>${db2}</g>
    <g data-at="0.04" data-to="0.16" data-rise>${db3}</g>
    <g data-at="0.5" data-to="0.68" data-rise>
      ${strip(
        34,
        494,
        932,
        92,
        'EXTENDED VLANs STAY LOCAL',
        'violet',
        [
          'VTP does not learn extended VLANs (1006–4094) — S3’s VLAN 2000 never reaches S2 (p.24, 50).',
          'VLANs created, renamed or deleted on a transparent switch are local to that switch only (p.13).',
          'S3 does not apply S1’s advertisements; it only forwards them to VTP clients and servers (p.13).',
        ],
        { size: 12, lh: 17.5 },
      )}
    </g>
    ${footer('S3 forwards S1’s advertisements to S2 without applying them; its own VLANs are never shared.')}
  `;
  return {
    title: 'Transparent switch in the middle: forwards advertisements, keeps VLAN 2000 local',
    svg,
    desc: 'S1 (server), S3 (transparent) and S2 (client) are chained in domain CCNA. S1 advertises VLAN 10, 20 and 30; S3 forwards the advertisement along an amber arc to S2 without applying it, so S2’s client database gains VLAN 10 SALES, 20 MARKETING and 30 ACCOUNTING. S3’s own local database holds default VLAN 1 and extended VLAN 2000, which stays local: VTP does not learn extended VLANs (1006–4094), VLANs configured on a transparent switch are local to that switch only, and S3 does not apply the advertisements it forwards.',
    legend: [
      { tone: 'amber', label: 'Forwarded, not applied' },
      { tone: 'violet', label: 'Local extended VLAN' },
    ],
    motion(a) {
      fitTravel(a, [['#s7-arc', 0.06, 0.6]]);
      return (p) => {
        a.flow('[data-flow="s7-flow"]', p, 300);
        travel(a, '#s7-arc', '[data-pkt="s7-ad"]', p, 0.06, 0.6);
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Step 8 — restart persistence and the versions × modes rule         */
/* ------------------------------------------------------------------ */

function s8(): Scene {
  const cols: { x: number; tone: string; title: string; role: string; sub: string; mem: string; lines: string[]; rows: [string, string, string, string | null][]; note: string; id?: string }[] = [
    {
      x: 34,
      tone: 'accent',
      title: 'S1 · SERVER',
      role: 'VTP SERVER',
      sub: 'manages domain VLANs',
      mem: 'NVRAM',
      lines: ['Global config kept', 'on restart (p.14)'],
      rows: [
        ['10', 'SALES', 'accent', null],
        ['20', 'MARKETING', 'accent', null],
        ['30', 'ACCOUNTING', 'accent', null],
      ],
      note: 'kept in NVRAM across restart',
    },
    {
      x: 352,
      tone: 'teal',
      title: 'S2 · CLIENT',
      role: 'VTP CLIENT',
      sub: 'applies ads · read-only',
      mem: 'RAM',
      lines: ['RAM only — a reset', 'deletes VLAN info'],
      rows: [
        ['10', 'SALES', 'teal', 'check'],
        ['20', 'MARKETING', 'teal', 'check'],
        ['30', 'ACCOUNTING', 'teal', 'check'],
      ],
      note: 'wiped on reset · refilled by ads',
      id: 's8-client-rows',
    },
    {
      x: 670,
      tone: 'amber',
      title: 'S3 · TRANSPARENT',
      role: 'VTP TRANSPARENT',
      sub: 'forwards ads · local VLANs',
      mem: 'NVRAM',
      lines: ['Local VLAN config', 'in NVRAM only'],
      rows: [
        ['1', 'default', 'slate', 'note:fixed'],
        ['2000', 'VLAN2000', 'violet', 'note:local only'],
      ],
      note: 'local only · never advertised',
    },
  ];

  let cards = '';
  cols.forEach((c, idx) => {
    const { x } = c;
    let s = panel(x, 76, 296, 364, c.title, c.tone);
    s += device(x + 50, 160, '', { showName: false, tone: c.tone, r: 28, iconSize: 40 });
    s += ct(x + 92, 158, c.role, c.tone, { size: 12, weight: 700, anchor: 'start', cap: true });
    s += txt(x + 92, 176, c.sub, { size: 12, tone: 'ink', weight: 600, anchor: 'start' });
    s += memBlock(x + 16, 204, 264, 58, c.mem, c.tone, c.lines);
    s += txt(x + 18, 286, 'AFTER RESTART', { size: 11, tone: 'muted', weight: 700, anchor: 'start', cap: true });
    if (idx === 2) {
      s += vlanRow(x + 16, 298, 264, '1', 'default', 'slate', { h: 34, idW: 64, note: 'fixed' });
      s += vlanRow(x + 16, 338, 264, '2000', 'VLAN2000', 'violet', { h: 34, idW: 64, note: 'local only' });
      s += txt(x + 18, 398, 'No global VLAN config.', { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
    } else {
      let rows = '';
      c.rows.forEach(([id, name, tone, mark], i) => {
        rows += vlanRow(x + 16, 298 + i * 36, 264, id, name, tone, { h: 32, idW: 64, mark: mark || null });
      });
      s += c.id ? `<g id="${c.id}">${rows}</g>` : rows;
    }
    s += txt(x + 18, 426, c.note, { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
    cards += `<g data-at="${0.04 + idx * 0.1}" data-to="${0.2 + idx * 0.1}" data-rise>${s}</g>`;
  });

  const svg = `
    ${kicker('INTERACTION · RESTART PERSISTENCE × VERSION RULE')}
    ${cards}
    <g data-at="0.56" data-to="0.78" data-rise>
      ${strip(
        34,
        454,
        932,
        134,
        'VERSIONS × MODES · EXTENDED VLANs 1006–4094',
        'violet',
        [
          'VTP versions 1 or 2: creating an extended VLAN requires a switch configured as VTP transparent (p.13).',
          'On a 2960: configure extended VLANs in VTP transparent mode — example: vlan 2000 (p.28).',
          'VTP does not learn extended VLANs (p.24, 50).',
          'Normal range 1–1005 → stored in vlan.dat · Extended range 1006–4094 → not stored in vlan.dat (p.24).',
          'Version capable 1 to 3 · version running 1 — separate from the operating mode (p.16, 18).',
        ],
        { size: 12, lh: 18 },
      )}
    </g>
    ${footer('NVRAM keeps server and local transparent VLANs; client VLANs live in RAM only and reset wipes them.')}
  `;
  return {
    title: 'Restart persistence by mode and the extended-VLAN version rule',
    svg,
    desc: 'Three columns compare what survives a restart. S1 (server) keeps its global VLAN configuration in NVRAM, so VLAN 10 SALES, 20 MARKETING and 30 ACCOUNTING remain after restart. S2 (client) stores VLAN information in RAM only; a reset deletes it and the client depends on advertisements to receive it again. S3 (transparent) stores only its local VLAN configuration in NVRAM (default VLAN 1 and extended VLAN 2000), has no global VLAN configuration, and never advertises its local VLANs. A rule strip restates the versions-by-modes rule: with VTP versions 1 or 2, creating an extended VLAN requires a VTP transparent switch; on a 2960 extended VLANs are configured in transparent mode, for example vlan 2000; VTP does not learn extended VLANs; normal range 1–1005 is stored in vlan.dat while extended range 1006–4094 is not; version capable 1 to 3 and version running 1 are separate from the operating mode.',
    legend: [
      { tone: 'accent', label: 'NVRAM kept' },
      { tone: 'rose', label: 'RAM wiped' },
      { tone: 'amber', label: 'Local NVRAM' },
    ],
    motion(a) {
      return (p) => {
        const rows = a.q('#s8-client-rows');
        if (!rows) return;
        let o = 1;
        if (p >= 0.08 && p < 0.18) o = 1 - (p - 0.08) / 0.1;
        else if (p >= 0.18 && p < 0.56) o = 0;
        else if (p >= 0.56 && p < 0.7) o = (p - 0.56) / 0.14;
        rows.style.opacity = String(clamp01(o));
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Lesson                                                             */
/* ------------------------------------------------------------------ */

export const lesson = {
  id: 'vtp-variants',
  title: 'VTP Modes, Versions & Interactions',
  subtitle:
    'Server, client and transparent are modes; VTP versions are separate — how each mode advertises, stores, forwards and survives a restart',
  sources: [
    'Lecture 2 — Scaling VLANs (IIN3502_02_Scaling_VLANs.pdf), pp. 7, 11–22, 24, 28, 36, 50',
  ],
  facts: [
    { label: 'Modes', value: 'Server · Client · Transparent' },
    { label: 'Version fields', value: 'Capable 1 to 3 · running 1 (lecture output)' },
    { label: 'Server vs client memory', value: 'NVRAM vs RAM only' },
    { label: 'Extended VLANs', value: '1006–4094 · transparent mode required on a 2960' },
  ],
  gaps: [
    'VTP version 3 behaviour is not described in the lecture; show vtp status only reports version capable 1 to 3 and version running 1 (pp. 16, 18, 22).',
    'Differences between VTP version 1 and version 2 are not covered; the lecture only says that creating an extended VLAN requires a VTP transparent switch when using VTP versions 1 or 2 (p.13).',
    'The off mode appears only in the vtp mode ? CLI help (p.18); its behaviour is not described, so the lesson covers the three modes defined in the lecture table (pp. 12, 14).',
    'VTP pruning, advertisement timers, the reserved multicast address, password/MD5 details and revision-reset procedure are not specified in the lecture and are intentionally omitted.',
  ],
  baseDuration: 6800,
  steps: [
    {
      title: 'Read the version and mode in show vtp status',
      description:
        'First check which VTP versions the switch supports (1 to 3) and which one it runs (1). Then read the operating mode, which tells you the switch’s role. The lecture describes server, client and transparent modes. The vtp mode help also lists off. In the example, vtp mode server changes the default mode from Transparent to Server while the running version stays at 1.',
      ref: 'Lecture 2 · pp. 12, 14, 16, 18',
    },
    {
      title: 'What does each message on the trunk tell you?',
      description:
        'A trunk can carry frames from all or some of a switch’s VLANs. A tag tells you which VLAN a frame belongs to (p. 7). A VTP advertisement tells switches about the VLAN list itself. Cisco’s proprietary VTP uses trunk links to keep that list in sync when a server adds, deletes or renames a VLAN (pp. 11–12).',
      ref: 'Lecture 2 · pp. 7, 11–12',
    },
    {
      title: 'Server: Change the VLAN list for the domain',
      description:
        'A domain can have several VTP servers. Each can create, rename or delete VLANs, advertise changes to other VTP switches in the domain and save the list in NVRAM so it survives a restart. Deleting a VLAN on a server removes it across the domain. Its ports become inactive until you reassign them. Default VLANs 1 and 1002–1005 cannot be deleted.',
      ref: 'Lecture 2 · pp. 11, 13–14, 21, 36',
    },
    {
      title: 'Client: Learn changes from the server',
      description:
        'On S2, enter vtp mode client and match the server’s domain name and password so S2 can accept advertisements. Clients exchange advertisements and apply updates, but you cannot create, change or delete VLANs on a client. After learning VLANs 10, 20 and 30, S2 shows domain CCNA, eight VLANs and revision 6. A reset clears the list because S2 stores it only in RAM.',
      ref: 'Lecture 2 · pp. 13–14, 19–20, 22',
    },
    {
      title: 'Transparent: Pass updates along and keep a local list',
      description:
        'A transparent switch only forwards VTP advertisements to servers and clients. It saves its own VLAN list in NVRAM. Creating, renaming or deleting a VLAN here affects only this switch. VTP does not learn extended VLANs (1006–4094). Creating one requires transparent mode on a 2960 and when using VTP version 1 or 2. In the example, enter vtp mode transparent before vlan 2000.',
      ref: 'Lecture 2 · pp. 13–14, 24, 28, 50',
    },
    {
      title: 'When will a client request an update?',
      description:
        'First check the trunk: an inactive or misconfigured link stops advertisements. A router or Layer 3 switch marks the domain boundary. Different domains do not exchange VTP messages. A client must match the server’s domain name and password. The server sends a summary advertisement with the domain name and configuration revision number. If that revision exceeds the client’s own, the client sends an advertisement request. The server replies with a subset advertisement carrying the VLAN details and changes.',
      ref: 'Lecture 2 · pp. 12, 15, 19–20',
    },
    {
      title: 'Trace the update from S1 through S3 to S2',
      description:
        'S1 advertises VLANs 10, 20 and 30. Transparent switch S3 forwards the message without applying it. Client S2 receives the message and adds all three VLANs to its list. Why is VLAN 2000 missing from the update? S3 keeps its own changes local, and VTP does not learn extended VLANs.',
      ref: 'Lecture 2 · pp. 13–14, 24, 50',
    },
    {
      title: 'After a restart, which switch needs an update?',
      description:
        'The server keeps the domain list in NVRAM. The transparent switch also uses NVRAM, but keeps only its local list and shares no domain configuration. The client loses its list from RAM and needs fresh advertisements. Remember the range rule: vlan.dat stores normal VLANs (1–1005) and excludes extended VLANs (1006–4094). VTP does not learn extended VLANs. With version 1 or 2, create them in transparent mode.',
      ref: 'Lecture 2 · pp. 13–14, 16, 18, 24, 28, 50',
    },
  ],
  render: makeRenderer([s1, s2, s3, s4, s5, s6, s7, s8]),
};

export const vtpVariantsLesson = lesson;
export default lesson;
