/**
 * Advanced Mobile Technologies (ITN3152) — 3G infrastructure lesson.
 *
 * Sources: Faculty of Technology LMS, Advanced Mobile Technologies B8 (course 2908).
 *   • Lecture 08 — "2G 3G Infrastructure" (2G_3G_Networks New Slide.pdf, 31 pp.)
 *   • Cellular systems — reading (Cellular systems.pdf, 50 pp.)
 *   • Lecture 07 — "Cellular System Infrastructure" (Lecture 07 Cellular System Infarstructure.pdf, 79 pp.)
 *   • Lecture 02 — "Introduction to Mobile Communication System" (55 pp.)
 * All facts, interface names, numbers and flows below are taken from those lecture PDFs;
 * page numbers are PDF page numbers.
 *
 * Contract: export const lesson = { id, title, subtitle, sources, steps, render }.
 * `render(container, stepIndex, options)` draws only the responsive diagram.
 */
import type { DiagramOptions } from '../src/types';
import { icon } from '../shared/icons.js';
import {
  liveProgress,
  measureBaseMs,
  motionState,
  resolveBaseDuration,
  syncMotion,
} from './motion.js';

type Point = { x: number; y: number };
type Glow = { tone: string; cx: string; cy: string; r: string; op?: number };
type TextOptions = {
  size?: number;
  weight?: number;
  fill?: string;
  anchor?: string;
  mono?: boolean;
  spacing?: number;
  opacity?: number;
  upper?: boolean;
};
type PillOptions = {
  tone?: string;
  active?: boolean;
  solid?: boolean;
  size?: number;
  h?: number;
  px?: number;
  rx?: number;
  anchor?: string;
  opacity?: number;
};
type FrameOptions = {
  tone?: string;
  active?: boolean;
  rx?: number;
  fillPct?: number;
  shadow?: boolean;
  dashed?: boolean;
  bar?: boolean;
};
type ZoneOptions = Point & {
  w: number;
  h: number;
  label?: string;
  tone?: string;
  state?: string;
  dashed?: boolean;
  rx?: number;
  labelX?: number;
  labelY?: number;
  labelSize?: number;
};
type NodeOptions = Point & {
  iconName: string;
  title: string;
  sub?: string;
  tone?: string;
  state?: string;
  size?: number;
  iconSize?: number;
  titleTone?: string;
  titleSize?: number;
  subSize?: number;
  sideLabel?: boolean;
};
type RowOptions = Point & {
  w: number;
  h?: number;
  iconName: string;
  title: string;
  sub?: string;
  tone?: string;
  state?: string;
  titleSize?: number;
  subSize?: number;
  dashed?: boolean;
};
type LinkOptions = {
  a: Point;
  b: Point;
  tone?: string;
  state?: string;
  dashed?: boolean;
  arrow?: boolean;
  both?: boolean;
  padA?: number;
  padB?: number;
  width?: number;
  march?: boolean;
};
type FlowOptions = {
  count?: number;
  T?: number;
  r?: number;
  phase?: number;
  staticFrac?: number | ((index: number) => number);
  halo?: number;
};
type Context = ReturnType<typeof makeCtx>;
type Legend = { label: string; tone: string };
type Chip = { text: string; tone: string };
type LinkOverride = Omit<LinkOptions, 'a' | 'b'> & {
  label?: string;
  showPill?: boolean;
  labelAt?: number;
  pillActive?: boolean;
  pillSize?: number;
  pillH?: number;
};
type SceneConfig = {
  kicker: string;
  spec: string;
  legend?: Legend[];
  zones?: Record<string, string>;
  nodes?: Record<string, string | Partial<NodeOptions>>;
  links?: Record<string, LinkOverride>;
  glows?: Glow[];
  utranLabel?: string;
  coreLabel?: string;
  csLabel?: string;
  psLabel?: string;
  flows?: (FlowOptions & { pts: (keyof typeof P | Point)[]; tone: string })[];
  overlays?: string;
  rail?: Chip[];
};

/* ------------------------------------------------------------------ */
/*  Constants & tiny utilities                                         */
/* ------------------------------------------------------------------ */

const W = 1000;
const H = 660;
const NW = 420;
const NH = 390;

const TV: Record<string, string> = {
  accent: 'var(--g3-accent)',
  cs: 'var(--g3-cs)',
  ps: 'var(--g3-ps)',
  shared: 'var(--g3-shared)',
  hot: 'var(--g3-hot)',
  muted: 'var(--muted)',
};
const TONE_KEYS = ['accent', 'cs', 'ps', 'shared', 'hot', 'muted'];

const esc = (value: unknown) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const n = (value: number) => Math.round(value * 10) / 10;
const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));
const mix = (tone: string, pct: number, base = 'var(--panel)') =>
  `color-mix(in srgb, ${TV[tone] ?? tone} ${pct}%, ${base})`;

let UID = 0;

/* ------------------------------------------------------------------ */
/*  Scoped styles                                                      */
/* ------------------------------------------------------------------ */

const STYLE = `
.g3-root{
  --g3-accent:var(--accent);
  --g3-cs:light-dark(#b4600a,#ffc35c);
  --g3-ps:light-dark(#1d63d8,#7db4ff);
  --g3-shared:light-dark(#6b46d6,#b9a6ff);
  --g3-hot:light-dark(#c2413b,#ff8a7e);
  position:relative;display:flex;align-items:center;justify-content:center;
  width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;
  color:var(--text);-webkit-tap-highlight-color:transparent;user-select:none;
}
.g3-root .g3-svg{display:block;width:100%;height:100%;max-height:100%;font-family:inherit}
.g3-root text{font-family:inherit}
.g3-root .g3-mono{font-family:ui-monospace,"IBM Plex Mono","SFMono-Regular",Menlo,Consolas,monospace}
.g3-root .g3-node.is-dim{opacity:.3}
.g3-root .g3-glow{fill:none;stroke:var(--tone);stroke-width:8;opacity:.14}
.g3-root .g3-pkt-halo{fill:var(--tone);opacity:.18}
.g3-root .g3-pkt-core{fill:var(--tone);stroke:var(--panel)}
.g3-root.is-anim .g3-glow{animation:g3-glow var(--g3-glow,2.4s) ease-in-out infinite}
.g3-root.is-anim .g3-march{animation:g3-march var(--g3-march,1.15s) linear infinite}
.g3-root.is-anim .g3-fade{animation:g3-fade var(--g3-fade,.45s) ease both}
@keyframes g3-glow{0%,100%{opacity:.1;stroke-width:7}50%{opacity:.28;stroke-width:12}}
@keyframes g3-march{to{stroke-dashoffset:-24}}
@keyframes g3-fade{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){
  .g3-root.is-anim .g3-glow,.g3-root.is-anim .g3-march,.g3-root.is-anim .g3-fade{animation:none}
}
`;

/* ------------------------------------------------------------------ */
/*  SVG primitives                                                     */
/* ------------------------------------------------------------------ */

function T(x: number, y: number, text: string, o: TextOptions = {}) {
  const {
    size = 13,
    weight = 600,
    fill = 'var(--text)',
    anchor = 'start',
    mono = false,
    spacing,
    opacity,
    upper = false,
  } = o;
  return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${
    spacing ? ` letter-spacing="${spacing}"` : ''
  }${opacity !== undefined ? ` opacity="${opacity}"` : ''}${mono ? ' class="g3-mono"' : ''}>${esc(
    upper ? text.toUpperCase() : text,
  )}</text>`;
}

const textW = (text: string, size: number) => String(text).length * size * 0.62;

function pill(x: number, y: number, text: string, o: PillOptions = {}) {
  const {
    tone = 'muted',
    active = false,
    solid = false,
    size = 10.5,
    h = 20,
    px = 8,
    rx = 6,
    anchor = 'middle',
    opacity = 1,
  } = o;
  const w = Math.ceil(textW(text, size) + px * 2);
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const top = y - h / 2;
  const color = TV[tone] ?? tone;
  const style = solid
    ? `fill:${color};stroke:${color}`
    : active
      ? `fill:${mix(tone, 12)};stroke:${mix(tone, 58, 'var(--border)')}`
      : 'fill:var(--panel);stroke:var(--border)';
  const fill = solid ? 'var(--bg)' : active ? color : 'var(--muted)';
  return `<g${opacity < 1 ? ` opacity="${opacity}"` : ''}><rect x="${n(left)}" y="${n(top)}" width="${w}" height="${h}" rx="${rx}" style="${style}" stroke-width="1.2"/>${T(
    left + w / 2,
    y + size * 0.35,
    text,
    { size, weight: 700, fill, anchor: 'middle', mono: true },
  )}</g>`;
}

function frame(x: number, y: number, w: number, h: number, o: FrameOptions = {}) {
  const {
    tone = 'muted',
    active = false,
    rx = 13,
    fillPct = 6,
    shadow = true,
    dashed = false,
    bar = true,
  } = o;
  const color = TV[tone] ?? tone;
  const stroke = active ? mix(tone, 56, 'var(--border)') : 'var(--border)';
  const fill = active ? mix(tone, fillPct) : 'var(--panel)';
  let s = '';
  if (shadow)
    s += `<rect x="${x}" y="${y + 4}" width="${w}" height="${h}" rx="${rx}" fill="var(--text)" opacity="0.045"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${active ? 1.6 : 1.2}"${dashed ? ' stroke-dasharray="5 5"' : ''}/>`;
  if (active && bar && tone !== 'muted')
    s += `<rect x="${x}" y="${y + 12}" width="4" height="${h - 24}" rx="2" fill="${color}"/>`;
  return s;
}

function zoneBox(o: ZoneOptions) {
  const {
    x,
    y,
    w,
    h,
    label = '',
    tone = 'muted',
    state = 'normal',
    dashed = true,
    rx = 18,
    labelX,
    labelY,
    labelSize = 11,
  } = o;
  const active = state === 'active';
  const stroke = active
    ? mix(tone, 62, 'var(--border)')
    : 'color-mix(in srgb, var(--border) 88%, transparent)';
  const fill = active
    ? mix(tone, 4.5, 'transparent')
    : 'color-mix(in srgb, var(--panel) 42%, transparent)';
  const op = state === 'dim' ? 0.45 : 1;
  let s = `<g opacity="${op}"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${active ? 1.5 : 1.2}"${dashed ? ' stroke-dasharray="6 6"' : ''}/>`;
  if (label) {
    s += T(labelX ?? x + 14, labelY ?? y + 22, label, {
      size: labelSize,
      weight: 700,
      fill: active ? TV[tone] : 'var(--muted)',
      spacing: 1.3,
      upper: true,
      mono: true,
    });
  }
  s += '</g>';
  return s;
}

function backdrop(ctx: Context, w: number, h: number, glows: Glow[] = []) {
  const defs = glows
    .map(
      (g, i) =>
        `<radialGradient id="${ctx.u}-gl${i}" cx="${g.cx}" cy="${g.cy}" r="${g.r}"><stop offset="0%" stop-color="${TV[g.tone] ?? g.tone}" stop-opacity="${g.op ?? 0.09}"/><stop offset="100%" stop-color="${TV[g.tone] ?? g.tone}" stop-opacity="0"/></radialGradient>`,
    )
    .join('');
  const rects = glows
    .map((g, i) => `<rect width="${w}" height="${h}" fill="url(#${ctx.u}-gl${i})"/>`)
    .join('');
  return `<defs><pattern id="${ctx.u}-dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.05" fill="var(--border)" opacity="0.55"/></pattern>${defs}</defs><rect width="${w}" height="${h}" fill="var(--bg)"/><rect width="${w}" height="${h}" fill="url(#${ctx.u}-dots)"/>${rects}`;
}

function markers(u: string) {
  return `<defs>${TONE_KEYS.map(
    (t) =>
      `<marker id="${u}-arr-${t}" viewBox="0 0 10 10" refX="8.2" refY="5" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 1.2 L9 5 L0 8.8 Z" fill="${t === 'muted' ? 'var(--muted)' : TV[t]}"/></marker>`,
  ).join('')}</defs>`;
}

/* ------------------------------------------------------------------ */
/*  Nodes                                                              */
/* ------------------------------------------------------------------ */

function nodeTile(o: NodeOptions) {
  const {
    x,
    y,
    iconName,
    title,
    sub = '',
    tone = 'accent',
    state = 'normal',
    size = 68,
    iconSize = 40,
    titleTone = '',
    titleSize = 15,
    subSize = 11.5,
    sideLabel = false,
  } = o;
  if (state === 'hidden') return '';
  const half = size / 2;
  const color = TV[tone] ?? tone;
  const active = state === 'active';
  const dim = state === 'dim';
  let s = `<g class="g3-node${dim ? ' is-dim' : ''}${active ? ' g3-fade' : ''}" style="--tone:${color}">`;
  if (active) {
    s += `<rect class="g3-glow" x="${n(x - half - 4)}" y="${n(y - half - 4)}" width="${size + 8}" height="${size + 8}" rx="22"/>`;
  }
  s += `<rect x="${n(x - half)}" y="${n(y - half + 5)}" width="${size}" height="${size}" rx="18" fill="var(--text)" opacity="0.06"/>`;
  s += `<rect x="${n(x - half)}" y="${n(y - half)}" width="${size}" height="${size}" rx="18" fill="${active ? mix(tone, 9) : 'var(--panel)'}" stroke="${active ? color : mix(tone, 30, 'var(--border)')}" stroke-width="${active ? 2.1 : 1.4}"/>`;
  s += `<g style="color:${color}">${icon(iconName, x, y, iconSize)}</g>`;
  if (sideLabel) {
    s += T(x + half + 14, y - 3, title, { size: 15, weight: 700, fill: 'var(--text)' });
    if (sub) s += T(x + half + 14, y + 15, sub, { size: 11.5, weight: 550, fill: 'var(--muted)' });
  } else {
    s += T(x, y + half + 22, title, {
      size: titleSize,
      weight: 700,
      fill: titleTone ? TV[titleTone] : 'var(--text)',
      anchor: 'middle',
    });
    if (sub)
      s += T(x, y + half + 38, sub, {
        size: subSize,
        weight: 550,
        fill: 'var(--muted)',
        anchor: 'middle',
      });
  }
  s += '</g>';
  return s;
}

function rowTile(o: RowOptions) {
  const {
    x,
    y,
    w,
    h = 40,
    iconName,
    title,
    sub = '',
    tone = 'accent',
    state = 'normal',
    titleSize = 13.5,
    subSize = 9.5,
    dashed = false,
  } = o;
  if (state === 'hidden') return '';
  const color = TV[tone] ?? tone;
  const cy = y + h / 2;
  const dim = state === 'dim';
  const active = state === 'active';
  const badge = h - 10;
  const bx = x + 6;
  const by = cy - badge / 2;
  let s = `<g class="g3-node${dim ? ' is-dim' : ''}${active ? ' g3-fade' : ''}" style="--tone:${color}">`;
  if (active)
    s += `<rect class="g3-glow" x="${n(x - 2)}" y="${n(y - 2)}" width="${w + 4}" height="${h + 4}" rx="14"/>`;
  s += `<rect x="${x}" y="${y + 3}" width="${w}" height="${h}" rx="11" fill="var(--text)" opacity="0.05"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="11" fill="${active ? mix(tone, 9) : 'var(--panel)'}" stroke="${active ? color : dashed ? mix(tone, 55, 'var(--border)') : mix(tone, 26, 'var(--border)')}" stroke-width="${active ? 1.8 : 1.2}"${dashed ? ' stroke-dasharray="4 4"' : ''}/>`;
  s += `<rect x="${n(bx)}" y="${n(by)}" width="${badge}" height="${badge}" rx="${n(badge * 0.3)}" fill="${mix(tone, active ? 16 : 10)}" stroke="${mix(tone, active ? 46 : 24, 'var(--border)')}" stroke-width="1"/>`;
  s += `<g style="color:${color}">${icon(iconName, bx + badge / 2, cy, badge * 0.74)}</g>`;
  const tx = bx + badge + 8;
  s += T(tx, sub ? cy - 1.5 : cy + 4.5, title, {
    size: titleSize,
    weight: 700,
    fill: 'var(--text)',
  });
  if (sub) s += T(tx, cy + 11.5, sub, { size: subSize, weight: 550, fill: 'var(--muted)' });
  s += '</g>';
  return s;
}

/* ------------------------------------------------------------------ */
/*  Links, packets & flows                                             */
/* ------------------------------------------------------------------ */

function trimSeg(a: Point, b: Point, padA = 40, padB = 42) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const m = Math.max(Math.abs(dx), Math.abs(dy)) || 1;
  const ta = padA / m;
  const tb = padB / m;
  if (ta + tb >= 1) {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    return { x1: mx, y1: my, x2: mx, y2: my };
  }
  return { x1: a.x + dx * ta, y1: a.y + dy * ta, x2: b.x - dx * tb, y2: b.y - dy * tb };
}

function linkLine(ctx: Context, o: LinkOptions) {
  const {
    a,
    b,
    tone = 'accent',
    state = 'base',
    dashed = false,
    arrow = true,
    both = false,
    padA = 40,
    padB = 42,
    width,
    march = false,
  } = o;
  if (state === 'hidden') return '';
  const seg = trimSeg(a, b, padA, padB);
  const d = `M${n(seg.x1)} ${n(seg.y1)} L${n(seg.x2)} ${n(seg.y2)}`;
  const active = state === 'active' || state === 'flow';
  const isDash = dashed || state === 'flow';
  const color = active
    ? TV[tone]
    : state === 'dim'
      ? 'color-mix(in srgb, var(--border) 72%, transparent)'
      : 'color-mix(in srgb, var(--border) 94%, var(--muted) 6%)';
  const sw = width ?? (active ? 2.6 : 1.9);
  const marker =
    arrow && state !== 'dim' ? ` marker-end="url(#${ctx.u}-arr-${active ? tone : 'muted'})"` : '';
  const markerStart = both && active ? ` marker-start="url(#${ctx.u}-arr-${tone})"` : '';
  const cls = active && (state === 'flow' || march || dashed) ? 'g3-march' : '';
  return `<path${cls ? ` class="${cls}"` : ''} d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"${isDash ? ' stroke-dasharray="5 7"' : ''}${state === 'dim' ? ' opacity="0.55"' : ''}${marker}${markerStart}/>`;
}

