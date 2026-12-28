/**
 * Advanced Mobile Technologies (ITN3152) — 5G infrastructure lesson.
 *
 * Sources (Faculty of Technology LMS, Advanced Mobile Technologies B8, course 2908):
 *   • 5G reading — "5G.pdf" (LMS cmid 48451, 22 pp.)
 *   • Lecture 08 — "2G 3G Infrastructure" (2G_3G_Networks New Slide.pdf, cmid 49011, 31 pp.)
 * All facts, node names, link types and numbers are taken from those lecture PDFs;
 * page numbers are PDF page numbers verified against the downloaded LMS files.
 *
 * Contract: export const lesson = { id, title, subtitle, sources, steps, render }.
 * `render(container, stepIndex, options)` draws only the responsive diagram; the shell
 * owns titles, descriptions, transport controls and progress.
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

type Rect = { x: number; y: number; w: number; h: number };
type TextOptions = {
  size?: number;
  weight?: number;
  fill?: string;
  anchor?: string;
  mono?: boolean;
  spacing?: number;
  opacity?: number;
  upper?: boolean;
  cls?: string;
};
type ParaOptions = {
  size?: number;
  weight?: number;
  fill?: string;
  lh?: number;
  anchor?: string;
  mono?: boolean;
};
type PillOptions = {
  tone?: string;
  solid?: boolean;
  size?: number;
  mono?: boolean;
  anchor?: string;
  h?: number;
  px?: number;
  upper?: boolean;
  opacity?: number;
  rx?: number;
  weight?: number;
  ink?: string;
  stroke?: string;
  fill?: string;
  spacing?: number;
};
type Context = ReturnType<typeof normalizeOptions>;
type Pair = [number, number];
type Segment =
  | { t: 'L'; a: Pair; b: Pair }
  | { t: 'Q'; a: Pair; b: Pair; c: Pair }
  | { t: 'C'; a: Pair; b: Pair; c1: Pair; c2: Pair };
type FlowOptions = {
  id: string;
  d: string;
  tone?: string;
  width?: number;
  dashed?: boolean;
  dash?: string;
  arrow?: string;
  packets?: number;
  durFrac?: number;
  beginFrac?: number;
  r?: number;
  loop?: boolean;
  reverse?: boolean;
  staticT?: number[];
  pktTone?: string;
  opacity?: number;
  badge?: string | null;
  stagger?: boolean;
  cls?: string;
  dashmove?: boolean;
};

/* ------------------------------------------------------------------ */
/*  Constants & tiny utilities                                         */
/* ------------------------------------------------------------------ */

const WIDE_MIN = 660;
const VB = { w: 960, h: 620 };
const VB_C = { w: 520, h: 400 };

const TONE_COLOR: Record<string, string> & {
  accent: string;
  access: string;
  wfh: string;
  teal: string;
  good: string;
  ink: string;
  muted: string;
} = {
  accent: 'var(--g5-accent)',
  access: 'var(--g5-access)',
  wfh: 'var(--g5-wfh)',
  teal: 'var(--g5-teal)',
  good: 'var(--g5-good)',
  ink: 'var(--text)',
  muted: 'var(--muted)',
};
const TONE_KEYS = Object.keys(TONE_COLOR);

const esc = (value: unknown) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const n = (value: number) => Math.round(value * 10) / 10;
const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));
const mix = (color: string, pct: number, base = 'var(--panel)') =>
  `color-mix(in srgb, ${color} ${pct}%, ${base})`;

function textW(text: string, size: number, mono = false, weight = 600) {
  const value = String(text);
  if (mono) return value.length * size * 0.62;
  let w = 0;
  for (const ch of value) {
    if (ch === ' ') w += 0.3;
    else if ("ilI.,:;|!'’".includes(ch)) w += 0.3;
    else if ('mwMW@'.includes(ch)) w += 0.86;
    else if (ch >= 'A' && ch <= 'Z') w += 0.68;
    else if (ch >= '0' && ch <= '9') w += 0.6;
    else w += 0.54;
  }
  return w * size * (weight >= 700 ? 1.04 : 1);
}

let UID = 0;

/* ------------------------------------------------------------------ */
/*  Scoped styles                                                      */
/* ------------------------------------------------------------------ */

const STYLE = `
.g5-root{
  --g5-accent:var(--accent);
  --g5-access:light-dark(#c22f52,#ff9fb1);
  --g5-wfh:light-dark(#a86405,#ffd166);
  --g5-teal:light-dark(#067d76,#49d8ca);
  --g5-good:light-dark(#087f55,#46d7a2);
  --g5-on-tone:light-dark(#ffffff,#071226);
  position:relative;display:flex;align-items:center;justify-content:center;
  width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;
  color:var(--text);-webkit-tap-highlight-color:transparent;user-select:none;
  font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
}
.g5-root .g5-svg{display:block;width:100%;height:100%;max-height:100%;font-family:inherit}
.g5-root text{font-family:inherit}
.g5-root .g5-mono{font-family:ui-monospace,"IBM Plex Mono","SFMono-Regular",Menlo,Consolas,monospace}
.g5-root .g5-pkt{stroke:var(--panel);stroke-width:1.4}
.g5-root .g5-mk-accent{fill:var(--g5-accent)}
.g5-root .g5-mk-access{fill:var(--g5-access)}
.g5-root .g5-mk-wfh{fill:var(--g5-wfh)}
.g5-root .g5-mk-teal{fill:var(--g5-teal)}
.g5-root .g5-mk-good{fill:var(--g5-good)}
.g5-root .g5-mk-ink{fill:var(--text)}
.g5-root .g5-mk-muted{fill:var(--muted)}
.g5-root .g5-wave{transform-box:fill-box;transform-origin:center;opacity:0}
.g5-root.is-anim .g5-wave{animation:g5-wave calc(var(--g5-cycle) * .5) cubic-bezier(.2,.55,.3,1) infinite}
@keyframes g5-wave{0%{transform:scale(.5);opacity:.6}100%{transform:scale(1.55);opacity:0}}
.g5-root.is-anim .g5-dashmove{animation:g5-dash calc(var(--g5-cycle) * .5) linear infinite}
@keyframes g5-dash{to{stroke-dashoffset:-28}}
.g5-root.is-anim .g5-breathe{animation:g5-breath calc(var(--g5-cycle) * .25) ease-in-out infinite}
@keyframes g5-breath{0%,100%{opacity:.3}50%{opacity:1}}
.g5-root.is-anim .g5-rise{animation:g5-rise .55s cubic-bezier(.2,.8,.25,1) both}
@keyframes g5-rise{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}
.g5-root.is-anim .g5-spin{animation:g5-spin calc(var(--g5-cycle) * 1.4) linear infinite;transform-box:fill-box;transform-origin:center}
@keyframes g5-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){
  .g5-root.is-anim .g5-wave,.g5-root.is-anim .g5-dashmove,.g5-root.is-anim .g5-breathe,.g5-root.is-anim .g5-rise,.g5-root.is-anim .g5-spin{animation:none}
  .g5-root .g5-wave{opacity:.22}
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
    cls = '',
  } = o;
  const classes = [mono ? 'g5-mono' : '', cls].filter(Boolean).join(' ');
  return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" style="fill:${fill}"${
    spacing !== undefined ? ` letter-spacing="${spacing}"` : ''
  }${opacity !== undefined ? ` opacity="${opacity}"` : ''}${
    classes ? ` class="${classes}"` : ''
  }>${esc(upper ? text.toUpperCase() : text)}</text>`;
}

function wrap(text: string, maxW: number, size: number, weight = 500, mono = false) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const rows = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (textW(next, size, mono, weight) > maxW && cur) {
      rows.push(cur);
      cur = word;
    } else {
      cur = next;
    }
  }
  if (cur) rows.push(cur);
  return rows;
}

function para(x: number, y: number, text: string, maxW: number, o: ParaOptions = {}) {
  const {
    size = 12,
    weight = 500,
    fill = 'var(--muted)',
    lh = size * 1.42,
    anchor = 'start',
    mono = false,
  } = o;
  const rows = wrap(text, maxW, size, weight, mono);
  return rows.map((row, i) => T(x, y + i * lh, row, { size, weight, fill, anchor, mono })).join('');
}

/** Rounded pill label. `x` is the left edge / centre / right edge depending on anchor. */
function pill(x: number, y: number, text: string, o: PillOptions = {}) {
  const {
    tone = 'accent',
    solid = false,
    size = 10.5,
    mono = true,
    anchor = 'start',
    h,
    px = 8,
    upper = false,
    opacity = 1,
    rx,
    weight = 700,
    ink,
    stroke,
    fill,
    spacing,
  } = o;
  const label = upper ? text.toUpperCase() : text;
  const c = TONE_COLOR[tone]! || tone;
  const sp = spacing ?? (upper ? 0.7 : undefined);
  const tw = textW(label, size, mono, weight) + (sp ? label.length * sp : 0);
  const bh = h ?? Math.round(size + 9);
  const bw = Math.ceil(tw + px * 2);
  const left = anchor === 'middle' ? x - bw / 2 : anchor === 'end' ? x - bw : x;
  const top = y - bh / 2;
  const bg = fill ?? (solid ? c : mix(c, 10, 'var(--panel)'));
  const st = stroke ?? (solid ? c : mix(c, 42, 'var(--border)'));
  const fg = ink ?? (solid ? 'var(--g5-on-tone)' : c);
  return `<g${opacity < 1 ? ` opacity="${opacity}"` : ''}><rect x="${n(left)}" y="${n(top)}" width="${bw}" height="${bh}" rx="${
    rx ?? Math.min(8, bh / 2)
  }" style="fill:${bg};stroke:${st}" stroke-width="1.1"/>${T(
    left + bw / 2,
    y + size * 0.36,
    label,
    {
      size,
      weight,
      fill: fg,
      anchor: 'middle',
      mono,
      spacing: sp,
    },
  )}</g>`;
}

/** Blueprint icon in a semantic tone. */
function I(name: string, x: number, y: number, size: number, tone = 'accent', extra = '') {
  return `<g class="g5-ic" style="color:${TONE_COLOR[tone]! || tone}"${extra}>${icon(name, x, y, size)}</g>`;
}

/** Dashed zone / panel with optional mono label and sub-label. */
function zoneBox(
  o: Rect & {
    tone?: string;
    label?: string;
    sub?: string;
    rx?: number;
    fillPct?: number;
    dashed?: boolean;
    labelColor?: string;
    labelSize?: number;
    labelX?: number;
    labelY?: number;
    tint?: number;
    labelWeight?: number;
    upper?: boolean;
  },
) {
  const {
    x,
    y,
    w,
    h,
    tone = 'muted',
    label = '',
    sub = '',
    rx = 16,
    fillPct = 4,
    dashed = true,
    labelColor,
    labelSize = 10.5,
    labelX,
    labelY,
    tint = 80,
    labelWeight = 700,
    upper = true,
  } = o;
  const c = TONE_COLOR[tone]! || tone;
  const fill = `color-mix(in srgb, ${c} ${fillPct}%, color-mix(in srgb, var(--panel) ${tint}%, transparent))`;
  const stroke = `color-mix(in srgb, ${c} 36%, var(--border))`;
  let s = `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" style="fill:${fill};stroke:${stroke}" stroke-width="1.2"${
    dashed ? ' stroke-dasharray="5 6"' : ''
  }/>`;
  if (label) {
    s += T(labelX ?? x + 14, labelY ?? y + 21, label, {
      size: labelSize,
      weight: labelWeight,
      fill: labelColor || (tone === 'muted' ? 'var(--muted)' : c),
      mono: true,
      spacing: 1.1,
      upper,
    });
  }
  if (sub) {
    s += T(labelX ?? x + 14, labelY !== undefined ? labelY + 15 : y + 36, sub, {
      size: 10.5,
      weight: 500,
      fill: 'var(--muted)',
    });
  }
  return s;
}

/** Opaque card face with optional active glow. */
function cardBox(
  o: Rect & {
    tone?: string;
    rx?: number;
    active?: boolean;
    fillOpacity?: number;
    strokeWidth?: number;
    tint?: number;
    strokePct?: number;
    glowPct?: number;
  },
) {
  const {
    x,
    y,
    w,
    h,
    tone = 'accent',
    rx = 14,
    active = false,
    fillOpacity = 0.96,
    strokeWidth = 1.3,
    tint = 0,
    strokePct = 34,
    glowPct = 24,
  } = o;
  const c = TONE_COLOR[tone]! || tone;
  const fillC = tint ? `color-mix(in srgb, ${c} ${tint}%, var(--panel))` : 'var(--panel)';
  let s = '';
  if (active) {
    s += `<rect x="${n(x - 4)}" y="${n(y - 4)}" width="${n(w + 8)}" height="${n(h + 8)}" rx="${rx + 4}" style="fill:none;stroke:${c}" stroke-width="2.4" opacity="${glowPct / 100}"/>`;
  }
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" style="fill:${fillC};stroke:${mix(c, strokePct, 'var(--border)')}" stroke-width="${strokeWidth}"${
    fillOpacity < 1 ? ` fill-opacity="${fillOpacity}"` : ''
  }/>`;
  return s;
}

function hexPoints(cx: number, cy: number, r: number) {
  const pts: Pair[] = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 180) * (60 * i - 90);
    pts.push([n(cx + r * Math.cos(a)), n(cy + r * Math.sin(a))]);
  }
  return pts;
}
function hexPath(cx: number, cy: number, r: number) {
  return `M${hexPoints(cx, cy, r)
    .map((p) => p.join(' '))
    .join('L')}Z`;
}

/** Expanding radio-wave ring (animate only; static renders show nothing extra). */
function wave(ctx: Context, cx: number, cy: number, r: number, tone: string, delayFrac = 0) {
  if (!ctx.animate) return '';
  const c = TONE_COLOR[tone]! || tone;
  return `<circle class="g5-wave" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" style="fill:none;stroke:${c};animation-delay:calc(var(--g5-cycle) * ${-delayFrac})" stroke-width="1.8"/>`;
}

/** Small custom pictograms for objects the shared icon set does not cover. */
function sensor(x: number, y: number, s: number, tone: string, opacity = 1) {
  const c = TONE_COLOR[tone]! || tone;
  const k = s / 24;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${k})" style="color:${c}" opacity="${opacity}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="-7" y="-1.5" width="14" height="11.5" rx="3" fill="color-mix(in srgb, currentColor 14%, var(--panel))"/>
    <circle cx="0" cy="4.2" r="1.9" fill="currentColor" stroke="none"/>
    <path d="M-2.2 -1.8v-2.4M2.2 -1.8v-2.4"/>
    <path d="M-6 -7.6a8.6 8.6 0 0 1 12 0" stroke-width="1.8" opacity=".85"/>
    <path d="M-9.6 -11a13.6 13.6 0 0 1 19.2 0" stroke-width="1.8" opacity=".45"/>
  </g>`;
}

function car(x: number, y: number, s: number, tone: string) {
  const c = TONE_COLOR[tone]! || tone;
  const k = s / 48;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${k})" style="color:${c}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-21 7V-1.5l5-2.2 4.4-8.2h14.6l5.2 8.2 7.8 2.2V7Z" fill="color-mix(in srgb, currentColor 12%, var(--panel))"/>
    <path d="M-9.6 -4.6h17.6l-3.3-5.4h-10.9Z" fill="color-mix(in srgb, currentColor 22%, var(--panel))"/>
    <circle cx="-11" cy="7" r="4.8" fill="var(--panel)"/>
    <circle cx="11.5" cy="7" r="4.8" fill="var(--panel)"/>
    <path d="M-3 7h11" opacity=".45"/>
    <path d="M22.5 -3.5h4.5M22.5 .5h2.6" opacity=".7"/>
  </g>`;
}

/* ------------------------------------------------------------------ */
/*  Animated links (SMIL packets along sampled paths)                  */
/* ------------------------------------------------------------------ */

function parsePath(d: string): Segment[] {
  const segs: Segment[] = [];
  const re = /([MLQC])([^MLQC]*)/g;
  let m;
  let cur: Pair | null = null;
  while ((m = re.exec(d))) {
    const cmd = m[1];
    const nums = (m[2]!.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number);
    if (cmd === 'M') {
      cur = [nums[0]!, nums[1]!];
    } else if (cmd === 'L' && cur) {
      const p: Pair = [nums[0]!, nums[1]!];
      segs.push({ t: 'L', a: cur, b: p });
      cur = p;
    } else if (cmd === 'Q' && cur) {
      const c: Pair = [nums[0]!, nums[1]!];
      const p: Pair = [nums[2]!, nums[3]!];
      segs.push({ t: 'Q', a: cur, c, b: p });
      cur = p;
    } else if (cmd === 'C' && cur) {
      const c1: Pair = [nums[0]!, nums[1]!];
      const c2: Pair = [nums[2]!, nums[3]!];
      const p: Pair = [nums[4]!, nums[5]!];
      segs.push({ t: 'C', a: cur, c1, c2, b: p });
      cur = p;
    }
  }
  return segs;
}

function pointAt(d: string, t: number): Pair {
  const segs = parsePath(d);
  const pts: Pair[] = [];
  for (const s of segs) {
    const N = 26;
    for (let i = 0; i <= N; i += 1) {
      const u = i / N;
      const v = 1 - u;
      let x;
      let y;
      if (s.t === 'L') {
        x = s.a[0] + (s.b[0] - s.a[0]) * u;
        y = s.a[1] + (s.b[1] - s.a[1]) * u;
      } else if (s.t === 'Q') {
        x = v * v * s.a[0] + 2 * v * u * s.c[0] + u * u * s.b[0];
        y = v * v * s.a[1] + 2 * v * u * s.c[1] + u * u * s.b[1];
      } else {
        x =
          v * v * v * s.a[0] +
          3 * v * v * u * s.c1[0] +
          3 * v * u * u * s.c2[0] +
          u * u * u * s.b[0];
        y =
          v * v * v * s.a[1] +
          3 * v * v * u * s.c1[1] +
          3 * v * u * u * s.c2[1] +
          u * u * u * s.b[1];
      }
      pts.push([x, y]);
    }
  }
  if (pts.length === 0) return [0, 0];
  const lens = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) {
    total += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
    lens.push(total);
  }
  const target = clamp(t, 0, 1) * total;
  let i = 1;
  while (i < pts.length - 1 && lens[i]! < target) i += 1;
  const span = lens[i]! - lens[i - 1]! || 1;
  const u = (target - lens[i - 1]!) / span;
  return [
    pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * u,
    pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * u,
  ];
}

function defs(ctx: Context) {
  return `<defs>${TONE_KEYS.map(
    (tone) =>
      `<marker id="${ctx.uid}-a-${tone}" viewBox="0 0 10 10" refX="8.4" refY="5" markerWidth="8.5" markerHeight="8.5" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M1.3 1.7 9 5 1.3 8.3Z" class="g5-mk-${tone}"/></marker>`,
  ).join('')}</defs>`;
}

/**
 * Draw a link with optional markers and travelling packets.
 * Timing arguments (durFrac, beginFrac) are fractions of one step cycle so the
 * choreography follows options.duration (speed changes) automatically.
 */
function flow(ctx: Context, o: FlowOptions) {
  const {
    id,
    d,
    tone = 'accent',
    width = 2.2,
    dashed = false,
    dash = '6 7',
    arrow = 'end',
    packets = 0,
    durFrac = 0.25,
    beginFrac = 0,
    r = 4.6,
    loop = true,
    reverse = false,
    staticT = [0.5],
    pktTone,
    opacity = 1,
    badge = null,
    stagger = true,
    cls = '',
    dashmove = false,
  } = o;
  const c = TONE_COLOR[tone]! || tone;
  const pid = `${ctx.uid}-p-${id}`;
  const hasEnd = arrow === 'end' || arrow === 'both';
  const hasStart = arrow === 'start' || arrow === 'both';
  let out = `<path id="${pid}" d="${d}" class="g5-link${dashmove ? ' g5-dashmove' : ''}${
    cls ? ` ${cls}` : ''
  }" style="stroke:${c}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"${
    dashed ? ` stroke-dasharray="${dash}"` : ''
  }${hasEnd ? ` marker-end="url(#${ctx.uid}-a-${tone})"` : ''}${
    hasStart ? ` marker-start="url(#${ctx.uid}-a-${tone})"` : ''
  }${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
  const pc = TONE_COLOR[pktTone || tone]! || pktTone || tone;
  if (ctx.animate && packets > 0) {
    const dur = Math.max(0.04, durFrac) * ctx.durS;
    for (let i = 0; i < packets; i += 1) {
      const phase = (((beginFrac + (stagger ? i / packets : 0)) % 1) + 1) % 1;
      const begin = -phase * dur;
      const motion = `<animateMotion data-motion="free" data-phase="${phase.toFixed(4)}" dur="${dur.toFixed(
        3,
      )}s" begin="${begin.toFixed(3)}s" repeatCount="${loop ? 'indefinite' : '1'}" fill="freeze"${
        reverse ? ' keyPoints="1;0" keyTimes="0;1" calcMode="linear"' : ''
      }><mpath href="#${pid}" xlink:href="#${pid}"/></animateMotion>`;
      if (badge) {
        const bw = Math.ceil(textW(badge, 8.6, true, 700) + 12);
        out += `<g>${motion}<rect x="${-bw / 2}" y="-8.5" width="${bw}" height="17" rx="8.5" style="fill:${pc};stroke:var(--panel)" stroke-width="1.2"/>${T(
          0,
          3.1,
          badge,
          { size: 8.6, weight: 700, fill: 'var(--g5-on-tone)', anchor: 'middle', mono: true },
        )}</g>`;
      } else {
        out += `<circle r="${r}" class="g5-pkt" style="fill:${pc}">${motion}</circle>`;
      }
    }
  } else if (packets > 0) {
    for (const t of staticT) {
      const [x, y] = pointAt(d, reverse ? 1 - t : t);
      out += `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" class="g5-pkt" style="fill:${pc}"/>`;
    }
  }
  return out;
}