function linkPill(a: Point, b: Point, label: string, o: PillOptions & { t?: number } = {}) {
  const { t = 0.5, ...rest } = o;
  return pill(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, label, rest);
}

function flowChain(ctx: Context, pts: Point[], tone: string, o: FlowOptions = {}) {
  const { count = 2, T: period = ctx.T, r = 5, phase = 0, staticFrac = 0.5, halo = 1.85 } = o;
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${n(p.x)} ${n(p.y)}`).join(' ');
  const color = TV[tone] ?? tone;
  if (ctx.anim) {
    let s = '';
    const phaseFrac = (((phase / (period || 1)) % 1) + 1) % 1;
    for (let k = 0; k < count; k += 1) {
      const p = (phaseFrac + k / count) % 1;
      s += `<g class="g3-pkt" style="--tone:${color}"><circle class="g3-pkt-halo" r="${n(r * halo)}"/><circle class="g3-pkt-core" r="${n(r)}" stroke-width="1.6"/><animateMotion data-motion="free" data-phase="${p.toFixed(4)}" path="${d}" dur="${period.toFixed(2)}s" begin="${(-p * period).toFixed(2)}s" repeatCount="indefinite"/></g>`;
    }
    return s;
  }
  let s = '';
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const f = typeof staticFrac === 'function' ? staticFrac(i) : staticFrac;
    const x = a.x + (b.x - a.x) * f;
    const y = a.y + (b.y - a.y) * f;
    s += `<g class="g3-pkt" style="--tone:${color}"><circle class="g3-pkt-halo" cx="${n(x)}" cy="${n(y)}" r="${n(r * halo)}"/><circle class="g3-pkt-core" cx="${n(x)}" cy="${n(y)}" r="${n(r)}" stroke-width="1.6"/></g>`;
  }
  return s;
}

/* ------------------------------------------------------------------ */
/*  Wide headers, legend and bottom rail                               */
/* ------------------------------------------------------------------ */

function headerW(ctx: Context, cfg: SceneConfig) {
  const { kicker, spec, legend = [] } = cfg;
  let s = `<rect x="20" y="14" width="6" height="18" rx="3" fill="${TV.accent}"/>`;
  s += T(34, 29.5, kicker, {
    size: 14.5,
    weight: 700,
    fill: TV.accent,
    spacing: 0.6,
    upper: true,
    mono: true,
  });
  const kw = textW(kicker, 14.5) + kicker.length * 0.6;
  const sx = 34 + kw + 20;
  s += `<circle cx="${n(sx - 9)}" cy="24.5" r="2" fill="var(--muted)" opacity="0.6"/>`;
  s += T(sx, 29, spec, { size: 11.5, weight: 550, fill: 'var(--muted)', mono: true });
  const specEnd = sx + textW(spec, 11.5);
  const legendW = legend.reduce((sum, item) => sum + textW(item.label, 10.5) + 30, 0);
  const legendStart = 982 - legendW;
  if (legend.length === 0 || specEnd > legendStart - 10) return s;
  let x = 982;
  for (let i = legend.length - 1; i >= 0; i -= 1) {
    const item = legend[i]!;
    const tw = textW(item.label, 10.5);
    x -= tw;
    s += T(x, 29, item.label, { size: 10.5, weight: 600, fill: 'var(--muted)' });
    x -= 13;
    s += `<circle cx="${n(x)}" cy="24.5" r="4" fill="${TV[item.tone]}"/>`;
    x -= 17;
  }
  return s;
}

function railW(chips: Chip[] | undefined, y = 640) {
  if (!chips || chips.length === 0) return '';
  let size = 11;
  let px = 10;
  let h = 23;
  let gap = 8;
  const measure = () =>
    chips.reduce((sum, c) => sum + Math.ceil(textW(c.text, size) + px * 2), 0) +
    gap * (chips.length - 1);
  let total = measure();
  if (total > 964) {
    size = 10.5;
    px = 8;
    gap = 6;
    total = measure();
  }
  let x = Math.max(16, (W - total) / 2);
  let s = '';
  for (const c of chips) {
    const w = Math.ceil(textW(c.text, size) + px * 2);
    s += `<rect x="${n(x)}" y="${n(y - h / 2)}" width="${w}" height="${h}" rx="6" fill="${mix(c.tone, 9)}" stroke="${mix(c.tone, 42, 'var(--border)')}" stroke-width="1.1"/>`;
    s += T(x + w / 2, y + size * 0.36, c.text, {
      size,
      weight: 700,
      fill: TV[c.tone] ?? c.tone,
      anchor: 'middle',
    });
    x += w + gap;
  }
  return s;
}

/* ------------------------------------------------------------------ */
/*  Wide architecture map (steps 1, 3, 4, 5, 6, 7, 8)                  */
/* ------------------------------------------------------------------ */

const P = {
  ue: { x: 82, y: 300 },
  nb1: { x: 236, y: 186 },
  nb2: { x: 236, y: 510 },
  rnc1: { x: 396, y: 300 },
  rnc2: { x: 396, y: 510 },
  msc: { x: 592, y: 166 },
  pstn: { x: 852, y: 166 },
  hlr: { x: 618, y: 314 },
  sgsn: { x: 566, y: 492 },
  ggsn: { x: 716, y: 492 },
  net: { x: 866, y: 492 },
};

const NODES: Record<string, NodeOptions> = {
  ue: { x: 82, y: 300, iconName: 'phone', title: 'UE', sub: 'USIM + ME', tone: 'accent' },
  nb1: {
    x: 236,
    y: 186,
    iconName: 'tower',
    title: 'Node B 1',
    sub: 'base station',
    tone: 'accent',
  },
  nb2: {
    x: 236,
    y: 510,
    iconName: 'tower',
    title: 'Node B 2',
    sub: 'base station',
    tone: 'accent',
  },
  rnc1: {
    x: 396,
    y: 300,
    iconName: 'controller',
    title: 'RNC 1',
    sub: 'Radio Net Ctrl',
    tone: 'accent',
  },
  rnc2: {
    x: 396,
    y: 510,
    iconName: 'controller',
    title: 'RNC 2',
    sub: 'Radio Net Ctrl',
    tone: 'accent',
  },
  msc: {
    x: 592,
    y: 166,
    iconName: 'switch',
    title: 'MSC / VLR',
    sub: 'circuit domain',
    tone: 'cs',
  },
  pstn: { x: 852, y: 166, iconName: 'building', title: 'PSTN', sub: 'voice', tone: 'cs' },
  hlr: {
    x: 618,
    y: 314,
    iconName: 'database',
    title: 'HLR / AuC',
    sub: 'shared with GSM · subscriber data',
    tone: 'shared',
    sideLabel: true,
  },
  sgsn: { x: 566, y: 492, iconName: 'router', title: 'SGSN', sub: 'packet domain', tone: 'ps' },
  ggsn: { x: 716, y: 492, iconName: 'gateway', title: 'GGSN', sub: 'to Internet', tone: 'ps' },
  net: { x: 866, y: 492, iconName: 'internet', title: 'Internet', sub: 'PDN', tone: 'ps' },
};

const LINKS: Record<
  string,
  {
    a: keyof typeof P;
    b: keyof typeof P;
    tone: string;
    label: string;
    dashed?: boolean;
    labelAt?: number;
  }
> = {
  uu: { a: 'ue', b: 'nb1', tone: 'accent', label: 'Uu' },
  iub1: { a: 'nb1', b: 'rnc1', tone: 'accent', label: 'Iub' },
  uu2: { a: 'ue', b: 'nb2', tone: 'accent', label: 'Uu' },
  iub2: { a: 'nb2', b: 'rnc2', tone: 'accent', label: 'Iub' },
  iur: { a: 'rnc2', b: 'rnc1', tone: 'accent', label: 'Iur', dashed: true },
  iucs: { a: 'rnc1', b: 'msc', tone: 'cs', label: 'Iu-CS', labelAt: 0.58 },
  iups: { a: 'rnc1', b: 'sgsn', tone: 'ps', label: 'Iu-PS', labelAt: 0.68 },
  voice: { a: 'msc', b: 'pstn', tone: 'cs', label: 'voice' },
  gn: { a: 'sgsn', b: 'ggsn', tone: 'ps', label: 'Gn' },
  gi: { a: 'ggsn', b: 'net', tone: 'ps', label: 'Gi' },
  hcs: { a: 'hlr', b: 'msc', tone: 'shared', label: '', dashed: true },
  hps: { a: 'hlr', b: 'sgsn', tone: 'shared', label: '', dashed: true },
};

const ZONES = {
  utran: { x: 16, y: 56, w: 452, h: 566, label: 'UTRAN · NODE B + RNC', tone: 'accent' },
  core: { x: 480, y: 56, w: 504, h: 566, label: 'CORE NETWORK', tone: 'muted' },
  cs: { x: 492, y: 80, w: 480, h: 172, label: 'CS DOMAIN · CIRCUIT-SWITCHED', tone: 'cs' },
  shared: { x: 492, y: 262, w: 480, h: 106, label: '', tone: 'shared' },
  ps: { x: 492, y: 378, w: 480, h: 232, label: 'PS DOMAIN · PACKET-SWITCHED', tone: 'ps' },
};

const DEFAULT_GLOWS = [
  { tone: 'accent', cx: '22%', cy: '46%', r: '56%', op: 0.09 },
  { tone: 'cs', cx: '84%', cy: '15%', r: '42%', op: 0.07 },
  { tone: 'ps', cx: '84%', cy: '84%', r: '46%', op: 0.07 },
];

function archW(ctx: Context, cfg: SceneConfig) {
  const z = cfg.zones || {};
  const lc = cfg.links || {};
  const nc = cfg.nodes || {};
  const glows = cfg.glows || DEFAULT_GLOWS;
  const zs = (key: string) => z[key] ?? 'normal';

  let s = backdrop(ctx, W, H, glows);
  s += markers(ctx.u);
  s += headerW(ctx, cfg);

  // zones
  if (zs('utran') !== 'hidden') {
    s += zoneBox({
      ...ZONES.utran,
      state: zs('utran'),
      label: cfg.utranLabel ?? ZONES.utran.label,
    });
  }
  if (zs('core') !== 'hidden') {
    s += zoneBox({
      ...ZONES.core,
      state: zs('core'),
      rx: 20,
      label: cfg.coreLabel ?? ZONES.core.label,
      labelX: 496,
      labelY: 73,
      labelSize: 10,
    });
    for (const key of ['cs', 'shared', 'ps'] as const) {
      if (zs(key) === 'hidden') continue;
      const zz = ZONES[key];
      const label =
        key === 'shared'
          ? ''
          : key === 'cs'
            ? (cfg.csLabel ?? zz.label)
            : (cfg.psLabel ?? zz.label);
      s += zoneBox({
        ...zz,
        state: zs(key),
        rx: 16,
        label,
        labelY: key === 'cs' ? 100 : zz.y + 22,
      });
    }
  }

  // links: lines below packets, pills above packets
  let lines = '';
  let pills = '';
  for (const id of Object.keys(LINKS)) {
    const def = LINKS[id]!;
    const c = lc[id] || {};
    const state = c.state ?? 'hidden';
    if (state === 'hidden') continue;
    const a = P[def.a];
    const b = P[def.b];
    const tone = c.tone ?? def.tone;
    lines += linkLine(ctx, {
      a,
      b,
      tone,
      state,
      dashed: c.dashed ?? def.dashed,
      arrow: c.arrow,
      both: c.both,
      padA: c.padA ?? 40,
      padB: c.padB ?? 42,
      march: c.march,
    });
    const active = state === 'active' || state === 'flow';
    const label = c.label ?? def.label;
    if (label && (active || c.showPill)) {
      pills += linkPill(a, b, label, {
        t: c.labelAt ?? def.labelAt ?? 0.5,
        tone,
        active: c.pillActive ?? active,
        size: c.pillSize ?? 10.5,
        h: c.pillH ?? 20,
      });
    }
  }

  // flows
  let flows = '';
  for (const f of cfg.flows || []) {
    const pts = f.pts.map((key) => (typeof key === 'string' ? P[key] : key));
    flows += flowChain(ctx, pts, f.tone, {
      count: f.count ?? 2,
      T: f.T ?? ctx.T,
      phase: f.phase ?? 0,
      r: f.r ?? 5,
      staticFrac: f.staticFrac ?? 0.5,
    });
  }

  // nodes
  let nodes = '';
  for (const key of Object.keys(NODES)) {
    const def = NODES[key]!;
    const c = nc[key];
    const state = typeof c === 'string' ? c : (c?.state ?? 'normal');
    if (state === 'hidden') continue;
    const over = typeof c === 'object' && c ? c : {};
    nodes += nodeTile({
      ...def,
      ...over,
      state,
      tone: over.tone ?? def.tone,
      title: over.title ?? def.title,
      sub: over.sub ?? def.sub,
      titleTone: over.titleTone,
      titleSize: over.titleSize,
      subSize: over.subSize,
      sideLabel: over.sideLabel ?? def.sideLabel,
    });
  }

  s += `<g class="g3-fade">${lines}</g>${flows}${pills}${nodes}`;
  s += cfg.overlays || '';
  s += railW(cfg.rail);
  return s;
}

/* ------------------------------------------------------------------ */
/*  Wide scenes                                                        */
/* ------------------------------------------------------------------ */

function w1(ctx: Context) {
  const period = ctx.T;
  return archW(ctx, {
    ...SCENES[0]!,
    zones: { utran: 'active', core: 'normal', cs: 'active', shared: 'normal', ps: 'active' },
    nodes: {
      ue: 'active',
      nb1: 'active',
      rnc1: 'active',
      nb2: 'normal',
      rnc2: 'normal',
      msc: 'active',
      pstn: 'active',
      hlr: 'normal',
      sgsn: 'active',
      ggsn: 'active',
      net: 'active',
    },
    links: {
      uu: { state: 'active' },
      iub1: { state: 'active' },
      iub2: { state: 'base', showPill: true },
      iur: { state: 'flow' },
      iucs: { state: 'active' },
      iups: { state: 'active' },
      voice: { state: 'active' },
      gn: { state: 'active' },
      gi: { state: 'active' },
      hcs: { state: 'base' },
      hps: { state: 'base' },
    },
    flows: [
      { pts: ['ue', 'nb1', 'rnc1'], tone: 'accent', count: 2, T: period },
      { pts: ['rnc1', 'msc', 'pstn'], tone: 'cs', count: 2, T: period },
      { pts: ['rnc1', 'sgsn', 'ggsn', 'net'], tone: 'ps', count: 2, T: period },
    ],
    overlays: T(506, 600, 'SGSN: mobility + session · GGSN: gateway to the Internet', {
      size: 11.5,
      weight: 550,
      fill: 'var(--muted)',
    }),
  });
}

function w3(ctx: Context) {
  const overlays = `
    ${frame(30, 70, 422, 56, { tone: 'accent', active: true })}
    ${T(46, 92, 'RNS · RADIO NETWORK SUBSYSTEM', { size: 9.8, weight: 700, fill: TV.accent, spacing: 1.1, upper: true, mono: true })}
    ${T(46, 112, 'RNS 1 = RNC 1 + Node B 1  ·  RNS 2 = RNC 2 + Node B 2', { size: 11.5, weight: 600, fill: 'var(--text)' })}
    ${frame(24, 444, 164, 160, { tone: 'accent', active: true })}
    ${T(38, 466, 'RNC ROLE', { size: 9.8, weight: 700, fill: TV.accent, spacing: 1.1, upper: true, mono: true })}
    ${T(38, 488, 'radio resource', { size: 11.5, weight: 600, fill: 'var(--text)' })}
    ${T(38, 505, 'control', { size: 11.5, weight: 600, fill: 'var(--text)' })}
    ${T(38, 525, 'admission control', { size: 10.5, weight: 550, fill: 'var(--muted)' })}
    ${T(38, 541, 'handover decisions', { size: 10.5, weight: 550, fill: 'var(--muted)' })}
    ${T(38, 557, 'with UE signalling', { size: 10.5, weight: 550, fill: 'var(--muted)' })}
    ${T(38, 586, 'UTRAN = all RNSs', { size: 10.5, weight: 700, fill: TV.accent, mono: true })}
  `;
  return archW(ctx, {
    ...SCENES[2]!,
    zones: { utran: 'active', core: 'dim', cs: 'dim', shared: 'dim', ps: 'dim' },
    nodes: {
      ue: 'dim',
      nb1: 'active',
      nb2: 'active',
      rnc1: 'active',
      rnc2: 'active',
      msc: 'dim',
      pstn: 'dim',
      hlr: 'dim',
      sgsn: 'dim',
      ggsn: 'dim',
      net: 'dim',
    },
    links: {
      uu: { state: 'dim' },
      iub1: { state: 'active' },
      iub2: { state: 'active' },
      iur: { state: 'active' },
      iucs: { state: 'dim' },
      iups: { state: 'dim' },
    },
    flows: [
      { pts: ['nb1', 'rnc1'], tone: 'accent', count: 2 },
      { pts: ['nb2', 'rnc2'], tone: 'accent', count: 2 },
      { pts: ['rnc2', 'rnc1'], tone: 'accent', count: 2 },
    ],
    overlays,
  });
}

function w4(ctx: Context) {
  const overlays = `
    ${frame(30, 94, 156, 116, { tone: 'cs', active: true })}
    ${T(44, 116, 'CIRCUIT-SWITCHED', { size: 9.8, weight: 700, fill: TV.cs, spacing: 0.9, upper: true, mono: true })}
    ${T(44, 137, 'Voice path', { size: 13, weight: 700, fill: 'var(--text)' })}
    ${T(44, 157, 'resources reserved', { size: 11, weight: 550, fill: 'var(--muted)' })}
    ${T(44, 173, 'at connection', { size: 11, weight: 550, fill: 'var(--muted)' })}
    ${T(44, 189, 'setup', { size: 11, weight: 550, fill: 'var(--muted)' })}
  `;
  return archW(ctx, {
    ...SCENES[3]!,
    zones: { utran: 'normal', core: 'normal', cs: 'active', shared: 'dim', ps: 'dim' },
    nodes: {
      ue: 'active',
      nb1: 'active',
      rnc1: 'active',
      nb2: 'dim',
      rnc2: 'dim',
      msc: 'active',
      pstn: 'active',
      hlr: 'dim',
      sgsn: 'dim',
      ggsn: 'dim',
      net: 'dim',
    },
    links: {
      uu: { state: 'active' },
      iub1: { state: 'active' },
      iucs: { state: 'active' },
      voice: { state: 'active' },
      iups: { state: 'dim' },
      gn: { state: 'dim' },
      gi: { state: 'dim' },
      iub2: { state: 'dim' },
      iur: { state: 'dim' },
      hcs: { state: 'dim' },
      hps: { state: 'dim' },
    },
    flows: [
      { pts: ['ue', 'nb1', 'rnc1'], tone: 'accent', count: 2 },
      { pts: ['rnc1', 'msc', 'pstn'], tone: 'cs', count: 2 },
    ],
    overlays,
  });
}

function w5(ctx: Context) {
  const overlays = `
    ${T(960, 396, 'packet-switched · GPRS components', { size: 11, weight: 550, fill: 'var(--muted)', anchor: 'end' })}
    ${T(506, 600, 'SGSN: mobility + session · GGSN: gateway to the Internet', { size: 11.5, weight: 550, fill: 'var(--muted)' })}
  `;
  return archW(ctx, {
    ...SCENES[4]!,
    zones: { utran: 'normal', core: 'normal', cs: 'dim', shared: 'active', ps: 'active' },
    nodes: {
      ue: 'active',
      nb1: 'active',
      rnc1: 'active',
      nb2: 'dim',
      rnc2: 'dim',
      msc: 'dim',
      pstn: 'dim',
      hlr: 'active',
      sgsn: 'active',
      ggsn: 'active',
      net: 'active',
    },
    links: {
      uu: { state: 'active' },
      iub1: { state: 'active' },
      iups: { state: 'active' },
      gn: { state: 'active' },
      gi: { state: 'active' },
      hps: { state: 'flow' },
      hcs: { state: 'dim' },
      iub2: { state: 'dim' },
      iur: { state: 'dim' },
      iucs: { state: 'dim' },
    },
    flows: [
      { pts: ['ue', 'nb1', 'rnc1'], tone: 'accent', count: 2 },
      { pts: ['rnc1', 'sgsn', 'ggsn', 'net'], tone: 'ps', count: 2 },
      { pts: ['hlr', 'sgsn'], tone: 'shared', count: 1, r: 3.8, halo: 1.7 },
    ],
    overlays,
  });
}

function w6(ctx: Context) {
  const overlays = `
    <path d="M430 510 H450 V300 H430" fill="none" stroke="${TV.accent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#${ctx.u}-arr-accent)"/>
    ${pill(442, 405, 'Iur', { tone: 'accent', active: true, anchor: 'end' })}
    ${pill(396, 248, 'SRNC · serving', { tone: 'hot', active: true, size: 10, h: 21 })}
    ${pill(396, 598, 'DRNC · drift', { tone: 'hot', active: true, size: 10, h: 21 })}
    ${frame(30, 70, 422, 54, { tone: 'hot', active: true })}
    ${T(46, 92, 'SOFT HANDOVER · SEVERAL CELLS AT ONCE', { size: 9.8, weight: 700, fill: TV.hot, spacing: 1.1, upper: true, mono: true })}
    ${T(46, 112, 'Several Node Bs at once — no break in the call', { size: 11.5, weight: 600, fill: 'var(--text)' })}
    ${frame(26, 446, 146, 158, { tone: 'hot', active: true })}
    ${T(40, 468, 'ACTIVE SET', { size: 9.8, weight: 700, fill: TV.hot, spacing: 1.1, upper: true, mono: true })}
    ${T(40, 489, 'up to 3 cells', { size: 12.5, weight: 700, fill: 'var(--text)' })}
    ${T(40, 510, '1A add · 1B drop', { size: 11, weight: 550, fill: 'var(--muted)' })}
    ${T(40, 526, '1C replace', { size: 11, weight: 550, fill: 'var(--muted)' })}
    ${T(40, 547, 'CPICH Ec/N0', { size: 11, weight: 600, fill: 'var(--text)' })}
    ${T(40, 563, 'thresholds', { size: 11, weight: 550, fill: 'var(--muted)' })}
    ${T(40, 586, 'soft: Node Bs', { size: 10.5, weight: 600, fill: TV.accent, mono: true })}
    ${T(40, 599, 'softer: sectors', { size: 10.5, weight: 600, fill: TV.accent, mono: true })}
  `;
  return archW(ctx, {
    ...SCENES[5]!,
    zones: { utran: 'active', core: 'normal', cs: 'normal', shared: 'dim', ps: 'normal' },
    nodes: {
      ue: 'active',
      nb1: 'active',
      nb2: 'active',
      msc: 'normal',
      pstn: 'dim',
      hlr: 'dim',
      sgsn: 'normal',
      ggsn: 'dim',
      net: 'dim',
      rnc1: { state: 'active', title: 'RNC 1', sub: 'combines → CN', subSize: 11 },
      rnc2: { state: 'active', title: 'RNC 2', sub: 'forwards via Iur', subSize: 11 },
    },
    links: {
      uu: { state: 'active' },
      uu2: { state: 'active' },
      iub1: { state: 'active' },
      iub2: { state: 'active' },
      iur: { state: 'hidden' },
      iucs: { state: 'active' },
      iups: { state: 'active' },
      gn: { state: 'dim' },
      gi: { state: 'dim' },
    },
    flows: [
      { pts: ['ue', 'nb1', 'rnc1'], tone: 'accent', count: 2 },
      {
        pts: ['ue', 'nb2', 'rnc2', { x: 450, y: 510 }, { x: 450, y: 300 }, 'rnc1'],
        tone: 'accent',
        count: 2,
      },
      { pts: ['rnc1', 'msc'], tone: 'cs', count: 1 },
      { pts: ['rnc1', 'sgsn'], tone: 'ps', count: 1 },
    ],
    overlays,
  });
}

function w7(ctx: Context) {
  const period = ctx.T * 0.86;
  // evolution strip (replaces the CS lane content)
  const evo = [
    {
      rel: 'R99',
      name: 'UMTS',
      value: '384 kbps',
      sub: 'up / down',
      rate: 384,
      tone: 'accent',
      note: 'baseline 3G',
    },
    {
      rel: 'R5',
      name: 'HSDPA',
      value: '14.4 Mbps',
      sub: 'downlink',
      rate: 14400,
      tone: 'ps',
      note: 'fast scheduling',
    },
    {
      rel: 'R6',
      name: 'HSUPA',
      value: '5.76 Mbps',
      sub: 'uplink',
      rate: 5760,
      tone: 'ps',
      note: 'enhanced uplink',
    },
    {
      rel: 'R7+',
      name: 'HSPA+',
      value: '21–42',
      sub: 'Mbps downlink',
      rate: 42000,
      tone: 'hot',
      note: '64QAM · MIMO',
    },
  ];
  let strip = T(500, 87, '3G EVOLUTION · HSPA AND HSPA+', {
    size: 10,
    weight: 700,
    fill: TV.accent,
    spacing: 1.2,
    upper: true,
    mono: true,
  });
  strip += T(962, 87, 'peak rates · log-scale bars', {
    size: 9.5,
    weight: 550,
    fill: 'var(--muted)',
    anchor: 'end',
  });
  evo.forEach((e, i) => {
    const x = 500 + i * 117;
    const y = 96;
    const w = 110;
    const h = 148;
    const frac = clamp((Math.log10(e.rate) - 2.3) / 2.4, 0.07, 0.97);
    strip += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${i === 3 ? mix(e.tone, 7) : 'var(--panel)'}" stroke="${i === 3 ? mix(e.tone, 55, 'var(--border)') : 'var(--border)'}" stroke-width="${i === 3 ? 1.5 : 1.1}"/>`;
    strip += T(x + 10, y + 20, e.rel, {
      size: 10,
      weight: 700,
      fill: TV[e.tone],
      spacing: 0.8,
      mono: true,
    });
    strip += T(x + 10, y + 42, e.name, { size: 16, weight: 700, fill: 'var(--text)' });
    strip += T(x + 10, y + 70, e.value, {
      size: e.value.length > 8 ? 15 : 16,
      weight: 700,
      fill: TV[e.tone],
    });
    strip += T(x + 10, y + 87, e.sub, { size: 9.5, weight: 550, fill: 'var(--muted)' });
    strip += `<rect x="${x + 10}" y="${y + 102}" width="90" height="5" rx="2.5" fill="color-mix(in srgb, var(--border) 45%, transparent)"/>`;
    strip += `<rect x="${x + 10}" y="${y + 102}" width="${n(90 * frac)}" height="5" rx="2.5" fill="${TV[e.tone]}"/>`;
    strip += T(x + 10, y + 128, e.note, { size: 9.5, weight: 600, fill: 'var(--muted)' });
  });

  // TTI slots in the HSPA banner
  let slots = '';
  const sx = 44;
  const sy = 112;
  for (let i = 0; i < 6; i += 1) {
    slots += `<rect x="${sx + i * 61}" y="${sy}" width="55" height="11" rx="3" fill="${mix('hot', i % 2 ? 10 : 22)}" stroke="${mix('hot', 40, 'var(--border)')}" stroke-width="1"/>`;
  }
  if (ctx.anim) {
    slots += `<rect x="${sx}" y="${sy - 2}" width="55" height="15" rx="4" fill="none" stroke="${TV.hot}" stroke-width="1.8"><animate attributeName="x" values="${sx};${sx + 61};${sx + 122};${sx + 183};${sx + 244};${sx + 305};${sx}" dur="${(ctx.T * 0.8).toFixed(2)}s" repeatCount="indefinite"/></rect>`;
  } else {
    slots += `<rect x="${sx + 61}" y="${sy - 2}" width="55" height="15" rx="4" fill="none" stroke="${TV.hot}" stroke-width="1.8"/>`;
  }

  const overlays = `
    ${frame(30, 68, 422, 74, { tone: 'hot', active: true })}
    ${T(46, 88, 'UTRAN · HSDPA · FAST SCHEDULING AT THE NODE B', { size: 9.8, weight: 700, fill: TV.hot, spacing: 1.1, upper: true, mono: true })}
    ${T(46, 105, '2 ms TTI · adaptive QPSK / 16QAM · HARQ', { size: 11.5, weight: 600, fill: 'var(--text)' })}
    ${slots}
    ${T(422, 136, '2 ms', { size: 9.5, weight: 700, fill: TV.hot, anchor: 'end', mono: true })}
    ${strip}
    ${T(506, 600, 'SGSN: mobility + session · GGSN: gateway to the Internet', { size: 11.5, weight: 550, fill: 'var(--muted)' })}
  `;
  return archW(ctx, {
    ...SCENES[6]!,
    utranLabel: '',
    glows: [
      { tone: 'hot', cx: '24%', cy: '34%', r: '46%', op: 0.08 },
      { tone: 'ps', cx: '84%', cy: '84%', r: '46%', op: 0.08 },
      { tone: 'accent', cx: '78%', cy: '18%', r: '44%', op: 0.06 },
    ],
    zones: { utran: 'active', core: 'normal', cs: 'hidden', shared: 'hidden', ps: 'active' },
    coreLabel: 'CORE NETWORK',
    nodes: {
      ue: 'active',
      nb1: { state: 'active', tone: 'hot', sub: 'schedules · 2 ms TTI' },
      rnc1: 'active',
      nb2: 'dim',
      rnc2: 'dim',
      sgsn: 'active',
      ggsn: 'active',
      net: 'active',
      msc: 'hidden',
      pstn: 'hidden',
      hlr: 'hidden',
    },
    links: {
      uu: { state: 'active' },
      iub1: { state: 'active' },
      iups: { state: 'active' },
      gn: { state: 'active' },
      gi: { state: 'active' },
      iub2: { state: 'dim' },
      iur: { state: 'dim' },
    },
    flows: [
      { pts: ['ue', 'nb1', 'rnc1'], tone: 'accent', count: 2, T: period },
      { pts: ['rnc1', 'sgsn', 'ggsn', 'net'], tone: 'ps', count: 2, T: period },
    ],
    overlays,
  });
}

function w8(ctx: Context) {
  const overlays = `
    ${frame(30, 70, 422, 60, { tone: 'accent', active: true })}
    ${T(46, 91, 'WHAT CHANGED FROM 2G', { size: 9.8, weight: 700, fill: TV.accent, spacing: 1.1, upper: true, mono: true })}
    ${T(46, 110, 'Access: FDMA + TDMA → WCDMA (5 MHz)', { size: 11.5, weight: 600, fill: 'var(--text)' })}
    ${T(46, 124, 'Radio nodes: BTS + BSC → Node B + RNC', { size: 11.5, weight: 600, fill: 'var(--text)' })}
    ${frame(24, 444, 166, 160, { tone: 'hot', active: true })}
    ${T(38, 466, 'HANDOVER · SECURITY', { size: 9.8, weight: 700, fill: TV.hot, spacing: 1.1, upper: true, mono: true })}
    ${T(38, 487, 'Hard → soft + hard', { size: 12, weight: 700, fill: 'var(--text)' })}
    ${T(38, 509, 'One-way auth, A5 →', { size: 11, weight: 550, fill: 'var(--muted)' })}
    ${T(38, 525, 'mutual auth. +', { size: 11, weight: 550, fill: 'var(--muted)' })}
    ${T(38, 541, 'integrity (KASUMI)', { size: 11, weight: 550, fill: 'var(--muted)' })}
    ${T(38, 570, '2G: voice, SMS,', { size: 10.5, weight: 550, fill: 'var(--muted)' })}
    ${T(38, 585, 'basic data', { size: 10.5, weight: 550, fill: 'var(--muted)' })}
    ${T(962, 100, 'Same domains, evolved (Iu)', { size: 11, weight: 600, fill: 'var(--text)', anchor: 'end' })}
    ${T(962 - textW('Same domains, evolved (Iu)', 11) - 10, 100, 'CORE', { size: 9.5, weight: 700, fill: TV.shared, spacing: 0.9, upper: true, mono: true, anchor: 'end' })}
    ${T(506, 585, 'Data rate: 9.6 kbps–~474 kbps → 384 kbps–42 Mbps', { size: 11.5, weight: 600, fill: 'var(--text)' })}
    ${T(506, 601, 'Services: voice, SMS, basic data → video, broadband browsing', { size: 11, weight: 550, fill: 'var(--muted)' })}
  `;
  return archW(ctx, {
    ...SCENES[7]!,
    zones: { utran: 'active', core: 'normal', cs: 'active', shared: 'normal', ps: 'active' },
    nodes: {
      ue: 'active',
      nb1: 'active',
      rnc1: 'active',
      nb2: 'normal',
      rnc2: 'normal',
      msc: 'normal',
      pstn: 'normal',
      hlr: 'normal',
      sgsn: 'normal',
      ggsn: 'normal',
      net: 'normal',
    },
    links: {
      uu: { state: 'active' },
      iub1: { state: 'active' },
      iub2: { state: 'base', showPill: true },
      iur: { state: 'flow' },
      iucs: { state: 'active' },
      iups: { state: 'active' },
      voice: { state: 'active' },
      gn: { state: 'active' },
      gi: { state: 'active' },
      hcs: { state: 'base' },
      hps: { state: 'base' },
    },
    flows: [
      { pts: ['ue', 'nb1', 'rnc1'], tone: 'accent', count: 2 },
      { pts: ['rnc1', 'msc', 'pstn'], tone: 'cs', count: 2 },
      { pts: ['rnc1', 'sgsn', 'ggsn', 'net'], tone: 'ps', count: 2 },
    ],
    overlays,
  });
}