/**
 * One-packet-per-cycle journey marker travelling along an existing path id.
 * Fades in at t0, rides the path until t1, fades out at arrival, and repeats
 * with the step cycle. Static renders show the packet part-way along the path.
 */
function journeyPacket(
  ctx: Context,
  o: {
    pid: string;
    d: string;
    tone?: string;
    t0?: number;
    t1?: number;
    r?: number;
    staticT?: number;
    pktTone?: string;
  },
) {
  const { pid, d, tone = 'ink', t0 = 0, t1 = 0.5, r = 5.4, staticT = 0.5, pktTone } = o;
  const pc = TONE_COLOR[pktTone || tone]! || TONE_COLOR[tone]!;
  if (ctx.animate && t1 > t0) {
    const a = clamp(t0, 0, 1);
    const b = clamp(t1, 0, 1);
    const pad = Math.min(0.016, (b - a) * 0.22);
    const mid = (a + b) / 2;
    const kt = `0;${a.toFixed(3)};${(a + pad).toFixed(3)};${mid.toFixed(3)};${(b - pad).toFixed(3)};${b.toFixed(3)};1`;
    return `<g opacity="0"><animate data-motion="opacity" attributeName="opacity" values="0;0;1;1;1;0;0" keyTimes="${kt}" dur="${ctx.durS}s" repeatCount="indefinite"/><animateMotion data-motion="sequence" data-t0="${a}" data-t1="${b}" dur="${ctx.durS}s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;${a.toFixed(3)};${b.toFixed(3)};1"><mpath href="#${pid}" xlink:href="#${pid}"/></animateMotion><circle r="${r}" class="g5-pkt" style="fill:${pc}"/></g>`;
  }
  const [x, y] = pointAt(d, staticT);
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" class="g5-pkt" style="fill:${pc}"/>`;
}

/** Ring pulse that fires once per step cycle around tPeak (0..1). */
function smPulse(
  ctx: Context,
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  tPeak: number,
  tone = 'accent',
  width = 2.2,
) {
  if (!ctx.animate) return '';
  const c = TONE_COLOR[tone]!;
  const a = clamp(tPeak - 0.035, 0.001, 0.99);
  const b = clamp(tPeak + 0.035, 0.002, 0.999);
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${r0}" style="fill:none;stroke:${c}" stroke-width="${width}" opacity="0"><animate attributeName="opacity" values="0;0;0.85;0;0" keyTimes="0;${a.toFixed(3)};${tPeak.toFixed(3)};${b.toFixed(3)};1" dur="${ctx.durS}s" repeatCount="indefinite"/><animate attributeName="r" values="${r0};${r0};${r1};${r1}" keyTimes="0;${a.toFixed(3)};${b.toFixed(3)};1" dur="${ctx.durS}s" repeatCount="indefinite"/></circle>`;
}

/** Legend strip pinned to the bottom of a wide scene. */
function legendBar(o: {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  items?: {
    tone: string;
    label: string;
    dot?: boolean;
    badge?: string;
    dashed?: boolean;
    ink?: string;
    gap?: number;
  }[];
  note?: string;
  note2?: string;
  size?: number;
}) {
  const { x = 24, y = 574, w = 912, h = 32, items = [], note = '', note2 = '', size = 10.5 } = o;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" style="fill:color-mix(in srgb, var(--panel) 88%, transparent);stroke:var(--border)" stroke-width="1"/>`;
  let cur = x + 14;
  for (const it of items) {
    const c = TONE_COLOR[it.tone]! || it.tone;
    const cy = y + h / 2;
    if (it.dot) {
      s += `<circle cx="${cur + 7}" cy="${cy}" r="4.3" style="fill:${c}"/>`;
    } else if (it.badge) {
      const bw = Math.ceil(textW(it.badge, 8.6, true, 700) + 12);
      s += `<rect x="${cur}" y="${cy - 8.5}" width="${bw}" height="17" rx="8.5" style="fill:${c}"/>${T(cur + bw / 2, cy + 3.1, it.badge, { size: 8.6, weight: 700, fill: 'var(--g5-on-tone)', anchor: 'middle', mono: true })}`;
      cur += bw - 20;
    } else {
      s += `<path d="M${cur} ${cy} h20" style="stroke:${c};fill:none" stroke-width="2.4" stroke-linecap="round"${
        it.dashed ? ' stroke-dasharray="5 5"' : ''
      }/>`;
    }
    const tx = cur + (it.dot ? 17 : 27);
    s += T(tx, cy + 3.8, it.label, { size, weight: 600, fill: it.ink || 'var(--muted)' });
    cur = tx + textW(it.label, size, false, 600) + (it.gap ?? 18);
  }
  if (note) {
    s += T(x + w - 14, note2 ? y + h / 2 - 2 : y + h / 2 + 3.8, note, {
      size: 9.8,
      weight: 600,
      fill: 'var(--muted)',
      anchor: 'end',
    });
  }
  if (note2) {
    s += T(x + w - 14, y + h / 2 + 11.5, note2, {
      size: 9.8,
      weight: 500,
      fill: 'var(--muted)',
      anchor: 'end',
    });
  }
  return s;
}

/* ------------------------------------------------------------------ */
/*  Overview scene — 5G architecture at a glance (wide)                */
/* ------------------------------------------------------------------ */