/* ------------------------------------------------------------------ */
/*  Wide step 2 — Uu / WCDMA air interface (dedicated scene)           */
/* ------------------------------------------------------------------ */

function w2(ctx: Context) {
  const period = ctx.T * 0.62;
  const heights = [
    10, 20, 8, 16, 24, 12, 18, 8, 22, 14, 10, 26, 12, 18, 8, 20, 16, 24, 10, 14, 22, 8, 18, 26, 12,
    10, 20, 16, 8, 24, 14, 18,
  ];
  let s = backdrop(ctx, W, H, [
    { tone: 'accent', cx: '50%', cy: '56%', r: '62%', op: 0.1 },
    { tone: 'ps', cx: '86%', cy: '12%', r: '36%', op: 0.05 },
    { tone: 'hot', cx: '12%', cy: '88%', r: '36%', op: 0.06 },
  ]);
  s += markers(ctx.u);
  s += headerW(ctx, SCENES[1]!);

  // UE and Node B
  s += nodeTile({
    x: 122,
    y: 388,
    size: 78,
    iconName: 'phone',
    title: 'UE',
    sub: 'USIM + ME',
    tone: 'accent',
    state: 'active',
    iconSize: 46,
  });
  s += nodeTile({
    x: 878,
    y: 388,
    size: 78,
    iconName: 'tower',
    title: 'Node B',
    sub: 'base station',
    tone: 'accent',
    state: 'active',
    iconSize: 46,
  });

  // carrier band
  const bx = 232;
  const bw = 536;
  const by = 364;
  const bh = 48;
  const midY = 388;
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="14" fill="${mix('accent', 8)}" stroke="${mix('accent', 46, 'var(--border)')}" stroke-width="1.6"/>`;
  s += linkLine(ctx, {
    a: { x: 122, y: 388 },
    b: { x: 232, y: 388 },
    tone: 'accent',
    state: 'active',
    padA: 46,
    padB: 4,
  });
  s += linkLine(ctx, {
    a: { x: 768, y: 388 },
    b: { x: 878, y: 388 },
    tone: 'accent',
    state: 'active',
    padA: 4,
    padB: 46,
  });

  if (ctx.anim) {
    for (let k = 0; k < 16; k += 1) {
      const h1 = heights[(k * 2) % heights.length]!;
      const h2 = heights[(k * 2 + 1) % heights.length]!;
      const p = k / 16;
      s += `<g><rect x="0" y="${n(-h1 / 2)}" width="7" height="${h1}" rx="2.5" fill="${TV.accent}" opacity="0.9"/><rect x="11" y="${n(-h2 / 2)}" width="7" height="${h2}" rx="2.5" fill="${TV.accent}" opacity="0.55"/><animateMotion data-motion="free" data-phase="${p.toFixed(4)}" path="M 248 388 L 752 388" dur="${period.toFixed(2)}s" begin="${(-p * period).toFixed(2)}s" repeatCount="indefinite"/></g>`;
    }
  } else {
    let x = 248;
    let i = 0;
    while (x < 750) {
      const h = heights[i % heights.length]!;
      s += `<rect x="${n(x)}" y="${n(midY - h / 2)}" width="7" height="${h}" rx="2.5" fill="${TV.accent}" opacity="${i % 3 === 1 ? 0.55 : 0.9}"/>`;
      x += 16;
      i += 1;
    }
  }
  s += T(500, 344, 'Uu · 5 MHz WCDMA carrier', {
    size: 15.5,
    weight: 700,
    fill: TV.accent,
    anchor: 'middle',
  });
  s += T(500, 438, '3.84 Mcps chip rate · frequency reuse = 1 (same carrier in every cell)', {
    size: 11.5,
    weight: 550,
    fill: 'var(--muted)',
    anchor: 'middle',
  });

  /* ---- card 1: spreading ---- */
  s += frame(58, 62, 428, 212, { tone: 'accent', active: true });
  s += T(76, 84, '1 · SPREADING', {
    size: 9.8,
    weight: 700,
    fill: TV.accent,
    spacing: 1.1,
    upper: true,
    mono: true,
  });
  s += T(76, 108, 'One user bit × a fast OVSF code', {
    size: 15.5,
    weight: 700,
    fill: 'var(--text)',
  });
  s += T(76, 143, 'USER BIT', {
    size: 9.5,
    weight: 700,
    fill: 'var(--muted)',
    spacing: 0.8,
    mono: true,
  });
  s += `<path d="M170 146 H184 V134 H272 V146 H286" fill="none" stroke="${TV.hot}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
  s += T(76, 170, 'OVSF CODE', {
    size: 9.5,
    weight: 700,
    fill: 'var(--muted)',
    spacing: 0.8,
    mono: true,
  });
  for (let j = 0; j < 12; j += 1) {
    const h = j % 2 === 0 ? 16 : 7;
    s += `<rect x="${n(170 + j * 9.4)}" y="${n(166 - h / 2)}" width="6.6" height="${h}" rx="2" fill="${TV.accent}" opacity="${j % 2 === 0 ? 0.95 : 0.5}"/>`;
  }
  s += T(290, 170, '12.2k voice → PG ≈ 25 dB', { size: 9.5, weight: 550, fill: 'var(--muted)' });
  s += T(76, 200, 'SPREAD', {
    size: 9.5,
    weight: 700,
    fill: 'var(--muted)',
    spacing: 0.8,
    mono: true,
  });
  const clipId = `${ctx.u}-clipA`;
  const pat = [8, 18, 12, 24, 10, 20, 14, 22];
  if (ctx.anim) {
    s += `<defs><clipPath id="${clipId}"><rect x="170" y="178" width="286" height="28" rx="5"/></clipPath></defs>`;
    let chips = '';
    for (let x = 170; x < 170 + 286 + 104; x += 13) {
      const h = pat[Math.round((x - 170) / 13) % pat.length]!;
      chips += `<rect x="${n(x)}" y="${n(192 - h / 2)}" width="8.5" height="${h}" rx="2.4" fill="${TV.accent}" opacity="${Math.round((x - 170) / 13) % 3 === 1 ? 0.55 : 0.92}"/>`;
    }
    s += `<g clip-path="url(#${clipId})"><g>${chips}<animateTransform attributeName="transform" type="translate" from="0 0" to="-104 0" dur="${(1.05 / ctx.speed).toFixed(2)}s" repeatCount="indefinite"/></g></g>`;
  } else {
    for (let x = 170; x < 452; x += 13) {
      const h = pat[Math.round((x - 170) / 13) % pat.length]!;
      s += `<rect x="${n(x)}" y="${n(192 - h / 2)}" width="8.5" height="${h}" rx="2.4" fill="${TV.accent}" opacity="${Math.round((x - 170) / 13) % 3 === 1 ? 0.55 : 0.92}"/>`;
    }
  }
  s += T(76, 226, 'Each user bit is multiplied by a fast code (OVSF) to widen', {
    size: 11,
    weight: 550,
    fill: 'var(--muted)',
  });
  s += T(76, 242, 'bandwidth to 5 MHz; a used code blocks its children.', {
    size: 11,
    weight: 550,
    fill: 'var(--muted)',
  });

  /* ---- card 2: scrambling ---- */
  s += frame(514, 62, 428, 212, { tone: 'shared', active: true });
  s += T(532, 84, '2 · SCRAMBLING', {
    size: 9.8,
    weight: 700,
    fill: TV.shared,
    spacing: 1.1,
    upper: true,
    mono: true,
  });
  s += T(532, 108, 'Codes separate cells and users', {
    size: 15.5,
    weight: 700,
    fill: 'var(--text)',
  });
  s += T(532, 144, 'DOWNLINK · CELLS', {
    size: 9.5,
    weight: 700,
    fill: 'var(--muted)',
    spacing: 0.8,
    mono: true,
  });
  const mini = (x: number, y: number, label: string, variant: number, tone: string) => {
    let g = `<rect x="${x}" y="${y}" width="36" height="26" rx="6" fill="${mix(tone, 12)}" stroke="${mix(tone, 45, 'var(--border)')}" stroke-width="1.1"/>`;
    if (variant === 0)
      g += `<path d="M${x + 11} ${y + 6} v14 M${x + 18} ${y + 6} v14 M${x + 25} ${y + 6} v14" stroke="${TV[tone]}" stroke-width="2" stroke-linecap="round"/>`;
    else if (variant === 1)
      g += `<path d="M${x + 8} ${y + 9} h20 M${x + 8} ${y + 13} h20 M${x + 8} ${y + 17} h20" stroke="${TV[tone]}" stroke-width="2" stroke-linecap="round"/>`;
    else if (variant === 2)
      g += `<circle cx="${x + 12}" cy="${y + 13}" r="2.2" fill="${TV[tone]}"/><circle cx="${x + 18}" cy="${y + 13}" r="2.2" fill="${TV[tone]}"/><circle cx="${x + 24}" cy="${y + 13}" r="2.2" fill="${TV[tone]}"/>`;
    else if (variant === 3)
      g += `<path d="M${x + 10} ${y + 19} L${x + 26} ${y + 7} M${x + 10} ${y + 9} L${x + 26} ${y + 17}" stroke="${TV[tone]}" stroke-width="2" stroke-linecap="round"/>`;
    else
      g += `<path d="M${x + 18} ${y + 6} v14 M${x + 11} ${y + 13} h14" stroke="${TV[tone]}" stroke-width="2" stroke-linecap="round"/>`;
    g += T(x + 18, y + 39, label, {
      size: 9.5,
      weight: 600,
      fill: 'var(--muted)',
      anchor: 'middle',
      mono: true,
    });
    return g;
  };
  s +=
    mini(648, 128, 'cell A', 0, 'shared') +
    mini(694, 128, 'cell B', 1, 'shared') +
    mini(740, 128, 'cell C', 2, 'shared');
  s += T(790, 144, 'distinct codes', { size: 10.5, weight: 550, fill: 'var(--muted)' });
  s += T(532, 200, 'UPLINK · USERS', {
    size: 9.5,
    weight: 700,
    fill: 'var(--muted)',
    spacing: 0.8,
    mono: true,
  });
  s +=
    mini(648, 172, 'user 1', 3, 'ps') +
    mini(694, 172, 'user 2', 4, 'ps') +
    mini(740, 172, 'user 3', 0, 'ps');
  s += T(790, 188, 'distinct codes', { size: 10.5, weight: 550, fill: 'var(--muted)' });
  s += T(532, 226, 'Scrambling codes distinguish cells on the downlink and users', {
    size: 11,
    weight: 550,
    fill: 'var(--muted)',
  });
  s += T(532, 242, 'on the uplink; Gold sequences scramble the signal.', {
    size: 11,
    weight: 550,
    fill: 'var(--muted)',
  });

  /* ---- card 3: power control ---- */
  s += frame(58, 498, 428, 114, { tone: 'hot', active: true });
  s += T(76, 520, '3 · POWER CONTROL', {
    size: 9.8,
    weight: 700,
    fill: TV.hot,
    spacing: 1.1,
    upper: true,
    mono: true,
  });
  s += T(76, 544, 'Fast closed loop at 1500 Hz', { size: 15.5, weight: 700, fill: 'var(--text)' });
  s += T(76, 568, "Fights the near–far problem: each UE's", {
    size: 11,
    weight: 550,
    fill: 'var(--muted)',
  });
  s += T(76, 584, 'power is adjusted 1500 times per second.', {
    size: 11,
    weight: 550,
    fill: 'var(--muted)',
  });
  const bars = [10, 18, 12, 24, 15, 21, 10, 17];
  bars.forEach((h, i) => {
    s += `<rect x="${372 + i * 11}" y="${564 - h}" width="6.5" height="${h}" rx="2.5" fill="${TV.hot}" opacity="${i % 2 ? 0.55 : 0.9}"/>`;
  });
  s += `<path d="M368 566 H462" stroke="${mix('hot', 45, 'var(--border)')}" stroke-width="1.2" stroke-dasharray="3 4"/>`;
  s += T(372, 586, '1500 Hz loop', { size: 9.5, weight: 600, fill: 'var(--muted)', mono: true });

  /* ---- card 4: reuse = 1 ---- */
  s += frame(514, 498, 428, 114, { tone: 'accent', active: true });
  s += T(532, 520, '4 · FREQUENCY REUSE = 1', {
    size: 9.8,
    weight: 700,
    fill: TV.accent,
    spacing: 1.1,
    upper: true,
    mono: true,
  });
  s += T(532, 544, 'Same 5 MHz carrier in every cell', {
    size: 15.5,
    weight: 700,
    fill: 'var(--text)',
  });
  s += T(532, 568, 'Every cell reuses the same carrier;', {
    size: 11,
    weight: 550,
    fill: 'var(--muted)',
  });
  s += T(532, 584, 'capacity is interference-limited.', {
    size: 11,
    weight: 550,
    fill: 'var(--muted)',
  });
  s += `<circle cx="886" cy="552" r="22" fill="${mix('accent', 7)}" stroke="${mix('accent', 55, 'var(--border)')}" stroke-width="1.4"/>`;
  s += `<circle cx="908" cy="541" r="22" fill="${mix('accent', 7)}" stroke="${mix('accent', 55, 'var(--border)')}" stroke-width="1.4"/>`;
  s += `<circle cx="930" cy="552" r="22" fill="${mix('accent', 7)}" stroke="${mix('accent', 55, 'var(--border)')}" stroke-width="1.4"/>`;
  s += T(908, 545, '5 MHz', {
    size: 8.5,
    weight: 700,
    fill: TV.accent,
    anchor: 'middle',
    mono: true,
  });

  s += railW(SCENES[1]!.rail);
  return s;
}

/* ------------------------------------------------------------------ */
/*  Narrow helpers (mobile layout, 420 × 390)                          */
/* ------------------------------------------------------------------ */

function headerN(kicker: string, spec: string) {
  let s = `<rect x="10" y="7" width="4" height="14" rx="2" fill="${TV.accent}"/>`;
  s += T(19, 19, kicker, {
    size: 10.5,
    weight: 700,
    fill: TV.accent,
    spacing: 0.5,
    upper: true,
    mono: true,
  });
  s += T(410, 19, spec, { size: 9, weight: 600, fill: 'var(--muted)', anchor: 'end', mono: true });
  return s;
}

function nBase(ctx: Context, kicker: string, spec: string, glows?: Glow[]) {
  const g = glows || [
    { tone: 'accent', cx: '24%', cy: '34%', r: '70%', op: 0.09 },
    { tone: 'ps', cx: '80%', cy: '84%', r: '60%', op: 0.07 },
  ];
  return backdrop(ctx, NW, NH, g) + markers(ctx.u) + headerN(kicker, spec);
}

function nLine(
  ctx: Context,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  tone: string,
  o: { dashed?: boolean; active?: boolean; width?: number; arrow?: boolean; opacity?: number } = {},
) {
  const { dashed = false, active = true, width = active ? 2.2 : 1.6, arrow = true, opacity } = o;
  const color = active ? TV[tone] : 'color-mix(in srgb, var(--border) 80%, transparent)';
  return `<path d="M${n(x1)} ${n(y1)} L${n(x2)} ${n(y2)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${dashed ? ' stroke-dasharray="4 5"' : ''}${opacity !== undefined ? ` opacity="${opacity}"` : ''}${arrow && active ? ` marker-end="url(#${ctx.u}-arr-${tone})"` : ''}/>`;
}

function nPill(x: number, y: number, text: string, tone: string, active = true, anchor = 'start') {
  return pill(x, y, text, { tone, active, size: 9.5, h: 16, px: 6, rx: 5, anchor });
}

function nCard(
  x: number,
  y: number,
  w: number,
  h: number,
  tag: string,
  tone: string,
  active = true,
) {
  let s = frame(x, y, w, h, { tone, active, rx: 11, bar: false, shadow: false });
  s += T(x + 12, y + 19, tag, {
    size: 9,
    weight: 700,
    fill: TV[tone],
    spacing: 0.9,
    upper: true,
    mono: true,
  });
  return s;
}

/* ------------------------------------------------------------------ */
/*  Narrow scenes                                                      */
/* ------------------------------------------------------------------ */

function n1(ctx: Context) {
  const period = ctx.T;
  let s = nBase(ctx, SCENES[0]!.nkicker, SCENES[0]!.nspec, [
    { tone: 'accent', cx: '30%', cy: '26%', r: '66%', op: 0.09 },
    { tone: 'cs', cx: '16%', cy: '76%', r: '44%', op: 0.06 },
    { tone: 'ps', cx: '86%', cy: '78%', r: '48%', op: 0.07 },
  ]);

  // top chain
  const tx = 10;
  const tw = 400;
  s += nLine(ctx, 210, 64, 210, 88, 'accent');
  s += nLine(ctx, 210, 130, 210, 154, 'accent');
  s += flowChain(
    ctx,
    [
      { x: 210, y: 43 },
      { x: 210, y: 109 },
      { x: 210, y: 175 },
    ],
    'accent',
    { count: 2, T: period, r: 3.6 },
  );
  s += nPill(222, 76, 'Uu', 'accent');
  s += nPill(222, 142, 'Iub', 'accent');
  s += rowTile({
    x: tx,
    y: 22,
    w: tw,
    h: 42,
    iconName: 'phone',
    title: 'UE',
    sub: 'USIM + ME',
    tone: 'accent',
    state: 'active',
  });
  s += rowTile({
    x: tx,
    y: 88,
    w: tw,
    h: 42,
    iconName: 'tower',
    title: 'Node B 1',
    sub: 'base station',
    tone: 'accent',
    state: 'active',
  });
  s += rowTile({
    x: tx,
    y: 154,
    w: tw,
    h: 42,
    iconName: 'controller',
    title: 'RNC 1',
    sub: 'Radio Network Ctrl',
    tone: 'accent',
    state: 'active',
  });

  // split into CS and PS columns
  s += nLine(ctx, 210, 196, 107, 236, 'cs');
  s += nLine(ctx, 210, 196, 313, 236, 'ps');
  s += flowChain(
    ctx,
    [
      { x: 210, y: 175 },
      { x: 107, y: 260 },
      { x: 107, y: 312 },
    ],
    'cs',
    { count: 2, T: period, r: 3.6 },
  );
  s += flowChain(
    ctx,
    [
      { x: 210, y: 175 },
      { x: 313, y: 260 },
      { x: 313, y: 312 },
      { x: 313, y: 362 },
    ],
    'ps',
    { count: 2, T: period, r: 3.6 },
  );
  s += nPill(150, 212, 'Iu-CS', 'cs', true, 'middle');
  s += nPill(270, 212, 'Iu-PS', 'ps', true, 'middle');

  // column labels
  s += T(12, 230, 'CS · VOICE', { size: 9.5, weight: 700, fill: TV.cs, spacing: 0.9, mono: true });
  s += T(218, 230, 'PS · DATA', { size: 9.5, weight: 700, fill: TV.ps, spacing: 0.9, mono: true });

  // CS column
  s += nLine(ctx, 107, 280, 107, 292, 'cs');
  s += nLine(ctx, 107, 332, 107, 344, 'shared', { dashed: true });
  s += rowTile({
    x: 10,
    y: 238,
    w: 194,
    h: 40,
    iconName: 'switch',
    title: 'MSC / VLR',
    sub: 'circuit domain',
    tone: 'cs',
    state: 'active',
  });
  s += rowTile({
    x: 10,
    y: 292,
    w: 194,
    h: 40,
    iconName: 'building',
    title: 'PSTN',
    sub: 'voice',
    tone: 'cs',
    state: 'active',
  });
  s += rowTile({
    x: 10,
    y: 344,
    w: 194,
    h: 40,
    iconName: 'database',
    title: 'HLR / AuC',
    sub: 'shared with GSM',
    tone: 'shared',
    state: 'normal',
    dashed: true,
  });

  // PS column
  s += nLine(ctx, 313, 280, 313, 292, 'ps');
  s += nLine(ctx, 313, 332, 313, 344, 'ps');
  s += rowTile({
    x: 216,
    y: 238,
    w: 194,
    h: 40,
    iconName: 'router',
    title: 'SGSN',
    sub: 'packet domain',
    tone: 'ps',
    state: 'active',
  });
  s += rowTile({
    x: 216,
    y: 292,
    w: 194,
    h: 40,
    iconName: 'gateway',
    title: 'GGSN',
    sub: 'to Internet',
    tone: 'ps',
    state: 'active',
  });
  s += rowTile({
    x: 216,
    y: 344,
    w: 194,
    h: 40,
    iconName: 'internet',
    title: 'Internet',
    sub: 'PDN',
    tone: 'ps',
    state: 'active',
  });

  // HLR → SGSN link in the centre gutter
  s += `<path d="M204 364 H210 V258 H216" fill="none" stroke="${TV.shared}" stroke-width="1.8" stroke-dasharray="4 4" marker-end="url(#${ctx.u}-arr-shared)"/>`;
  if (ctx.anim) {
    s += `<circle r="3" fill="${TV.shared}"><animateMotion data-motion="free" data-phase="0" path="M204 364 H210 V258 H216" dur="${(period * 0.8).toFixed(2)}s" begin="0s" repeatCount="indefinite"/></circle>`;
  }
  return s;
}