function sceneOverview(ctx: Context) {
  let out = '';

  // Header
  out += T(24, 27, '5G ARCHITECTURE AT A GLANCE', {
    size: 11,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1.3,
  });
  out += pill(936, 22, '5G.pdf p.9 · service vision', {
    tone: 'accent',
    size: 9.2,
    anchor: 'end',
    px: 7,
  });
  out += T(24, 48, 'From wireless access through Cloud-RAN to the internet.', {
    size: 11.6,
    weight: 600,
    fill: 'var(--muted)',
  });

  /* ---- Radio edge ---- */
  out += zoneBox({
    x: 24,
    y: 64,
    w: 300,
    h: 410,
    tone: 'accent',
    label: 'RADIO EDGE · RRUs ASSUMED*',
    sub: 'macro + small cells · D2D/MN · UDN (p.9)',
    fillPct: 2.8,
  });

  // Devices and machines (map's ue tooltip is small-cell specific, so signal only)
  out += '<g data-signal="Access">';
  out += I('phone', 52, 134, 34, 'ink');
  out += I('laptop', 96, 136, 38, 'ink');
  out += car(146, 138, 40, 'ink');
  out += sensor(192, 136, 26, 'teal');
  out += I('controller', 238, 136, 30, 'ink');
  out += '</g>';

  // Wireless access (rose)
  const accessFlows: [string, string][] = [
    ['ov-a1', 'M54 152 Q 54 186 80 210'],
    ['ov-a2', 'M96 156 Q 96 184 96 208'],
    ['ov-a3', 'M150 158 Q 172 188 194 212'],
    ['ov-a4', 'M194 152 Q 198 184 202 208'],
    ['ov-a5', 'M240 152 Q 252 184 258 222'],
  ];
  out += '<g data-signal="Access">';
  accessFlows.forEach(([id, d], i) => {
    out += flow(ctx, {
      id,
      d,
      tone: 'access',
      width: 2.1,
      arrow: 'end',
      packets: 1,
      durFrac: 0.25,
      beginFrac: i * 0.04,
      r: 3.4,
      staticT: [0.5],
    });
  });
  out += '</g>';

  // Macro radio node (RRU assumed)
  out += '<g data-station="macro">';
  out += `<path d="${hexPath(92, 264, 54)}" style="fill:${mix(
    TONE_COLOR.accent,
    6,
    'var(--panel)',
  )};stroke:${mix(TONE_COLOR.accent, 42, 'var(--border)')}" stroke-width="1.6"/>`;
  out += wave(ctx, 92, 230, 28, 'access', 0);
  out += I('tower', 92, 264, 72, 'accent');
  out += T(92, 338, 'Macro radio node', { size: 11.6, weight: 700, anchor: 'middle' });
  out += T(92, 353, 'traditional access · RRU', {
    size: 9.6,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += '</g>';

  // Small cells (RRU assumed)
  out += '<g data-station="small">';
  out += wave(ctx, 204, 214, 18, 'wfh', 0.06);
  out += wave(ctx, 262, 226, 18, 'wfh', 0.16);
  out += wave(ctx, 218, 282, 18, 'wfh', 0.26);
  out += I('antenna', 204, 230, 42, 'wfh');
  out += I('antenna', 262, 242, 42, 'wfh');
  out += I('antenna', 218, 298, 40, 'wfh');
  out += T(232, 338, 'Small cells · UDN', {
    size: 11.4,
    weight: 700,
    fill: TONE_COLOR.wfh,
    anchor: 'middle',
  });
  out += T(232, 353, 'micro · (ultra-)pico · femto', {
    size: 9.4,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += '</g>';

  // Wireless fronthaul between small cells (amber, dashed)
  const wfhFlows: [string, string, number][] = [
    ['ov-wf1', 'M225 232 Q 232 226 240 236', 0],
    ['ov-wf2', 'M202 252 Q 198 266 211 279', 0.05],
    ['ov-wf3', 'M252 263 Q 248 278 236 284', 0.1],
  ];
  wfhFlows.forEach(([id, d, begin]) => {
    out += flow(ctx, {
      id,
      d,
      tone: 'wfh',
      width: 2,
      dashed: true,
      dash: '4 4',
      arrow: 'both',
      packets: 1,
      durFrac: 0.25,
      beginFrac: begin,
      r: 3.2,
      staticT: [0.5],
    });
  });

  // Radio-edge capabilities
  out += pill(38, 392, 'D2D · MN · URC', { tone: 'access', size: 8.6, px: 7 });
  out += pill(170, 392, 'CoMP · massive MIMO', { tone: 'accent', size: 8.6, px: 7 });
  out += pill(38, 418, 'MMC + URC', { tone: 'teal', size: 8.6, px: 7 });
  out += pill(132, 418, 'Ephemeral network', { tone: 'access', size: 8.6, px: 7 });
  out += pill(38, 444, 'Nomadic nodes', { tone: 'muted', size: 8.6, px: 7 });

  // Wired fronthaul into Cloud-RAN (white in p.9; accent in this lesson)
  out += '<g data-signal="Fronthaul">';
  out += flow(ctx, {
    id: 'ov-fh1',
    d: 'M132 222 C 190 150, 260 128, 352 144',
    tone: 'accent',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.5,
    r: 4.2,
    staticT: [0.45],
  });
  out += flow(ctx, {
    id: 'ov-fh2',
    d: 'M282 236 C 310 214, 326 184, 352 168',
    tone: 'accent',
    width: 2.4,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.08,
    r: 3.8,
    staticT: [0.5],
  });
  out += '</g>';
  /* ---- Transport, processing and services ---- */
  out += zoneBox({
    x: 336,
    y: 64,
    w: 600,
    h: 410,
    tone: 'accent',
    label: 'TRANSPORT, PROCESSING & SERVICES',
    sub: 'wired fronthaul → Cloud-RAN → wired backhaul → aggregation → OAM → internet (p.9)',
    fillPct: 2.2,
  });

  // Cloud-RAN
  out += '<g data-station="ran">';
  out += cardBox({
    x: 352,
    y: 124,
    w: 150,
    h: 128,
    tone: 'accent',
    rx: 16,
    tint: 4,
    strokePct: 42,
  });
  out += T(364, 144, 'CLOUD-RAN', {
    size: 9.2,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });
  out += wave(ctx, 427, 170, 20, 'accent', 0.1);
  out += I('server', 427, 174, 40, 'accent');
  out += T(427, 218, 'Cloud-RAN', { size: 14.2, weight: 700, anchor: 'middle' });
  out += T(427, 234, 'centralised processing', {
    size: 9.2,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += '</g>';

  // Aggregation network
  out += '<g data-station="agg">';
  out += cardBox({
    x: 561,
    y: 124,
    w: 150,
    h: 128,
    tone: 'accent',
    rx: 16,
    tint: 3.5,
    strokePct: 42,
  });
  out += T(573, 144, 'AGGREGATION', {
    size: 9.2,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });
  out += wave(ctx, 636, 172, 22, 'accent', 0.18);
  out += I('cloud', 636, 174, 42, 'accent');
  out += T(636, 218, 'Aggregation network', { size: 12, weight: 700, anchor: 'middle' });
  out += T(636, 234, '(local, regional, national)', {
    size: 8.6,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += '</g>';

  // Centralised functions & OAM
  out += '<g data-station="oam">';
  out += cardBox({
    x: 770,
    y: 124,
    w: 150,
    h: 128,
    tone: 'accent',
    rx: 16,
    tint: 3,
    strokePct: 42,
  });
  out += T(782, 144, 'CENTRALISED FUNCTIONS', {
    size: 8.0,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.5,
  });
  out += I('server', 827, 174, 34, 'accent');
  out += I('database', 867, 176, 28, 'accent');
  out += T(845, 212, 'Centralised functions', { size: 10.8, weight: 700, anchor: 'middle' });
  out += T(845, 228, '& OAM', { size: 13.2, weight: 700, anchor: 'middle' });
  out += '</g>';

  // Wired backhaul links
  out += '<g data-signal="Backhaul">';
  out += flow(ctx, {
    id: 'ov-bh1',
    d: 'M502 188 H561',
    tone: 'ink',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 4,
    staticT: [0.5],
  });
  out += T(531, 168, 'wired', {
    size: 8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
    spacing: 0.5,
  });
  out += T(531, 178, 'backhaul', {
    size: 8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
    spacing: 0.5,
  });
  out += flow(ctx, {
    id: 'ov-bh2',
    d: 'M711 188 H770',
    tone: 'ink',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.06,
    r: 4,
    staticT: [0.5],
  });
  out += T(740, 168, 'wired', {
    size: 8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
    spacing: 0.5,
  });
  out += T(740, 178, 'backhaul', {
    size: 8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
    spacing: 0.5,
  });
  out += flow(ctx, {
    id: 'ov-bh3',
    d: 'M845 252 V288',
    tone: 'ink',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.1,
    r: 4,
    staticT: [0.5],
  });
  out += T(838, 274, 'wired backhaul', {
    size: 7.6,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'end',
    spacing: 0.3,
  });
  out += '</g>';

  // Software-defined control
  out += '<g data-station="ctrl">';
  out += cardBox({
    x: 352,
    y: 288,
    w: 359,
    h: 96,
    tone: 'accent',
    rx: 16,
    tint: 2.5,
    strokePct: 34,
  });
  out += T(366, 306, 'SOFTWARE-DEFINED CONTROL · p.13', {
    size: 8.8,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.8,
  });
  out += T(366, 328, 'NFV + SDN unify control', { size: 14.6, weight: 700 });
  out += para(
    366,
    345,
    'Virtualised functions, programmable multi-tenant networks and services; OA&M / BSS / OSS automation with cognitive support and big data (pp.10, 13).',
    330,
    { size: 9.4, lh: 12.6, fill: 'var(--muted)' },
  );
  out += '</g>';
  out += flow(ctx, {
    id: 'ov-ctl1',
    d: 'M427 288 V252',
    tone: 'accent',
    width: 1.8,
    dashed: true,
    dash: '4 4',
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'ov-ctl2',
    d: 'M636 288 V252',
    tone: 'accent',
    width: 1.8,
    dashed: true,
    dash: '4 4',
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.06,
    r: 3,
    staticT: [0.5],
  });
  out += T(531, 274, 'control', {
    size: 8,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    anchor: 'middle',
    spacing: 0.6,
  });

  // Internet
  out += '<g data-station="net">';
  out += cardBox({ x: 770, y: 288, w: 150, h: 96, tone: 'ink', rx: 16, strokePct: 30 });
  out += T(782, 306, 'INTERNET', {
    size: 8.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    spacing: 1,
  });
  out += I('internet', 845, 330, 34, 'ink');
  out += T(845, 365, 'Internet', { size: 13.6, weight: 700, anchor: 'middle' });
  out += T(845, 378, 'servers & services', {
    size: 8.8,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += '</g>';

  // Figure summary
  out += T(366, 412, 'SUMMARY', {
    size: 8.6,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.9,
  });
  out += T(
    366,
    432,
    'Fronthaul connects radio nodes to processing; backhaul connects processing to the wider network.',
    { size: 10.2, weight: 600, fill: 'var(--text)' },
  );

  /* ---- Enabler strip ---- */
  const sy = 488;
  out += cardBox({ x: 24, y: sy, w: 912, h: 74, tone: 'muted', rx: 16, strokePct: 55 });
  const enablers = [
    {
      k: 'RADIO EDGE',
      t: 'UDN · CoMP · massive MIMO',
      s: 'D2D · MN · ephemeral · MMC+URC',
      tone: 'accent',
    },
    {
      k: 'TRANSPORT',
      t: 'wireless + wired fronthaul',
      s: 'fibre · SDN optics · mmWave',
      tone: 'accent',
    },
    {
      k: 'SPECTRUM',
      t: 'sub-1 GHz · 1–6 GHz · above 6 GHz',
      s: 'coverage · balance · capacity (p.22)',
      tone: 'wfh',
    },
    {
      k: 'SOFTWARE',
      t: 'NFV + SDN · OA&M automation',
      s: 'unified control for multi-tenant networks',
      tone: 'accent',
    },
  ];
  const cw = 912 / 4;
  enablers.forEach((e, i) => {
    const x = 24 + cw * i;
    if (i > 0)
      out += `<path d="M${x} ${sy + 14} V${sy + 60}" style="stroke:var(--border);fill:none" stroke-width="1" opacity=".7"/>`;
    out += T(x + 16, sy + 18, e.k, {
      size: 8.6,
      weight: 700,
      fill: TONE_COLOR[e.tone]!,
      mono: true,
      spacing: 0.9,
    });
    out += T(x + 16, sy + 36, e.t, { size: 10.2, weight: 700 });
    out += T(x + 16, sy + 52, e.s, { size: 8.8, weight: 500, fill: 'var(--muted)' });
  });

  /* ---- Legend ---- */
  out += legendBar({
    items: [
      { tone: 'access', label: 'wireless access' },
      { tone: 'wfh', label: 'wireless fronthaul', dashed: true },
      { tone: 'accent', label: 'wired fronthaul' },
      { tone: 'ink', label: 'wired backhaul' },
    ],
    note: 'RRUs assumed at radio nodes* (p.9)',
    note2: 'OA&M = Operation, Administration & Management',
  });

  return out;
}

/* ------------------------------------------------------------------ */
/*  Overview scene — compact architecture at a glance                  */
/* ------------------------------------------------------------------ */

function sceneOverviewCompact(ctx: Context) {
  let out = '';
  out += T(14, 21, '5G ARCHITECTURE AT A GLANCE', {
    size: 9.2,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.9,
  });
  out += pill(506, 17, 'p.9 service vision', { tone: 'accent', size: 8.2, anchor: 'end', px: 6 });
  out += T(14, 40, 'From wireless access through Cloud-RAN to the internet.', {
    size: 9.4,
    weight: 600,
    fill: 'var(--muted)',
  });
  out += T(
    14,
    52,
    'Fronthaul connects radio nodes to processing; backhaul connects processing to the wider network.',
    {
      size: 8.6,
      weight: 500,
      fill: 'var(--muted)',
    },
  );

  /* ---- Radio edge ---- */
  out += zoneBox({
    x: 10,
    y: 60,
    w: 500,
    h: 114,
    tone: 'accent',
    label: 'RADIO EDGE · RRUs ASSUMED*',
    fillPct: 2.8,
    labelSize: 9.2,
    labelX: 22,
    labelY: 78,
  });

  // Devices and machines (map's ue tooltip is small-cell specific, so signal only)
  out += '<g data-signal="Access">';
  out += I('phone', 32, 124, 28, 'ink');
  out += I('laptop', 68, 126, 30, 'ink');
  out += car(104, 128, 32, 'ink');
  out += sensor(136, 126, 20, 'teal');
  out += T(82, 162, 'devices & machines', {
    size: 8,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += '</g>';

  out += '<g data-station="macro">';
  out += `<path d="${hexPath(172, 124, 23)}" style="fill:${mix(
    TONE_COLOR.accent,
    6,
    'var(--panel)',
  )};stroke:${mix(TONE_COLOR.accent, 42, 'var(--border)')}" stroke-width="1.3"/>`;
  out += wave(ctx, 172, 108, 13, 'access', 0);
  out += I('tower', 172, 124, 38, 'accent');
  out += T(172, 158, 'macro · RRU', {
    size: 8,
    weight: 700,
    fill: TONE_COLOR.accent,
    anchor: 'middle',
  });
  out += '</g>';

  out += '<g data-station="small">';
  out += wave(ctx, 224, 108, 12, 'wfh', 0.08);
  out += wave(ctx, 272, 114, 12, 'wfh', 0.18);
  out += I('antenna', 224, 120, 30, 'wfh');
  out += I('antenna', 272, 126, 30, 'wfh');
  out += T(248, 158, 'small cells · UDN', {
    size: 8,
    weight: 700,
    fill: TONE_COLOR.wfh,
    anchor: 'middle',
  });
  out += '</g>';
  out += flow(ctx, {
    id: 'ovc-wf',
    d: 'M238 122 Q 248 114 258 124',
    tone: 'wfh',
    width: 1.8,
    dashed: true,
    dash: '3 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    r: 2.8,
    staticT: [0.5],
  });

  const accessC: [string, string][] = [
    ['ovc-a1', 'M40 138 Q 100 152 156 140'],
    ['ovc-a2', 'M74 142 Q 116 154 158 144'],
    ['ovc-a3', 'M118 142 Q 168 152 214 134'],
    ['ovc-a4', 'M140 134 Q 176 140 208 128'],
  ];
  out += '<g data-signal="Access">';
  accessC.forEach(([id, d], i) => {
    out += flow(ctx, {
      id,
      d,
      tone: 'access',
      width: 1.9,
      arrow: 'end',
      packets: 1,
      durFrac: 0.25,
      beginFrac: i * 0.05,
      r: 3,
      staticT: [0.5],
    });
  });
  out += '</g>';

  out += pill(312, 108, 'D2D · MN · URC', { tone: 'access', size: 7.8, px: 5 });
  out += pill(392, 108, 'CoMP · massive MIMO', { tone: 'accent', size: 7.8, px: 5 });
  out += pill(312, 132, 'MMC + URC', { tone: 'teal', size: 7.8, px: 5 });
  out += pill(376, 132, 'Ephemeral network', { tone: 'access', size: 7.8, px: 5 });
  out += pill(312, 156, 'Nomadic nodes', { tone: 'muted', size: 7.8, px: 5 });

  /* ---- Wired fronthaul to Cloud-RAN ---- */
  out += '<g data-signal="Fronthaul">';
  out += flow(ctx, {
    id: 'ovc-fh',
    d: 'M80 174 V190',
    tone: 'accent',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3,
    staticT: [0.5],
  });
  out += T(88, 185, 'wired fronthaul', {
    size: 7.4,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.4,
  });
  out += '</g>';

  /* ---- Row 2: Cloud-RAN -> Aggregation -> OAM ---- */
  out += '<g data-station="ran">';
  out += cardBox({ x: 10, y: 190, w: 140, h: 72, tone: 'accent', rx: 13, tint: 4, strokePct: 42 });
  out += T(20, 207, 'CLOUD-RAN', {
    size: 8.2,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.7,
  });
  out += I('server', 38, 235, 30, 'accent');
  out += T(58, 228, 'Cloud-RAN', { size: 11.2, weight: 700 });
  out += T(58, 242, 'centralised', { size: 8.2, weight: 500, fill: 'var(--muted)' });
  out += T(58, 253, 'radio processing', { size: 8.2, weight: 500, fill: 'var(--muted)' });
  out += '</g>';

  out += '<g data-station="agg">';
  out += cardBox({
    x: 190,
    y: 190,
    w: 140,
    h: 72,
    tone: 'accent',
    rx: 13,
    tint: 3.5,
    strokePct: 42,
  });
  out += T(200, 207, 'AGGREGATION', {
    size: 8.2,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.7,
  });
  out += I('cloud', 218, 235, 30, 'accent');
  out += T(238, 226, 'Aggregation', { size: 10.4, weight: 700 });
  out += T(238, 240, 'local · regional', { size: 8, weight: 500, fill: 'var(--muted)' });
  out += T(238, 251, 'national', { size: 8, weight: 500, fill: 'var(--muted)' });
  out += '</g>';

  out += '<g data-station="oam">';
  out += cardBox({ x: 370, y: 190, w: 140, h: 72, tone: 'accent', rx: 13, tint: 3, strokePct: 42 });
  out += T(380, 207, 'CENTRALISED · OAM', {
    size: 8.0,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.5,
  });
  out += I('server', 394, 236, 24, 'accent');
  out += I('database', 414, 237, 18, 'accent');
  out += T(428, 226, 'Functions & OAM', { size: 9.2, weight: 700 });
  out += T(428, 240, 'Operation, Admin', { size: 7.8, weight: 500, fill: 'var(--muted)' });
  out += T(428, 251, '& Management', { size: 7.8, weight: 500, fill: 'var(--muted)' });
  out += '</g>';

  out += '<g data-signal="Backhaul">';
  out += flow(ctx, {
    id: 'ovc-bh1',
    d: 'M150 226 H190',
    tone: 'ink',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3.2,
    staticT: [0.5],
  });
  out += T(170, 211, 'wired', {
    size: 6.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
  });
  out += T(170, 220, 'backhaul', {
    size: 6.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
  });
  out += flow(ctx, {
    id: 'ovc-bh2',
    d: 'M330 226 H370',
    tone: 'ink',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.06,
    r: 3.2,
    staticT: [0.5],
  });
  out += T(350, 211, 'wired', {
    size: 6.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
  });
  out += T(350, 220, 'backhaul', {
    size: 6.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
  });
  out += flow(ctx, {
    id: 'ovc-bh3',
    d: 'M440 262 V286',
    tone: 'ink',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.08,
    r: 3.2,
    staticT: [0.5],
  });
  out += T(434, 278, 'wired backhaul', {
    size: 6.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'end',
  });
  out += '</g>';

  /* ---- Control link ---- */
  out += flow(ctx, {
    id: 'ovc-ctl',
    d: 'M260 286 V262',
    tone: 'accent',
    width: 1.6,
    dashed: true,
    dash: '3 4',
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 2.6,
    staticT: [0.5],
  });
  out += T(268, 278, 'control', {
    size: 7.0,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.4,
  });

  /* ---- Row 3: software control + internet ---- */
  out += '<g data-station="ctrl">';
  out += cardBox({
    x: 10,
    y: 286,
    w: 340,
    h: 64,
    tone: 'accent',
    rx: 13,
    tint: 2.5,
    strokePct: 34,
  });
  out += T(22, 301, 'SOFTWARE-DEFINED CONTROL · p.13', {
    size: 8.0,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.6,
  });
  out += T(22, 317, 'NFV + SDN · OA&M / BSS / OSS automation', { size: 10.2, weight: 700 });
  out += T(22, 331, 'Virtualised functions, programmable multi-tenant networks & services;', {
    size: 8.2,
    weight: 500,
    fill: 'var(--muted)',
  });
  out += T(22, 342, 'automation with cognitive support and big data (pp.10, 13).', {
    size: 8.2,
    weight: 500,
    fill: 'var(--muted)',
  });
  out += '</g>';

  out += '<g data-station="net">';
  out += cardBox({ x: 370, y: 286, w: 140, h: 64, tone: 'ink', rx: 13, strokePct: 30 });
  out += T(380, 301, 'INTERNET', {
    size: 8.2,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    spacing: 0.8,
  });
  out += I('internet', 398, 327, 26, 'ink');
  out += T(418, 326, 'Internet', { size: 11.2, weight: 700 });
  out += T(418, 340, 'servers & services', { size: 8.0, weight: 500, fill: 'var(--muted)' });
  out += '</g>';

  /* ---- Legend ---- */
  out += legendBar({
    x: 10,
    y: 356,
    w: 500,
    h: 28,
    size: 8.2,
    items: [
      { tone: 'access', label: 'wireless access', gap: 6 },
      { tone: 'wfh', label: 'wireless FH', dashed: true, gap: 6 },
      { tone: 'accent', label: 'wired FH', gap: 6 },
      { tone: 'ink', label: 'wired backhaul', gap: 6 },
    ],
  });
  out += T(
    260,
    395,
    'RRUs assumed at radio nodes* (p.9) · OAM = Operation, Administration & Management',
    { size: 8.2, weight: 500, fill: 'var(--muted)', anchor: 'middle' },
  );

  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene 0 — Three traffic profiles, one infrastructure               */
/* ------------------------------------------------------------------ */

function sceneDemand(ctx: Context) {
  const card = (
    x: number,
    y: number,
    w: number,
    h: number,
    o: { tone: string; title: string; l1: string; l2: string; icons: string; idx: string },
  ) => {
    const { tone, title, l1, l2, icons, idx } = o;
    const c = TONE_COLOR[tone]!;
    let s = cardBox({ x, y, w, h, tone, rx: 16, tint: 0, strokePct: 30 });
    s += `<rect x="${x}" y="${y + 18}" width="4" height="${h - 36}" rx="2" style="fill:${c}"/>`;
    s += T(x + 18, y + 24, `PROFILE ${idx}`, {
      size: 9.5,
      weight: 700,
      fill: c,
      mono: true,
      spacing: 1.3,
    });
    s += icons;
    s += T(x + 182, y + 46, title, { size: 19.5, weight: 700 });
    s += T(x + 182, y + 71, l1, { size: 13.5, weight: 600, fill: 'var(--text)' });
    s += T(x + 182, y + 91, l2, { size: 12, weight: 500, fill: 'var(--muted)' });
    return s;
  };

  const c1y = 48;
  const c2y = 190;
  const c3y = 332;
  const cardX = 24;
  const cardW = 470;
  const cardH = 128;

  // Profile 1 — video icons with soft accent screen halos
  const icons1 =
    `<circle cx="96" cy="${c1y + 72}" r="38" style="fill:${mix(TONE_COLOR.accent, 8, 'var(--panel)')}"/>` +
    I('phone', 66, c1y + 70, 52, 'accent') +
    I('laptop', 122, c1y + 70, 58, 'accent') +
    `<path d="M145 ${c1y + 48} a9 9 0 0 1 0 12 M151 ${c1y + 43} a16 16 0 0 1 0 22" style="stroke:${TONE_COLOR.access};fill:none" stroke-width="2" stroke-linecap="round" opacity=".85"/>`;

  // Profile 2 — sensor mesh
  const icons2 =
    `<circle cx="96" cy="${c2y + 70}" r="40" style="fill:${mix(TONE_COLOR.teal, 7, 'var(--panel)')}"/>` +
    `<path d="M54 ${c2y + 50} L84 ${c2y + 46} L120 ${c2y + 50} M54 ${c2y + 50} L64 ${c2y + 86} M84 ${c2y + 46} L106 ${c2y + 86} M120 ${c2y + 50} L136 ${c2y + 84} M64 ${c2y + 86} L106 ${c2y + 86} L136 ${c2y + 84}" style="stroke:${TONE_COLOR.teal};fill:none" stroke-width="1.4" stroke-dasharray="3 4" opacity=".55"/>` +
    sensor(54, c2y + 52, 26, 'teal') +
    sensor(94, c2y + 44, 28, 'teal') +
    sensor(134, c2y + 52, 26, 'teal') +
    sensor(64, c2y + 92, 24, 'teal') +
    sensor(106, c2y + 94, 26, 'teal') +
    sensor(140, c2y + 90, 22, 'teal');

  // Profile 3 — remote control + vehicle
  const icons3 =
    `<circle cx="96" cy="${c3y + 70}" r="38" style="fill:${mix(TONE_COLOR.access, 8, 'var(--panel)')}"/>` +
    I('controller', 64, c3y + 70, 52, 'access') +
    car(120, c3y + 74, 52, 'access') +
    `<path d="M91 ${c3y + 62} q9 -12 20 -2" style="stroke:${TONE_COLOR.access};fill:none" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 4"/>`;

  let out = '';
  out += card(cardX, c1y, cardW, cardH, {
    tone: 'accent',
    idx: '01',
    title: 'High throughput',
    l1: 'Video services',
    l2: 'HD video and teleworking, available everywhere',
    icons: icons1,
  });
  out += card(cardX, c2y, cardW, cardH, {
    tone: 'teal',
    idx: '02',
    title: 'Low energy',
    l1: 'Long-life sensors',
    l2: 'Massive numbers of objects and sensors',
    icons: icons2,
  });
  out += card(cardX, c3y, cardW, cardH, {
    tone: 'access',
    idx: '03',
    title: 'Low latency',
    l1: 'Mission-critical services',
    l2: 'V2V / V2R, public safety and remote control',
    icons: icons3,
  });

  // Funnel: three demand streams converge on the 5G infrastructure panel
  const fx = 576;
  const fy = 252;
  const lanes = [
    { y: c1y + 64, tone: 'accent', r: 6, packets: 2, dur: 0.25, begin: 0, t: 0.55, id: 'd1' },
    { y: c2y + 64, tone: 'teal', r: 3.6, packets: 3, dur: 0.25, begin: 0.03, t: 0.5, id: 'd2' },
    { y: c3y + 64, tone: 'access', r: 5.4, packets: 1, dur: 0.25, begin: 0.1, t: 0.45, id: 'd3' },
  ];
  for (const lane of lanes) {
    const d = `M${cardX + cardW} ${lane.y} C ${cardX + cardW + 34} ${lane.y}, 544 ${fy}, ${fx} ${fy}`;
    out += flow(ctx, {
      id: lane.id,
      d,
      tone: lane.tone,
      width: 2.4,
      dashed: true,
      dash: '2 7',
      arrow: 'end',
      packets: lane.packets,
      durFrac: lane.dur,
      beginFrac: lane.begin,
      r: lane.r,
      staticT: [lane.t],
    });
  }

  // Infrastructure panel
  const px = 566;
  const py = 48;
  const pw = 370;
  const ph = 412;
  out += cardBox({ x: px, y: py, w: pw, h: ph, tone: 'accent', rx: 18, tint: 2.5, strokePct: 36 });
  out += T(px + 18, py + 26, '5G INFRASTRUCTURE', {
    size: 11,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1.3,
  });
  out += pill(px + pw - 16, py + 21, '2019 · NR · Gbps', {
    tone: 'accent',
    size: 9.2,
    anchor: 'end',
    px: 7,
  });
  out += `<path d="M${px + 16} ${py + 38} H${px + pw - 16}" style="stroke:${TONE_COLOR.accent};fill:none" stroke-width="1" stroke-dasharray="3 5" opacity=".45"/>`;

  // mini service-vision composition inside the panel (5G.pdf p.9)
  const tx = 646;
  const ty = 138 + 72;
  out += wave(ctx, tx, ty - 34, 40, 'access', 0);
  out += I('tower', tx, ty, 92, 'accent');
  out += I('phone', 730, 190, 42, 'ink');
  out += I('antenna', 800, 198, 50, 'wfh');
  out += I('building', 860, 196, 58, 'muted');
  out += T(px + 18, 292, 'radio edge', { size: 11.5, weight: 600, fill: 'var(--muted)' });
  out += T(px + 18, 308, 'RRUs assumed*', { size: 10.5, weight: 500, fill: 'var(--muted)' });
  out += flow(ctx, {
    id: 'm-access1',
    d: `M${tx + 30} 206 Q 700 176 708 190`,
    tone: 'access',
    width: 2,
    dashed: true,
    dash: '5 5',
    arrow: 'both',
    packets: 1,
    durFrac: 0.5,
    r: 3.4,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'm-wfh',
    d: 'M752 196 Q 774 186 788 196',
    tone: 'wfh',
    width: 2,
    dashed: true,
    dash: '4 5',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.05,
    r: 3.2,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'm-access2',
    d: 'M816 202 Q 834 188 846 196',
    tone: 'access',
    width: 2,
    dashed: true,
    dash: '5 5',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.1,
    r: 3.2,
    staticT: [0.5],
  });

  // lower row: Cloud-RAN -> aggregation -> internet
  out += I('server', 632, 362, 58, 'accent');
  out += I('cloud', 750, 358, 60, 'accent');
  out += I('internet', 864, 356, 56, 'ink');
  out += T(632, 404, 'Cloud-RAN', {
    size: 11.5,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += T(750, 400, 'aggregation', {
    size: 11.5,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += T(864, 398, 'internet', {
    size: 11.5,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += flow(ctx, {
    id: 'm-wired1',
    d: `M${tx - 14} 262 C ${tx - 18} 300, 630 312, 632 334`,
    tone: 'accent',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.12,
    r: 3.6,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'm-wired2',
    d: 'M660 364 H720',
    tone: 'accent',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.17,
    r: 3.6,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'm-bh',
    d: 'M779 358 H836',
    tone: 'ink',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.22,
    r: 3.6,
    staticT: [0.5],
  });

  out += T(px + 18, py + ph - 16, 'One shared infrastructure carries all three profiles', {
    size: 11.5,
    weight: 500,
    fill: 'var(--muted)',
  });

  // METIS targets strip (5G.pdf p.18)
  const sy = 484;
  const sh = 116;
  out += cardBox({ x: 24, y: sy, w: 912, h: sh, tone: 'muted', rx: 16, strokePct: 55 });
  out += T(42, sy + 26, '5G TARGETS · METIS (p.18)', {
    size: 10.5,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    spacing: 1.2,
  });
  const stats = [
    { v: '1000×', l: ['Mobile data', 'volumes'], tone: 'accent' },
    { v: '10–100×', l: ['Connected', 'devices'], tone: 'teal' },
    { v: '5×', l: ['Lower', 'latency'], tone: 'access' },
    { v: '10–100×', l: ['End-user', 'data rates'], tone: 'accent' },
    { v: '10×', l: ['Battery life for', 'low-power devices'], tone: 'teal' },
  ];
  const colW = 912 / 5;
  stats.forEach((st, i) => {
    const cx = 24 + colW * i + colW / 2;
    if (i > 0)
      out += `<path d="M${24 + colW * i} ${sy + 40} V${sy + sh - 12}" style="stroke:var(--border);fill:none" stroke-width="1" opacity=".7"/>`;
    out += T(cx, sy + 66, st.v, {
      size: 25,
      weight: 700,
      fill: TONE_COLOR[st.tone]!,
      anchor: 'middle',
      mono: true,
    });
    out += T(cx, sy + 86, st.l[0]!, {
      size: 11.5,
      weight: 600,
      fill: 'var(--text)',
      anchor: 'middle',
    });
    out += T(cx, sy + 101, st.l[1]!, {
      size: 11.5,
      weight: 500,
      fill: 'var(--muted)',
      anchor: 'middle',
    });
  });

  return out;
}

function sceneDemandCompact(ctx: Context) {
  const rows = [
    {
      y: 12,
      tone: 'accent',
      title: 'High throughput',
      sub: 'Video services · HD video & teleworking',
      icons:
        I('phone', 62, 47, 36, 'accent') +
        I('laptop', 106, 47, 40, 'accent') +
        `<path d="M126 32 a7 7 0 0 1 0 9" style="stroke:${TONE_COLOR.access};fill:none" stroke-width="1.8" stroke-linecap="round"/>`,
      r: 5.6,
      packets: 2,
    },
    {
      y: 88,
      tone: 'teal',
      title: 'Low energy',
      sub: 'Long-life sensors · massive numbers of objects',
      icons:
        sensor(48, 124, 18, 'teal') +
        sensor(74, 118, 19, 'teal') +
        sensor(98, 126, 18, 'teal') +
        sensor(122, 120, 17, 'teal') +
        `<path d="M56 130 L74 138 L98 130 L120 132" style="stroke:${TONE_COLOR.teal};fill:none" stroke-width="1.2" stroke-dasharray="2 3" opacity=".55"/>`,
      r: 3.2,
      packets: 3,
    },
    {
      y: 164,
      tone: 'access',
      title: 'Low latency',
      sub: 'Mission-critical · V2V / V2R, public safety',
      icons:
        I('controller', 64, 198, 38, 'access') +
        car(106, 199, 38, 'access') +
        `<path d="M83 194 q7 -9 14 -2" style="stroke:${TONE_COLOR.access};fill:none" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="2 3"/>`,
      r: 5,
      packets: 1,
    },
  ];
  let out = '';
  for (const p of rows) {
    const x = 12;
    const w = 472;
    const h = 68;
    out += cardBox({ x, y: p.y, w, h, tone: p.tone, rx: 13, strokePct: 30 });
    out += `<rect x="${x}" y="${p.y + 12}" width="3.5" height="${h - 24}" rx="1.8" style="fill:${TONE_COLOR[p.tone]!}"/>`;
    out += p.icons;
    out += T(142, p.y + 30, p.title, { size: 15.5, weight: 700 });
    out += T(142, p.y + 49, p.sub, { size: 11, weight: 500, fill: 'var(--muted)' });
    const d = `M${x + w} ${p.y + 34} C 500 ${p.y + 34}, 504 230, 494 246`;
    out += flow(ctx, {
      id: `cd${p.y}`,
      d,
      tone: p.tone,
      width: 2.2,
      dashed: true,
      dash: '2 6',
      packets: p.packets,
      durFrac: 0.25,
      r: p.r,
      staticT: [0.55],
    });
  }
  // Infrastructure band
  const by = 246;
  out += cardBox({ x: 12, y: by, w: 496, h: 66, tone: 'accent', rx: 14, tint: 4, active: false });
  out += T(26, by + 27, '5G INFRASTRUCTURE', {
    size: 12,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });
  out += T(26, by + 46, 'one shared network · three traffic profiles', {
    size: 11,
    weight: 500,
    fill: 'var(--muted)',
  });
  out +=
    I('tower', 298, by + 34, 38, 'accent') +
    I('server', 350, by + 34, 36, 'accent') +
    I('cloud', 402, by + 34, 38, 'accent') +
    I('internet', 460, by + 34, 36, 'ink');
  out += `<path d="M324 ${by + 34} H332 M370 ${by + 34} H382 M420 ${by + 34} H440" style="stroke:var(--border);fill:none" stroke-width="1.6"/>`;
  // METIS strip
  out += cardBox({ x: 12, y: 322, w: 496, h: 68, tone: 'muted', rx: 13, strokePct: 55 });
  out += T(24, 340, 'METIS TARGETS (p.18)', {
    size: 8.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    spacing: 1,
  });
  const stats: [string, string, string][] = [
    ['1000×', 'mobile data', 'accent'],
    ['10–100×', 'devices', 'teal'],
    ['5×', 'lower latency', 'access'],
    ['10–100×', 'data rates', 'accent'],
  ];
  stats.forEach((st, i) => {
    const cx = 74 + i * 124;
    out += T(cx, 362, st[0], {
      size: 17,
      weight: 700,
      fill: TONE_COLOR[st[2]!],
      anchor: 'middle',
      mono: true,
    });
    out += T(cx, 378, st[1], { size: 10.5, weight: 600, fill: 'var(--muted)', anchor: 'middle' });
  });
  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene 1 — The radio edge (wide)                                    */
/* ------------------------------------------------------------------ */

function sceneAccess(ctx: Context) {
  let out = '';

  /* ---- Macro coverage ---- */
  out += zoneBox({
    x: 24,
    y: 44,
    w: 304,
    h: 258,
    tone: 'accent',
    label: 'TRADITIONAL ACCESS NODES',
    sub: 'macro radio node · RRUs assumed*',
    fillPct: 3.2,
  });
  out += `<path d="${hexPath(248, 140, 50)}" style="fill:${mix(TONE_COLOR.accent, 3, 'transparent')};stroke:${mix(
    TONE_COLOR.accent,
    30,
    'var(--border)',
  )}" stroke-width="1.2" stroke-dasharray="4 5"/>`;
  out += `<path d="${hexPath(250, 218, 50)}" style="fill:${mix(TONE_COLOR.accent, 3, 'transparent')};stroke:${mix(
    TONE_COLOR.accent,
    30,
    'var(--border)',
  )}" stroke-width="1.2" stroke-dasharray="4 5"/>`;
  out += `<path d="${hexPath(140, 162, 68)}" style="fill:${mix(TONE_COLOR.accent, 6, 'var(--panel)')};stroke:${mix(
    TONE_COLOR.accent,
    42,
    'var(--border)',
  )}" stroke-width="1.6"/>`;
  out += wave(ctx, 140, 124, 34, 'access', 0);
  out += I('tower', 140, 162, 86, 'accent');
  out += T(40, 260, 'MACRO RADIO NODE', { size: 14.5, weight: 700 });
  out += T(40, 277, 'wide cell · traditional access node', {
    size: 11.3,
    weight: 500,
    fill: 'var(--muted)',
  });
  out += T(40, 292, '* drawn as remote radio unit (RRU) only', {
    size: 10.8,
    weight: 500,
    fill: 'var(--muted)',
  });

  /* ---- Coordinated multipoint + massive MIMO ---- */
  out += zoneBox({
    x: 342,
    y: 44,
    w: 306,
    h: 258,
    tone: 'accent',
    label: 'COORDINATED MULTIPOINT',
    sub: 'MASSIVE MIMO · multi-antenna beamforming (p.11)',
    fillPct: 3.2,
  });
  out += `<ellipse cx="440" cy="208" rx="72" ry="54" style="fill:${mix(TONE_COLOR.accent, 4.5, 'transparent')};stroke:${mix(
    TONE_COLOR.accent,
    32,
    'transparent',
  )}" stroke-width="1.2" stroke-dasharray="4 5"/>`;
  out += `<ellipse cx="524" cy="208" rx="72" ry="54" style="fill:${mix(TONE_COLOR.accent, 3, 'transparent')};stroke:${mix(
    TONE_COLOR.accent,
    32,
    'transparent',
  )}" stroke-width="1.2" stroke-dasharray="4 5"/>`;
  out += flow(ctx, {
    id: 'comp-link',
    d: 'M442 138 Q 483 112 524 138',
    tone: 'accent',
    width: 2,
    dashed: true,
    dash: '4 5',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    r: 3.6,
    staticT: [0.5],
  });
  out += pill(483, 102, 'CoMP coordination', {
    tone: 'accent',
    size: 8.8,
    anchor: 'middle',
    px: 7,
  });
  out += I('tower', 406, 150, 62, 'accent');
  out += I('tower', 560, 150, 62, 'accent');
  const compLinks: [string, string][] = [
    ['cl1', 'M406 180 Q 404 212 416 236'],
    ['cl2', 'M424 174 Q 452 210 470 240'],
    ['cl3', 'M542 174 Q 514 210 496 240'],
    ['cl4', 'M560 180 Q 562 212 550 236'],
  ];
  compLinks.forEach(([id, d], i) => {
    out += flow(ctx, {
      id,
      d,
      tone: 'access',
      width: 2.2,
      arrow: 'end',
      packets: 1,
      durFrac: 0.25,
      beginFrac: i * 0.03,
      r: 3.8,
      staticT: [0.52],
    });
  });
  out += I('phone', 424, 256, 36, 'ink');
  out += I('phone', 483, 264, 38, 'ink');
  out += I('phone', 542, 256, 36, 'ink');
  out += pill(483, 288, 'jointly served', { tone: 'access', size: 8.8, anchor: 'middle', px: 7 });

  /* ---- D2D · MN · URC ---- */
  out += zoneBox({
    x: 660,
    y: 44,
    w: 276,
    h: 258,
    tone: 'access',
    label: 'D2D · MN · URC',
    sub: 'direct · moving · ultra-reliable links',
    fillPct: 3.2,
  });
  out += I('phone', 720, 148, 52, 'ink');
  out += I('phone', 822, 148, 52, 'ink');
  out += flow(ctx, {
    id: 'd2d',
    d: 'M754 148 H790',
    tone: 'access',
    width: 2.6,
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    r: 4.6,
    staticT: [0.5],
  });
  out += pill(771, 112, 'D2D', { tone: 'access', size: 9, anchor: 'middle' });
  out += T(771, 190, 'device-to-device', {
    size: 10.8,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += I('phone', 752, 252, 44, 'ink');
  out += I('phone', 824, 252, 44, 'ink');
  out += flow(ctx, {
    id: 'mn',
    d: 'M778 252 H798',
    tone: 'access',
    width: 2.4,
    dashed: true,
    dash: '4 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.06,
    r: 4.2,
    staticT: [0.5],
  });
  out += `<path d="M706 240l7 12-7 12M714 240l7 12-7 12M866 240l7 12-7 12M874 240l7 12-7 12" style="stroke:${TONE_COLOR.access};fill:none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`;
  out += T(785, 286, 'moving network (MN)', {
    size: 10.8,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
  });

  /* ---- UDN: small cells + buildings + devices ---- */
  out += zoneBox({
    x: 24,
    y: 312,
    w: 520,
    h: 248,
    tone: 'wfh',
    label: 'UDN · ULTRA-DENSE NETWORK',
    fillPct: 3.2,
  });
  out += I('building', 392, 450, 122, 'muted');
  out += I('building', 296, 470, 96, 'muted');
  out += I('building', 456, 468, 92, 'muted');
  // Served devices
  out += I('phone', 112, 440, 44, 'ink');
  out += I('laptop', 154, 514, 46, 'ink');
  // Access links (rose)
  out += flow(ctx, {
    id: 'ua1',
    d: 'M134 448 Q 158 458 180 468',
    tone: 'access',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3.8,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'ua2',
    d: 'M174 502 Q 184 490 190 480',
    tone: 'access',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.05,
    r: 3.6,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'ua3',
    d: 'M124 420 Q 250 350 372 370',
    tone: 'access',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.5,
    beginFrac: 0.08,
    r: 4.2,
    staticT: [0.36],
  });
  // Small cells (amber)
  out += wave(ctx, 204, 462, 26, 'wfh', 0);
  out += wave(ctx, 392, 362, 22, 'wfh', 0.12);
  out += wave(ctx, 500, 442, 22, 'wfh', 0.24);
  out += wave(ctx, 344, 522, 20, 'wfh', 0.36);
  out += I('antenna', 204, 480, 48, 'wfh');
  out += I('antenna', 392, 380, 44, 'wfh');
  out += I('antenna', 500, 462, 44, 'wfh');
  out += I('antenna', 344, 536, 40, 'wfh');
  // Wireless fronthaul among small cells (amber, dashed)
  const wfhLinks: [string, string, number][] = [
    ['uf1', 'M224 468 Q 298 406 374 390', 0],
    ['uf2', 'M410 392 Q 464 410 490 442', 0.08],
    ['uf3', 'M222 500 Q 276 538 318 534', 0.16],
  ];
  wfhLinks.forEach(([id, d, begin]) => {
    out += flow(ctx, {
      id,
      d,
      tone: 'wfh',
      width: 2.3,
      dashed: true,
      dash: '5 5',
      arrow: 'both',
      packets: 1,
      durFrac: 0.25,
      beginFrac: begin,
      r: 4,
      staticT: [0.5],
    });
  });
  out += pill(38, 544, 'micro · (ultra-)pico · femto', { tone: 'wfh', size: 9.6, px: 8 });

  /* ---- Ephemeral network ---- */
  out += zoneBox({
    x: 556,
    y: 312,
    w: 380,
    h: 118,
    tone: 'access',
    label: 'EPHEMERAL NETWORK',
    fillPct: 3,
  });
  out += I('phone', 610, 392, 40, 'ink');
  out += car(680, 394, 42, 'ink');
  out += I('laptop', 754, 394, 42, 'ink');
  out += I('controller', 834, 396, 38, 'ink');
  out += sensor(902, 394, 28, 'ink');
  const ephLinks: [string, string, number][] = [
    ['ep1', 'M632 392 H657', 0],
    ['ep2', 'M702 394 H731', 0.06],
    ['ep3', 'M777 396 Q 794 396 812 396', 0.12],
    ['ep4', 'M853 394 Q 868 392 886 394', 0.18],
    ['ep5', 'M620 370 Q 686 344 742 370', 0.24],
  ];
  ephLinks.forEach(([id, d, begin]) => {
    out += flow(ctx, {
      id,
      d,
      tone: 'access',
      width: 1.9,
      dashed: true,
      dash: '4 5',
      arrow: 'both',
      packets: 1,
      durFrac: 0.25,
      beginFrac: begin,
      r: 3.4,
      staticT: [0.5],
    });
  });

  /* ---- MMC + URC ---- */
  out += zoneBox({
    x: 556,
    y: 438,
    w: 380,
    h: 122,
    tone: 'teal',
    label: 'MMC + URC · MASSIVE MACHINE COMMUNICATION',
    fillPct: 3,
    labelSize: 9.8,
  });
  out += wave(ctx, 630, 498, 24, 'wfh', 0.08);
  out += I('antenna', 630, 516, 50, 'wfh');
  // static sensor mesh lines
  const sx = [742, 810, 878];
  const sy = [484, 510, 536];
  let mesh = '';
  for (let r = 0; r < 3; r += 1) {
    mesh += `<path d="M${sx[0]! + 14} ${sy[r]!} H${sx[1]! - 14} M${sx[1]! + 14} ${sy[r]!} H${sx[2]! - 14}" style="stroke:${TONE_COLOR.teal};fill:none" stroke-width="1.3" stroke-dasharray="2 4" opacity=".45"/>`;
  }
  out += mesh;
  const mmcFlows: [string, string, number][] = [
    ['mf1', `M648 500 Q 684 480 ${sx[0]! - 16} ${sy[0]!}`, 0],
    ['mf2', `M652 514 H${sx[0]! - 16}`, 0.07],
    ['mf3', `M648 526 Q 684 538 ${sx[0]! - 16} ${sy[2]!}`, 0.14],
    ['mf4', `M${sx[0]! + 15} ${sy[0]!} H${sx[1]! - 16}`, 0.2],
    ['mf5', `M${sx[1]! + 15} ${sy[1]!} H${sx[2]! - 16}`, 0.27],
  ];
  mmcFlows.forEach(([id, d, begin]) => {
    out += flow(ctx, {
      id,
      d,
      tone: 'access',
      width: 1.6,
      dashed: true,
      dash: '3 4',
      arrow: 'none',
      packets: 1,
      durFrac: 0.25,
      beginFrac: begin,
      r: 3,
      staticT: [0.5],
    });
  });
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      out += sensor(sx[c]!, sy[r]!, 26, 'teal');
    }
  }

  /* ---- Legend ---- */
  out += legendBar({
    items: [
      { tone: 'access', label: 'wireless access' },
      { tone: 'wfh', label: 'wireless fronthaul', dashed: true },
      { tone: 'wfh', label: 'small-cell node', dot: true },
      { tone: 'accent', label: 'macro node', dot: true },
    ],
    note: 'RRUs only at radio nodes* (p.9)',
  });

  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene 1 — compact radio-edge tiles                                 */
/* ------------------------------------------------------------------ */

function sceneAccessCompact(ctx: Context) {
  const tiles = [
    {
      x: 10,
      y: 8,
      tone: 'accent',
      title: 'Macro radio node',
      sub: 'traditional access · wide cell',
    },
    {
      x: 264,
      y: 8,
      tone: 'wfh',
      title: 'Small cells · UDN',
      sub: 'pushed further → ultra-dense (p.8)',
    },
    {
      x: 10,
      y: 136,
      tone: 'accent',
      title: 'CoMP + massive MIMO',
      sub: 'several nodes serve one device',
    },
    {
      x: 264,
      y: 136,
      tone: 'access',
      title: 'D2D · moving networks',
      sub: 'direct device-to-device links',
    },
    {
      x: 10,
      y: 264,
      tone: 'access',
      title: 'Ephemeral network',
      sub: 'devices link among themselves',
    },
    { x: 264, y: 264, tone: 'teal', title: 'MMC + URC', sub: 'many machine devices · reliable' },
  ];
  let out = '';
  const tw = 246;
  const th = 120;
  for (const t of tiles) {
    out += zoneBox({ x: t.x, y: t.y, w: tw, h: th, tone: t.tone, fillPct: 3.5, rx: 14 });
    out += T(t.x + 12, t.y + 23, t.title, { size: 14, weight: 700 });
    out += T(t.x + 12, t.y + 40, t.sub, { size: 10.5, weight: 500, fill: 'var(--muted)' });
  }
  // 1 Macro
  out += wave(ctx, 58, 82, 26, 'access', 0);
  out += I('tower', 58, 88, 56, 'accent');
  out += T(100, 82, 'RRUs assumed*', {
    size: 10.8,
    weight: 600,
    fill: TONE_COLOR.accent,
    mono: true,
  });
  out += T(100, 98, 'wide coverage cell', { size: 10.5, weight: 500, fill: 'var(--muted)' });

  // 2 Small cells · UDN
  out += I('antenna', 300, 92, 40, 'wfh');
  out += I('building', 350, 94, 46, 'muted');
  out += I('antenna', 398, 96, 36, 'wfh');
  out += I('phone', 452, 98, 32, 'ink');
  out += flow(ctx, {
    id: 'c2a',
    d: 'M318 84 Q 336 74 346 80',
    tone: 'wfh',
    width: 2,
    dashed: true,
    dash: '4 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    r: 3.2,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'c2b',
    d: 'M382 94 Q 398 88 414 92',
    tone: 'wfh',
    width: 2,
    dashed: true,
    dash: '4 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.08,
    r: 3.2,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'c2c',
    d: 'M420 98 Q 432 98 440 100',
    tone: 'access',
    width: 2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3.2,
    staticT: [0.5],
  });

  // 3 CoMP + massive MIMO
  out += I('tower', 56, 210, 38, 'accent');
  out += I('tower', 106, 210, 38, 'accent');
  out += I('phone', 168, 216, 28, 'ink');
  out += I('laptop', 214, 214, 32, 'ink');
  out += flow(ctx, {
    id: 'c3a',
    d: 'M60 226 Q 96 242 160 220',
    tone: 'access',
    width: 2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3.2,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'c3b',
    d: 'M103 226 Q 130 238 160 220',
    tone: 'access',
    width: 2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.05,
    r: 3.2,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'c3c',
    d: 'M62 228 Q 124 252 198 220',
    tone: 'access',
    width: 2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.1,
    r: 3.2,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'c3d',
    d: 'M105 228 Q 148 246 198 220',
    tone: 'access',
    width: 2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.15,
    r: 3.2,
    staticT: [0.5],
  });

  // 4 D2D · moving
  out += I('phone', 308, 222, 46, 'ink');
  out += I('phone', 376, 222, 46, 'ink');
  out += flow(ctx, {
    id: 'c4a',
    d: 'M328 222 H356',
    tone: 'access',
    width: 2.4,
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    r: 3.4,
    staticT: [0.5],
  });
  out += car(434, 226, 44, 'ink');
  out += flow(ctx, {
    id: 'c4b',
    d: 'M388 224 H410',
    tone: 'access',
    width: 2.2,
    dashed: true,
    dash: '4 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.08,
    r: 3.2,
    staticT: [0.5],
  });
  out += `<path d="M466 216l6 10-6 10M474 216l6 10-6 10" style="stroke:${TONE_COLOR.access};fill:none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`;

  // 5 Ephemeral network
  out += I('phone', 44, 338, 32, 'ink');
  out += car(94, 340, 36, 'ink');
  out += I('laptop', 146, 340, 34, 'ink');
  out += sensor(196, 340, 22, 'ink');
  out += flow(ctx, {
    id: 'c5a',
    d: 'M57 338 H71',
    tone: 'access',
    width: 1.8,
    dashed: true,
    dash: '3 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    r: 3,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'c5b',
    d: 'M113 340 H130',
    tone: 'access',
    width: 1.8,
    dashed: true,
    dash: '3 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.06,
    r: 3,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'c5c',
    d: 'M163 340 H181',
    tone: 'access',
    width: 1.8,
    dashed: true,
    dash: '3 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.12,
    r: 3,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'c5d',
    d: 'M42 323 Q 92 305 142 322',
    tone: 'access',
    width: 1.8,
    dashed: true,
    dash: '3 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.18,
    r: 3,
    staticT: [0.5],
  });

  // 6 MMC + URC
  out += I('antenna', 298, 344, 38, 'wfh');
  const mx = [346, 382, 418, 454];
  for (const my of [328, 362]) {
    out += `<path d="M${mx[0]! + 12} ${my} H${mx[1]! - 12} M${mx[1]! + 12} ${my} H${mx[2]! - 12} M${mx[2]! + 12} ${my} H${mx[3]! - 12}" style="stroke:${TONE_COLOR.teal};fill:none" stroke-width="1.2" stroke-dasharray="2 3" opacity=".5"/>`;
  }
  out += flow(ctx, {
    id: 'c6a',
    d: 'M316 332 Q 326 322 334 328',
    tone: 'access',
    width: 1.6,
    arrow: 'none',
    packets: 1,
    durFrac: 0.25,
    r: 2.8,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'c6b',
    d: 'M316 348 Q 326 358 334 362',
    tone: 'access',
    width: 1.6,
    arrow: 'none',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.08,
    r: 2.8,
    staticT: [0.5],
  });
  for (const my of [328, 362]) for (const x of mx) out += sensor(x, my, 22, 'teal');

  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene 2 — Fronthaul and Cloud-RAN (wide)                           */
/* ------------------------------------------------------------------ */

function sceneFronthaul(ctx: Context) {
  let out = '';

  /* ---- Radio edge ---- */
  out += zoneBox({
    x: 24,
    y: 44,
    w: 396,
    h: 516,
    tone: 'accent',
    label: 'RADIO EDGE · RRUs ONLY*',
    sub: 'radio nodes drawn as remote radio units (p.9)',
    fillPct: 2.6,
  });
  out += `<path d="${hexPath(146, 206, 76)}" style="fill:${mix(TONE_COLOR.accent, 6, 'var(--panel)')};stroke:${mix(
    TONE_COLOR.accent,
    42,
    'var(--border)',
  )}" stroke-width="1.6"/>`;
  out += wave(ctx, 146, 160, 34, 'access', 0);
  out += I('tower', 146, 206, 84, 'accent');
  out += T(146, 310, 'MACRO RADIO NODE', { size: 13.5, weight: 700, anchor: 'middle' });
  out += T(146, 327, 'traditional access · RRU', {
    size: 10.8,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });

  // devices
  out += I('phone', 70, 404, 44, 'ink');
  out += I('laptop', 156, 486, 46, 'ink');
  out += I('phone', 214, 406, 38, 'ink');
  // UDN buildings + small cells
  out += I('building', 318, 420, 96, 'muted');
  out += I('building', 372, 446, 78, 'muted');
  out += T(238, 270, 'SMALL CELLS · UDN', {
    size: 11.5,
    weight: 700,
    fill: TONE_COLOR.wfh,
    mono: true,
    spacing: 1,
  });
  out += T(238, 286, 'micro · (ultra-)pico · femto', {
    size: 10.6,
    weight: 500,
    fill: 'var(--muted)',
  });
  out += wave(ctx, 244, 494, 22, 'wfh', 0.06);
  out += wave(ctx, 318, 366, 20, 'wfh', 0.16);
  out += wave(ctx, 398, 438, 20, 'wfh', 0.26);
  out += I('antenna', 244, 510, 46, 'wfh');
  out += I('antenna', 318, 372, 42, 'wfh');
  out += I('antenna', 398, 452, 42, 'wfh');

  // access links (rose)
  out += flow(ctx, {
    id: 'f-a1',
    d: 'M60 390 Q 36 292 82 224',
    tone: 'access',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 4,
    staticT: [0.45],
  });
  out += flow(ctx, {
    id: 'f-a2',
    d: 'M174 486 Q 200 490 228 502',
    tone: 'access',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.05,
    r: 3.6,
    staticT: [0.55],
  });
  out += flow(ctx, {
    id: 'f-a3',
    d: 'M222 392 Q 260 366 300 370',
    tone: 'access',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.1,
    r: 3.6,
    staticT: [0.5],
  });

  // wireless fronthaul inside UDN and out to the relay
  out += flow(ctx, {
    id: 'f-w1',
    d: 'M246 500 Q 258 430 298 380',
    tone: 'wfh',
    width: 2.3,
    dashed: true,
    dash: '5 5',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    r: 4,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'f-w2',
    d: 'M408 452 Q 434 452 460 474',
    tone: 'wfh',
    width: 2.6,
    dashed: true,
    dash: '6 5',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.04,
    r: 4.4,
    staticT: [0.5],
  });
  out += pill(352, 532, 'wireless fronthaul', { tone: 'wfh', size: 9.6, anchor: 'middle' });

  // relay RRU in the corridor
  out += wave(ctx, 486, 470, 24, 'wfh', 0.12);
  out += I('antenna', 486, 486, 52, 'wfh');
  out += T(486, 526, 'RRU relay', {
    size: 9.6,
    weight: 700,
    fill: TONE_COLOR.wfh,
    mono: true,
    anchor: 'middle',
    spacing: 0.6,
  });

  /* ---- Wired fronthaul ---- */
  out += flow(ctx, {
    id: 'f-wired1',
    d: 'M212 206 H468 Q484 206 484 190 V164 Q484 148 500 148 H636',
    tone: 'accent',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.5,
    beginFrac: 0,
    r: 4.6,
    staticT: [0.42, 0.78],
  });
  out += flow(ctx, {
    id: 'f-wired2',
    d: 'M501 486 H560 Q576 486 576 470 V230 Q576 214 592 214 H636',
    tone: 'accent',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.5,
    beginFrac: 0.12,
    r: 4.6,
    staticT: [0.4, 0.76],
  });
  out += T(496, 138, 'WIRED FRONTHAUL', {
    size: 9.6,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });
  out += `<text transform="translate(590 398) rotate(-90)" font-size="9.6" font-weight="700" text-anchor="middle" letter-spacing="1" class="g5-mono" style="fill:${TONE_COLOR.accent}">WIRED FRONTHAUL</text>`;

  /* ---- Cloud-RAN ---- */
  out += cardBox({
    x: 640,
    y: 104,
    w: 296,
    h: 190,
    tone: 'accent',
    rx: 18,
    tint: 4,
    strokePct: 44,
  });
  out += T(658, 130, 'CLOUD-RAN', {
    size: 11,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1.3,
  });
  out += `<circle class="g5-breathe" cx="902" cy="126" r="3.2" style="fill:${TONE_COLOR.accent}"/>`;
  out += `<circle class="g5-breathe" cx="912" cy="126" r="3.2" style="fill:${TONE_COLOR.accent};animation-delay:calc(var(--g5-cycle) * -.09)"/>`;
  out += `<circle class="g5-breathe" cx="922" cy="126" r="3.2" style="fill:${TONE_COLOR.accent};animation-delay:calc(var(--g5-cycle) * -.18)"/>`;
  out += I('server', 728, 192, 84, 'accent');
  out += I('cloud', 842, 192, 78, 'accent');
  out += wave(ctx, 842, 190, 36, 'accent', 0.1);
  out += T(788, 260, 'Cloud-RAN', { size: 19, weight: 700, anchor: 'middle' });
  out += T(788, 279, 'centralised radio processing', {
    size: 11.5,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });

  /* ---- Common transport network ---- */
  out += cardBox({ x: 640, y: 318, w: 296, h: 214, tone: 'accent', rx: 18, strokePct: 30 });
  out += T(656, 342, 'COMMON TRANSPORT NETWORK', {
    size: 10.5,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1.1,
  });
  out += T(656, 358, 'integrates backhaul + fronthaul (p.12)', {
    size: 10.6,
    weight: 500,
    fill: 'var(--muted)',
  });
  out += pill(656, 386, 'fibre optics', { tone: 'accent', size: 10, px: 8 });
  out += pill(656, 412, 'software-defined optical transmission', {
    tone: 'accent',
    size: 10,
    px: 8,
  });
  out += pill(656, 438, 'mmWave', { tone: 'accent', size: 10, px: 8 });
  out += I('satellite', 894, 344, 38, 'muted');
  out += wave(ctx, 894, 324, 16, 'wfh', 0.2);
  out += T(656, 476, 'Converged optical–wireless–satellite', {
    size: 10.8,
    weight: 600,
    fill: 'var(--text)',
  });
  out += T(656, 491, 'infrastructure for network access (p.12)', {
    size: 10.8,
    weight: 500,
    fill: 'var(--muted)',
  });
  out += T(656, 513, 'Unify access and non-access stratum (p.8)', {
    size: 9.6,
    weight: 500,
    fill: 'var(--muted)',
    mono: true,
  });

  /* ---- Legend ---- */
  out += legendBar({
    items: [
      { tone: 'access', label: 'wireless access' },
      { tone: 'wfh', label: 'wireless fronthaul', dashed: true },
      { tone: 'accent', label: 'wired fronthaul' },
    ],
    note: 'Cloud-RAN = centralised processing block (p.9)',
    note2: 'RRUs only at the radio nodes* (p.9)',
  });

  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene 2 — compact fronthaul                                        */
/* ------------------------------------------------------------------ */

function sceneFronthaulCompact(ctx: Context) {
  let out = '';
  // Radio edge card
  out += zoneBox({
    x: 10,
    y: 10,
    w: 170,
    h: 238,
    tone: 'accent',
    fillPct: 3,
    rx: 14,
    label: 'RADIO EDGE · RRUs',
    sub: 'macro + small cells',
    labelSize: 9.8,
  });
  out += `<path d="${hexPath(54, 100, 40)}" style="fill:${mix(TONE_COLOR.accent, 6, 'var(--panel)')};stroke:${mix(TONE_COLOR.accent, 42, 'var(--border)')}" stroke-width="1.4"/>`;
  out += wave(ctx, 54, 78, 20, 'access', 0);
  out += I('tower', 54, 100, 56, 'accent');
  out += I('antenna', 54, 172, 36, 'wfh');
  out += I('phone', 54, 214, 30, 'ink');
  out += flow(ctx, {
    id: 'fc-a1',
    d: 'M54 204 V190',
    tone: 'access',
    width: 2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3,
    staticT: [0.5],
  });
  out += I('building', 116, 174, 66, 'muted');
  out += I('building', 148, 182, 52, 'muted');
  out += I('antenna', 116, 142, 30, 'wfh');
  out += I('antenna', 172, 176, 32, 'wfh');
  out += flow(ctx, {
    id: 'fc-w1',
    d: 'M66 168 Q 86 148 102 144',
    tone: 'wfh',
    width: 2,
    dashed: true,
    dash: '4 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    r: 3,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'fc-w2',
    d: 'M128 150 Q 150 158 162 170',
    tone: 'wfh',
    width: 2,
    dashed: true,
    dash: '4 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.08,
    r: 3,
    staticT: [0.5],
  });

  // Links to Cloud-RAN
  out += T(238, 40, 'wireless fronthaul', {
    size: 9.4,
    weight: 700,
    fill: TONE_COLOR.wfh,
    mono: true,
    anchor: 'middle',
  });
  out += flow(ctx, {
    id: 'fc-l1',
    d: 'M182 64 H290',
    tone: 'wfh',
    width: 2.4,
    dashed: true,
    dash: '6 5',
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3.8,
    staticT: [0.5],
  });
  out += T(238, 138, 'wired fronthaul', {
    size: 9.4,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    anchor: 'middle',
  });
  out += flow(ctx, {
    id: 'fc-l2',
    d: 'M181 112 H290',
    tone: 'accent',
    width: 2.4,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.1,
    r: 3.8,
    staticT: [0.5],
  });

  // Cloud-RAN card
  out += cardBox({ x: 294, y: 10, w: 216, h: 154, tone: 'accent', rx: 14, tint: 4, strokePct: 42 });
  out += T(308, 31, 'CLOUD-RAN', {
    size: 9.8,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1.1,
  });
  out += `<circle class="g5-breathe" cx="480" cy="27" r="2.8" style="fill:${TONE_COLOR.accent}"/>`;
  out += `<circle class="g5-breathe" cx="489" cy="27" r="2.8" style="fill:${TONE_COLOR.accent};animation-delay:calc(var(--g5-cycle) * -.09)"/>`;
  out += `<circle class="g5-breathe" cx="498" cy="27" r="2.8" style="fill:${TONE_COLOR.accent};animation-delay:calc(var(--g5-cycle) * -.18)"/>`;
  out += wave(ctx, 402, 86, 24, 'accent', 0.1);
  out += I('server', 402, 86, 54, 'accent');
  out += T(402, 128, 'Cloud-RAN', { size: 16, weight: 700, anchor: 'middle' });
  out += T(402, 145, 'centralised radio processing', {
    size: 10.5,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });

  // Common transport card
  out += cardBox({ x: 294, y: 176, w: 216, h: 72, tone: 'accent', rx: 14, strokePct: 30 });
  out += T(308, 196, 'COMMON TRANSPORT (p.12)', {
    size: 9.4,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.8,
  });
  out += T(308, 214, 'fibre optics · SD optical', {
    size: 10.2,
    weight: 500,
    fill: 'var(--muted)',
  });
  out += T(308, 228, 'transmission · mmWave', { size: 10.2, weight: 500, fill: 'var(--muted)' });
  out += T(308, 242, 'converged with satellite access', {
    size: 10.2,
    weight: 500,
    fill: 'var(--muted)',
  });
  out += I('satellite', 484, 212, 28, 'muted');

  // Bottom band: how fronthaul works
  out += cardBox({ x: 10, y: 262, w: 500, h: 126, tone: 'accent', rx: 14, strokePct: 34 });
  out += T(26, 284, 'HOW FRONTHAUL WORKS', {
    size: 9.8,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1.1,
  });
  out += wave(ctx, 64, 312, 18, 'wfh', 0.06);
  out += I('antenna', 64, 328, 44, 'wfh');
  out += T(64, 364, 'RRU', {
    size: 10.5,
    weight: 700,
    anchor: 'middle',
    mono: true,
    fill: TONE_COLOR.wfh,
  });
  out += T(146, 300, 'wireless', {
    size: 9,
    weight: 700,
    fill: TONE_COLOR.wfh,
    mono: true,
    anchor: 'middle',
  });
  out += flow(ctx, {
    id: 'fc-b1',
    d: 'M90 318 Q 122 300 196 314',
    tone: 'wfh',
    width: 2.2,
    dashed: true,
    dash: '5 4',
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3.4,
    staticT: [0.5],
  });
  out += T(146, 356, 'wired', {
    size: 9,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    anchor: 'middle',
  });
  out += flow(ctx, {
    id: 'fc-b2',
    d: 'M90 338 Q 122 354 196 336',
    tone: 'accent',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.1,
    r: 3.4,
    staticT: [0.5],
  });
  out += I('server', 226, 326, 50, 'accent');
  out += T(226, 364, 'Cloud-RAN', {
    size: 10.5,
    weight: 700,
    anchor: 'middle',
    mono: true,
    fill: TONE_COLOR.accent,
  });
  out += T(286, 316, 'RRUs at every radio node', { size: 11.3, weight: 700 });
  out += para(
    286,
    334,
    'Wireless and wired fronthaul carry radio traffic into centralised Cloud-RAN processing (p.9).',
    204,
    { size: 10.4, lh: 14.5, fill: 'var(--muted)' },
  );
  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene 3 — Backhaul, aggregation and the internet (wide)            */
/* ------------------------------------------------------------------ */

function sceneBackhaul(ctx: Context) {
  let out = '';

  /* ---- Radio edge + Cloud-RAN ---- */
  out += zoneBox({
    x: 24,
    y: 44,
    w: 208,
    h: 516,
    tone: 'accent',
    label: 'RADIO + PROCESSING',
    fillPct: 2.6,
  });
  out += `<path d="${hexPath(78, 174, 54)}" style="fill:${mix(TONE_COLOR.accent, 6, 'var(--panel)')};stroke:${mix(
    TONE_COLOR.accent,
    42,
    'var(--border)',
  )}" stroke-width="1.5"/>`;
  out += wave(ctx, 78, 136, 28, 'access', 0);
  out += I('tower', 78, 176, 76, 'accent');
  out += I('antenna', 152, 184, 44, 'wfh');
  out += I('building', 198, 190, 52, 'muted');
  out += I('phone', 130, 246, 36, 'ink');
  out += flow(ctx, {
    id: 'b-a1',
    d: 'M116 242 Q 102 228 94 210',
    tone: 'access',
    width: 2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3.4,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'b-a2',
    d: 'M138 234 Q 144 220 148 206',
    tone: 'access',
    width: 2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.06,
    r: 3.2,
    staticT: [0.5],
  });
  // wired fronthaul into Cloud-RAN
  out += flow(ctx, {
    id: 'b-fh',
    d: 'M78 214 V318',
    tone: 'accent',
    width: 2.4,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.04,
    r: 3.8,
    staticT: [0.5],
  });
  out += T(90, 264, 'wired', { size: 9.2, weight: 700, fill: TONE_COLOR.accent, mono: true });
  out += T(90, 276, 'fronthaul', { size: 9.2, weight: 700, fill: TONE_COLOR.accent, mono: true });
  // Cloud-RAN node
  out += cardBox({ x: 40, y: 322, w: 176, h: 148, tone: 'accent', rx: 14, tint: 5, strokePct: 40 });
  out += I('server', 78, 394, 54, 'accent');
  out += T(110, 384, 'Cloud-RAN', { size: 15.5, weight: 700 });
  out += T(110, 402, 'centralised', { size: 10.6, weight: 500, fill: 'var(--muted)' });
  out += T(110, 417, 'radio processing', { size: 10.6, weight: 500, fill: 'var(--muted)' });
  out += `<path d="M56 424 H200" style="stroke:${mix(TONE_COLOR.accent, 30, 'var(--border)')};fill:none" stroke-width="1" stroke-dasharray="3 4"/>`;
  out += T(128, 446, 'RRUs → Cloud-RAN (p.9)', {
    size: 9.8,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
    mono: true,
  });
  out += T(128, 530, 'radio traffic enters the', {
    size: 10.8,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += T(128, 545, 'backhaul side here', {
    size: 10.8,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });

  /* ---- Wired backhaul link 1 ---- */
  out += flow(ctx, {
    id: 'b-bh1',
    d: 'M232 292 H288',
    tone: 'ink',
    width: 2.8,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 4.4,
    staticT: [0.5],
  });
  out += T(260, 266, 'WIRED', {
    size: 8.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
    spacing: 0.8,
  });
  out += T(260, 278, 'BACKHAUL', {
    size: 8.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
    spacing: 0.8,
  });

  /* ---- Scaling fact card ---- */
  out += cardBox({ x: 292, y: 44, w: 268, h: 92, tone: 'muted', rx: 14, strokePct: 55 });
  out += T(308, 65, 'WHY BACKHAUL MUST SCALE', {
    size: 9.8,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });
  out += para(
    308,
    84,
    'Some services need hundreds of MHz up to a few GHz of contiguous bandwidth, so backhaul links must be scaled and given adequate spectrum (p.15).',
    238,
    { size: 10.6, lh: 14.6, fill: 'var(--muted)' },
  );

  /* ---- Aggregation network ---- */
  out += cardBox({
    x: 292,
    y: 148,
    w: 268,
    h: 300,
    tone: 'accent',
    rx: 20,
    tint: 3.5,
    strokePct: 42,
    active: false,
  });
  out += T(310, 174, 'AGGREGATION NETWORK', {
    size: 10.5,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1.2,
  });
  out += wave(ctx, 426, 224, 40, 'accent', 0.05);
  out += I('cloud', 426, 228, 74, 'accent');
  out += T(426, 282, 'Aggregation network', { size: 17, weight: 700, anchor: 'middle' });
  out += T(426, 300, '(local, regional, national)', {
    size: 11.2,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  const tiers = ['LOCAL', 'REGIONAL', 'NATIONAL'];
  tiers.forEach((tier, i) => {
    const ty = 326 + i * 38;
    out += `<rect x="310" y="${ty}" width="232" height="30" rx="9" style="fill:${mix(TONE_COLOR.accent, 5 + i * 2, 'var(--panel)')};stroke:${mix(TONE_COLOR.accent, 30, 'var(--border)')}" stroke-width="1.1"/>`;
    out += T(324, ty + 19.5, tier, {
      size: 10.2,
      weight: 700,
      fill: TONE_COLOR.accent,
      mono: true,
      spacing: 1,
    });
    for (let k = 0; k <= i + 1; k += 1) {
      out += `<circle class="g5-breathe" cx="${524 - k * 13}" cy="${ty + 15}" r="3" style="fill:${TONE_COLOR.accent};animation-delay:calc(var(--g5-cycle) * ${(-0.08 * (k + i)).toFixed(2)})"/>`;
    }
  });

  /* ---- Wired backhaul link 2 ---- */
  out += flow(ctx, {
    id: 'b-bh2',
    d: 'M560 292 H644',
    tone: 'ink',
    width: 2.8,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.08,
    r: 4.4,
    staticT: [0.5],
  });
  out += T(602, 264, 'WIRED', {
    size: 8.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
    spacing: 0.8,
  });
  out += T(602, 276, 'BACKHAUL', {
    size: 8.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'middle',
    spacing: 0.8,
  });

  /* ---- Internet ---- */
  out += cardBox({ x: 644, y: 44, w: 292, h: 138, tone: 'ink', rx: 18, tint: 0, strokePct: 30 });
  out += I('internet', 700, 114, 72, 'ink');
  out += T(750, 108, 'Internet', { size: 20, weight: 700 });
  out += T(750, 127, 'servers & services', { size: 11.3, weight: 500, fill: 'var(--muted)' });
  out += I('server', 872, 110, 36, 'ink');
  out += I('server', 908, 110, 36, 'ink');
  out += `<path d="M852 110 H856" style="stroke:var(--border);fill:none" stroke-width="1.5"/>`;

  /* ---- Centralised functions & OAM ---- */
  out += cardBox({
    x: 644,
    y: 248,
    w: 292,
    h: 158,
    tone: 'accent',
    rx: 18,
    tint: 3,
    strokePct: 42,
  });
  out += T(660, 272, 'CENTRALISED FUNCTIONS & OAM', {
    size: 10,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });
  out += I('server', 688, 328, 54, 'accent');
  out += I('database', 744, 330, 46, 'accent');
  out += T(778, 318, 'Centralised', { size: 14.5, weight: 700 });
  out += T(778, 336, 'functions & OAM', { size: 14.5, weight: 700 });
  out += T(660, 386, 'Operation, Administration & Management', {
    size: 10.6,
    weight: 500,
    fill: 'var(--muted)',
  });

  /* ---- OAM explanation card ---- */
  out += cardBox({ x: 644, y: 422, w: 292, h: 112, tone: 'muted', rx: 16, strokePct: 55 });
  out += T(660, 444, 'OAM, BSS & OSS (p.10)', {
    size: 9.8,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });
  out += para(
    660,
    464,
    'Service and network management relies on OA&M plus BSS and OSS; in 5G these evolve toward automation with cognitive support and big data.',
    260,
    { size: 10.9, lh: 15, fill: 'var(--muted)' },
  );

  /* ---- Link OAM → Internet ---- */
  out += flow(ctx, {
    id: 'b-bh3',
    d: 'M790 248 V188',
    tone: 'ink',
    width: 2.8,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.16,
    r: 4.4,
    staticT: [0.5],
  });
  out += T(802, 214, 'to Internet', { size: 9.4, weight: 600, fill: 'var(--muted)', mono: true });
  out += T(802, 226, 'services', { size: 9.4, weight: 600, fill: 'var(--muted)', mono: true });

  /* ---- Legend ---- */
  out += legendBar({
    items: [
      { tone: 'access', label: 'wireless access' },
      { tone: 'wfh', label: 'wireless fronthaul', dashed: true },
      { tone: 'accent', label: 'wired fronthaul' },
      { tone: 'ink', label: 'wired backhaul' },
    ],
    note: 'p.9: black line = wired backhaul; aggregation',
    note2: 'network spans local, regional and national tiers',
  });

  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene 3 — compact backhaul chain                                   */
/* ------------------------------------------------------------------ */

function sceneBackhaulCompact(ctx: Context) {
  let out = '';
  // Row 1: radio + Cloud-RAN
  out += cardBox({ x: 10, y: 8, w: 500, h: 76, tone: 'accent', rx: 14, tint: 2.5, strokePct: 32 });
  out += T(24, 27, 'RADIO EDGE → CLOUD-RAN', {
    size: 9.6,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });
  out += wave(ctx, 52, 44, 16, 'access', 0);
  out += I('tower', 52, 60, 42, 'accent');
  out += I('antenna', 100, 62, 34, 'wfh');
  out += flow(ctx, {
    id: 'bc-fh',
    d: 'M120 60 H142',
    tone: 'accent',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3.2,
    staticT: [0.5],
  });
  out += I('server', 166, 60, 42, 'accent');
  out += T(202, 52, 'RRUs at the radio edge', { size: 12.2, weight: 700 });
  out += T(202, 69, 'traffic moves on to Cloud-RAN processing', {
    size: 10.3,
    weight: 500,
    fill: 'var(--muted)',
  });

  // arrow 1
  out += flow(ctx, {
    id: 'bc-b1',
    d: 'M60 84 V122',
    tone: 'ink',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3.6,
    staticT: [0.5],
  });
  out += T(74, 104, 'wired backhaul (p.9)', {
    size: 9.6,
    weight: 700,
    fill: 'var(--text)',
    mono: true,
  });

  // Row 2: aggregation
  out += cardBox({ x: 10, y: 124, w: 500, h: 88, tone: 'accent', rx: 14, tint: 4, strokePct: 42 });
  out += T(24, 146, 'AGGREGATION NETWORK', {
    size: 9.6,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });
  out += I('cloud', 56, 178, 46, 'accent');
  out += T(92, 168, 'Aggregation network', { size: 14.5, weight: 700 });
  out += T(92, 185, 'local, regional and national tiers', {
    size: 10.4,
    weight: 500,
    fill: 'var(--muted)',
  });
  out += pill(92, 200, 'LOCAL', { tone: 'accent', size: 8.6, px: 6 });
  out += pill(148, 200, 'REGIONAL', { tone: 'accent', size: 8.6, px: 6 });
  out += pill(220, 200, 'NATIONAL', { tone: 'accent', size: 8.6, px: 6 });
  out += flow(ctx, {
    id: 'bc-b2',
    d: 'M300 176 H384',
    tone: 'ink',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.08,
    r: 3.4,
    staticT: [0.5],
  });
  out += T(422, 173, 'scales with', {
    size: 10.4,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += T(422, 187, 'new traffic', {
    size: 10.4,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
  });

  // arrow 2
  out += flow(ctx, {
    id: 'bc-b3',
    d: 'M60 212 V246',
    tone: 'ink',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.1,
    r: 3.6,
    staticT: [0.5],
  });
  out += T(74, 232, 'wired backhaul (p.9)', {
    size: 9.6,
    weight: 700,
    fill: 'var(--text)',
    mono: true,
  });

  // Row 3: OAM -> internet
  out += cardBox({ x: 10, y: 248, w: 500, h: 84, tone: 'accent', rx: 14, strokePct: 34 });
  out += T(24, 270, 'CENTRALISED FUNCTIONS & OAM → INTERNET', {
    size: 9.6,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });
  out += I('server', 50, 298, 40, 'accent');
  out += I('database', 92, 300, 34, 'accent');
  out += T(114, 294, 'Centralised functions & OAM', { size: 12.4, weight: 700 });
  out += T(114, 309, 'Operation, Administration & Management', {
    size: 9.6,
    weight: 500,
    fill: 'var(--muted)',
  });
  out += flow(ctx, {
    id: 'bc-b4',
    d: 'M308 294 H344',
    tone: 'ink',
    width: 2.4,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.16,
    r: 3.4,
    staticT: [0.5],
  });
  out += I('internet', 382, 294, 42, 'ink');
  out += T(414, 291, 'Internet', { size: 12.6, weight: 700 });
  out += T(414, 306, 'servers & services', { size: 9.6, weight: 500, fill: 'var(--muted)' });

  // bottom note
  out += cardBox({ x: 10, y: 342, w: 500, h: 50, tone: 'muted', rx: 12, strokePct: 55 });
  out += T(24, 359, 'WHY BACKHAUL MUST SCALE (p.15)', {
    size: 8.8,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.9,
  });
  out += para(
    24,
    374,
    'Hundreds of MHz up to a few GHz of contiguous bandwidth need scaled backhaul links and adequate spectrum.',
    472,
    { size: 10.2, lh: 13.6, fill: 'var(--muted)' },
  );
  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene 4 — Spectrum: coverage bands and capacity bands (wide)       */
/* ------------------------------------------------------------------ */

function bullets(
  x: number,
  y: number,
  items: string[],
  maxW: number,
  tone: string,
  o: { size?: number; lh?: number; gap?: number; fill?: string; weight?: number } = {},
) {
  const { size = 11.8, lh = 17.2, gap = 5.5, fill = 'var(--text)', weight = 500 } = o;
  let cy = y;
  let s = '';
  for (const item of items) {
    const rows = wrap(item, maxW, size, weight);
    s += `<circle cx="${x + 4}" cy="${cy - 4}" r="2.7" style="fill:${TONE_COLOR[tone]!}"/>`;
    rows.forEach((row, i) => {
      s += T(x + 14, cy + i * lh, row, { size, weight, fill });
    });
    cy += (rows.length - 1) * lh + lh + gap;
  }
  return s;
}

function sceneSpectrum(ctx: Context) {
  let out = '';
  const cards = [
    {
      x: 24,
      tone: 'teal',
      range: 'RANGE 01',
      name: 'Sub-1 GHz',
      cover: 'widest',
      coverNote: ['rural areas +', 'deep indoors'],
      barFrac: 0.2,
      barNote: ['narrow'],
      bullets: [
        'Ideal coverage band: extends a superior 5G experience into rural areas and deep inside buildings.',
        'Cannot support extremely wide bandwidths, so it cannot enable the fastest possible data rates.',
        'Helps prevent a new digital divide and reaches more people in developed and developing markets.',
      ],
    },
    {
      x: 331,
      tone: 'accent',
      range: 'RANGE 02',
      name: '1–6 GHz',
      cover: 'balanced',
      coverNote: ['coverage +', 'capacity mix'],
      barFrac: 0.52,
      barNote: ['needs carrier', 'aggregation'],
      bullets: [
        'Existing mobile bands fill 1–2.6 GHz; others may open between 2.6 GHz and 4 GHz.',
        'Offers a reasonable mixture of coverage and capacity.',
        'Unlikely to support the highest potential 5G data rates without carrier aggregation.',
      ],
    },
    {
      x: 638,
      tone: 'wfh',
      range: 'RANGE 03',
      name: 'Above 6 GHz',
      cover: 'short',
      coverNote: ['propagation', 'is demanding'],
      barFrac: 1,
      barNote: ['very wide'],
      bullets: [
        'Very wide channel sizes enable extremely fast data rates and massive additional network capacity.',
        'Heavy reliance without lower frequencies limits 5G to small urban areas and inside buildings, as propagation favours small cell sizes.',
      ],
    },
  ];
  const colW = 298;
  const colY = 16;
  const colH = 456;
  cards.forEach((c, idx) => {
    const { x, tone } = c;
    out += cardBox({ x, y: colY, w: colW, h: colH, tone, rx: 20, tint: 1.5, strokePct: 38 });
    out += T(x + 18, colY + 26, `${c.range} · p.22`, {
      size: 9.6,
      weight: 700,
      fill: TONE_COLOR[tone]!,
      mono: true,
      spacing: 1.2,
    });
    out += T(x + 18, colY + 52, c.name, { size: 22, weight: 700 });
    // visual stage
    const sy = colY + 66;
    const sh = 180;
    out += `<rect x="${x + 14}" y="${sy}" width="${colW - 28}" height="${sh}" rx="14" style="fill:${mix(
      TONE_COLOR[tone]!,
      5,
      'var(--panel)',
    )};stroke:${mix(TONE_COLOR[tone]!, 26, 'var(--border)')}" stroke-width="1.1"/>`;
    const cx = x + 96;
    const cy = sy + 92;
    const radii = idx === 0 ? [26, 52, 80] : idx === 1 ? [20, 40, 62] : [14, 27, 40];
    radii.forEach((r, ri) => {
      out += `<circle cx="${cx}" cy="${cy}" r="${r}" style="fill:${mix(
        TONE_COLOR[tone]!,
        ri === 2 ? 5 : 4,
        'transparent',
      )};stroke:${mix(TONE_COLOR[tone]!, 46 - ri * 8, 'var(--border)')}" stroke-width="1.3"${
        ri === 2 ? ' stroke-dasharray="4 5"' : ''
      }/>`;
    });
    if (idx === 0) {
      out += wave(ctx, cx, cy, 52, tone, 0);
      out += I('tower', cx, cy, 46, tone);
      // building + phone deep inside the wide ring
      out += I('building', x + 160, sy + 118, 46, 'muted');
      out += I('phone', x + 142, sy + 132, 26, 'ink');
    } else if (idx === 1) {
      out += wave(ctx, cx, cy, 42, tone, 0.1);
      out += I('tower', cx, cy, 42, tone);
      out += I('building', x + 148, sy + 114, 42, 'muted');
      out += I('phone', x + 132, sy + 136, 26, 'ink');
      out += I('laptop', x + 62, sy + 132, 28, 'ink');
    } else {
      out += wave(ctx, cx, cy, 26, tone, 0.2);
      out += wave(ctx, x + 156, sy + 118, 22, tone, 0.32);
      out += I('antenna', cx, cy, 38, tone);
      out += I('antenna', x + 156, sy + 112, 36, tone);
      out += I('phone', x + 130, sy + 140, 26, 'ink');
      out += I('phone', x + 176, sy + 140, 26, 'ink');
      out += flow(ctx, {
        id: 'sp-b1',
        d: `M${cx + 18} ${cy + 4} Q ${x + 100} ${sy + 96} ${x + 140} ${sy + 126}`,
        tone: 'access',
        width: 2,
        arrow: 'end',
        packets: 1,
        durFrac: 0.25,
        r: 3.4,
        staticT: [0.5],
      });
      out += flow(ctx, {
        id: 'sp-b2',
        d: `M${x + 160} ${sy + 126} Q ${x + 172} ${sy + 132} ${x + 176} ${sy + 128}`,
        tone: 'access',
        width: 2,
        arrow: 'end',
        packets: 1,
        durFrac: 0.25,
        beginFrac: 0.08,
        r: 3.2,
        staticT: [0.5],
      });
    }
    // right metrics
    const mx = x + 196;
    out += T(mx, sy + 26, 'COVERAGE', {
      size: 8.4,
      weight: 700,
      fill: 'var(--muted)',
      mono: true,
      spacing: 1.1,
    });
    out += T(mx, sy + 50, c.cover, { size: 19, weight: 700, fill: TONE_COLOR[tone]! });
    c.coverNote.forEach((line, li) => {
      out += T(mx, sy + 67 + li * 12.5, line, { size: 9.5, weight: 500, fill: 'var(--muted)' });
    });
    out += T(mx, sy + 112, 'CHANNEL WIDTH', {
      size: 8.4,
      weight: 700,
      fill: 'var(--muted)',
      mono: true,
      spacing: 1.1,
    });
    out += `<rect x="${mx}" y="${sy + 122}" width="76" height="9" rx="4.5" style="fill:color-mix(in srgb, var(--border) 55%, transparent)"/>`;
    const bw = Math.max(8, 76 * c.barFrac);
    out += `<rect x="${mx}" y="${sy + 122}" width="${bw}" height="9" rx="4.5" style="fill:${TONE_COLOR[tone]!}">${
      ctx.animate
        ? `<animate attributeName="width" values="${bw};${bw * 0.72};${bw}" dur="${(ctx.durS * 0.5).toFixed(2)}s" repeatCount="indefinite"/>`
        : ''
    }</rect>`;
    c.barNote.forEach((line, li) => {
      out += T(mx, sy + 147 + li * 12.5, line, { size: 9.5, weight: 500, fill: 'var(--muted)' });
    });
    // bullets
    out += bullets(x + 24, colY + 274, c.bullets, colW - 62, tone, {
      size: 11.8,
      lh: 17,
      gap: 6.5,
      fill: 'var(--text)',
    });
  });

  /* ---- deployment bands (p.12) ---- */
  const dy = 486;
  out += cardBox({ x: 24, y: dy, w: 450, h: 114, tone: 'accent', rx: 18, tint: 2, strokePct: 34 });
  out += T(42, dy + 24, 'LOW BAND · BELOW 6 GHz (p.12)', {
    size: 10,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1.1,
  });
  out += T(42, dy + 44, 'Macro and small cells, coexisting with 2G/3G and LTE.', {
    size: 11.6,
    weight: 600,
  });
  out += pill(42, dy + 70, 'macro + small cells', { tone: 'accent', size: 9.6, px: 8 });
  out += pill(186, dy + 70, 'coexisting with 2G/3G/LTE', { tone: 'muted', size: 9.6, px: 8 });
  out += T(42, dy + 98, 'Low band carries coverage; high band adds capacity (pp.12, 16, 22).', {
    size: 10.2,
    weight: 500,
    fill: 'var(--muted)',
  });

  out += cardBox({ x: 486, y: dy, w: 450, h: 114, tone: 'wfh', rx: 18, tint: 2, strokePct: 34 });
  out += T(504, dy + 24, 'HIGH BAND · ABOVE 6 GHz (p.12)', {
    size: 10,
    weight: 700,
    fill: TONE_COLOR.wfh,
    mono: true,
    spacing: 1.1,
  });
  out += T(504, dy + 44, 'Small cells with Wi-Fi and previous 3GPP releases.', {
    size: 11.6,
    weight: 600,
  });
  out += pill(504, dy + 70, 'small cells', { tone: 'wfh', size: 9.6, px: 8 });
  out += pill(598, dy + 70, 'Wi-Fi + earlier 3GPP', { tone: 'muted', size: 9.6, px: 8 });
  out += pill(774, dy + 70, 'mmWave', { tone: 'accent', size: 9.6, px: 8 });
  out += T(
    504,
    dy + 98,
    'High band: 3D beamforming + massive MIMO; fibre + mmWave transport (pp.12, 16).',
    { size: 10.2, weight: 500, fill: 'var(--muted)' },
  );

  return out;
}

function sceneSpectrumCompact(ctx: Context) {
  let out = '';
  const rows = [
    {
      y: 8,
      tone: 'teal',
      name: 'Sub-1 GHz',
      badge: 'widest coverage',
      lines: [
        'Ideal coverage band: rural areas and deep indoors.',
        'Narrow channels → not the fastest data rates.',
      ],
      barFrac: 0.2,
      barNote: 'narrow',
      kind: 0,
    },
    {
      y: 132,
      tone: 'accent',
      name: '1–6 GHz',
      badge: 'coverage + capacity',
      lines: [
        'Existing mobile bands 1–2.6 GHz; maybe 2.6–4 GHz.',
        'Highest rates need carrier aggregation.',
      ],
      barFrac: 0.52,
      barNote: 'medium',
      kind: 1,
    },
    {
      y: 256,
      tone: 'wfh',
      name: 'Above 6 GHz',
      badge: 'very wide channels',
      lines: [
        'Extremely fast rates + massive extra capacity.',
        'Short range → small cells; 3D beamforming + massive MIMO.',
      ],
      barFrac: 1,
      barNote: 'very wide',
      kind: 2,
    },
  ];
  rows.forEach((r) => {
    const { y, tone } = r;
    out += cardBox({ x: 10, y, w: 500, h: 118, tone, rx: 14, tint: 1.5, strokePct: 36 });
    // visual
    const cx = 62;
    const cy = y + 64;
    const radii = r.kind === 0 ? [16, 32, 50] : r.kind === 1 ? [14, 28, 42] : [10, 20, 30];
    radii.forEach((rad, ri) => {
      out += `<circle cx="${cx}" cy="${cy}" r="${rad}" style="fill:none;stroke:${mix(TONE_COLOR[tone]!, 44 - ri * 8, 'var(--border)')}" stroke-width="1.2"${ri === 2 ? ' stroke-dasharray="3 4"' : ''}/>`;
    });
    if (r.kind === 2) {
      for (const [dx, dy2] of [
        [62, 56],
        [100, 48],
      ] as const) {
        out += `<circle cx="${dx}" cy="${y + dy2 + 8}" r="22" style="fill:none;stroke:${mix(TONE_COLOR[tone]!, 40, 'var(--border)')}" stroke-width="1.1" stroke-dasharray="3 4"/>`;
      }
      out += wave(ctx, 62, y + 62, 24, tone, 0.2);
      out += I('antenna', 62, y + 64, 32, tone);
      out += I('antenna', 100, y + 56, 30, tone);
      out += I('phone', 84, y + 92, 22, 'ink');
      out += I('phone', 120, y + 86, 22, 'ink');
    } else {
      out += wave(ctx, cx, cy, r.kind === 0 ? 34 : 28, tone, r.kind * 0.1);
      out += I('tower', cx, cy, 38, tone);
      out += I('building', 104, y + 76, 38, 'muted');
      out += I('phone', 112, y + 92, 20, 'ink');
    }
    // text
    out += T(160, y + 28, r.name, { size: 16.5, weight: 700 });
    out += pill(498, y + 22, r.badge, { tone, size: 9, anchor: 'end', px: 7 });
    r.lines.forEach((line, li) => {
      out += T(160, y + 50 + li * 15.5, line, {
        size: 10.6,
        weight: 500,
        fill: li === 0 ? 'var(--text)' : 'var(--muted)',
      });
    });
    // channel bar
    out += T(160, y + 92, 'channel width', {
      size: 8.4,
      weight: 700,
      fill: 'var(--muted)',
      mono: true,
      spacing: 0.8,
    });
    out += `<rect x="256" y="${y + 84}" width="92" height="8" rx="4" style="fill:color-mix(in srgb, var(--border) 55%, transparent)"/>`;
    const bw = Math.max(8, 92 * r.barFrac);
    out += `<rect x="256" y="${y + 84}" width="${bw}" height="8" rx="4" style="fill:${TONE_COLOR[tone]!}"/>`;
    out += T(356, y + 92, r.barNote, { size: 9.4, weight: 600, fill: 'var(--muted)' });
  });
  out += T(260, 392, 'Low band (<6 GHz): macro + small cells, coexisting with 2G/3G and LTE', {
    size: 9.6,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene 5 — Software-driven: NFV, SDN and automation (wide)          */
/* ------------------------------------------------------------------ */

function sceneSoftware(ctx: Context) {
  let out = '';
  const cardY = 20;
  const cardH = 450;
  const cardW = 298;
  const xs = [24, 331, 638];

  /* ===== Card 1: NFV ===== */
  {
    const x = xs[0]!;
    const tone = 'accent';
    out += cardBox({ x, y: cardY, w: cardW, h: cardH, tone, rx: 20, tint: 1.5, strokePct: 38 });
    out += T(x + 18, cardY + 26, 'ENABLER 01 · p.13', {
      size: 9.6,
      weight: 700,
      fill: TONE_COLOR[tone]!,
      mono: true,
      spacing: 1.2,
    });
    out += T(x + 18, cardY + 58, 'NFV', { size: 26, weight: 700 });
    out += T(x + 18, cardY + 77, 'Network functions virtualisation', { size: 12.6, weight: 600 });
    const vy = cardY + 92;
    out += `<rect x="${x + 14}" y="${vy}" width="${cardW - 28}" height="180" rx="14" style="fill:${mix(TONE_COLOR.accent, 5, 'var(--panel)')};stroke:${mix(TONE_COLOR.accent, 26, 'var(--border)')}" stroke-width="1.1"/>`;
    // server + virtual function tiles
    out += wave(ctx, x + 84, vy + 84, 42, 'accent', 0);
    out += I('server', x + 84, vy + 86, 78, 'accent');
    out += T(x + 84, vy + 142, 'server / IT', {
      size: 10.4,
      weight: 600,
      fill: 'var(--muted)',
      anchor: 'middle',
    });
    out += T(x + 84, vy + 156, 'virtualisation', {
      size: 10.4,
      weight: 600,
      fill: 'var(--muted)',
      anchor: 'middle',
    });
    const vnfs = [
      { iconName: 'router', px: x + 178, py: vy + 44, label: 'router', id: 'nf1' },
      { iconName: 'database', px: x + 238, py: vy + 96, label: 'store', id: 'nf2' },
      { iconName: 'core', px: x + 180, py: vy + 146, label: 'core', id: 'nf3' },
    ];
    vnfs.forEach((v, i) => {
      const d = `M${x + 124} ${vy + 80} Q ${x + 150} ${vy + 70 + i * 36} ${v.px - 22} ${v.py + 2}`;
      out += flow(ctx, {
        id: v.id,
        d,
        tone: 'accent',
        width: 2,
        dashed: true,
        dash: '4 5',
        arrow: 'end',
        packets: 1,
        durFrac: 0.25,
        beginFrac: i * 0.07,
        r: 3.4,
        staticT: [0.55],
      });
      out += `<rect x="${v.px - 21}" y="${v.py - 21}" width="42" height="42" rx="10" style="fill:var(--panel);stroke:${mix(TONE_COLOR.accent, 40, 'var(--border)')}" stroke-width="1.3"/>`;
      out += I(v.iconName, v.px, v.py, 28, 'accent');
      out += T(v.px, v.py + 34, v.label, {
        size: 8.8,
        weight: 700,
        fill: 'var(--muted)',
        mono: true,
        anchor: 'middle',
      });
    });
    out += T(x + 26, vy + 170, 'virtualised functions', {
      size: 9.7,
      weight: 600,
      fill: 'var(--muted)',
      mono: true,
    });
    out += bullets(
      x + 24,
      cardY + 304,
      [
        'Exploits recent advances in server virtualisation and enterprise IT virtualisation.',
        'A new design principle for more flexibility and tighter integration with infrastructure layers.',
      ],
      cardW - 62,
      tone,
      { size: 11.8, lh: 17, gap: 7 },
    );
    out += pill(x + 18, cardY + 424, 'network functions → software', { tone, size: 9.6, px: 9 });
  }

  /* ===== Card 2: SDN ===== */
  {
    const x = xs[1]!;
    const tone = 'accent';
    out += cardBox({ x, y: cardY, w: cardW, h: cardH, tone, rx: 20, tint: 1.5, strokePct: 38 });
    out += T(x + 18, cardY + 26, 'ENABLER 02 · p.13', {
      size: 9.6,
      weight: 700,
      fill: TONE_COLOR[tone]!,
      mono: true,
      spacing: 1.2,
    });
    out += T(x + 18, cardY + 58, 'SDN', { size: 26, weight: 700 });
    out += T(x + 18, cardY + 77, 'Software-defined networking', { size: 12.6, weight: 600 });
    const vy = cardY + 92;
    out += `<rect x="${x + 14}" y="${vy}" width="${cardW - 28}" height="180" rx="14" style="fill:${mix(TONE_COLOR.accent, 5, 'var(--panel)')};stroke:${mix(TONE_COLOR.accent, 26, 'var(--border)')}" stroke-width="1.1"/>`;
    const cx = x + cardW / 2;
    const ctrlY = vy + 46;
    out += wave(ctx, cx, ctrlY, 30, 'accent', 0.08);
    out += I('controller', cx, ctrlY, 60, 'accent');
    const nodes = [
      { iconName: 'tower', nx: x + 46, tone: 'accent' },
      { iconName: 'antenna', nx: x + 98, tone: 'wfh' },
      { iconName: 'router', nx: x + 149, tone: 'accent' },
      { iconName: 'cloud', nx: x + 200, tone: 'accent' },
      { iconName: 'server', nx: x + 250, tone: 'accent' },
    ];
    const ny = vy + 142;
    nodes.forEach((nd, i) => {
      const d = `M${cx} ${ctrlY + 28} Q ${cx + (nd.nx - cx) * 0.25} ${vy + 100} ${nd.nx} ${ny - 16}`;
      out += flow(ctx, {
        id: `sd${i}`,
        d,
        tone: 'accent',
        width: 1.9,
        arrow: 'none',
        packets: 1,
        durFrac: 0.5,
        beginFrac: i * 0.06,
        r: 3.2,
        staticT: [0.55],
      });
      out += I(nd.iconName, nd.nx, ny + 4, 30, nd.tone);
    });
    out += T(cx, vy + 168, 'logically centralised control functions', {
      size: 9.7,
      weight: 600,
      fill: 'var(--muted)',
      mono: true,
      anchor: 'middle',
    });
    out += bullets(
      x + 24,
      cardY + 304,
      [
        'Proposes a logical centralisation of control functions.',
        'Unified control for multi-tenant networks and services across wireless, optical and media technologies.',
        'Tighter integration with the infrastructure layers underneath.',
      ],
      cardW - 62,
      tone,
      { size: 11.8, lh: 17, gap: 7 },
    );
  }

  /* ===== Card 3: Automation ===== */
  {
    const x = xs[2]!;
    const tone = 'good';
    out += cardBox({ x, y: cardY, w: cardW, h: cardH, tone, rx: 20, tint: 1.5, strokePct: 38 });
    out += T(x + 18, cardY + 26, 'ENABLER 03 · p.10', {
      size: 9.6,
      weight: 700,
      fill: TONE_COLOR[tone]!,
      mono: true,
      spacing: 1.2,
    });
    out += T(x + 18, cardY + 58, 'Automation', { size: 25, weight: 700 });
    out += T(x + 18, cardY + 77, 'OA&M · BSS · OSS', { size: 12.6, weight: 600 });
    const vy = cardY + 92;
    out += `<rect x="${x + 14}" y="${vy}" width="${cardW - 28}" height="180" rx="14" style="fill:${mix(TONE_COLOR[tone]!, 5, 'var(--panel)')};stroke:${mix(TONE_COLOR[tone]!, 26, 'var(--border)')}" stroke-width="1.1"/>`;
    const ix = x + 50;
    const rows = [
      {
        y: vy + 42,
        iconName: 'server',
        title: 'OA&M, BSS & OSS',
        sub: 'service & network management',
      },
      {
        y: vy + 96,
        iconName: 'controller',
        title: 'Automation + cognition',
        sub: 'cognitive support · big data',
      },
      {
        y: vy + 148,
        iconName: 'core',
        title: 'Lower TCO, faster service',
        sub: 'better QoS and QoE',
      },
    ];
    rows.forEach((r, i) => {
      out += `<rect x="${x + 26}" y="${r.y - 20}" width="42" height="40" rx="11" style="fill:var(--panel);stroke:${mix(TONE_COLOR[tone]!, 38, 'var(--border)')}" stroke-width="1.2"/>`;
      out += I(r.iconName, ix, r.y, 28, i === 2 ? 'good' : 'accent');
      out += T(x + 80, r.y - 3, r.title, { size: 11.8, weight: 700 });
      out += T(x + 80, r.y + 12, r.sub, { size: 9.9, weight: 500, fill: 'var(--muted)' });
      if (i < 2) {
        out += flow(ctx, {
          id: `au${i}`,
          d: `M${ix} ${r.y + 23} V${r.y + 32}`,
          tone: 'accent',
          width: 2.2,
          arrow: 'end',
          packets: 1,
          durFrac: 0.25,
          beginFrac: i * 0.1,
          r: 3.2,
          staticT: [0.5],
        });
      }
    });
    out += bullets(
      x + 24,
      cardY + 304,
      [
        'OA&M, BSS and OSS evolve toward automation, with cognitive support and big data for better QoS and QoE.',
        'Targets: 1/5 network-management OPEX; 1/1000 service-deployment time — deployment in ≤ 90 minutes (pp.6–7).',
        'Energy use is also reduced in terminals and infrastructure (p.10).',
      ],
      cardW - 62,
      tone,
      { size: 11.6, lh: 16.8, gap: 6 },
    );
  }

  /* ===== The shift (p.13) ===== */
  const sy = 482;
  out += cardBox({ x: 24, y: sy, w: 912, h: 118, tone: 'accent', rx: 20, tint: 3, strokePct: 38 });
  out += `<rect x="24" y="${sy + 18}" width="4" height="82" rx="2" style="fill:${TONE_COLOR.accent}"/>`;
  out += T(48, sy + 26, 'THE SHIFT IN SERVICE PROVISIONING · p.13', {
    size: 9.8,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1.2,
  });
  out += T(48, sy + 52, 'FROM', {
    size: 9,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    spacing: 1,
  });
  out += T(48, sy + 72, '"service provisioning through', { size: 12.4, weight: 600 });
  out += T(48, sy + 90, 'controlled ownership of infrastructures"', { size: 12.4, weight: 600 });
  out += flow(ctx, {
    id: 'shift',
    d: 'M352 552 H410',
    tone: 'accent',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 4,
    staticT: [0.5],
  });
  out += T(432, sy + 52, 'TO', {
    size: 9,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });
  out += T(432, sy + 68, '"a unified control framework through', {
    size: 12.4,
    weight: 600,
    fill: TONE_COLOR.accent,
  });
  out += T(432, sy + 85, 'virtualisation and programmability of', {
    size: 12.4,
    weight: 600,
    fill: TONE_COLOR.accent,
  });
  out += T(432, sy + 102, 'multi-tenant networks and services"', {
    size: 12.4,
    weight: 600,
    fill: TONE_COLOR.accent,
  });
  out += `<path d="M878 ${sy + 44} V${sy + 92}" style="stroke:${TONE_COLOR.accent};fill:none" stroke-width="1" stroke-dasharray="3 4" opacity=".5"/>`;
  out += T(864, sy + 60, 'unified', {
    size: 9.6,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'end',
  });
  out += T(864, sy + 72, 'control', {
    size: 9.6,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'end',
  });
  out += T(864, sy + 84, 'framework', {
    size: 9.6,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    anchor: 'end',
  });

  return out;
}

function sceneSoftwareCompact(ctx: Context) {
  let out = '';
  const cards = [
    {
      y: 8,
      tone: 'accent',
      iconName: 'server',
      title: 'NFV · Network functions virtualisation',
      l1: 'Server & enterprise IT virtualisation (p.13)',
      l2: 'More flexibility, tighter integration with infrastructure layers',
    },
    {
      y: 118,
      tone: 'accent',
      iconName: 'controller',
      title: 'SDN · Software-defined networking',
      l1: 'Logically centralised control functions (p.13)',
      l2: 'Unified control for multi-tenant networks & services',
    },
    {
      y: 228,
      tone: 'good',
      iconName: 'core',
      title: 'Automation · OA&M, BSS & OSS',
      l1: 'Cognitive support + big data → better QoS and QoE',
      l2: 'Targets: OPEX 1/5 · deployment 1/1000 (≤ 90 min), pp.6–7',
    },
  ];
  cards.forEach((c, i) => {
    out += cardBox({
      x: 10,
      y: c.y,
      w: 500,
      h: 102,
      tone: c.tone,
      rx: 14,
      tint: 1.5,
      strokePct: 36,
    });
    out += `<rect x="22" y="${c.y + 48}" width="56" height="40" rx="11" style="fill:var(--panel);stroke:${mix(TONE_COLOR[c.tone]!, 38, 'var(--border)')}" stroke-width="1.2"/>`;
    out += I(c.iconName, 50, c.y + 68, 36, c.tone);
    out += T(94, c.y + 29, c.title, { size: 14.2, weight: 700 });
    out += T(94, c.y + 53, c.l1, { size: 11, weight: 600 });
    out += T(94, c.y + 72, c.l2, { size: 10.2, weight: 500, fill: 'var(--muted)' });
    if (i < 2) {
      out += flow(ctx, {
        id: `sc${i}`,
        d: `M50 ${c.y + 90} V${c.y + 108}`,
        tone: 'accent',
        width: 2,
        arrow: 'end',
        packets: 1,
        durFrac: 0.25,
        beginFrac: i * 0.08,
        r: 3,
        staticT: [0.5],
      });
    }
  });
  // Footer quote
  out += cardBox({ x: 10, y: 338, w: 500, h: 54, tone: 'accent', rx: 12, tint: 3, strokePct: 36 });
  out += T(24, 355, 'THE SHIFT (p.13)', {
    size: 8.8,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.9,
  });
  out += T(24, 371, 'From controlled ownership of infrastructures to a unified control framework', {
    size: 10.4,
    weight: 600,
  });
  out += T(
    24,
    384,
    'through virtualisation and programmability of multi-tenant networks & services.',
    { size: 10.4, weight: 600 },
  );
  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene 6 — End-to-end service vision (wide)                         */
/* ------------------------------------------------------------------ */

function sceneJourney(ctx: Context) {
  let out = '';

  /* ================= Radio access field ================= */
  out += I('satellite', 54, 86, 42, 'muted');
  out += wave(ctx, 62, 78, 18, 'wfh', 0.1);

  // D2D pair
  out += I('phone', 64, 150, 38, 'ink');
  out += I('phone', 124, 150, 38, 'ink');
  out += flow(ctx, {
    id: 'jv-d2d',
    d: 'M82 150 H106',
    tone: 'access',
    width: 2.4,
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    r: 3.6,
    staticT: [0.5],
  });
  out += pill(95, 116, 'D2D · URC', { tone: 'access', size: 8.8, anchor: 'middle', px: 7 });

  // Macro cell
  out += `<path d="${hexPath(140, 242, 76)}" style="fill:${mix(TONE_COLOR.accent, 6, 'var(--panel)')};stroke:${mix(
    TONE_COLOR.accent,
    42,
    'var(--border)',
  )}" stroke-width="1.6"/>`;
  out += wave(ctx, 140, 200, 32, 'access', 0);
  out += I('tower', 140, 242, 84, 'accent');
  out += T(140, 340, 'MACRO RADIO NODE', { size: 12.8, weight: 700, anchor: 'middle' });
  out += T(140, 355, 'wide cell · RRU assumed*', {
    size: 10.3,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });

  // CoMP + massive MIMO zone
  out += zoneBox({
    x: 222,
    y: 74,
    w: 150,
    h: 242,
    tone: 'accent',
    label: 'CoMP · MASSIVE MIMO',
    fillPct: 3,
    labelX: 233,
    labelY: 93,
    labelSize: 9.2,
    upper: false,
  });
  out += `<ellipse cx="272" cy="212" rx="50" ry="44" style="fill:${mix(TONE_COLOR.accent, 4.5, 'transparent')};stroke:${mix(TONE_COLOR.accent, 30, 'transparent')}" stroke-width="1.1" stroke-dasharray="4 5"/>`;
  out += `<ellipse cx="322" cy="212" rx="50" ry="44" style="fill:${mix(TONE_COLOR.accent, 3, 'transparent')};stroke:${mix(TONE_COLOR.accent, 30, 'transparent')}" stroke-width="1.1" stroke-dasharray="4 5"/>`;
  out += flow(ctx, {
    id: 'jv-comp',
    d: 'M274 144 Q 297 124 320 144',
    tone: 'accent',
    width: 1.9,
    dashed: true,
    dash: '4 4',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    r: 3.2,
    staticT: [0.5],
  });
  out += I('tower', 262, 152, 48, 'accent');
  out += I('tower', 332, 152, 48, 'accent');
  const compL: [string, string][] = [
    ['jvc1', 'M260 174 Q 254 200 257 226'],
    ['jvc2', 'M268 170 Q 280 206 290 234'],
    ['jvc3', 'M326 170 Q 312 206 302 232'],
    ['jvc4', 'M334 174 Q 340 200 335 226'],
  ];
  compL.forEach(([id, d], i) => {
    out += flow(ctx, {
      id,
      d,
      tone: 'access',
      width: 1.9,
      arrow: 'end',
      packets: 1,
      durFrac: 0.25,
      beginFrac: i * 0.04,
      r: 3.1,
      staticT: [0.5],
    });
  });
  out += I('phone', 258, 236, 30, 'ink');
  out += I('phone', 296, 250, 32, 'ink');
  out += I('phone', 334, 236, 30, 'ink');
  out += pill(297, 294, 'jointly served', { tone: 'access', size: 8.2, anchor: 'middle', px: 6 });

  // MMC + URC zone
  out += zoneBox({
    x: 384,
    y: 74,
    w: 84,
    h: 242,
    tone: 'teal',
    label: 'MMC + URC',
    fillPct: 3,
    labelX: 394,
    labelY: 93,
    labelSize: 9.2,
  });
  out += wave(ctx, 426, 126, 18, 'wfh', 0.08);
  out += I('antenna', 426, 138, 40, 'wfh');
  const mcols = [402, 426, 450];
  const mrows = [204, 238, 272];
  for (const cx2 of mcols) {
    out += `<path d="M${cx2} ${mrows[0]! + 12} V${mrows[2]! - 12}" style="stroke:${TONE_COLOR.teal};fill:none" stroke-width="1.2" stroke-dasharray="2 4" opacity=".5"/>`;
  }
  out += flow(ctx, {
    id: 'jvm1',
    d: 'M426 160 V188',
    tone: 'access',
    width: 1.6,
    arrow: 'none',
    packets: 1,
    durFrac: 0.5,
    r: 2.7,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'jvm2',
    d: 'M416 148 Q 402 168 402 188',
    tone: 'access',
    width: 1.6,
    arrow: 'none',
    packets: 1,
    durFrac: 0.5,
    beginFrac: 0.08,
    r: 2.7,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'jvm3',
    d: 'M436 148 Q 450 168 450 188',
    tone: 'access',
    width: 1.6,
    arrow: 'none',
    packets: 1,
    durFrac: 0.5,
    beginFrac: 0.16,
    r: 2.7,
    staticT: [0.5],
  });
  for (const ry of mrows) for (const cx2 of mcols) out += sensor(cx2, ry, 21, 'teal');

  // UDN zone
  out += zoneBox({
    x: 222,
    y: 332,
    w: 246,
    h: 228,
    tone: 'wfh',
    label: 'UDN · SMALL CELLS',
    fillPct: 3,
    labelX: 234,
    labelY: 350,
    labelSize: 9.4,
  });
  out += T(234, 364, 'micro · (ultra-)pico · femto', {
    size: 9.4,
    weight: 500,
    fill: 'var(--muted)',
  });
  out += I('building', 342, 458, 96, 'muted');
  out += I('building', 398, 468, 72, 'muted');
  out += I('building', 304, 474, 58, 'muted');
  out += I('phone', 250, 430, 36, 'ink');
  out += I('laptop', 254, 538, 36, 'ink');
  // access links
  out += flow(ctx, {
    id: 'jv-p1a',
    d: 'M250 442 V482',
    tone: 'access',
    width: 2.2,
    arrow: 'end',
    packets: 0,
  });
  out += flow(ctx, {
    id: 'jv-p2a',
    d: 'M252 524 Q 246 518 247 512',
    tone: 'access',
    width: 2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 2.8,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'jv-p1b',
    d: 'M258 418 Q 292 402 331 415',
    tone: 'access',
    width: 2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.5,
    beginFrac: 0.1,
    r: 3,
    staticT: [0.5],
  });
  // small cells
  out += wave(ctx, 250, 486, 20, 'wfh', 0.05);
  out += wave(ctx, 342, 398, 18, 'wfh', 0.15);
  out += wave(ctx, 446, 456, 18, 'wfh', 0.25);
  out += wave(ctx, 510, 414, 20, 'wfh', 0.1);
  out += I('antenna', 250, 496, 38, 'wfh');
  out += I('antenna', 342, 412, 36, 'wfh');
  out += I('antenna', 446, 468, 36, 'wfh');
  out += I('antenna', 388, 538, 32, 'wfh');
  out += I('antenna', 510, 428, 46, 'wfh');
  out += T(510, 466, 'RRU relay', {
    size: 9.2,
    weight: 700,
    fill: TONE_COLOR.wfh,
    mono: true,
    anchor: 'middle',
    spacing: 0.4,
  });
  // wireless fronthaul
  out += flow(ctx, {
    id: 'jv-ab',
    d: 'M260 486 Q 292 438 334 424',
    tone: 'wfh',
    width: 2.2,
    dashed: true,
    dash: '5 5',
    arrow: 'both',
    packets: 0,
  });
  out += flow(ctx, {
    id: 'jv-bc',
    d: 'M353 416 Q 406 414 438 454',
    tone: 'wfh',
    width: 2.2,
    dashed: true,
    dash: '5 5',
    arrow: 'both',
    packets: 0,
  });
  out += flow(ctx, {
    id: 'jv-cd',
    d: 'M444 484 Q 422 520 398 530',
    tone: 'wfh',
    width: 2,
    dashed: true,
    dash: '5 5',
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.1,
    r: 3,
    staticT: [0.5],
  });
  out += flow(ctx, {
    id: 'jv-cr',
    d: 'M456 466 Q 478 454 496 438',
    tone: 'wfh',
    width: 2.4,
    dashed: true,
    dash: '5 5',
    arrow: 'both',
    packets: 0,
  });

  /* ================= Fronthaul wiring ================= */
  out += flow(ctx, {
    id: 'jv-fw1',
    d: 'M140 164 V76 Q140 64 152 64 H500 Q516 64 516 80 V122 Q516 136 530 136 H550',
    tone: 'accent',
    width: 2.4,
    arrow: 'end',
    packets: 1,
    durFrac: 0.5,
    r: 4.2,
    staticT: [0.3, 0.72],
  });
  out += flow(ctx, {
    id: 'jv-fw2',
    d: 'M520 424 H533 Q544 424 544 412 V186 Q544 174 550 174',
    tone: 'accent',
    width: 2.4,
    arrow: 'end',
    packets: 0,
  });
  out += T(322, 54, 'WIRED FRONTHAUL', {
    size: 9.2,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1,
  });

  /* ================= Transport & core cards ================= */
  // Cloud-RAN
  out += cardBox({ x: 552, y: 74, w: 172, h: 132, tone: 'accent', rx: 16, tint: 4, strokePct: 42 });
  out += T(566, 95, 'CLOUD-RAN', {
    size: 9.6,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 1.1,
  });
  out += wave(ctx, 652, 134, 26, 'accent', 0.1);
  out += I('server', 602, 134, 44, 'accent');
  out += I('cloud', 654, 134, 42, 'accent');
  out += T(638, 173, 'Cloud-RAN', { size: 15.5, weight: 700, anchor: 'middle' });
  out += T(638, 188, 'centralised radio processing', {
    size: 9.4,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += smPulse(ctx, 604, 134, 8, 30, 0.52, 'accent', 2.4);

  // Wired backhaul 1
  out += flow(ctx, {
    id: 'jv-bh1',
    d: 'M638 206 V386',
    tone: 'ink',
    width: 2.8,
    arrow: 'end',
    packets: 0,
  });
  out += T(650, 288, 'WIRED', {
    size: 8.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    spacing: 0.7,
  });
  out += T(650, 300, 'BACKHAUL', {
    size: 8.8,
    weight: 700,
    fill: 'var(--muted)',
    mono: true,
    spacing: 0.7,
  });

  // Aggregation network
  out += cardBox({
    x: 552,
    y: 392,
    w: 172,
    h: 168,
    tone: 'accent',
    rx: 16,
    tint: 3.5,
    strokePct: 40,
  });
  out += T(566, 413, 'AGGREGATION NETWORK', {
    size: 8.8,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.9,
  });
  out += I('cloud', 638, 446, 46, 'accent');
  out += T(638, 484, 'Aggregation network', { size: 12.8, weight: 700, anchor: 'middle' });
  out += T(638, 499, '(local, regional, national)', {
    size: 9.3,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += pill(568, 522, 'LOCAL', { tone: 'accent', size: 7.8, px: 5 });
  out += pill(612, 522, 'REGIONAL', { tone: 'accent', size: 7.8, px: 5 });
  out += pill(671, 522, 'NATIONAL', { tone: 'accent', size: 7.8, px: 5 });

  // Wired backhaul 2 (aggregation -> OAM)
  out += flow(ctx, {
    id: 'jv-bh2',
    d: 'M724 338 H760',
    tone: 'ink',
    width: 2.8,
    arrow: 'end',
    packets: 0,
  });

  // OAM
  out += cardBox({
    x: 764,
    y: 266,
    w: 172,
    h: 146,
    tone: 'accent',
    rx: 16,
    tint: 3,
    strokePct: 42,
  });
  out += T(778, 288, 'CENTRALISED', {
    size: 9,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.9,
  });
  out += T(778, 301, 'FUNCTIONS & OAM', {
    size: 9,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.9,
  });
  out += I('server', 822, 340, 40, 'accent');
  out += I('database', 866, 342, 34, 'accent');
  out += T(850, 383, 'Centralised functions', { size: 12.8, weight: 700, anchor: 'middle' });
  out += T(850, 398, '& OAM', { size: 12.8, weight: 700, anchor: 'middle' });
  out += smPulse(ctx, 850, 338, 10, 40, 0.79, 'accent', 2.4);

  // OAM -> Internet
  out += flow(ctx, {
    id: 'jv-bh3',
    d: 'M850 266 V204',
    tone: 'ink',
    width: 2.8,
    arrow: 'end',
    packets: 0,
  });
  out += T(862, 226, 'to Internet', { size: 9.2, weight: 600, fill: 'var(--muted)', mono: true });
  out += T(862, 238, 'services', { size: 9.2, weight: 600, fill: 'var(--muted)', mono: true });

  // Internet
  out += cardBox({ x: 764, y: 74, w: 172, h: 124, tone: 'ink', rx: 16, strokePct: 30 });
  out += I('internet', 850, 116, 52, 'ink');
  out += T(850, 158, 'Internet', { size: 16, weight: 700, anchor: 'middle' });
  out += T(850, 173, 'servers & services', {
    size: 10.2,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += smPulse(ctx, 850, 116, 12, 44, 0.9, 'ink', 2.4);

  // Software-defined enablers card
  out += cardBox({
    x: 764,
    y: 430,
    w: 172,
    h: 130,
    tone: 'accent',
    rx: 16,
    tint: 2.5,
    strokePct: 32,
  });
  out += T(778, 450, 'SOFTWARE-DEFINED · p.13', {
    size: 8.2,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.6,
  });
  out += T(778, 470, 'NFV + SDN unify control', { size: 11.4, weight: 700 });
  out += para(
    778,
    486,
    'Virtualised functions, programmable multi-tenant networks and services; automation with cognitive support and big data (pp.10, 13).',
    144,
    { size: 9.4, lh: 13.2, fill: 'var(--muted)' },
  );

  /* ================= Journey (one pass per cycle) ================= */
  out += journeyPacket(ctx, {
    pid: `${ctx.uid}-p-jv-p1a`,
    d: 'M250 442 V482',
    tone: 'access',
    t0: 0.0,
    t1: 0.07,
    r: 5.6,
    staticT: 0.55,
  });
  out += journeyPacket(ctx, {
    pid: `${ctx.uid}-p-jv-ab`,
    d: 'M260 486 Q 292 438 334 424',
    tone: 'wfh',
    t0: 0.09,
    t1: 0.16,
    r: 5.6,
    staticT: 0.5,
  });
  out += journeyPacket(ctx, {
    pid: `${ctx.uid}-p-jv-bc`,
    d: 'M353 416 Q 406 414 438 454',
    tone: 'wfh',
    t0: 0.16,
    t1: 0.23,
    r: 5.6,
    staticT: 0.5,
  });
  // (paths and static markers share the same geometry)
  out += journeyPacket(ctx, {
    pid: `${ctx.uid}-p-jv-cr`,
    d: 'M456 466 Q 478 454 496 438',
    tone: 'wfh',
    t0: 0.23,
    t1: 0.3,
    r: 5.6,
    staticT: 0.5,
  });
  out += journeyPacket(ctx, {
    pid: `${ctx.uid}-p-jv-fw2`,
    d: 'M520 424 H533 Q544 424 544 412 V186 Q544 174 550 174',
    tone: 'accent',
    t0: 0.32,
    t1: 0.48,
    r: 5.8,
    staticT: 0.55,
  });
  out += journeyPacket(ctx, {
    pid: `${ctx.uid}-p-jv-bh1`,
    d: 'M638 206 V386',
    tone: 'ink',
    t0: 0.56,
    t1: 0.68,
    r: 5.8,
    staticT: 0.45,
  });
  out += journeyPacket(ctx, {
    pid: `${ctx.uid}-p-jv-bh2`,
    d: 'M724 338 H760',
    tone: 'ink',
    t0: 0.7,
    t1: 0.76,
    r: 5.4,
    staticT: 0.5,
  });
  out += journeyPacket(ctx, {
    pid: `${ctx.uid}-p-jv-bh3`,
    d: 'M850 266 V204',
    tone: 'ink',
    t0: 0.8,
    t1: 0.88,
    r: 5.6,
    staticT: 0.5,
  });

  /* ================= Legend ================= */
  out += legendBar({
    items: [
      { tone: 'access', label: 'wireless access' },
      { tone: 'wfh', label: 'wireless fronthaul', dashed: true },
      { tone: 'accent', label: 'wired fronthaul' },
      { tone: 'ink', label: 'wired backhaul' },
    ],
    note: 'RRUs only at radio nodes* (p.9)',
    note2: 'OAM = Operation, Administration & Management',
  });

  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene 6 — compact end-to-end journey                               */
/* ------------------------------------------------------------------ */

function sceneJourneyCompact(ctx: Context) {
  let out = '';
  out += T(14, 22, 'ONE PASS THROUGH THE 5G SERVICE VISION (p.9)', {
    size: 9.4,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    spacing: 0.9,
  });
  out += pill(506, 18, 'RRUs only*', { tone: 'muted', size: 8.6, anchor: 'end', px: 7 });

  // Row 1: device -> small cell -> relay -> Cloud-RAN
  const y1 = 88;
  out += I('phone', 42, y1, 40, 'ink');
  out += T(42, y1 + 34, 'device', {
    size: 10.2,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += wave(ctx, 118, y1 - 14, 20, 'wfh', 0.05);
  out += I('antenna', 118, y1, 42, 'wfh');
  out += T(118, y1 + 34, 'small cell', {
    size: 10.2,
    weight: 700,
    fill: TONE_COLOR.wfh,
    anchor: 'middle',
  });
  out += wave(ctx, 196, y1 - 12, 18, 'wfh', 0.15);
  out += I('antenna', 196, y1, 38, 'wfh');
  out += T(196, y1 + 34, 'RRU relay', {
    size: 10.2,
    weight: 700,
    fill: TONE_COLOR.wfh,
    anchor: 'middle',
  });
  out += wave(ctx, 326, y1 - 14, 24, 'accent', 0.1);
  out += I('server', 326, y1, 50, 'accent');
  out += T(326, y1 + 34, 'Cloud-RAN', {
    size: 10.2,
    weight: 700,
    fill: TONE_COLOR.accent,
    anchor: 'middle',
  });

  out += flow(ctx, {
    id: 'jc-1',
    d: 'M62 88 H92',
    tone: 'access',
    width: 2.2,
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    r: 3.4,
    staticT: [0.5],
  });
  out += T(77, 74, 'access', {
    size: 8.4,
    weight: 700,
    fill: TONE_COLOR.access,
    mono: true,
    anchor: 'middle',
  });
  out += flow(ctx, {
    id: 'jc-2',
    d: 'M140 88 H172',
    tone: 'wfh',
    width: 2.2,
    dashed: true,
    dash: '4 4',
    arrow: 'end',
    packets: 1,
    durFrac: 0.25,
    beginFrac: 0.06,
    r: 3.4,
    staticT: [0.5],
  });
  out += T(156, 74, 'wireless FH', {
    size: 8.4,
    weight: 700,
    fill: TONE_COLOR.wfh,
    mono: true,
    anchor: 'middle',
  });
  out += flow(ctx, {
    id: 'jc-3',
    d: 'M216 88 H296',
    tone: 'accent',
    width: 2.4,
    arrow: 'end',
    packets: 1,
    durFrac: 0.5,
    beginFrac: 0.08,
    r: 3.6,
    staticT: [0.35, 0.7],
  });
  out += T(254, 74, 'wired fronthaul', {
    size: 8.4,
    weight: 700,
    fill: TONE_COLOR.accent,
    mono: true,
    anchor: 'middle',
  });
  // extra radio-edge context: macro + D2D chip
  out += `<rect x="378" y="52" width="130" height="74" rx="12" style="fill:${mix(TONE_COLOR.accent, 5, 'var(--panel)')};stroke:${mix(TONE_COLOR.accent, 30, 'var(--border)')}" stroke-width="1.1"/>`;
  out += I('tower', 404, 88, 38, 'accent');
  out += I('phone', 446, 90, 26, 'ink');
  out += I('phone', 476, 90, 26, 'ink');
  out += flow(ctx, {
    id: 'jc-d2d',
    d: 'M457 90 H466',
    tone: 'access',
    width: 2,
    arrow: 'both',
    packets: 1,
    durFrac: 0.25,
    r: 2.8,
    staticT: [0.5],
  });
  out += T(446, 117, 'D2D · ephemeral', {
    size: 8.8,
    weight: 700,
    fill: TONE_COLOR.access,
    mono: true,
    anchor: 'middle',
  });

  // Connector Cloud-RAN -> Aggregation (snake)
  out += flow(ctx, {
    id: 'jc-bh1',
    d: 'M326 118 V152 Q326 164 314 164 H130 Q118 164 118 176 V246',
    tone: 'ink',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.5,
    beginFrac: 0.1,
    r: 3.8,
    staticT: [0.32, 0.72],
  });
  out += T(224, 155, 'wired backhaul', {
    size: 8.6,
    weight: 700,
    fill: 'var(--text)',
    mono: true,
    anchor: 'middle',
  });

  // Row 2: aggregation -> OAM -> internet
  const y2 = 262;
  out += I('cloud', 104, y2, 48, 'accent');
  out += T(104, y2 + 38, 'Aggregation', { size: 10.6, weight: 700, anchor: 'middle' });
  out += T(104, y2 + 52, 'local · regional · national', {
    size: 9.2,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  out += flow(ctx, {
    id: 'jc-bh2',
    d: 'M134 262 H218',
    tone: 'ink',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.5,
    beginFrac: 0.2,
    r: 3.6,
    staticT: [0.5],
  });
  out += T(176, 248, 'wired backhaul', {
    size: 8.6,
    weight: 700,
    fill: 'var(--text)',
    mono: true,
    anchor: 'middle',
  });
  out += I('server', 254, y2, 42, 'accent');
  out += T(254, y2 + 38, 'Centralised functions & OAM', {
    size: 10.2,
    weight: 700,
    anchor: 'middle',
  });
  out += flow(ctx, {
    id: 'jc-bh3',
    d: 'M282 262 H376',
    tone: 'ink',
    width: 2.6,
    arrow: 'end',
    packets: 1,
    durFrac: 0.5,
    beginFrac: 0.3,
    r: 3.6,
    staticT: [0.5],
  });
  out += T(328, 248, 'wired backhaul', {
    size: 8.6,
    weight: 700,
    fill: 'var(--text)',
    mono: true,
    anchor: 'middle',
  });
  out += I('internet', 420, y2, 48, 'ink');
  out += T(420, y2 + 38, 'Internet', { size: 10.6, weight: 700, anchor: 'middle' });
  out += T(420, y2 + 52, 'servers & services', {
    size: 9.2,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });

  // Legend strip
  out += legendBar({
    x: 10,
    y: 338,
    w: 500,
    h: 30,
    size: 9.6,
    items: [
      { tone: 'access', label: 'wireless access', gap: 8 },
      { tone: 'wfh', label: 'wireless fronthaul', dashed: true, gap: 8 },
      { tone: 'accent', label: 'wired fronthaul', gap: 8 },
      { tone: 'ink', label: 'wired backhaul', gap: 8 },
    ],
  });
  out += T(260, 388, 'Radio edge & transport feed aggregation, OAM and the internet (p.9).', {
    size: 9.4,
    weight: 500,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  return out;
}

/* ------------------------------------------------------------------ */
/*  Scene registry                                                     */
/* ------------------------------------------------------------------ */

const SCENES = [
  sceneOverview,
  sceneDemand,
  sceneAccess,
  sceneFronthaul,
  sceneBackhaul,
  sceneSpectrum,
  sceneSoftware,
  sceneJourney,
];
const SCENES_COMPACT = [
  sceneOverviewCompact,
  sceneDemandCompact,
  sceneAccessCompact,
  sceneFronthaulCompact,
  sceneBackhaulCompact,
  sceneSpectrumCompact,
  sceneSoftwareCompact,
  sceneJourneyCompact,
];

/* ------------------------------------------------------------------ */
/*  Renderer                                                           */
/* ------------------------------------------------------------------ */

function normalizeOptions(options: Partial<DiagramOptions>, index: number) {
  const o = options || {};
  const m = motionState(o, 8400);
  return {
    index,
    playing: m.playing,
    reduced: m.reduced,
    frozen: m.frozen,
    animate: m.animate,
    duration: m.durMs,
    durMs: m.durMs,
    durS: m.durS,
    fallbackDurMs: m.durMs,
    explicitDuration: Number(o.duration) > 0,
    defaultBaseMs: 8400,
    setBaseDuration: typeof o.setBaseDuration === 'function' ? o.setBaseDuration : undefined,
    speed: m.speed,
    progress: m.progress,
    uid: `g5-${(UID += 1).toString(36)}`,
  };
}

function draw(container: HTMLElement, ctx: Context, compact: boolean) {
  const scenes = compact ? SCENES_COMPACT : SCENES;
  const step = lesson.steps[ctx.index];
  const scene = scenes[ctx.index] || scenes[0]!;
  const view = compact ? VB_C : VB;
  const body = scene(ctx);
  const label = step ? `${step.title}. ${step.description}` : lesson.title;
  container.innerHTML = `<div class="g5-root${ctx.playing ? ' is-anim' : ctx.frozen ? ' is-paused' : ' is-static'}" data-mode="${
    compact ? 'compact' : 'wide'
  }" data-step="${ctx.index}" style="--g5-cycle:${ctx.durS}s">
  <style>${STYLE}</style>
  <svg class="g5-svg" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${view.w} ${view.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(label)}">
    <title>${esc(step ? step.title : lesson.title)}</title>
    <desc>${esc(step ? step.description : lesson.subtitle)}</desc>
    ${defs(ctx)}
    ${body}
  </svg>
</div>`;
  return ctx.animate ? syncMotion(container, ctx) : () => {};
}

function render(container: HTMLElement, stepIndex: number, options: Partial<DiagramOptions> = {}) {
  if (!container || typeof container !== 'object') return () => {};
  const index = clamp(Math.round(Number(stepIndex) || 0), 0, lesson.steps.length - 1);
  const opts = { ...options };
  const initialProgress = Number(opts.progress);
  let progress = Number.isFinite(initialProgress) ? clamp(initialProgress, 0, 1) : 0;
  let lastCompact: boolean | null = null;
  let lastDurS = 1;
  let motionCleanup = () => {};
  let observer: ResizeObserver | null = null;

  const paint = () => {
    const width =
      container.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1000) || 1000;
    const compact = width < WIDE_MIN;
    lastCompact = compact;
    motionCleanup();
    const build = (duration?: number) =>
      normalizeOptions(
        { ...opts, progress, ...(duration !== undefined ? { duration } : {}) },
        index,
      );
    let ctx = build();
    motionCleanup = draw(container, ctx, compact);
    if (ctx.animate) {
      const resolved = resolveBaseDuration(ctx, measureBaseMs(container, ctx));
      if (Math.abs(resolved - ctx.durMs) > 0.5) {
        motionCleanup();
        ctx = build(resolved);
        motionCleanup = draw(container, ctx, compact);
      }
      lastDurS = ctx.durS;
    } else {
      lastDurS = ctx.durS;
    }
  };

  paint();

  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => {
      if (!container.isConnected) return;
      const width = container.clientWidth || 1000;
      const compact = width < WIDE_MIN;
      if (compact !== lastCompact) {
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

const STEPS = [
  {
    title: 'How a device reaches the internet',
    description:
      'A device connects wirelessly to a macrocell or a small cell. Fronthaul links these radio nodes to Cloud-RAN for centralised radio signal processing. From there, wired backhaul carries traffic to an aggregation network. That network connects to centralised network functions and the internet. Some devices can also communicate directly with each other.',
    ref: '5G.pdf pp. 8–9, 12',
  },
  {
    title: 'What do video, sensors and critical services need?',
    description:
      'Video needs high throughput. Long-life sensors need to use very little energy. Mission-critical services need low latency, meaning little delay. The 5G vision covers all three needs across human-to-human, human-to-machine and machine-to-machine communication. Compared with earlier generations, METIS targeted 1000× the mobile data volume and 10–100× as many connected devices. It also aimed for 10–100× the end-user data rates, one-fifth the latency and 10× the battery life for low-power devices.',
    ref: '5G.pdf pp. 2–5, 8, 18; 2G/3G lecture p. 3',
  },
  {
    title: 'How small cells work alongside macrocells',
    description:
      'To increase throughput, 5G adds small cells (micro, pico, ultra-pico and femto) alongside traditional macrocells. Placing small cells close together creates ultra-dense networks (UDNs). In this diagram, each radio node contains only a remote radio unit (RRU). Coordinated Multipoint (CoMP) lets nodes work together. Massive MIMO uses multiple antennas to form and track beams. Devices can also communicate directly (D2D). Other examples shown include moving networks (MN), nomadic nodes, ephemeral networks, massive machine communication (MMC) and ultra-reliable communication (URC).',
    ref: '5G.pdf pp. 8–9, 11, 21',
  },
  {
    title: 'How fronthaul connects radio nodes to Cloud-RAN',
    description:
      'Here, each radio node houses only a remote radio unit (RRU). Wireless fronthaul connects neighbouring radio nodes, such as two small cells. Wired fronthaul links them to Cloud-RAN, which processes radio signals centrally. Fronthaul and backhaul share a transport network that can use fibre optics, software-defined optical transmission and millimetre waves (mmWave). The design combines optical, wireless and satellite access. It aims to unify the access and non-access strata so multiple connections can reduce delay and improve reliability.',
    ref: '5G.pdf pp. 8–9, 12',
  },
  {
    title: 'Where backhaul brings traffic together',
    description:
      'Wired backhaul carries traffic from the radio network and Cloud-RAN to the aggregation network. This network combines traffic at local, regional and national levels. It connects to centralised functions and OAM (operation, administration and management), with onward access to internet servers. New video and machine services need contiguous carrier bandwidth from hundreds of MHz to a few GHz. Backhaul links need enough capacity and spectrum for that traffic. The design also uses cognitive support and big data to automate more of OA&M, BSS and OSS.',
    ref: '5G.pdf pp. 9–10, 15',
  },
  {
    title: 'How frequency affects coverage and capacity',
    description:
      'Below 6 GHz, 5G macrocells and small cells share the band with 2G, 3G and LTE. Below 1 GHz, signals reach rural areas and penetrate deep into buildings, but channels cannot be very wide. The 1–6 GHz range balances coverage and capacity. The highest data rates here require carrier aggregation. Above 6 GHz, very wide channels provide high capacity over shorter distances. This favours small cells, 3D beamforming and massive MIMO. These small cells operate alongside Wi-Fi and earlier 3GPP technologies.',
    ref: '5G.pdf pp. 12, 15–16, 22',
  },
  {
    title: 'How software controls a shared network',
    description:
      'Network functions virtualisation (NFV) applies virtualisation techniques from servers and enterprise IT to network functions. Software-defined networking (SDN) brings control functions together logically. Together they shift the focus from infrastructure ownership to software control of networks and services shared by multiple tenants. Cognitive support and big data help automate OA&M, BSS and OSS. The design targets one-fifth of previous network management costs (OPEX). It also aims to cut service deployment time to one-thousandth of its previous value (90 minutes or less).',
    ref: '5G.pdf pp. 6–7, 10, 13',
  },
  {
    title: 'Trace one device’s traffic to the internet',
    description:
      'A device connects wirelessly to a small cell. Remote radio units pass traffic between small cells and then to a relay over wireless fronthaul. Wired fronthaul carries it to Cloud-RAN. Wired backhaul takes it to the aggregation network, which connects to centralised functions, OAM and the internet. At the radio edge, CoMP and massive MIMO support wireless access alongside direct device links (D2D), URC and MMC. NFV, SDN and automation help manage the shared, virtualised infrastructure.',
    ref: '5G.pdf pp. 8–13, 17',
  },
];

export const lesson = {
  id: '5g',
  title: '5G Infrastructure',
  subtitle: 'Radio edge, fronthaul and backhaul, new spectrum and software-defined control',
  category: '5G',
  era: '5G · Vision & enablers',
  figure: 'FIG. 5G-01',
  baseDuration: 8400,
  summary:
    'Fronthaul connects radio nodes to processing; backhaul connects processing to the wider network.',
  facts: [
    { label: 'Architecture figure', value: '5G networks and Service Vision (p. 9)' },
    { label: 'Radio edge', value: 'Macro + small cells → UDN · CoMP · massive MIMO' },
    { label: 'Transport', value: 'Wireless + wired fronthaul → backhaul → aggregation' },
    { label: 'Spectrum', value: 'Sub-1 GHz · 1–6 GHz · above 6 GHz' },
    { label: 'Control', value: 'NFV + SDN · OA&M / BSS / OSS automation' },
  ],
  sources: [
    '5G reading — 5G.pdf (ITN3152 Advanced Mobile Technologies B8, LMS course 2908, cmid 48451), pp. 2–5: 5G drivers — a new infrastructure for the digital world; user-experience continuity, Internet of Things, mission-critical services; three traffic profiles (high throughput/video, low energy/long-life sensors, low latency).',
    '5G.pdf (cmid 48451), pp. 8–9: design principles (Ultra-Dense Networks, D2D and moving networks, unifying access and non-access stratum) and the “5G networks and Service Vision” figure — macro and small-cell radio nodes with RRUs assumed; wireless access (red), wireless fronthaul (yellow), wired fronthaul (white), wired backhaul (black); Cloud-RAN, aggregation network (local, regional, national), centralised functions & OAM, internet, ephemeral network, CoMP, massive MIMO, MMC+URC, D2D+MN+URC.',
    '5G.pdf (cmid 48451), p. 10: reducing costs — OA&M, BSS and OSS evolve toward automation with cognitive support and big data; energy consumption reduced in terminals and infrastructure.',
    '5G.pdf (cmid 48451), pp. 11–12, 15–16, 22: spectrum and transport — advanced MIMO (multi-antenna beamforming and beam tracking); low band (<6 GHz) on macro and small cells with 2G/3G and LTE; high band (>6 GHz) on small cells with Wi-Fi and earlier 3GPP releases; common transport network integrating backhaul and fronthaul (fibre optics, software-defined optical transmission, mmWave); converged optical–wireless–satellite access; sub-1 GHz, 1–6 GHz and above-6 GHz deployment scenarios; 3D beamforming and massive MIMO.',
    '5G.pdf (cmid 48451), p. 13: software-driven 5G — NFV (server and enterprise IT virtualisation), SDN (logical centralisation of control functions), unified control for multi-tenant networks and services, and the shift from controlled ownership of infrastructures to a unified control framework.',
    '5G.pdf (cmid 48451), pp. 6–7, 17–18, 20–21: targets and timeline — radar targets (1/5 network-management OPEX, 1/1000 service-deployment time ≤ 90 minutes, 10% of current energy consumption), METIS multipliers (1000× data volumes, 10–100× devices, 5× lower latency, 10–100× end-user data rates, 10× battery life), SDN/NFV activity on the 5G timeline, top use cases.',
    'Lecture 08 — 2G 3G Infrastructure (2G_3G_Networks New Slide.pdf, cmid 49011), p. 3: 5G generation snapshot — 2019, NR, low latency, massive IoT, Gbps.',
  ],
  gaps: [
    '5G.pdf is a 22-page vision and enablers deck: it names Cloud-RAN, NFV, SDN, RRUs, OA&M, BSS/OSS and the aggregation network, but gives no 3GPP 5G core function names (AMF/SMF/UPF), RAN protocol splits or interface names. Those details are intentionally omitted rather than imported from outside the lecture materials.',
    'The p.9 service-vision figure is conceptual. The diagrams simplify its wiring into clean corridors, draw remote processing as a Cloud-RAN card and a relay RRU between wireless and wired fronthaul; link types, node labels and colours follow the figure legend (p.9). The at-a-glance overview condenses the whole vision into one radio-edge → transport → services view.',
    'The 5G timeline on p.17 mixes standards, projects and deployment dates; the lesson cites only the SDN/NFV activity row and does not treat its dates as current status.',
    'METIS multipliers (p.18) and radar targets (pp.6–7) are quoted as the deck’s forward-looking targets, not measured performance.',
  ],
  steps: STEPS,
  render,
};