function n2(ctx: Context) {
  const period = ctx.T * 0.62;
  const heights = [
    8, 16, 6, 13, 20, 10, 14, 6, 18, 12, 8, 22, 10, 14, 6, 16, 12, 20, 8, 12, 18, 6, 14, 22, 10, 8,
    16, 12, 6, 20, 12, 14,
  ];
  let s = nBase(ctx, SCENES[1]!.nkicker, SCENES[1]!.nspec, [
    { tone: 'accent', cx: '50%', cy: '22%', r: '70%', op: 0.1 },
    { tone: 'hot', cx: '14%', cy: '88%', r: '40%', op: 0.05 },
  ]);
  // band
  const bx = 100;
  const bw = 220;
  const by = 62;
  const bh = 32;
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="10" fill="${mix('accent', 8)}" stroke="${mix('accent', 46, 'var(--border)')}" stroke-width="1.4"/>`;
  s += T(210, 42, 'Uu · 5 MHz WCDMA carrier', {
    size: 10.5,
    weight: 700,
    fill: TV.accent,
    anchor: 'middle',
  });
  s += T(210, 110, '3.84 Mcps · reuse = 1', {
    size: 9.5,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
    mono: true,
  });
  s += nLine(ctx, 84, 78, 100, 78, 'accent', { width: 2 });
  s += nLine(ctx, 320, 78, 336, 78, 'accent', { width: 2 });
  if (ctx.anim) {
    for (let k = 0; k < 10; k += 1) {
      const h1 = heights[(k * 2) % heights.length]!;
      const h2 = heights[(k * 2 + 1) % heights.length]!;
      const p = k / 10;
      s += `<g><rect x="0" y="${n(-h1 / 2)}" width="5" height="${h1}" rx="2" fill="${TV.accent}" opacity="0.9"/><rect x="8" y="${n(-h2 / 2)}" width="5" height="${h2}" rx="2" fill="${TV.accent}" opacity="0.55"/><animateMotion data-motion="free" data-phase="${p.toFixed(4)}" path="M 110 78 L 310 78" dur="${period.toFixed(2)}s" begin="${(-p * period).toFixed(2)}s" repeatCount="indefinite"/></g>`;
    }
  } else {
    let x = 110;
    let i = 0;
    while (x < 306) {
      const h = heights[i % heights.length]!;
      s += `<rect x="${n(x)}" y="${n(78 - h / 2)}" width="5" height="${h}" rx="2" fill="${TV.accent}" opacity="${i % 3 === 1 ? 0.55 : 0.9}"/>`;
      x += 11;
      i += 1;
    }
  }
  // UE / Node B square tiles
  const sq = (x: number, y: number, iconName: string, title: string, sub: string) => {
    let g = `<rect x="${x - 26}" y="${y - 26 + 3}" width="52" height="52" rx="14" fill="var(--text)" opacity="0.06"/>`;
    g += `<rect x="${x - 26}" y="${y - 26}" width="52" height="52" rx="14" fill="${mix('accent', 9)}" stroke="${TV.accent}" stroke-width="1.8"/>`;
    g += `<g style="color:${TV.accent}">${icon(iconName, x, y, 32)}</g>`;
    g += T(x, y + 42, title, { size: 12.5, weight: 700, fill: 'var(--text)', anchor: 'middle' });
    g += T(x, y + 55, sub, { size: 9, weight: 550, fill: 'var(--muted)', anchor: 'middle' });
    return g;
  };
  s += sq(54, 78, 'phone', 'UE', 'USIM + ME');
  s += sq(366, 78, 'tower', 'Node B', 'base station');

  // 2 × 2 cards
  const cw = 195;
  const ch = 114;
  const x1 = 10;
  const x2 = 215;
  const y1 = 148;
  const y2 = 270;

  // card 1: spreading
  s += nCard(x1, y1, cw, ch, '1 · SPREADING', 'accent');
  s += `<path d="M24 190 H34 V178 H58 V190 H68" fill="none" stroke="${TV.hot}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  s += T(78, 189, '×', { size: 11, weight: 700, fill: 'var(--muted)', anchor: 'middle' });
  for (let j = 0; j < 5; j += 1) {
    const h = j % 2 === 0 ? 12 : 6;
    s += `<rect x="${90 + j * 7.6}" y="${n(184 - h / 2)}" width="5.4" height="${h}" rx="1.8" fill="${TV.accent}" opacity="${j % 2 === 0 ? 0.95 : 0.55}"/>`;
  }
  s += T(134, 189, '=', { size: 11, weight: 700, fill: 'var(--muted)', anchor: 'middle' });
  for (let j = 0; j < 8; j += 1) {
    const h = [6, 13, 9, 17, 8, 14, 10, 15][j]!;
    s += `<rect x="${148 + j * 5.2}" y="${n(184 - h / 2)}" width="3.8" height="${h}" rx="1.4" fill="${TV.accent}" opacity="${j % 3 === 1 ? 0.55 : 0.92}"/>`;
  }
  s += T(24, 208, 'User bit × fast OVSF code', { size: 10.5, weight: 600, fill: 'var(--text)' });
  s += T(24, 223, 'widens it to 5 MHz.', { size: 10.5, weight: 550, fill: 'var(--muted)' });
  s += T(24, 241, '12.2k voice → PG ≈ 25 dB', {
    size: 9.5,
    weight: 550,
    fill: 'var(--muted)',
    mono: true,
  });

  // card 2: scrambling
  s += nCard(x2, y1, cw, ch, '2 · SCRAMBLING', 'shared');
  s += T(227, 190, 'DL', { size: 9, weight: 700, fill: 'var(--muted)', mono: true });
  const miniChip = (x: number, y: number, tone: string, variant: number) => {
    let g = `<rect x="${x}" y="${y}" width="26" height="18" rx="5" fill="${mix(tone, 12)}" stroke="${mix(tone, 45, 'var(--border)')}" stroke-width="1"/>`;
    if (variant === 0)
      g += `<path d="M${x + 8} ${y + 5} v8 M${x + 13} ${y + 5} v8 M${x + 18} ${y + 5} v8" stroke="${TV[tone]}" stroke-width="1.6" stroke-linecap="round"/>`;
    else if (variant === 1)
      g += `<path d="M${x + 6} ${y + 6.5} h14 M${x + 6} ${y + 9.5} h14 M${x + 6} ${y + 12.5} h14" stroke="${TV[tone]}" stroke-width="1.6" stroke-linecap="round"/>`;
    else
      g += `<circle cx="${x + 9}" cy="${y + 9}" r="1.7" fill="${TV[tone]}"/><circle cx="${x + 13}" cy="${y + 9}" r="1.7" fill="${TV[tone]}"/><circle cx="${x + 17}" cy="${y + 9}" r="1.7" fill="${TV[tone]}"/>`;
    return g;
  };
  s +=
    miniChip(254, 177, 'shared', 0) +
    miniChip(286, 177, 'shared', 1) +
    miniChip(318, 177, 'shared', 2);
  s += T(352, 190, 'cells', { size: 9.5, weight: 550, fill: 'var(--muted)' });
  s += T(227, 216, 'UL', { size: 9, weight: 700, fill: 'var(--muted)', mono: true });
  s += miniChip(254, 203, 'ps', 0) + miniChip(286, 203, 'ps', 1) + miniChip(318, 203, 'ps', 2);
  s += T(352, 216, 'users', { size: 9.5, weight: 550, fill: 'var(--muted)' });
  s += T(227, 236, 'Codes separate cells (DL)', { size: 10.5, weight: 600, fill: 'var(--text)' });
  s += T(227, 250, 'and users (UL); Gold codes.', { size: 10, weight: 550, fill: 'var(--muted)' });

  // card 3: power control
  s += nCard(x1, y2, cw, ch, '3 · POWER CONTROL', 'hot');
  const bars = [7, 13, 9, 17, 11, 15];
  bars.forEach((h, i) => {
    s += `<rect x="${24 + i * 11}" y="${318 - h}" width="6.5" height="${h}" rx="2" fill="${TV.hot}" opacity="${i % 2 ? 0.55 : 0.9}"/>`;
  });
  s += T(98, 315, '1500 Hz loop', { size: 9.5, weight: 700, fill: TV.hot, mono: true });
  s += T(24, 336, "Adjusts each UE's power", { size: 10, weight: 600, fill: 'var(--text)' });
  s += T(24, 350, '1500 times per second to', { size: 10, weight: 550, fill: 'var(--muted)' });
  s += T(24, 364, 'fight the near–far problem.', { size: 10, weight: 550, fill: 'var(--muted)' });

  // card 4: reuse = 1
  s += nCard(x2, y2, cw, ch, '4 · FREQUENCY REUSE = 1', 'accent');
  s += `<circle cx="238" cy="316" r="15" fill="${mix('accent', 8)}" stroke="${mix('accent', 55, 'var(--border)')}" stroke-width="1.2"/>`;
  s += `<circle cx="256" cy="308" r="15" fill="${mix('accent', 8)}" stroke="${mix('accent', 55, 'var(--border)')}" stroke-width="1.2"/>`;
  s += `<circle cx="274" cy="316" r="15" fill="${mix('accent', 8)}" stroke="${mix('accent', 55, 'var(--border)')}" stroke-width="1.2"/>`;
  s += T(256, 311, '5 MHz', {
    size: 8,
    weight: 700,
    fill: TV.accent,
    anchor: 'middle',
    mono: true,
  });
  s += T(302, 308, 'same carrier', { size: 9, weight: 700, fill: TV.accent, mono: true });
  s += T(302, 320, 'in every cell', { size: 9, weight: 600, fill: 'var(--muted)', mono: true });
  s += T(227, 342, 'Same carrier in every cell;', { size: 10, weight: 600, fill: 'var(--text)' });
  s += T(227, 356, 'capacity is limited by', { size: 10, weight: 550, fill: 'var(--muted)' });
  s += T(227, 370, 'interference. Cells breathe.', {
    size: 9.5,
    weight: 550,
    fill: 'var(--muted)',
  });

  return s;
}

function n3(ctx: Context) {
  let s = nBase(ctx, SCENES[2]!.nkicker, SCENES[2]!.nspec);
  s += T(210, 37, 'UTRAN = Node B + RNC · RNS = one RNC + its Node Bs', {
    size: 10,
    weight: 550,
    fill: 'var(--muted)',
    anchor: 'middle',
  });

  const rns = (y: number, label: string, nbTitle: string, rncTitle: string) => {
    let g = zoneBox({ x: 10, y, w: 400, h: 100, state: 'active', tone: 'accent', rx: 14 });
    g += T(22, y + 18, label, { size: 9.5, weight: 700, fill: TV.accent, spacing: 1, mono: true });
    g += rowTile({
      x: 20,
      y: y + 26,
      w: 170,
      h: 46,
      iconName: 'tower',
      title: nbTitle,
      sub: 'base station',
      tone: 'accent',
      state: 'active',
    });
    g += rowTile({
      x: 220,
      y: y + 26,
      w: 180,
      h: 46,
      iconName: 'controller',
      title: rncTitle,
      sub: 'Radio Net Ctrl',
      tone: 'accent',
      state: 'active',
    });
    g += nLine(ctx, 190, y + 49, 220, y + 49, 'accent', { width: 2.2 });
    g += nPill(205, y + 32, 'Iub', 'accent', true, 'middle');
    g += flowChain(
      ctx,
      [
        { x: 105, y: y + 49 },
        { x: 310, y: y + 49 },
      ],
      'accent',
      { count: 1, T: ctx.T, r: 3.6 },
    );
    return g;
  };
  s += rns(46, 'RNS 1', 'Node B 1', 'RNC 1');
  s += rns(180, 'RNS 2', 'Node B 2', 'RNC 2');
  // Iur between RNC 2 and RNC 1 (RNC 2 forwards to RNC 1)
  s += nLine(ctx, 310, 206, 310, 118, 'accent', { width: 2.2 });
  s += nPill(322, 162, 'Iur', 'accent');
  s += flowChain(
    ctx,
    [
      { x: 310, y: 229 },
      { x: 310, y: 95 },
    ],
    'accent',
    { count: 1, T: ctx.T, r: 3.6 },
  );

  s += frame(10, 296, 400, 86, { tone: 'accent', active: true, rx: 11, bar: false, shadow: false });
  s += T(24, 315, 'RNC ROLE', { size: 9, weight: 700, fill: TV.accent, spacing: 0.9, mono: true });
  s += T(24, 334, 'Radio resource control · admission control · channel coding', {
    size: 10,
    weight: 600,
    fill: 'var(--text)',
  });
  s += T(24, 350, 'Handover decisions with UE signalling · macro diversity', {
    size: 10,
    weight: 550,
    fill: 'var(--muted)',
  });
  s += T(24, 366, 'System information broadcast · outer loop power control', {
    size: 10,
    weight: 550,
    fill: 'var(--muted)',
  });
  return s;
}

function n4(ctx: Context) {
  let s = nBase(ctx, SCENES[3]!.nkicker, SCENES[3]!.nspec, [
    { tone: 'cs', cx: '70%', cy: '76%', r: '62%', op: 0.1 },
    { tone: 'accent', cx: '20%', cy: '20%', r: '50%', op: 0.07 },
  ]);
  const rows = [
    { y: 30, iconName: 'phone', title: 'UE', sub: 'USIM + ME', tone: 'accent' },
    { y: 98, iconName: 'tower', title: 'Node B 1', sub: 'base station', tone: 'accent' },
    { y: 166, iconName: 'controller', title: 'RNC 1', sub: 'Radio Network Ctrl', tone: 'accent' },
    { y: 234, iconName: 'switch', title: 'MSC / VLR', sub: 'circuit domain', tone: 'cs' },
    { y: 302, iconName: 'building', title: 'PSTN', sub: 'voice network', tone: 'cs' },
  ];
  const tags = ['Uu', 'Iub', 'Iu-CS', 'voice'];
  rows.forEach((r, i) => {
    s += rowTile({
      x: 10,
      y: r.y,
      w: 400,
      h: 42,
      iconName: r.iconName,
      title: r.title,
      sub: r.sub,
      tone: r.tone,
      state: 'active',
    });
    if (i < rows.length - 1) {
      const gy = r.y + 42 + 13;
      s += nLine(ctx, 210, r.y + 42, 210, rows[i + 1]!.y, rows[i + 1]!.tone);
      s += nPill(222, gy, tags[i]!, rows[i + 1]!.tone);
    }
  });
  s += flowChain(
    ctx,
    [
      { x: 210, y: 51 },
      { x: 210, y: 119 },
      { x: 210, y: 187 },
    ],
    'accent',
    { count: 2, T: ctx.T, r: 3.6 },
  );
  s += flowChain(
    ctx,
    [
      { x: 210, y: 187 },
      { x: 210, y: 255 },
      { x: 210, y: 323 },
    ],
    'cs',
    { count: 2, T: ctx.T, r: 3.6 },
  );
  s += frame(10, 352, 400, 34, { tone: 'cs', active: true, rx: 10, bar: false, shadow: false });
  s += T(210, 367, 'CS = circuit-switched · GSM components: MSC, GMSC, VLR', {
    size: 9.5,
    weight: 700,
    fill: TV.cs,
    anchor: 'middle',
    mono: true,
  });
  s += T(210, 380, 'Resources are reserved at connection setup', {
    size: 9.5,
    weight: 550,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  return s;
}

function n5(ctx: Context) {
  let s = nBase(ctx, SCENES[4]!.nkicker, SCENES[4]!.nspec, [
    { tone: 'ps', cx: '70%', cy: '78%', r: '62%', op: 0.1 },
    { tone: 'accent', cx: '20%', cy: '18%', r: '50%', op: 0.07 },
  ]);
  const rows = [
    { y: 28, iconName: 'phone', title: 'UE', sub: 'USIM + ME', tone: 'accent' },
    { y: 88, iconName: 'tower', title: 'Node B 1', sub: 'base station', tone: 'accent' },
    { y: 148, iconName: 'controller', title: 'RNC 1', sub: 'Radio Net Ctrl', tone: 'accent' },
    { y: 208, iconName: 'router', title: 'SGSN', sub: 'mobility + session', tone: 'ps' },
    { y: 268, iconName: 'gateway', title: 'GGSN', sub: 'gateway to the Internet', tone: 'ps' },
    { y: 328, iconName: 'internet', title: 'Internet', sub: 'PDN · packet data', tone: 'ps' },
  ];
  const tags = ['Uu', 'Iub', 'Iu-PS', 'Gn', 'Gi'];
  rows.forEach((r, i) => {
    s += rowTile({
      x: 10,
      y: r.y,
      w: 400,
      h: 38,
      iconName: r.iconName,
      title: r.title,
      sub: r.sub,
      tone: r.tone,
      state: 'active',
    });
    if (i < rows.length - 1) {
      const gy = r.y + 38 + 11;
      s += nLine(ctx, 210, r.y + 38, 210, rows[i + 1]!.y, rows[i + 1]!.tone);
      s += nPill(222, gy, tags[i]!, rows[i + 1]!.tone);
    }
  });
  s += flowChain(
    ctx,
    [
      { x: 210, y: 47 },
      { x: 210, y: 107 },
      { x: 210, y: 167 },
    ],
    'accent',
    { count: 2, T: ctx.T, r: 3.4 },
  );
  s += flowChain(
    ctx,
    [
      { x: 210, y: 167 },
      { x: 210, y: 227 },
      { x: 210, y: 287 },
      { x: 210, y: 347 },
    ],
    'ps',
    { count: 2, T: ctx.T, r: 3.4 },
  );
  s += `<circle cx="17" cy="378" r="4" fill="${TV.shared}"/>`;
  s += T(26, 382, 'HLR / AuC shared with GSM · packet-switched · GPRS components', {
    size: 9.5,
    weight: 600,
    fill: 'var(--muted)',
    mono: true,
  });
  return s;
}

function n6(ctx: Context) {
  let s = nBase(ctx, SCENES[5]!.nkicker, SCENES[5]!.nspec, [
    { tone: 'hot', cx: '82%', cy: '26%', r: '58%', op: 0.08 },
    { tone: 'accent', cx: '16%', cy: '28%', r: '50%', op: 0.08 },
  ]);
  s += T(210, 38, 'UE connects to several Node Bs at once — no break in the call', {
    size: 10,
    weight: 550,
    fill: 'var(--muted)',
    anchor: 'middle',
  });

  // UE square tile
  s += `<rect x="20" y="83" width="48" height="48" rx="14" fill="var(--text)" opacity="0.06"/>`;
  s += `<rect x="20" y="80" width="48" height="48" rx="14" fill="${mix('accent', 9)}" stroke="${TV.accent}" stroke-width="1.8"/>`;
  s += `<rect class="g3-glow" x="17" y="77" width="54" height="54" rx="16" style="--tone:${TV.accent}"/>`;
  s += `<g style="color:${TV.accent}">${icon('phone', 44, 104, 30)}</g>`;
  s += T(44, 144, 'UE', { size: 12.5, weight: 700, fill: 'var(--text)', anchor: 'middle' });
  s += T(44, 157, 'active set', { size: 9, weight: 550, fill: 'var(--muted)', anchor: 'middle' });

  // links UE → NB1 / NB2
  s += nLine(ctx, 68, 96, 104, 71, 'accent');
  s += nLine(ctx, 68, 112, 104, 137, 'accent');

  // row tiles
  s += rowTile({
    x: 104,
    y: 52,
    w: 108,
    h: 38,
    iconName: 'tower',
    title: 'Node B 1',
    tone: 'accent',
    state: 'active',
    titleSize: 12,
    subSize: 0,
  });
  s += rowTile({
    x: 104,
    y: 118,
    w: 108,
    h: 38,
    iconName: 'tower',
    title: 'Node B 2',
    tone: 'accent',
    state: 'active',
    titleSize: 12,
    subSize: 0,
  });
  s += rowTile({
    x: 248,
    y: 52,
    w: 140,
    h: 38,
    iconName: 'controller',
    title: 'RNC 1 · SRNC',
    sub: 'combines → CN',
    tone: 'accent',
    state: 'active',
    titleSize: 11.5,
    subSize: 8.5,
  });
  s += rowTile({
    x: 248,
    y: 118,
    w: 140,
    h: 38,
    iconName: 'controller',
    title: 'RNC 2 · DRNC',
    sub: 'forwards via Iur',
    tone: 'accent',
    state: 'active',
    titleSize: 11.5,
    subSize: 8.5,
  });
  // NB → RNC
  s += nLine(ctx, 212, 71, 248, 71, 'accent');
  s += nLine(ctx, 212, 137, 248, 137, 'accent');
  // Iur (RNC2 → RNC1)
  s += nLine(ctx, 318, 118, 318, 90, 'accent', { width: 2.2 });
  s += nPill(328, 104, 'Iur', 'accent');

  // flows
  s += flowChain(
    ctx,
    [
      { x: 44, y: 104 },
      { x: 158, y: 71 },
      { x: 318, y: 71 },
    ],
    'accent',
    { count: 2, T: ctx.T, r: 3.5 },
  );
  s += flowChain(
    ctx,
    [
      { x: 44, y: 104 },
      { x: 158, y: 137 },
      { x: 318, y: 137 },
      { x: 318, y: 71 },
    ],
    'accent',
    { count: 2, T: ctx.T, r: 3.5 },
  );

  // combined stream out of RNC 1 → CN chip
  const outD = 'M388 71 L400 71 L400 189 L388 189';
  s += `<path d="${outD}" fill="none" stroke="${TV.hot}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#${ctx.u}-arr-hot)"/>`;
  if (ctx.anim) {
    s += `<g class="g3-pkt" style="--tone:${TV.hot}"><circle class="g3-pkt-halo" r="6.4"/><circle class="g3-pkt-core" r="3.5" stroke-width="1.4"/><animateMotion data-motion="free" data-phase="0" path="${outD}" dur="${ctx.T.toFixed(2)}s" begin="0s" repeatCount="indefinite"/></g>`;
  } else {
    s += `<g class="g3-pkt" style="--tone:${TV.hot}"><circle class="g3-pkt-halo" cx="400" cy="150" r="6.4"/><circle class="g3-pkt-core" cx="400" cy="150" r="3.5" stroke-width="1.4"/></g>`;
  }
  s += frame(232, 170, 156, 38, { tone: 'hot', active: true, rx: 10, bar: false, shadow: false });
  s += T(244, 186, 'COMBINED → CN', {
    size: 9,
    weight: 700,
    fill: TV.hot,
    spacing: 0.8,
    mono: true,
  });
  s += T(244, 200, 'MSC voice · SGSN data', { size: 9, weight: 600, fill: 'var(--muted)' });

  // cards
  s += nCard(10, 224, 195, 158, 'ACTIVE SET', 'hot');
  s += T(22, 260, 'up to 3 cells', { size: 13, weight: 700, fill: 'var(--text)' });
  s += T(22, 280, '1A add · 1B drop', { size: 10.5, weight: 600, fill: 'var(--text)' });
  s += T(22, 295, '1C replace a cell', { size: 10.5, weight: 600, fill: 'var(--text)' });
  s += T(22, 314, 'Compares CPICH Ec/N0', { size: 10, weight: 550, fill: 'var(--muted)' });
  s += T(22, 328, 'against thresholds.', { size: 10, weight: 550, fill: 'var(--muted)' });
  s += T(22, 352, 'Soft: joins Node Bs', { size: 9.5, weight: 600, fill: TV.hot, mono: true });
  s += T(22, 366, "Softer: one Node B's sectors", {
    size: 9.5,
    weight: 600,
    fill: TV.hot,
    mono: true,
  });

  s += nCard(215, 224, 195, 158, 'MACRO-DIVERSITY', 'accent');
  s += T(227, 260, 'Gain · more resources', { size: 12, weight: 700, fill: 'var(--text)' });
  s += T(227, 279, 'SRNC keeps the Iu and', { size: 10, weight: 600, fill: 'var(--text)' });
  s += T(227, 293, 'combines copies → CN.', { size: 10, weight: 600, fill: 'var(--text)' });
  s += T(227, 308, 'DRNC relays over Iur.', { size: 10, weight: 550, fill: 'var(--muted)' });
  s += T(227, 323, 'Uplink: several Node Bs', { size: 10, weight: 550, fill: 'var(--muted)' });
  s += T(227, 337, 'receive the UE at once.', { size: 10, weight: 550, fill: 'var(--muted)' });
  s += T(227, 352, 'Downlink: several cells', { size: 10, weight: 550, fill: 'var(--muted)' });
  s += T(227, 366, 'transmit in parallel.', { size: 10, weight: 550, fill: 'var(--muted)' });
  return s;
}

function n7(ctx: Context) {
  const period = ctx.T * 0.86;
  let s = nBase(ctx, SCENES[6]!.nkicker, SCENES[6]!.nspec, [
    { tone: 'hot', cx: '30%', cy: '34%', r: '58%', op: 0.09 },
    { tone: 'ps', cx: '80%', cy: '78%', r: '60%', op: 0.09 },
  ]);
  const rows = [
    { y: 26, iconName: 'phone', title: 'UE', sub: 'USIM + ME', tone: 'accent' },
    { y: 84, iconName: 'tower', title: 'Node B 1', sub: 'schedules here · 2 ms TTI', tone: 'hot' },
    { y: 142, iconName: 'controller', title: 'RNC 1', sub: 'Radio Network Ctrl', tone: 'accent' },
    { y: 200, iconName: 'router', title: 'SGSN', sub: 'mobility + session', tone: 'ps' },
    { y: 258, iconName: 'gateway', title: 'GGSN', sub: 'gateway to the Internet', tone: 'ps' },
    { y: 316, iconName: 'internet', title: 'Internet', sub: 'PDN · packet data', tone: 'ps' },
  ];
  const tags = ['Uu', 'Iub', 'Iu-PS', 'Gn', 'Gi'];
  rows.forEach((r, i) => {
    s += rowTile({
      x: 10,
      y: r.y,
      w: 400,
      h: 38,
      iconName: r.iconName,
      title: r.title,
      sub: r.sub,
      tone: r.tone,
      state: 'active',
    });
    if (i < rows.length - 1) {
      const gy = r.y + 38 + 10;
      s += nLine(ctx, 210, r.y + 38, 210, rows[i + 1]!.y, rows[i + 1]!.tone);
      s += nPill(222, gy, tags[i]!, rows[i + 1]!.tone);
    }
  });
  s += flowChain(
    ctx,
    [
      { x: 210, y: 45 },
      { x: 210, y: 103 },
      { x: 210, y: 161 },
    ],
    'accent',
    { count: 2, T: period, r: 3.4 },
  );
  s += flowChain(
    ctx,
    [
      { x: 210, y: 161 },
      { x: 210, y: 219 },
      { x: 210, y: 277 },
      { x: 210, y: 335 },
    ],
    'ps',
    { count: 2, T: period, r: 3.4 },
  );
  s += T(210, 370, 'R99 384 kbps → R5 HSDPA 14.4 Mbps ↓', {
    size: 10,
    weight: 600,
    fill: 'var(--text)',
    anchor: 'middle',
    mono: true,
  });
  s += T(210, 384, 'R6 HSUPA 5.76 Mbps ↑ → R7+ HSPA+ 21–42 Mbps ↓', {
    size: 10,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
    mono: true,
  });
  return s;
}

function n8(ctx: Context) {
  let s = nBase(ctx, SCENES[7]!.nkicker, SCENES[7]!.nspec, [
    { tone: 'accent', cx: '24%', cy: '24%', r: '56%', op: 0.08 },
    { tone: 'ps', cx: '82%', cy: '78%', r: '56%', op: 0.07 },
  ]);
  const rows: [string, string, string, string][] = [
    ['ACCESS', 'FDMA + TDMA', 'WCDMA (5 MHz)', 'accent'],
    ['RADIO NODES', 'BTS, BSC', 'Node B, RNC', 'accent'],
    ['CORE', 'MSC, HLR, SGSN, GGSN', 'same domains, evolved (Iu)', 'shared'],
    ['HANDOVER', 'Hard', 'Soft and hard', 'hot'],
    ['DATA RATE', '9.6 kbps–~474 kbps', '384 kbps–42 Mbps', 'ps'],
  ];
  rows.forEach(([tag, left, right, tone], i) => {
    const y = 30 + i * 56;
    s += frame(10, y, 400, 50, { tone, active: true, rx: 10, bar: false, shadow: false });
    s += T(22, y + 16, tag, { size: 8.8, weight: 700, fill: TV[tone], spacing: 0.9, mono: true });
    s += T(22, y + 36, left, { size: 10.5, weight: 600, fill: 'var(--muted)' });
    s += `<path d="M184 ${y + 32} H202 M197 ${y + 27.5} L202 ${y + 32} L197 ${y + 36.5}" fill="none" stroke="${TV[tone]}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += T(212, y + 36, right, { size: 10.5, weight: 700, fill: TV[tone] });
  });
  s += frame(10, 316, 400, 66, { tone: 'muted', active: false, rx: 10, bar: false, shadow: false });
  s += T(22, 334, 'SECURITY', { size: 8.8, weight: 700, fill: TV.hot, spacing: 0.9, mono: true });
  s += T(92, 334, 'one-way auth, A5 → mutual auth. + integrity (KASUMI)', {
    size: 9.2,
    weight: 600,
    fill: 'var(--text)',
  });
  s += T(22, 353, 'SERVICES', { size: 8.8, weight: 700, fill: TV.ps, spacing: 0.9, mono: true });
  s += T(92, 353, 'voice, SMS, basic data → video, broadband browsing', {
    size: 9.2,
    weight: 600,
    fill: 'var(--text)',
  });
  s += T(22, 371, 'RADIO', { size: 8.8, weight: 700, fill: TV.accent, spacing: 0.9, mono: true });
  s += T(92, 371, 'new UTRAN; core keeps GSM/GPRS domains', {
    size: 9.2,
    weight: 550,
    fill: 'var(--muted)',
  });
  return s;
}

/* ------------------------------------------------------------------ */
/*  Scene metadata & step text                                         */
/* ------------------------------------------------------------------ */

const SCENES = [
  {
    kicker: '3G · UMTS END TO END',
    spec: 'WCDMA · 5 MHz · 3.84 Mcps',
    nkicker: '3G · UMTS END TO END',
    nspec: '5 MHz WCDMA · 3.84 Mcps',
    legend: [
      { tone: 'accent', label: 'radio + control' },
      { tone: 'cs', label: 'CS voice' },
      { tone: 'ps', label: 'PS data' },
      { tone: 'shared', label: 'shared HLR/AuC' },
    ],
    rail: [
      { tone: 'accent', text: 'IMT-2000 · UMTS (3GPP)' },
      { tone: 'accent', text: 'WCDMA · 5 MHz · 3.84 Mcps' },
      { tone: 'cs', text: 'CS: voice → PSTN' },
      { tone: 'ps', text: 'PS: data → Internet' },
    ],
  },
  {
    kicker: 'Uu · WCDMA AIR INTERFACE',
    spec: '5 MHz carrier · 3.84 Mcps · reuse = 1',
    nkicker: 'Uu · WCDMA AIR INTERFACE',
    nspec: '5 MHz · 3.84 Mcps',
    legend: [
      { tone: 'accent', label: 'spread chips' },
      { tone: 'hot', label: 'user bit' },
      { tone: 'shared', label: 'scrambling' },
    ],
    rail: [
      { tone: 'accent', text: '5 MHz WCDMA carrier' },
      { tone: 'accent', text: '3.84 Mcps chip rate' },
      { tone: 'shared', text: 'OVSF channelisation · Gold scrambling' },
      { tone: 'hot', text: 'Closed-loop power control · 1500 Hz' },
    ],
  },
  {
    kicker: 'UTRAN · RADIO ACCESS NETWORK',
    spec: 'Node B + RNC · Iub · Iur',
    nkicker: 'UTRAN · NODE B + RNC',
    nspec: 'Iub · Iur · RNS',
    legend: [
      { tone: 'accent', label: 'UTRAN nodes' },
      { tone: 'accent', label: 'Iub / Iur links' },
    ],
    rail: [
      { tone: 'accent', text: 'UTRAN = Node B + RNC' },
      { tone: 'accent', text: 'RNS = RNC + its Node Bs' },
      { tone: 'accent', text: 'Iub: Node B ↔ RNC' },
      { tone: 'accent', text: 'Iur: RNC ↔ RNC' },
    ],
  },
  {
    kicker: 'CS DOMAIN · CIRCUIT-SWITCHED VOICE',
    spec: 'Iu-CS → MSC/VLR → PSTN',
    nkicker: 'CS DOMAIN · VOICE PATH',
    nspec: 'Iu-CS → MSC/VLR → PSTN',
    legend: [
      { tone: 'accent', label: 'radio access' },
      { tone: 'cs', label: 'circuit voice' },
    ],
    rail: [
      { tone: 'cs', text: 'CS = circuit-switched domain' },
      { tone: 'cs', text: 'Iu-CS: RNC → MSC/VLR' },
      { tone: 'cs', text: 'MSC/VLR → PSTN (voice)' },
      { tone: 'shared', text: 'GSM components: MSC · GMSC · VLR' },
    ],
  },
  {
    kicker: 'PS DOMAIN · PACKET-SWITCHED DATA',
    spec: 'Iu-PS → SGSN → GGSN → Internet',
    nkicker: 'PS DOMAIN · DATA PATH',
    nspec: 'Iu-PS → SGSN → GGSN → Internet',
    legend: [
      { tone: 'accent', label: 'radio access' },
      { tone: 'ps', label: 'packet data' },
      { tone: 'shared', label: 'shared HLR/AuC' },
    ],
    rail: [
      { tone: 'ps', text: 'PS = packet-switched domain' },
      { tone: 'ps', text: 'Iu-PS: RNC → SGSN' },
      { tone: 'ps', text: 'SGSN: mobility + session' },
      { tone: 'ps', text: 'GGSN: gateway to Internet' },
      { tone: 'shared', text: 'HLR/AuC shared with GSM' },
    ],
  },
  {
    kicker: 'SOFT HANDOVER · MACRO-DIVERSITY',
    spec: 'Active set ≤ 3 · SRNC + DRNC',
    nkicker: 'SOFT HANDOVER · MACRO-DIVERSITY',
    nspec: 'Active set ≤ 3 cells',
    legend: [
      { tone: 'accent', label: 'radio links' },
      { tone: 'hot', label: 'SRNC / DRNC' },
      { tone: 'cs', label: 'voice to CN' },
      { tone: 'ps', label: 'data to CN' },
    ],
    rail: [
      { tone: 'hot', text: 'Active set ≤ 3 cells' },
      { tone: 'hot', text: '1A add · 1B drop · 1C replace' },
      { tone: 'accent', text: 'SRNC keeps Iu · DRNC forwards over Iur' },
      { tone: 'accent', text: 'Macro-diversity gain · more resources' },
    ],
  },
  {
    kicker: 'HSPA · MOBILE BROADBAND EVOLUTION',
    spec: 'R99 → HSDPA → HSUPA → HSPA+',
    nkicker: 'HSPA · MOBILE BROADBAND',
    nspec: 'R99 → HSPA+',
    legend: [
      { tone: 'hot', label: 'Node B scheduler' },
      { tone: 'accent', label: 'radio link' },
      { tone: 'ps', label: 'PS data path' },
    ],
    rail: [
      { tone: 'ps', text: 'R99 · 384 kbps' },
      { tone: 'ps', text: 'R5 HSDPA · 14.4 Mbps ↓' },
      { tone: 'ps', text: 'R6 HSUPA · 5.76 Mbps ↑' },
      { tone: 'hot', text: 'R7+ HSPA+ · 21–42 Mbps ↓' },
      { tone: 'accent', text: '64QAM · MIMO · dual carrier' },
    ],
  },
  {
    kicker: '2G → 3G · WHAT CHANGED',
    spec: 'GSM/GPRS → UMTS/HSPA',
    nkicker: '2G → 3G · WHAT CHANGED',
    nspec: 'GSM/GPRS → UMTS/HSPA',
    legend: [
      { tone: 'accent', label: 'radio + access' },
      { tone: 'cs', label: 'CS voice' },
      { tone: 'ps', label: 'PS data' },
      { tone: 'hot', label: 'handover + security' },
    ],
    rail: [
      { tone: 'accent', text: 'FDMA+TDMA → WCDMA 5 MHz' },
      { tone: 'accent', text: 'BTS/BSC → Node B/RNC' },
      { tone: 'hot', text: 'Hard → soft + hard handover' },
      { tone: 'ps', text: '9.6 kbps–~474 kbps → 384 kbps–42 Mbps' },
    ],
  },
];

const STEPS = [
  {
    title: 'UMTS: voice and data split at the RNC',
    description:
      'UMTS is the 3GPP member of the IMT-2000 family of 3G systems. It keeps the GSM/GPRS core and shares the HLR/AuC with GSM. Its new radio network is UTRAN. The phone (UE) reaches Node B over Uu. Node B connects to the radio network controller (RNC) over Iub. From the RNC, voice crosses Iu-CS to the MSC/VLR and continues to the PSTN. Data crosses Iu-PS to the SGSN and reaches the Internet through the GGSN.',
    ref: '2G/3G slide pp. 19–20; Cellular systems pp. 36, 40–41; Lecture 02 p. 46',
    wide: w1,
    narrow: n1,
  },
  {
    title: 'Uu: how users share a 5 MHz carrier',
    description:
      'The UE (USIM + ME) communicates with Node B over a 5 MHz WCDMA carrier. The chip rate is 3.84 Mcps. Multiplying each user bit by a fast OVSF channelisation code spreads it across the band. Scrambling codes distinguish cells on the downlink and users on the uplink. Every cell uses the same carrier (frequency reuse of 1), so interference limits capacity. Closed-loop power control adjusts power 1,500 times a second to counter the near–far problem.',
    ref: '2G/3G slide pp. 19, 21–23; Cellular systems p. 34; Lecture 02 p. 48',
    wide: w2,
    narrow: n2,
  },
  {
    title: 'UTRAN: one RNC controls several base stations',
    description:
      'UTRAN groups base stations and controllers into radio network subsystems (RNSs). Each RNS contains one RNC and the Node Bs it controls. The RNC manages radio resources and makes handover decisions that require signalling to the UE. Iub links each Node B to its RNC. Iur links one RNC to another.',
    ref: '2G/3G slide pp. 11, 20; Cellular systems pp. 36–38, 43',
    wide: w3,
    narrow: n3,
  },
  {
    title: 'Circuit switching: how a call reaches the PSTN',
    description:
      'A voice call travels from the UE through Node B to the RNC. The RNC sends it over Iu-CS to the MSC/VLR, which routes it to the PSTN. This circuit-switched (CS) domain retains the MSC, GMSC and VLR from GSM. It reserves resources when the call is set up.',
    ref: '2G/3G slide p. 20; Cellular systems pp. 40–41',
    wide: w4,
    narrow: n4,
  },
  {
    title: 'Packet switching: how data reaches the Internet',
    description:
      'The RNC sends packets over Iu-PS to the SGSN. The SGSN handles mobility and supports data sessions. It forwards packets to the GGSN, the gateway to the Internet. The packet-switched (PS) domain inherits both nodes from GPRS. It shares the HLR/AuC subscriber database with GSM and the CS domain.',
    ref: '2G/3G slide pp. 18, 20; Cellular systems pp. 40–41',
    wide: w5,
    narrow: n5,
  },
  {
    title: 'Soft handover: several cells carry one call',
    description:
      'The UE keeps the call connected by using several Node Bs at once. The cells in use form the active set, typically up to three cells. Comparing CPICH Ec/N0 with thresholds triggers changes to that set: 1A adds a cell, 1B drops one and 1C replaces one. If a second cell belongs to another RNS, its drift RNC forwards a copy of the traffic over Iur. The serving RNC combines the copies and sends one stream to the core. This provides macro-diversity gain but uses extra resources.',
    ref: '2G/3G slide pp. 16, 21; Cellular systems pp. 42–45',
    wide: w6,
    narrow: n6,
  },
  {
    title: 'HSPA: Node B takes over scheduling',
    description:
      'Release 99 UMTS typically delivered 384 kbps. HSDPA (R5) moved fast scheduling to Node B, a step towards LTE. It used a 2 ms transmission time interval (TTI), adaptive QPSK/16QAM modulation and HARQ to reach 14.4 Mbps on the downlink. HSUPA (R6) raised the uplink rate to 5.76 Mbps. HSPA+ (R7+) added 64QAM, MIMO and dual carriers to reach 21–42 Mbps on the downlink.',
    ref: '2G/3G slide pp. 25, 28; Cellular systems p. 50',
    wide: w7,
    narrow: n7,
  },
  {
    title: 'From GSM to UMTS: a new radio network',
    description:
      'GSM/GPRS uses FDMA and TDMA. UMTS uses WCDMA on a 5 MHz carrier. Node B replaces the BTS, and the RNC replaces the BSC. The core keeps its circuit-switched and packet-switched domains, now linked to UTRAN through Iu. UMTS adds soft handover, mutual authentication and integrity protection (KASUMI). Data rates rise from 9.6–474 kbps in 2G to 384 kbps–42 Mbps in 3G, supporting video and broadband services.',
    ref: '2G/3G slide pp. 3, 11, 26, 28; Lecture 07 pp. 2, 9–10',
    wide: w8,
    narrow: n8,
  },
];

/* ------------------------------------------------------------------ */
/*  Renderer                                                           */
/* ------------------------------------------------------------------ */

const WIDE_MIN = 720;

function makeCtx(options: Partial<DiagramOptions>, index: number) {
  const o = options || {};
  const m = motionState(o, 8000);
  const baseSec = m.durS * m.speed;
  return {
    u: `g3-${(UID += 1).toString(36)}-${index}`,
    D: m.durS,
    durMs: m.durMs,
    fallbackDurMs: m.durMs,
    explicitDuration: Number(o.duration) > 0,
    defaultBaseMs: 8000,
    setBaseDuration: typeof o.setBaseDuration === 'function' ? o.setBaseDuration : undefined,
    speed: m.speed,
    progress: m.progress,
    anim: m.animate,
    playing: m.playing,
    reduced: m.reduced,
    frozen: m.frozen,
    T: clamp(baseSec * 0.86, 1.5, 12) / m.speed,
  };
}

function drawStep(
  container: HTMLElement,
  index: number,
  options: Partial<DiagramOptions>,
  ctx: Context,
  mode: string,
) {
  const step = STEPS[index]!;
  const body = mode === 'wide' ? step.wide(ctx) : step.narrow(ctx);
  const view = mode === 'wide' ? `0 0 ${W} ${H}` : `0 0 ${NW} ${NH}`;
  const label = `${step.title}. ${step.description}`;
  container.innerHTML = `<div class="g3-root${ctx.playing ? ' is-anim' : ctx.frozen ? ' is-paused' : ''}" data-mode="${mode}" data-step="${index + 1}" style="--g3-glow:${(2.4 / ctx.speed).toFixed(2)}s;--g3-march:${(1.15 / ctx.speed).toFixed(2)}s;--g3-fade:${(0.45 / ctx.speed).toFixed(2)}s">
  <style>${STYLE}</style>
  <svg class="g3-svg" viewBox="${view}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(label)}">
    <title>${esc(step.title)}</title>
    <desc>${esc(step.description)}</desc>
    ${body}
  </svg>
</div>`;
}

function render(container: HTMLElement, stepIndex: number, options: Partial<DiagramOptions> = {}) {
  if (!container || typeof container !== 'object') return () => {};
  const index = clamp(Math.round(Number(stepIndex) || 0), 0, STEPS.length - 1);
  const opts = options || {};
  let progress = clamp(Number(opts.progress) || 0, 0, 1);
  let lastMode = '';
  let lastDurS = 1;
  let motionCleanup = () => {};
  let observer: ResizeObserver | null = null;

  const paint = () => {
    const width =
      container.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1000) || 1000;
    const mode = width >= WIDE_MIN ? 'wide' : 'narrow';
    lastMode = mode;
    const build = (duration?: number) =>
      makeCtx({ ...opts, progress, ...(duration !== undefined ? { duration } : {}) }, index);
    let ctx = build();
    motionCleanup();
    drawStep(container, index, opts, ctx, mode);
    if (ctx.anim) {
      const resolved = resolveBaseDuration(ctx, measureBaseMs(container, ctx));
      if (Math.abs(resolved - ctx.durMs) > 0.5) {
        ctx = build(resolved);
        drawStep(container, index, opts, ctx, mode);
      }
      lastDurS = ctx.D;
      motionCleanup = syncMotion(container, ctx);
    } else {
      lastDurS = ctx.D;
      motionCleanup = () => {};
    }
  };

  paint();

  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => {
      if (!container.isConnected) return;
      const width = container.clientWidth || 1000;
      const mode = width >= WIDE_MIN ? 'wide' : 'narrow';
      if (mode !== lastMode) {
        progress = liveProgress(container, lastDurS, progress);
        paint();
      }
    });
    observer.observe(container);
  }

  return () => {
    motionCleanup();
    if (observer) observer.disconnect();
    observer = null;
  };
}

/* ------------------------------------------------------------------ */
/*  Lesson export                                                      */
/* ------------------------------------------------------------------ */

export const lesson = {
  id: '3g',
  title: '3G Infrastructure',
  subtitle: 'UMTS: WCDMA radio, UTRAN, the split CS/PS core and HSPA',
  baseDuration: 8000,
  summary:
    'In 3G UMTS, follow traffic across the 5 MHz WCDMA air interface from the UE to Node B. See how the RNC controls radio resources and directs circuit-switched voice to the PSTN and packet-switched data to the Internet. Explore how soft handover keeps calls connected and how HSPA moves scheduling to Node B.',
  facts: [
    { label: 'Air interface', value: 'WCDMA · 5 MHz carrier · 3.84 Mcps' },
    { label: 'Radio access', value: 'UTRAN = Node B + RNC · Iub · Iur · Iu' },
    { label: 'Core domains', value: 'CS: MSC/VLR → PSTN · PS: SGSN → GGSN → Internet' },
    { label: 'Handover', value: 'Soft and hard · active set up to 3 cells' },
    { label: 'Evolution', value: 'R99 384 kbps → HSPA+ 21–42 Mbps down' },
  ],
  sources: [
    'Lecture 08 — 2G and 3G Mobile Networks and Infrastructure (2G_3G_Networks New Slide.pdf, LMS cmid 49011), PDF pp. 3, 11, 16, 18–23, 25–26, 28: 3G evolution, UMTS overview and architecture, WCDMA air interface, OVSF codes, soft handover, HSPA/HSPA+, 2G vs 3G comparison.',
    'Cellular systems — reading (Cellular systems.pdf, LMS cmid 48448), PDF pp. 34, 36–38, 40–45, 50: IMT-2000/UMTS requirements, UTRAN and RNS architecture, UTRAN functions, Release 99 core network (CS/PS domains, Iu-CS, Iu-PS, Gn, Gi), macro diversity, SRNC/DRNC, HSDPA.',
    'Lecture 07 — Cellular System Infrastructure (Lecture 07 Cellular System Infarstructure.pdf, LMS cmid 48446), PDF pp. 2, 9–10: generation timeline (UMTS launch) and GSM system architecture / network elements for the 2G comparison.',
    'Lecture 02 — Introduction to Mobile Communication System (LMS cmid 48443), PDF pp. 46, 48: 3GPP/3GPP2 3G families and CDMA access (users share frequency and time, separated by codes).',
  ],
  gaps: [
    'Release 99 UMTS is the reference architecture; HSPA/HSPA+ appear only as the lecture summarises them (2G/3G slide p. 25, Cellular systems p. 50).',
    'The deck gives two different 3G launch years (2001 on 2G/3G slide p. 3; 2003 on Lecture 07 p. 2), so the lesson avoids a single launch date.',
    'Interface protocol stacks (NBAP, RANAP, RNSAP, GTP) are named on 2G/3G slide p. 11 but not expanded here; the diagram shows the interfaces, not their protocol stacks.',
  ],
  steps: STEPS.map(({ title, description, ref }) => ({ title, description, ref })),
  render,
};
