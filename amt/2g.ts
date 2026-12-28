/**
 * Advanced Mobile Technologies (ITN3152) — 2G infrastructure lesson.
 *
 * Sources: Faculty of Technology LMS, Advanced Mobile Technologies B8 (course 2908).
 *   • Lecture 08 — "2G 3G Infrastructure" (2G_3G_Networks New Slide.pdf, 31 pp.)
 *   • Lecture 07 — "Cellular System Infrastructure" (Lecture 07 Cellular System Infarstructure.pdf, 79 pp.)
 * All facts, interface names and flows below are taken from those lecture PDFs;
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
};
type TileOptions = Rect & {
  name: string;
  title: string;
  sub?: string;
  tone?: string;
  active?: boolean;
  dim?: boolean;
  iconSize?: number;
  titleSize?: number;
  subSize?: number;
  tag?: string;
  badge?: number;
};
type RowOptions = Omit<TileOptions, 'h'> & { h?: number; badge?: number };
type RegOptions = {
  name: string;
  title: string;
  lines?: string[];
  tone?: string;
  active?: boolean;
};
type BarOptions = RegOptions & {
  sub?: string;
  dim?: boolean;
  tag?: string;
  iconSize?: number;
  badge?: number;
  titleSize?: number;
  subSize?: number;
};
type LinkOptions = {
  id: string;
  d: string;
  tone?: string;
  active?: boolean;
  dashed?: boolean;
  width?: number;
  arrow?: boolean;
  packets?: number;
  loop?: number;
  begin?: number;
  reverse?: boolean;
  staticAt?: number[];
  opacity?: number;
  pktR?: number;
  dim?: boolean;
};
type Header = { kicker: string; title: string; legend?: { tone: string; label: string }[] };
type Context = ReturnType<typeof makeCtx>;
type Pair = [number, number];
type Segment =
  | { type: 'L'; p0: Pair; p1: Pair }
  | { type: 'Q'; p0: Pair; p1: Pair; c: Pair }
  | { type: 'C'; p0: Pair; p1: Pair; c1: Pair; c2: Pair };
type PathSample = { total: number; at: (fraction: number) => { x: number; y: number } };

/* ------------------------------------------------------------------ */
/*  Constants & tiny utilities                                         */
/* ------------------------------------------------------------------ */

const C = {
  accent: 'var(--g2-accent)',
  warm: 'var(--g2-warm)',
  teal: 'var(--g2-teal)',
  violet: 'var(--g2-violet)',
  good: 'var(--g2-good)',
  muted: 'var(--muted)',
  text: 'var(--text)',
  border: 'var(--border)',
  panel: 'var(--panel)',
  bg: 'var(--bg)',
};

const TONE_VAR: Record<string, string> = {
  accent: C.accent,
  warm: C.warm,
  teal: C.teal,
  violet: C.violet,
  good: C.good,
  muted: C.muted,
};

const esc = (value: unknown) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const n = (value: number) => Math.round(value * 10) / 10;
const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));
const mix = (tone: string, pct: number, base = 'var(--panel)') =>
  `color-mix(in srgb, ${tone} ${pct}%, ${base})`;

let UID = 0;

/* ------------------------------------------------------------------ */
/*  Scoped styles                                                      */
/* ------------------------------------------------------------------ */

const STYLE = `
.g2-root{
  --g2-accent:var(--accent);
  --g2-warm:#b8690a;--g2-warm:light-dark(#b8690a,#ffc857);
  --g2-teal:#067d76;--g2-teal:light-dark(#067d76,#49d8ca);
  --g2-violet:#5b43cf;--g2-violet:light-dark(#5b43cf,#b3a0ff);
  --g2-good:#087f55;--g2-good:light-dark(#087f55,#46d7a2);
  position:relative;display:flex;align-items:center;justify-content:center;
  width:100%;height:100%;min-width:0;overflow:hidden;
  color:var(--text);-webkit-tap-highlight-color:transparent;user-select:none;
}
.g2-root .g2-svg{display:block;width:100%;height:100%;max-height:100%;font-family:inherit}
.g2-root text{font-family:inherit}
.g2-root .g2-mono{font-family:ui-monospace,"IBM Plex Mono","SFMono-Regular",Menlo,Consolas,monospace}
.g2-root .is-dim{opacity:.55}
@keyframes g2-fade{from{opacity:0}to{opacity:1}}
.g2-root.is-anim .g2-fade{animation:g2-fade .55s ease both}
@media (prefers-reduced-motion:reduce){.g2-root.is-anim .g2-fade{animation:none}}
`;

/* ------------------------------------------------------------------ */
/*  SVG primitives                                                     */
/* ------------------------------------------------------------------ */

function T(x: number, y: number, text: string, o: TextOptions = {}) {
  const {
    size = 14,
    weight = 600,
    fill = C.text,
    anchor = 'start',
    mono = false,
    spacing,
    opacity,
    upper = false,
    cls = '',
  } = o;
  const classes = [mono ? 'g2-mono' : '', cls].filter(Boolean).join(' ');
  return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${
    spacing ? ` letter-spacing="${spacing}"` : ''
  }${opacity !== undefined ? ` opacity="${opacity}"` : ''}${classes ? ` class="${classes}"` : ''}>${esc(
    upper ? text.toUpperCase() : text,
  )}</text>`;
}

function textW(text: string, size: number, mono = false) {
  // The shell renders all diagram text in IBM Plex Mono (0.6 em advance per glyph).
  return String(text).length * size * (mono ? 0.62 : 0.6);
}

/** Rounded pill label. `x` is the left edge when anchor='start', centre when 'middle', right edge when 'end'. */
function pill(x: number, y: number, text: string, o: PillOptions = {}) {
  const {
    tone = 'muted',
    solid = false,
    size = 11.5,
    mono = true,
    anchor = 'start',
    h = 22,
    px = 9,
    upper = false,
    opacity = 1,
    rx = 6,
  } = o;
  const label = upper ? text.toUpperCase() : text;
  const w = Math.ceil(textW(label, size, mono) + px * 2);
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const top = y - h / 2;
  const color = TONE_VAR[tone]! ?? tone;
  const style = solid
    ? `fill:${color};stroke:${color}`
    : `fill:${mix(color, 10)};stroke:${mix(color, 40, 'var(--border)')}`;
  const fill = solid ? C.bg : color;
  return `<g${opacity < 1 ? ` opacity="${opacity}"` : ''}><rect x="${n(left)}" y="${n(top)}" width="${w}" height="${h}" rx="${rx}" style="${style}" stroke-width="1.2"/>${T(
    left + w / 2,
    y + size * 0.36,
    label,
    { size, weight: 700, fill, anchor: 'middle', mono, spacing: upper ? 0.8 : undefined },
  )}</g>`;
}

function zone(
  o: Rect & {
    label?: string;
    tone?: string;
    dashed?: boolean;
    rx?: number;
    caption?: string;
    captionX?: number;
    captionY?: number;
  },
) {
  const {
    x,
    y,
    w,
    h,
    label = '',
    tone = 'muted',
    dashed = true,
    rx = 22,
    caption = '',
    captionX,
    captionY,
  } = o;
  const color = TONE_VAR[tone]! ?? tone;
  const stroke = tone === 'muted' ? 'var(--border)' : mix(color, 42, 'var(--border)');
  const fill =
    tone === 'muted'
      ? 'color-mix(in srgb, var(--panel) 55%, transparent)'
      : mix(color, 4.5, 'transparent');
  let s = `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="1.3"${
    dashed ? ' stroke-dasharray="6 6"' : ''
  }/>`;
  if (label) {
    s += T(x + 16, y + 24, label, {
      size: 11.5,
      weight: 700,
      fill: tone === 'muted' ? C.muted : color,
      spacing: 1.4,
      upper: true,
      mono: true,
    });
  }
  if (caption) {
    s += T(captionX ?? x + 16, captionY ?? y + h - 15, caption, {
      size: 12.5,
      weight: 550,
      fill: C.muted,
    });
  }
  return s;
}

/** Stacked node tile: icon badge over title/subtitle. */
function tile(o: TileOptions) {
  const {
    x,
    y,
    w,
    h,
    name,
    title,
    sub = '',
    tone = 'accent',
    active = false,
    dim = false,
    iconSize,
    titleSize,
    subSize,
    tag = '',
  } = o;
  const color = TONE_VAR[tone]! ?? tone;
  const cx = x + w / 2;
  const compact = h < 102;
  const bs = Math.round(clamp(h * (compact ? 0.34 : 0.4), 28, 58));
  const iconCy = y + h * (compact ? 0.3 : tag ? 0.38 : 0.34);
  const ts = titleSize ?? (w < 126 ? 17.5 : 19.5);
  const ss = subSize ?? (w < 126 ? 12.5 : 13.5);
  const titleY = y + h - (sub ? (compact ? 27 : 32) : 22);
  const subY = titleY + (compact ? 16 : 18);
  const fill = active ? mix(color, 9) : 'var(--panel)';
  const stroke = active ? color : 'var(--border)';
  let s = `<g class="g2-node g2-fade${dim ? ' is-dim' : ''}">`;
  if (active) {
    s += `<rect x="${n(x - 4)}" y="${n(y - 4)}" width="${n(w + 8)}" height="${n(h + 8)}" rx="20" fill="none" stroke="${color}" stroke-opacity="0.18" stroke-width="5"/>`;
  }
  s += `<rect x="${n(x)}" y="${n(y + 5)}" width="${n(w)}" height="${n(h)}" rx="16" fill="var(--text)" opacity="0.06"/>`;
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="16" fill="${fill}" stroke="${stroke}" stroke-width="${active ? 2.2 : 1.5}"/>`;
  if (tag) {
    s += T(x + 14, y + 21, tag, {
      size: 10.5,
      weight: 700,
      fill: color,
      spacing: 1.2,
      upper: true,
      mono: true,
    });
  }
  const bx = cx - bs / 2;
  const by = iconCy - bs / 2;
  s += `<rect x="${n(bx)}" y="${n(by)}" width="${bs}" height="${bs}" rx="${n(bs * 0.3)}" fill="${mix(
    color,
    active ? 16 : 10,
  )}" stroke="${mix(color, active ? 46 : 26, 'var(--border)')}" stroke-width="1.2"/>`;
  s += `<g style="color:${color}">${icon(name, cx, iconCy, iconSize ?? Math.round(bs * 0.72))}</g>`;
  s += T(cx, titleY, title, { size: ts, weight: 700, anchor: 'middle', fill: C.text });
  if (sub) s += T(cx, subY, sub, { size: ss, weight: 550, anchor: 'middle', fill: C.muted });
  s += `</g>`;
  return s;
}

/** Horizontal row tile (icon left, text right) for compact / narrow layouts. */
function rowTile(o: RowOptions) {
  const {
    x,
    y,
    w,
    h = 64,
    name,
    title,
    sub = '',
    tone = 'accent',
    active = false,
    dim = false,
    iconSize = 28,
    titleSize = 16.5,
    subSize = 12.5,
    badge = 42,
    tag = '',
  } = o;
  const color = TONE_VAR[tone]! ?? tone;
  const cy = y + h / 2;
  const bx = x + 12;
  const by = cy - badge / 2;
  const tx = x + 12 + badge + 12;
  const tight = h < 48;
  const titleY = sub ? cy - (tight ? 3 : 2) : cy + 5;
  const subY = cy + (tight ? 14 : 17);
  const fill = active ? mix(color, 9) : 'var(--panel)';
  const stroke = active ? color : 'var(--border)';
  let s = `<g class="g2-node g2-fade${dim ? ' is-dim' : ''}">`;
  if (active) {
    s += `<rect x="${n(x - 3)}" y="${n(y - 3)}" width="${n(w + 6)}" height="${n(h + 6)}" rx="16" fill="none" stroke="${color}" stroke-opacity="0.18" stroke-width="4"/>`;
  }
  s += `<rect x="${n(x)}" y="${n(y + 4)}" width="${n(w)}" height="${n(h)}" rx="13" fill="var(--text)" opacity="0.06"/>`;
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="13" fill="${fill}" stroke="${stroke}" stroke-width="${active ? 2 : 1.4}"/>`;
  s += `<rect x="${n(bx)}" y="${n(by)}" width="${badge}" height="${badge}" rx="${n(badge * 0.3)}" fill="${mix(
    color,
    active ? 16 : 10,
  )}" stroke="${mix(color, active ? 46 : 26, 'var(--border)')}" stroke-width="1.1"/>`;
  s += `<g style="color:${color}">${icon(name, bx + badge / 2, cy, iconSize)}</g>`;
  if (tag)
    s += T(x + w - 12, cy + 4, tag, {
      size: 10.5,
      weight: 700,
      fill: color,
      anchor: 'end',
      mono: true,
      upper: true,
    });
  s += T(tx, titleY, title, { size: titleSize, weight: 700, fill: C.text });
  if (sub) s += T(tx, subY, sub, { size: subSize, weight: 550, fill: C.muted });
  s += `</g>`;
  return s;
}

/** Info card with optional kicker, title and explicit lines. */
function card(
  o: Rect & {
    tag?: string;
    title?: string;
    lines?: (string | { text: string; tone: string })[];
    tone?: string;
    active?: boolean;
    dim?: boolean;
    titleSize?: number;
    lineSize?: number;
    lineGap?: number;
    iconName?: string;
  },
) {
  const {
    x,
    y,
    w,
    h,
    tag = '',
    title = '',
    lines = [],
    tone = 'muted',
    active = false,
    dim = false,
    titleSize = 17,
    lineSize = 13,
    lineGap = 19,
    iconName = '',
  } = o;
  const color = TONE_VAR[tone]! ?? tone;
  const stroke = active ? color : 'var(--border)';
  const fill = active ? mix(color, 6) : 'var(--panel)';
  const hasBar = tone !== 'muted';
  const left = x + (hasBar ? 22 : 18);
  let s = `<g class="g2-fade${dim ? ' is-dim' : ''}">`;
  if (active) {
    s += `<rect x="${n(x - 3)}" y="${n(y - 3)}" width="${n(w + 6)}" height="${n(h + 6)}" rx="16" fill="none" stroke="${color}" stroke-opacity="0.16" stroke-width="4"/>`;
  }
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="13" fill="${fill}" stroke="${stroke}" stroke-width="${active ? 2 : 1.3}"/>`;
  if (hasBar)
    s += `<rect x="${n(x + 10)}" y="${n(y + 14)}" width="4" height="${n(h - 28)}" rx="2" fill="${color}"/>`;
  let cy = y + 24;
  if (tag) {
    s += T(left, cy, tag, {
      size: 10.5,
      weight: 700,
      fill: color,
      spacing: 1.3,
      upper: true,
      mono: true,
    });
    cy += 21;
  }
  if (iconName) {
    s += `<g style="color:${color}">${icon(iconName, x + w - 30, y + 30, 28)}</g>`;
  }
  if (title) {
    s += T(left, cy + 4, title, { size: titleSize, weight: 700, fill: C.text });
    cy += 24;
  }
  lines.forEach((line, index) => {
    const text = typeof line === 'string' ? line : line.text;
    const lc = typeof line === 'string' ? C.muted : (TONE_VAR[line.tone]! ?? line.tone ?? C.muted);
    s += T(left, cy + index * lineGap + 10, text, { size: lineSize, weight: 550, fill: lc });
  });
  s += `</g>`;
  return s;
}

/* ------------------------------------------------------------------ */
/*  Path sampling, links & packets                                     */
/* ------------------------------------------------------------------ */

const PATH_CACHE = new Map<string, PathSample>();

function parsePath(d: string): Segment[] {
  const toks = d.match(/[MLHVQCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  const segs: Segment[] = [];
  const next = () => parseFloat(toks[i++]!);
  while (i < toks.length) {
    if (/[A-Za-z]/.test(toks[i]!)) cmd = toks[i++]!.toUpperCase();
    if (cmd === 'M') {
      cx = next();
      cy = next();
      sx = cx;
      sy = cy;
      cmd = 'L';
    } else if (cmd === 'L') {
      const x = next();
      const y = next();
      segs.push({ type: 'L', p0: [cx, cy], p1: [x, y] });
      cx = x;
      cy = y;
    } else if (cmd === 'H') {
      const x = next();
      segs.push({ type: 'L', p0: [cx, cy], p1: [x, cy] });
      cx = x;
    } else if (cmd === 'V') {
      const y = next();
      segs.push({ type: 'L', p0: [cx, cy], p1: [cx, y] });
      cy = y;
    } else if (cmd === 'Q') {
      const x1 = next();
      const y1 = next();
      const x = next();
      const y = next();
      segs.push({ type: 'Q', p0: [cx, cy], c: [x1, y1], p1: [x, y] });
      cx = x;
      cy = y;
    } else if (cmd === 'C') {
      const x1 = next();
      const y1 = next();
      const x2 = next();
      const y2 = next();
      const x = next();
      const y = next();
      segs.push({ type: 'C', p0: [cx, cy], c1: [x1, y1], c2: [x2, y2], p1: [x, y] });
      cx = x;
      cy = y;
    } else if (cmd === 'Z') {
      segs.push({ type: 'L', p0: [cx, cy], p1: [sx, sy] });
      cx = sx;
      cy = sy;
    } else {
      break;
    }
  }
  return segs;
}

function samplePath(d: string) {
  let cached = PATH_CACHE.get(d);
  if (cached) return cached;
  const segs = parsePath(d);
  const poly: Pair[] = [];
  const steps = 18;
  for (const seg of segs) {
    for (let k = 0; k <= steps; k += 1) {
      const t = k / steps;
      let px;
      let py;
      if (seg.type === 'L') {
        px = seg.p0[0] + (seg.p1[0] - seg.p0[0]) * t;
        py = seg.p0[1] + (seg.p1[1] - seg.p0[1]) * t;
      } else if (seg.type === 'Q') {
        const u = 1 - t;
        px = u * u * seg.p0[0] + 2 * u * t * seg.c[0] + t * t * seg.p1[0];
        py = u * u * seg.p0[1] + 2 * u * t * seg.c[1] + t * t * seg.p1[1];
      } else {
        const u = 1 - t;
        px =
          u * u * u * seg.p0[0] +
          3 * u * u * t * seg.c1[0] +
          3 * u * t * t * seg.c2[0] +
          t * t * t * seg.p1[0];
        py =
          u * u * u * seg.p0[1] +
          3 * u * u * t * seg.c1[1] +
          3 * u * t * t * seg.c2[1] +
          t * t * t * seg.p1[1];
      }
      if (k === 0 && poly.length) continue;
      poly.push([px, py]);
    }
  }
  const cum = [0];
  for (let k = 1; k < poly.length; k += 1) {
    cum.push(
      cum[k - 1]! + Math.hypot(poly[k]![0] - poly[k - 1]![0], poly[k]![1] - poly[k - 1]![1]),
    );
  }
  const total = cum[cum.length - 1] || 1;
  cached = {
    total,
    at(t: number) {
      const target = clamp(t, 0, 1) * total;
      let lo = 0;
      let hi = cum.length - 1;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid]! <= target) lo = mid;
        else hi = mid;
      }
      const span = cum[hi]! - cum[lo]! || 1;
      const f = (target - cum[lo]!) / span;
      return {
        x: poly[lo]![0] + (poly[hi]![0] - poly[lo]![0]) * f,
        y: poly[lo]![1] + (poly[hi]![1] - poly[lo]![1]) * f,
      };
    },
  };
  PATH_CACHE.set(d, cached);
  return cached;
}

function arrowPath(d: string, size = 9) {
  const s = samplePath(d);
  const p1 = s.at(1);
  const p0 = s.at(0.965);
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const bx = p1.x - ux * size;
  const by = p1.y - uy * size;
  const half = size * 0.5;
  return `M${n(p1.x)} ${n(p1.y)} L${n(bx - uy * half)} ${n(by + ux * half)} L${n(bx + uy * half)} ${n(by - ux * half)} Z`;
}

/**
 * Link between nodes. Active links are solid, toned and carry moving packets;
 * inactive links are muted and dashed. When paused / reduced-motion the packets
 * are drawn as static dots along the path.
 */
function link(ctx: Context, o: LinkOptions) {
  const {
    id,
    d,
    tone = 'accent',
    active = true,
    dashed = false,
    width,
    arrow = true,
    packets = 0,
    loop = ctx.loop,
    begin = 0,
    reverse = false,
    staticAt,
    opacity = 1,
    pktR = 5,
    dim = false,
  } = o;
  const color = TONE_VAR[tone]! ?? tone;
  const strokeColor = active ? color : 'var(--muted)';
  const pathId = `${ctx.u}-p-${id}`;
  const sw = width ?? (active ? 2.6 : 1.8);
  const op = dim ? 0.3 : active ? opacity : 0.36 * opacity;
  const dash = dashed || !active ? ' stroke-dasharray="5 7"' : '';
  let s = `<path id="${pathId}" d="${d}" fill="none" stroke="${strokeColor}" stroke-width="${sw}" stroke-linecap="round"${dash} opacity="${op}"/>`;
  if (arrow) {
    s += `<path d="${arrowPath(d, active ? 9.5 : 8)}" fill="${strokeColor}" opacity="${active ? opacity : Math.min(1, op + 0.14)}"/>`;
  }
  if (packets > 0 && active) {
    if (ctx.animate) {
      for (let i = 0; i < packets; i += 1) {
        const phase = (((-begin / loop + i / packets) % 1) + 1) % 1;
        s += `<g class="g2-pkt"><circle r="${pktR + 4}" fill="${color}" opacity="0.18"/><circle r="${pktR}" fill="${color}"/><circle r="${
          pktR * 0.34
        }" fill="var(--bg)" opacity="0.9"/><animateMotion data-motion="free" data-phase="${phase.toFixed(4)}" dur="${loop.toFixed(2)}s" begin="${(-phase * loop).toFixed(2)}s" repeatCount="indefinite" rotate="auto" keyPoints="${
          reverse ? '1;0' : '0;1'
        }" keyTimes="0;1" calcMode="linear"><mpath href="#${pathId}"/></animateMotion></g>`;
      }
    } else {
      const fracs =
        staticAt ?? Array.from({ length: packets }, (_, i) => 0.2 + (0.62 * (i + 0.5)) / packets);
      const sampler = samplePath(d);
      for (const f of fracs) {
        const p = sampler.at(reverse ? 1 - f : f);
        s += `<g><circle cx="${n(p.x)}" cy="${n(p.y)}" r="${pktR + 4}" fill="${color}" opacity="0.18"/><circle cx="${n(p.x)}" cy="${n(p.y)}" r="${pktR}" fill="${color}"/><circle cx="${n(
          p.x,
        )}" cy="${n(p.y)}" r="${pktR * 0.34}" fill="var(--bg)" opacity="0.9"/></g>`;
      }
    }
  }
  return s;
}

/** Straight link helper: returns a path string trimmed by `pad` at both ends. */
function line(x1: number, y1: number, x2: number, y2: number, padA = 0, padB = 0) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  return `M${n(x1 + ux * padA)} ${n(y1 + uy * padA)} L${n(x2 - ux * padB)} ${n(y2 - uy * padB)}`;
}

/* ------------------------------------------------------------------ */
/*  Headers, legends, backgrounds                                      */
/* ------------------------------------------------------------------ */

function legendW(
  xRight: number,
  y: number,
  items: NonNullable<Header['legend']>,
  size = 13,
  gap = 20,
) {
  let x = xRight;
  let s = '';
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i]!;
    const color = TONE_VAR[item.tone]! ?? item.tone;
    const w = textW(item.label, size) + 20;
    x -= w;
    s += `<circle cx="${n(x + 5)}" cy="${n(y - size * 0.34)}" r="4.6" fill="${color}"/>`;
    s += T(x + 15, y, item.label, { size, weight: 600, fill: C.muted });
    x -= gap;
  }
  return s;
}

/** Compact landscape header: kicker + legend on one line, title below. */
function headerC(ctx: Context, { kicker, title, legend = [] }: Header) {
  let s = '';
  s += T(24, 28, kicker, {
    size: 10.5,
    weight: 700,
    fill: C.accent,
    spacing: 1.2,
    upper: true,
    mono: true,
  });
  s += T(24, 55, title, { size: 21, weight: 700, fill: C.text });
  if (legend.length) s += legendW(616, 30, legend, 12, 16);
  return s;
}

function headerW(ctx: Context, { kicker, title, legend = [] }: Header) {
  let s = '';
  s += T(32, 36, kicker, {
    size: 11.5,
    weight: 700,
    fill: C.accent,
    spacing: 1.5,
    upper: true,
    mono: true,
  });
  s += T(32, 66, title, { size: 25, weight: 700, fill: C.text });
  if (legend.length) s += legendW(1168, 44, legend);
  return s;
}

function backdrop(ctx: Context, w: number, h: number) {
  return `<defs>
    <pattern id="${ctx.u}-dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="var(--border)" opacity="0.65"/></pattern>
    <radialGradient id="${ctx.u}-glow" cx="82%" cy="6%" r="62%"><stop offset="0%" stop-color="${C.accent}" stop-opacity="0.11"/><stop offset="100%" stop-color="${C.accent}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${ctx.u}-glow2" cx="8%" cy="96%" r="52%"><stop offset="0%" stop-color="${C.warm}" stop-opacity="0.07"/><stop offset="100%" stop-color="${C.warm}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="var(--bg)"/>
  <rect width="${w}" height="${h}" fill="url(#${ctx.u}-dots)"/>
  <rect width="${w}" height="${h}" fill="url(#${ctx.u}-glow)"/>
  <rect width="${w}" height="${h}" fill="url(#${ctx.u}-glow2)"/>`;
}

/* ------------------------------------------------------------------ */
/*  Node helpers (consistent identity across scenes)                   */
/* ------------------------------------------------------------------ */

const NODE = {
  ms: { name: 'phone', title: 'MS', sub: 'ME + SIM', tone: 'accent' },
  bts: { name: 'tower', title: 'BTS', sub: 'Base Transceiver', tone: 'accent' },
  bsc: { name: 'controller', title: 'BSC', sub: 'Base Station Ctrl', tone: 'accent' },
  msc: { name: 'switch', title: 'MSC / VLR', sub: 'Switching centre', tone: 'warm' },
  pstn: { name: 'cloud', title: 'PSTN', sub: 'ISDN / other PLMN', tone: 'violet' },
  hlr: { name: 'database', title: 'HLR', sub: 'Subscriber DB', tone: 'warm' },
  auc: { name: 'server', title: 'AuC', sub: 'Keys & auth', tone: 'violet' },
  eir: { name: 'database', title: 'EIR', sub: 'IMEI list', tone: 'violet' },
  pcu: { name: 'modem', title: 'PCU', sub: 'Packet Control Unit', tone: 'teal' },
  sgsn: { name: 'router', title: 'SGSN', sub: 'Mobility, session', tone: 'teal' },
  ggsn: { name: 'gateway', title: 'GGSN', sub: 'Gateway to Internet', tone: 'teal' },
  internet: { name: 'internet', title: 'Internet', sub: 'Packet data', tone: 'teal' },
};

function nodeTile(
  key: keyof typeof NODE,
  o: Omit<TileOptions, 'name' | 'title'> & Partial<Pick<TileOptions, 'name' | 'title'>>,
) {
  return tile({ ...NODE[key], ...o });
}

/* ------------------------------------------------------------------ */
/*  Animation context                                                  */
/* ------------------------------------------------------------------ */

function makeCtx(options: Partial<DiagramOptions>, index: number) {
  const o = options || {};
  const m = motionState(o, 7600);
  const baseSec = m.durS * m.speed;
  return {
    u: `g2-${(UID += 1).toString(36)}-${index}`,
    D: m.durS,
    durMs: m.durMs,
    fallbackDurMs: m.durMs,
    explicitDuration: Number(o.duration) > 0,
    defaultBaseMs: 7600,
    setBaseDuration: typeof o.setBaseDuration === 'function' ? o.setBaseDuration : undefined,
    speed: m.speed,
    progress: m.progress,
    animate: m.animate,
    playing: m.playing,
    reduced: m.reduced,
    frozen: m.frozen,
    loop: clamp(baseSec * 0.46, 1.1, 3.5) / m.speed,
    slow: clamp(baseSec * 0.62, 1.5, 4.6) / m.speed,
  };
}

/* ------------------------------------------------------------------ */
/*  Scenes (defined below)                                             */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Step 1 — The GSM network at a glance                               */
/* ------------------------------------------------------------------ */

function s1Wide(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 1200, 680);
  s += headerW(ctx, {
    kicker: 'FIG. 2G-01 · GSM NETWORK ARCHITECTURE',
    title: 'How a 2G network is wired',
    legend: [
      { tone: 'accent', label: 'BSS · radio' },
      { tone: 'warm', label: 'NSS · core' },
      { tone: 'violet', label: 'External' },
    ],
  });
  s += zone({
    x: 178,
    y: 96,
    w: 348,
    h: 444,
    label: 'BSS · RADIO ACCESS',
    tone: 'accent',
    caption: 'Air interface + radio resources',
  });
  s += zone({
    x: 556,
    y: 96,
    w: 448,
    h: 444,
    label: 'NSS · SWITCHING CORE',
    tone: 'warm',
    caption: 'Call control · mobility · subscriber data',
  });
  s += zone({ x: 1010, y: 152, w: 164, h: 198, label: 'EXTERNAL', tone: 'violet', rx: 20 });

  // database bus (MSC queries HLR / AuC / EIR)
  s += `<path d="M676 322 V356 M630 356 H930 M630 356 V386 M780 356 V386 M930 356 V386" fill="none" stroke="var(--muted)" stroke-width="1.8" stroke-dasharray="5 7" opacity="0.5"/>`;
  [630, 780, 930].forEach((x) => {
    s += `<path d="M${x} 390 l-4.5 -8 h9 Z" fill="var(--muted)" opacity="0.62"/>`;
  });
  s += T(690, 344, 'subscriber & security lookup', { size: 12, weight: 550, fill: C.muted });

  // main chain links
  s += link(ctx, {
    id: 'um',
    d: line(152, 258, 196, 258, 2, 2),
    tone: 'accent',
    packets: 2,
    begin: -0.0 * k,
  });
  s += link(ctx, {
    id: 'abis',
    d: line(328, 258, 372, 258, 2, 2),
    tone: 'accent',
    packets: 2,
    begin: -0.16 * k,
  });
  s += link(ctx, {
    id: 'a',
    d: line(504, 258, 596, 258, 2, 2),
    tone: 'warm',
    packets: 2,
    begin: -0.32 * k,
  });
  s += link(ctx, {
    id: 'ext',
    d: line(756, 258, 1028, 258, 2, 2),
    tone: 'warm',
    packets: 3,
    begin: -0.48 * k,
  });
  s += T(892, 240, 'external trunk', { size: 12.5, weight: 550, fill: C.muted, anchor: 'middle' });

  // interface pills
  s += pill(174, 344, 'Um', { tone: 'accent', anchor: 'middle', size: 11 });
  s += pill(350, 344, 'Abis', { tone: 'accent', anchor: 'middle', size: 11 });
  s += pill(550, 344, 'A', { tone: 'warm', anchor: 'middle', size: 11 });

  // nodes
  s += nodeTile('ms', { x: 32, y: 198, w: 120, h: 120, active: true });
  s += nodeTile('bts', { x: 196, y: 198, w: 132, h: 120, active: true, subSize: 12.5 });
  s += nodeTile('bsc', { x: 372, y: 198, w: 132, h: 120, active: true, subSize: 12.5 });
  s += nodeTile('msc', { x: 596, y: 198, w: 160, h: 120, active: true });
  s += nodeTile('pstn', { x: 1028, y: 198, w: 132, h: 120, active: true, subSize: 12.5 });
  s += nodeTile('hlr', { x: 568, y: 392, w: 124, h: 104, subSize: 12.5, titleSize: 17.5 });
  s += nodeTile('auc', { x: 718, y: 392, w: 124, h: 104, subSize: 12.5, titleSize: 17.5 });
  s += nodeTile('eir', { x: 868, y: 392, w: 124, h: 104, subSize: 12.5, titleSize: 17.5 });

  // bottom interface strip
  s += `<rect x="32" y="572" width="1136" height="68" rx="16" fill="var(--panel)" stroke="var(--border)" stroke-width="1.3"/>`;
  const ifaces: [string, string, string, string][] = [
    ['Um', 'air interface', 'MS ↔ BTS · LAPDm', 'accent'],
    ['Abis', 'BTS ↔ BSC', 'LAPD', 'accent'],
    ['A', 'BSC ↔ MSC', 'BSSAP / SCCP', 'warm'],
  ];
  ifaces.forEach(([tag, title, sub, tone], i) => {
    const x = 54 + i * 372;
    s += pill(x, 600, tag, { tone, solid: true, size: 11.5, h: 24, px: 10 });
    s += T(x + 62, 596, title, { size: 14.5, weight: 700, fill: C.text });
    s += T(x + 62, 617, sub, { size: 12.5, weight: 550, fill: C.muted, mono: true });
  });
  return s;
}

/* ------------------------------------------------------------------ */
/*  Step 2 — Air interface (Um)                                        */
/* ------------------------------------------------------------------ */

function specCard(
  x: number,
  y: number,
  w: number,
  h: number,
  tag: string,
  value: string,
  sub: string,
  tone = 'accent',
  compact = false,
) {
  const color = TONE_VAR[tone]!;
  const ts = compact ? 16.5 : 21;
  const ss = compact ? 11 : 12.5;
  const tagY = compact ? 17 : 22;
  const valY = y + h - (compact ? 12 : 18);
  let s = `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="13" fill="var(--panel)" stroke="var(--border)" stroke-width="1.3"/>`;
  s += `<rect x="${n(x + 10)}" y="${n(y + 11)}" width="4" height="${n(h - 22)}" rx="2" fill="${color}"/>`;
  s += T(x + 24, y + tagY, tag, {
    size: compact ? 9.5 : 10.5,
    weight: 700,
    fill: color,
    spacing: 1.1,
    mono: true,
  });
  s += T(x + 24, valY, value, { size: ts, weight: 700, fill: C.text });
  s += T(x + w - 14, valY, sub, { size: ss, weight: 550, fill: C.muted, anchor: 'end' });
  return s;
}

function tdmaWide(ctx: Context, x: number, y: number, w: number, h: number) {
  const gap = 7;
  const sw = (w - gap * 7) / 8;
  const activeIndex = 3;
  let s = '';
  for (let i = 0; i < 8; i += 1) {
    const sx = x + i * (sw + gap);
    s += `<rect x="${n(sx)}" y="${n(y)}" width="${n(sw)}" height="${n(h)}" rx="10" fill="var(--panel)" stroke="var(--border)" stroke-width="1.4"/>`;
    s += T(sx + sw / 2, y + h / 2 + 8, String(i), {
      size: 22,
      weight: 700,
      fill: C.muted,
      anchor: 'middle',
      mono: true,
    });
  }
  if (ctx.animate) {
    const xs = Array.from({ length: 8 }, (_, i) => n(x + i * (sw + gap)));
    s += `<rect x="${xs[0]}" y="${n(y)}" width="${n(sw)}" height="${n(h)}" rx="10" fill="${mix(C.warm, 13)}" stroke="${C.warm}" stroke-width="2.8"><animate attributeName="x" values="${xs.join(
      ';',
    )}" keyTimes="0;0.125;0.25;0.375;0.5;0.625;0.75;0.875;1" calcMode="discrete" dur="${ctx.D.toFixed(2)}s" repeatCount="indefinite"/></rect>`;
    s += `<text x="${n(xs[0]! + sw / 2)}" y="${n(y - 12)}" font-size="11" font-weight="700" fill="${C.warm}" text-anchor="middle" class="g2-mono">TCH · 577 µs<animate attributeName="x" values="${xs
      .map((v) => n(v + sw / 2))
      .join(
        ';',
      )}" keyTimes="0;0.125;0.25;0.375;0.5;0.625;0.75;0.875;1" calcMode="discrete" dur="${ctx.D.toFixed(2)}s" repeatCount="indefinite"/></text>`;
  } else {
    const sx = x + activeIndex * (sw + gap);
    s += `<rect x="${n(sx)}" y="${n(y)}" width="${n(sw)}" height="${n(h)}" rx="10" fill="${mix(C.warm, 13)}" stroke="${C.warm}" stroke-width="2.8"/>`;
    s += T(sx + sw / 2, y - 12, 'TCH · 577 µs', {
      size: 11.5,
      weight: 700,
      fill: C.warm,
      anchor: 'middle',
      mono: true,
    });
  }
  return s;
}

function s2Wide(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 1200, 680);
  s += headerW(ctx, {
    kicker: 'FIG. 2G-02 · AIR INTERFACE (Um)',
    title: 'One 200 kHz carrier carries eight timeslots',
    legend: [
      { tone: 'accent', label: 'Uplink · MS → BTS' },
      { tone: 'warm', label: 'Downlink · BTS → MS' },
    ],
  });

  s += nodeTile('ms', {
    x: 70,
    y: 120,
    w: 170,
    h: 150,
    active: true,
    iconSize: 44,
    titleSize: 22,
    subSize: 14.5,
  });
  s += nodeTile('bts', {
    x: 960,
    y: 120,
    w: 170,
    h: 150,
    active: true,
    iconSize: 44,
    titleSize: 22,
    subSize: 14.5,
  });

  // FDD links
  s += link(ctx, {
    id: 'dl',
    d: line(960, 168, 240, 168, 6, 6),
    tone: 'warm',
    packets: 3,
    begin: -0.3 * k,
    pktR: 5.4,
  });
  s += link(ctx, {
    id: 'ul',
    d: line(240, 296, 960, 296, 6, 6),
    tone: 'accent',
    packets: 3,
    begin: -0.1 * k,
    pktR: 5.4,
  });
  s += T(600, 148, 'DOWNLINK · 935–960 MHz · BTS → MS', {
    size: 12.5,
    weight: 700,
    fill: C.warm,
    anchor: 'middle',
    mono: true,
  });
  s += T(600, 324, 'UPLINK · 890–915 MHz · MS → BTS', {
    size: 12.5,
    weight: 700,
    fill: C.accent,
    anchor: 'middle',
    mono: true,
  });

  // centre block between the two links
  s += T(600, 198, 'AIR INTERFACE', {
    size: 11.5,
    weight: 700,
    fill: C.muted,
    anchor: 'middle',
    spacing: 2,
    mono: true,
  });
  s += T(600, 242, 'Um', { size: 44, weight: 700, fill: C.accent, anchor: 'middle' });
  s += pill(600, 268, 'FDMA + TDMA', { tone: 'accent', anchor: 'middle', size: 12, h: 24, px: 11 });
  s += pill(600, 352, 'FDD · 45 MHz duplex spacing', {
    tone: 'muted',
    anchor: 'middle',
    size: 11.5,
    h: 24,
    px: 11,
    mono: false,
  });

  // TDMA frame strip
  s += T(70, 404, 'TDMA FRAME · 8 TIMESLOTS', {
    size: 11.5,
    weight: 700,
    fill: C.accent,
    spacing: 1.4,
    mono: true,
  });
  s += T(1130, 404, '1 frame = 4.615 ms · 1 slot = 577 µs · 156.25 bits', {
    size: 13,
    weight: 600,
    fill: C.muted,
    anchor: 'end',
  });
  s += tdmaWide(ctx, 70, 426, 1060, 78);
  s += T(
    70,
    528,
    'The moving highlight is one user’s traffic channel (TCH); eight users share each 200 kHz carrier.',
    {
      size: 13,
      weight: 550,
      fill: C.muted,
    },
  );

  // spec cards
  const cw = 248;
  const cg = 26;
  const cy = 554;
  s += specCard(70, cy, cw, 86, 'CARRIER', '200 kHz', 'FDMA spacing', 'accent');
  s += specCard(70 + (cw + cg), cy, cw, 86, 'MODULATION', 'GMSK', '270.8 kbit/s', 'accent');
  s += specCard(70 + (cw + cg) * 2, cy, cw, 86, 'SPEECH CODEC', '13 kbit/s', 'RPE-LTP', 'warm');
  s += specCard(70 + (cw + cg) * 3, cy, cw, 86, 'FRAME CLOCK', '4.615 ms', '8 × 577 µs', 'warm');
  return s;
}

/* ------------------------------------------------------------------ */
/*  Step 3 — Inside the BSS: BTS + BSC                                 */
/* ------------------------------------------------------------------ */

function cellCircle(
  cx: number,
  cy: number,
  r: number,
  label: string,
  tone = 'accent',
  o: { fill?: number } = {},
) {
  const color = TONE_VAR[tone]!;
  let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${mix(color, o.fill ?? 5, 'transparent')}" stroke="${mix(
    color,
    42,
    'var(--border)',
  )}" stroke-width="1.5" stroke-dasharray="6 7"/>`;
  if (label) {
    s += T(cx, cy - r + 25, label, {
      size: 11.5,
      weight: 700,
      fill: color,
      anchor: 'middle',
      spacing: 1.5,
      mono: true,
    });
  }
  return s;
}

function miniPhone(
  x: number,
  y: number,
  o: {
    tone?: string;
    label?: string;
    r?: number;
    size?: number;
    active?: boolean;
    labelSize?: number;
  } = {},
) {
  const { tone = 'accent', label = 'MS', r = 21, size = 27, active = true, labelSize = 13 } = o;
  const color = TONE_VAR[tone]!;
  let s = `<circle cx="${x}" cy="${y}" r="${r + 4}" fill="${color}" opacity="0.1"/>`;
  s += `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--panel)" stroke="${color}" stroke-width="${active ? 2 : 1.4}"/>`;
  s += `<g style="color:${color}">${icon('phone', x, y, size)}</g>`;
  if (label)
    s += T(x, y + r + (labelSize < 13 ? 16 : 19), label, {
      size: labelSize,
      weight: 700,
      fill: C.text,
      anchor: 'middle',
    });
  return s;
}

function s3Wide(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 1200, 680);
  s += headerW(ctx, {
    kicker: 'FIG. 2G-03 · BASE STATION SUBSYSTEM (BSS)',
    title: 'One BSC manages many base stations',
    legend: [
      { tone: 'accent', label: 'BSS · radio access' },
      { tone: 'warm', label: 'To switching core' },
    ],
  });
  s += zone({ x: 36, y: 84, w: 560, h: 556, label: 'BSS · RADIO ACCESS', tone: 'accent' });

  // cells
  s += cellCircle(186, 228, 110, 'CELL A');
  s += cellCircle(186, 502, 110, 'CELL B');
  s += nodeTile('bts', {
    x: 134,
    y: 160,
    w: 104,
    h: 88,
    title: 'BTS-A',
    sub: 'TRX · TDMA',
    active: true,
    titleSize: 16.5,
    subSize: 11.5,
    iconSize: 27,
    badge: 36,
  });
  s += nodeTile('bts', {
    x: 134,
    y: 434,
    w: 104,
    h: 88,
    title: 'BTS-B',
    sub: 'TRX · TDMA',
    active: true,
    titleSize: 16.5,
    subSize: 11.5,
    iconSize: 27,
    badge: 36,
  });
  s += miniPhone(126, 288, { tone: 'accent' });
  s += miniPhone(244, 562, { tone: 'accent', active: false });

  // radio links inside the cells
  s += link(ctx, {
    id: 'um-a',
    d: 'M134 275 L155 251',
    tone: 'accent',
    packets: 1,
    begin: -0.1 * k,
    pktR: 4.2,
  });
  s += link(ctx, {
    id: 'um-b',
    d: 'M232 514 L245 540',
    tone: 'accent',
    packets: 1,
    begin: -0.35 * k,
    pktR: 4.2,
  });

  // Abis links
  s += link(ctx, {
    id: 'abis-a',
    d: 'M238 204 L408 322',
    tone: 'accent',
    packets: 2,
    begin: -0.15 * k,
  });
  s += link(ctx, {
    id: 'abis-b',
    d: 'M238 478 L408 386',
    tone: 'accent',
    packets: 2,
    begin: -0.4 * k,
  });
  s += pill(318, 244, 'Abis', { tone: 'accent', anchor: 'middle', size: 11.5 });
  s += pill(318, 452, 'Abis', { tone: 'accent', anchor: 'middle', size: 11.5 });

  // BSC and MSC
  s += nodeTile('bsc', { x: 408, y: 292, w: 150, h: 124, active: true });
  s += link(ctx, {
    id: 'a',
    d: line(558, 354, 664, 354, 4, 4),
    tone: 'warm',
    packets: 2,
    begin: -0.3 * k,
  });
  s += pill(611, 330, 'A', { tone: 'warm', anchor: 'middle', size: 11 });
  s += nodeTile('msc', { x: 664, y: 292, w: 156, h: 124, active: true });

  // right-hand role cards
  s += card({
    x: 856,
    y: 88,
    w: 312,
    h: 132,
    tag: 'BTS · BASE TRANSCEIVER STATION',
    tone: 'accent',
    title: 'Radio transmission & reception',
    titleSize: 14.5,
    lines: [
      'Antennas · TDMA framing · TRX units',
      'Encodes, modulates and feeds RF',
      'Frequency hopping fights fading',
    ],
    lineSize: 12.5,
    lineGap: 18,
  });
  s += card({
    x: 856,
    y: 232,
    w: 312,
    h: 132,
    tag: 'BSC · BASE STATION CONTROLLER',
    tone: 'accent',
    title: 'Manages many BTSs',
    titleSize: 16,
    lines: [
      'Channel allocation & handover',
      'Power control for each MS',
      'Talks to BTSs (Abis) and MSC (A)',
    ],
    lineSize: 12.5,
    lineGap: 18,
  });
  s += card({
    x: 856,
    y: 376,
    w: 312,
    h: 132,
    tag: 'KEY IDEA',
    tone: 'warm',
    active: true,
    title: 'One controller, many cells',
    titleSize: 16,
    lines: [
      'The BSC is the radio-resource brain',
      'of the BSS: channels, power and',
      'handover for every BTS under it.',
    ],
    lineSize: 12.5,
    lineGap: 18,
  });
  s += card({
    x: 856,
    y: 520,
    w: 312,
    h: 100,
    tag: 'INTERFACES',
    tone: 'muted',
    lines: ['Abis · BTS ↔ BSC — LAPD', 'A · BSC ↔ MSC — BSSAP / SCCP'],
    lineSize: 12.5,
    lineGap: 19,
  });
  return s;
}

/* ------------------------------------------------------------------ */
/*  Step 4 — Switching core: MSC / VLR → PSTN                          */
/* ------------------------------------------------------------------ */

function s4Wide(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 1200, 680);
  s += headerW(ctx, {
    kicker: 'FIG. 2G-04 · NETWORK SWITCHING SUBSYSTEM (NSS)',
    title: 'The MSC switches calls; the VLR remembers visitors',
    legend: [
      { tone: 'accent', label: 'From the BSS' },
      { tone: 'warm', label: 'Switching core' },
      { tone: 'violet', label: 'External' },
    ],
  });

  // top-right summary card
  s += card({
    x: 700,
    y: 92,
    w: 452,
    h: 118,
    tag: 'MSC · HEART OF THE NETWORK',
    tone: 'warm',
    lines: [
      'Call set-up and basic switching',
      'Call routing and billing records',
      'Mobility, location update, inter-BSC handover',
    ],
    lineSize: 13,
    lineGap: 20,
  });

  // BSC pair
  s += T(131, 162, 'BSC-1', {
    size: 11.5,
    weight: 700,
    fill: C.muted,
    anchor: 'middle',
    mono: true,
    spacing: 1.2,
  });
  s += nodeTile('bsc', {
    x: 56,
    y: 172,
    w: 150,
    h: 112,
    active: true,
    iconSize: 34,
    titleSize: 18,
    subSize: 12.5,
  });
  s += T(131, 362, 'BSC-2', {
    size: 11.5,
    weight: 700,
    fill: C.muted,
    anchor: 'middle',
    mono: true,
    spacing: 1.2,
  });
  s += nodeTile('bsc', {
    x: 56,
    y: 372,
    w: 150,
    h: 112,
    active: true,
    iconSize: 34,
    titleSize: 18,
    subSize: 12.5,
  });

  // links BSC -> MSC
  s += link(ctx, { id: 'a1', d: 'M208 252 L326 300', tone: 'warm', packets: 2, begin: -0.1 * k });
  s += link(ctx, { id: 'a2', d: 'M208 404 L326 354', tone: 'warm', packets: 1, begin: -0.4 * k });
  s += pill(278, 240, 'A · BSSAP / SCCP', {
    tone: 'warm',
    anchor: 'middle',
    size: 10.5,
    h: 21,
    px: 8,
  });
  s += pill(286, 414, 'A', { tone: 'warm', anchor: 'middle', size: 10.5, h: 21, px: 8 });

  // MSC / VLR
  s += nodeTile('msc', {
    x: 330,
    y: 254,
    w: 204,
    h: 146,
    active: true,
    iconSize: 46,
    titleSize: 23,
    subSize: 14.5,
  });

  // MSC <-> PSTN (two directions)
  s += link(ctx, {
    id: 'to-pstn',
    d: line(536, 314, 898, 314, 4, 4),
    tone: 'warm',
    packets: 2,
    begin: -0.05 * k,
  });
  s += link(ctx, {
    id: 'from-pstn',
    d: line(898, 340, 536, 340, 4, 4),
    tone: 'warm',
    packets: 2,
    begin: -0.35 * k,
  });
  s += T(717, 292, 'call routed to PSTN / ISDN / other PLMN', {
    size: 13,
    weight: 600,
    fill: C.muted,
    anchor: 'middle',
  });

  // PSTN
  s += nodeTile('pstn', {
    x: 900,
    y: 266,
    w: 180,
    h: 122,
    active: true,
    iconSize: 40,
    titleSize: 20,
    subSize: 13,
  });

  // bottom cards
  s += card({
    x: 48,
    y: 520,
    w: 352,
    h: 112,
    tag: 'VLR · VISITOR LOCATION REGISTER',
    tone: 'warm',
    lines: [
      'Temporary data for subscribers in',
      'this MSC area; updated when the MS',
      'moves to a new location area.',
    ],
    lineSize: 13,
    lineGap: 19,
  });
  s += card({
    x: 424,
    y: 520,
    w: 352,
    h: 112,
    tag: 'MSC · MOBILE SWITCHING CENTRE',
    tone: 'warm',
    lines: [
      'Call set-up, routing, handover between',
      'BSCs and billing records; it queries',
      'the VLR for subscribers in its area.',
    ],
    lineSize: 13,
    lineGap: 19,
  });
  s += card({
    x: 800,
    y: 520,
    w: 352,
    h: 112,
    tag: 'A INTERFACE · BSSAP / SCCP',
    tone: 'violet',
    lines: [
      'The BSC hands the call to the MSC over',
      'the A interface; the MSC then routes it',
      'to the PSTN, ISDN or another PLMN.',
    ],
    lineSize: 13,
    lineGap: 19,
  });
  return s;
}

/* ------------------------------------------------------------------ */
/*  Step 5 — Subscriber data & security (HLR, AuC, EIR)                */
/* ------------------------------------------------------------------ */

function regCard(x: number, y: number, w: number, h: number, o: RegOptions) {
  const { name, title, lines = [], tone = 'warm', active = false } = o;
  const color = TONE_VAR[tone]!;
  const compact = h < 100;
  const bs = compact ? 42 : 50;
  const bx = x + (compact ? 13 : 16);
  const by = y + (h - bs) / 2;
  const tx = x + (compact ? 68 : 84);
  let s = `<g class="g2-fade">`;
  if (active) {
    s += `<rect x="${n(x - 3)}" y="${n(y - 3)}" width="${n(w + 6)}" height="${n(h + 6)}" rx="17" fill="none" stroke="${color}" stroke-opacity="0.16" stroke-width="4"/>`;
  }
  s += `<rect x="${n(x)}" y="${n(y + 4)}" width="${n(w)}" height="${n(h)}" rx="14" fill="var(--text)" opacity="0.05"/>`;
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="14" fill="${active ? mix(color, 7) : 'var(--panel)'}" stroke="${
    active ? color : 'var(--border)'
  }" stroke-width="${active ? 2 : 1.3}"/>`;
  s += `<rect x="${n(bx)}" y="${n(by)}" width="${bs}" height="${bs}" rx="13" fill="${mix(color, active ? 16 : 10)}" stroke="${mix(
    color,
    active ? 46 : 26,
    'var(--border)',
  )}" stroke-width="1.2"/>`;
  s += `<g style="color:${color}">${icon(name, bx + bs / 2, y + h / 2, compact ? 27 : 33)}</g>`;
  s += T(tx, y + (compact ? 31 : 37), title, {
    size: compact ? 16 : 15.5,
    weight: 700,
    fill: C.text,
  });
  lines.forEach((line, i) => {
    s += T(tx, y + (compact ? 51 : 60) + i * (compact ? 17 : 19), line, {
      size: compact ? 12 : 12.5,
      weight: 550,
      fill: C.muted,
    });
  });
  s += `</g>`;
  return s;
}

function authBox(
  x: number,
  y: number,
  w: number,
  h: number,
  num: number,
  title: string,
  sub: string,
  tone: string,
) {
  const color = TONE_VAR[tone]!;
  let s = `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="12" fill="${mix(color, 7)}" stroke="${mix(color, 34, 'var(--border)')}" stroke-width="1.3"/>`;
  s += `<circle cx="${n(x + 26)}" cy="${n(y + h / 2)}" r="13" fill="${color}"/>`;
  s += T(x + 26, y + h / 2 + 4.5, String(num), {
    size: 13,
    weight: 700,
    fill: C.bg,
    anchor: 'middle',
    mono: true,
  });
  s += T(x + 48, y + 27, title, { size: 14.5, weight: 700, fill: C.text });
  s += T(x + 48, y + 47, sub, { size: 12, weight: 550, fill: C.muted });
  return s;
}

function s5Wide(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 1200, 680);
  s += headerW(ctx, {
    kicker: 'FIG. 2G-05 · SUBSCRIBER DATA & SECURITY',
    title: 'Who you are, where you are, allowed?',
    legend: [
      { tone: 'warm', label: 'Core register' },
      { tone: 'violet', label: 'Security' },
      { tone: 'good', label: 'Verified' },
    ],
  });

  // register cards
  s += regCard(744, 92, 408, 104, {
    name: 'database',
    title: 'HLR · Home Location Register',
    tone: 'warm',
    active: true,
    lines: ['Permanent profile + current location', 'IMSI, MSISDN, roaming rules, services'],
  });
  s += regCard(744, 226, 408, 104, {
    name: 'server',
    title: 'AuC · Authentication Centre',
    tone: 'violet',
    active: true,
    lines: ['Holds secret key Ki and auth algorithms', 'Protects the air interface; tied to HLR'],
  });
  s += regCard(744, 360, 408, 104, {
    name: 'database',
    title: 'EIR · Equipment Identity Register',
    tone: 'violet',
    lines: ['Tracks handsets by IMEI: white, grey,', 'black lists; one EIR per PLMN.'],
  });

  // links MSC -> registers
  s += link(ctx, { id: 'hlr', d: 'M514 208 L740 146', tone: 'warm', packets: 2, begin: -0.15 * k });
  s += link(ctx, {
    id: 'auc',
    d: 'M514 236 L740 276',
    tone: 'violet',
    packets: 2,
    begin: -0.3 * k,
  });
  s += link(ctx, { id: 'eir', d: 'M514 264 L740 410', tone: 'violet', active: false, arrow: true });
  s += T(628, 338, 'IMEI check', { size: 11.5, weight: 600, fill: C.muted });

  // MS <-> MSC challenge / response
  s += link(ctx, {
    id: 'rand',
    d: line(330, 218, 208, 218, 4, 4),
    tone: 'violet',
    packets: 2,
    begin: -0.05 * k,
  });
  s += link(ctx, {
    id: 'sres',
    d: line(208, 250, 330, 250, 4, 4),
    tone: 'good',
    packets: 2,
    begin: -0.35 * k,
  });
  s += pill(269, 196, 'RAND', { tone: 'violet', anchor: 'middle', size: 10.5, h: 20, px: 8 });
  s += pill(269, 274, 'SRES', { tone: 'good', anchor: 'middle', size: 10.5, h: 20, px: 8 });
  s += T(269, 178, 'via BTS / BSC', { size: 11.5, weight: 600, fill: C.muted, anchor: 'middle' });

  // MS + SIM badge, MSC
  s += nodeTile('ms', { x: 48, y: 170, w: 160, h: 128, active: true, iconSize: 40 });
  s += `<rect x="48" y="314" width="160" height="30" rx="9" fill="${mix(C.violet, 11)}" stroke="${mix(C.violet, 40, 'var(--border)')}" stroke-width="1.2"/>`;
  s += T(128, 334, 'SIM · IMSI + Ki', {
    size: 12,
    weight: 700,
    fill: C.violet,
    anchor: 'middle',
    mono: true,
  });
  s += nodeTile('msc', { x: 330, y: 170, w: 180, h: 128, active: true, iconSize: 40 });
  s += T(420, 322, 'queries registers & checks SRES', {
    size: 12,
    weight: 600,
    fill: C.muted,
    anchor: 'middle',
  });

  // authentication strip
  s += `<rect x="48" y="520" width="1104" height="116" rx="16" fill="var(--panel)" stroke="var(--border)" stroke-width="1.3"/>`;
  s += T(70, 544, 'AUTHENTICATION · CHALLENGE–RESPONSE', {
    size: 10.5,
    weight: 700,
    fill: C.violet,
    spacing: 1.3,
    mono: true,
  });
  s += T(1130, 544, 'Ki is held only in the SIM and the AuC.', {
    size: 12.5,
    weight: 600,
    fill: C.violet,
    anchor: 'end',
  });
  s += authBox(
    70,
    558,
    330,
    64,
    1,
    'Network → MS: RAND',
    'A random challenge reaches the phone.',
    'violet',
  );
  s += authBox(
    425,
    558,
    330,
    64,
    2,
    'SIM: SRES = A3(Ki, RAND)',
    'The SIM computes the signed response.',
    'violet',
  );
  s += authBox(
    780,
    558,
    330,
    64,
    3,
    'Network compares SRES',
    'Match → A8 derives the cipher key.',
    'good',
  );
  [400, 755].forEach((x) => {
    s += `<path d="M${x + 2} 590 H${x + 20}" stroke="var(--muted)" stroke-width="2" opacity="0.6"/><path d="M${x + 23} 590 l-8 -4.5 v9 Z" fill="var(--muted)" opacity="0.7"/>`;
  });
  return s;
}

/* ------------------------------------------------------------------ */
/*  Step 6 — Mobility: location update, paging, handover               */
/* ------------------------------------------------------------------ */

function miniNote(
  x: number,
  y: number,
  w: number,
  h: number,
  tag: string,
  lines: string[],
  tone = 'muted',
  active = false,
) {
  const color = TONE_VAR[tone]! ?? tone;
  let s = `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="12" fill="${active ? mix(color, 6) : 'var(--panel)'}" stroke="${
    active ? color : 'var(--border)'
  }" stroke-width="${active ? 1.8 : 1.2}"/>`;
  if (tone !== 'muted')
    s += `<rect x="${n(x + 9)}" y="${n(y + 11)}" width="4" height="${n(h - 22)}" rx="2" fill="${color}"/>`;
  s += T(x + 22, y + 19, tag, {
    size: 10,
    weight: 700,
    fill: tone === 'muted' ? C.muted : color,
    spacing: 1.1,
    mono: true,
  });
  lines.forEach((line, i) => {
    s += T(x + 22, y + 38 + i * 16, line, {
      size: 12,
      weight: 550,
      fill: i === 0 ? C.text : C.muted,
    });
  });
  return s;
}

function s6Wide(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 1200, 680);
  s += headerW(ctx, {
    kicker: 'FIG. 2G-06 · MOBILITY MANAGEMENT',
    title: 'Stay reachable while moving: update, page, hand over',
    legend: [
      { tone: 'accent', label: 'Released link' },
      { tone: 'warm', label: 'New serving link' },
    ],
  });

  // top control chain: BSC -> MSC/VLR -> HLR
  s += nodeTile('bsc', {
    x: 214,
    y: 82,
    w: 146,
    h: 96,
    active: true,
    titleSize: 18,
    subSize: 12.5,
    iconSize: 32,
  });
  s += nodeTile('msc', {
    x: 440,
    y: 82,
    w: 176,
    h: 96,
    active: true,
    titleSize: 18.5,
    subSize: 12.5,
    iconSize: 32,
  });
  s += nodeTile('hlr', {
    x: 724,
    y: 82,
    w: 150,
    h: 96,
    active: true,
    titleSize: 18,
    subSize: 12.5,
    iconSize: 32,
  });
  s += link(ctx, {
    id: 'a',
    d: line(362, 130, 438, 130, 2, 2),
    tone: 'warm',
    packets: 2,
    begin: -0.1 * k,
  });
  s += link(ctx, {
    id: 'upd',
    d: line(618, 130, 722, 130, 2, 2),
    tone: 'warm',
    packets: 2,
    begin: -0.35 * k,
  });
  s += pill(400, 110, 'A', { tone: 'warm', anchor: 'middle', size: 10.5, h: 20, px: 7 });
  s += pill(670, 110, 'location update', {
    tone: 'warm',
    anchor: 'middle',
    size: 10.5,
    h: 20,
    px: 7,
    mono: false,
  });

  s += card({
    x: 890,
    y: 82,
    w: 278,
    h: 100,
    tag: 'LOCATION UPDATE',
    tone: 'warm',
    lines: [
      'New location area → VLR updates;',
      'HLR is informed. Roaming queries',
      'the home HLR over SS7 (MAP).',
    ],
    lineSize: 12,
    lineGap: 17,
  });

  // cells
  s += `<rect x="48" y="204" width="328" height="352" rx="26" fill="${mix(C.accent, 4, 'transparent')}" stroke="${mix(
    C.accent,
    42,
    'var(--border)',
  )}" stroke-width="1.5" stroke-dasharray="6 7"/>`;
  s += `<rect x="392" y="204" width="328" height="352" rx="26" fill="${mix(C.warm, 5, 'transparent')}" stroke="${mix(
    C.warm,
    48,
    'var(--border)',
  )}" stroke-width="1.5" stroke-dasharray="6 7"/>`;
  s += T(68, 232, 'CELL A · OLD CELL', {
    size: 11.5,
    weight: 700,
    fill: C.accent,
    spacing: 1.4,
    mono: true,
  });
  s += T(412, 232, 'CELL B · TARGET CELL', {
    size: 11.5,
    weight: 700,
    fill: C.warm,
    spacing: 1.4,
    mono: true,
  });

  s += nodeTile('bts', {
    x: 152,
    y: 282,
    w: 128,
    h: 112,
    title: 'BTS-A',
    sub: 'Serving cell',
    active: false,
    dim: true,
    titleSize: 17,
    subSize: 12.5,
    iconSize: 34,
  });
  s += nodeTile('bts', {
    x: 536,
    y: 282,
    w: 128,
    h: 112,
    title: 'BTS-B',
    sub: 'Stronger RXLEV',
    tone: 'warm',
    active: true,
    titleSize: 17,
    subSize: 12.5,
    iconSize: 34,
  });

  // old (released) link and new (serving) link
  s += link(ctx, {
    id: 'old',
    d: 'M268 388 L358 424',
    tone: 'accent',
    dashed: true,
    opacity: 0.55,
    width: 2.2,
    arrow: true,
  });
  s += link(ctx, {
    id: 'new',
    d: 'M540 388 L412 424',
    tone: 'warm',
    packets: 2,
    begin: -0.1 * k,
    pktR: 5.2,
  });
  s += pill(268, 438, 'old channel released', {
    tone: 'accent',
    anchor: 'middle',
    size: 10.5,
    h: 21,
    px: 8,
    mono: false,
  });
  s += pill(548, 438, 'new channel assigned', {
    tone: 'warm',
    anchor: 'middle',
    size: 10.5,
    h: 21,
    px: 8,
    mono: false,
  });

  s += miniPhone(384, 430, { tone: 'warm', r: 25, size: 30, label: 'MS' });
  s += pill(408, 352, 'RXLEV / RXQUAL report · 480 ms · SACCH', {
    tone: 'accent',
    anchor: 'middle',
    size: 10.5,
    h: 22,
    px: 9,
    mono: false,
  });

  // travel arrow
  s += link(ctx, {
    id: 'travel',
    d: 'M180 506 Q384 560 588 506',
    tone: 'accent',
    dashed: true,
    packets: 1,
    loop: ctx.slow,
    pktR: 4.4,
    width: 2,
  });
  s += T(384, 582, 'MS moving from cell A to cell B', {
    size: 12.5,
    weight: 600,
    fill: C.muted,
    anchor: 'middle',
  });

  // right column cards
  s += card({
    x: 760,
    y: 204,
    w: 408,
    h: 94,
    tag: '1 · LOCATION UPDATE',
    tone: 'warm',
    lines: [
      'MS enters a new location area → VLR updates;',
      'the HLR is informed of the new location.',
    ],
    lineSize: 12.5,
    lineGap: 18,
  });
  s += card({
    x: 760,
    y: 310,
    w: 408,
    h: 94,
    tag: '2 · PAGING',
    tone: 'warm',
    lines: ['Incoming call: the network pages the MS', 'across its location area to reach it.'],
    lineSize: 12.5,
    lineGap: 18,
  });
  s += card({
    x: 760,
    y: 416,
    w: 408,
    h: 116,
    tag: '3 · HANDOVER',
    tone: 'accent',
    active: true,
    lines: [
      'MS reports neighbour signal levels; the BSC',
      'or MSC moves the call to a better cell',
      '(hard handover in GSM: break before make).',
    ],
    lineSize: 12.5,
    lineGap: 18,
  });
  s += card({
    x: 760,
    y: 546,
    w: 408,
    h: 88,
    tag: 'HANDOVER TRIGGER',
    tone: 'warm',
    lines: [
      'Handover if RXLEV_n − RXLEV_s > HO margin (PBGT);',
      'averaging and hysteresis avoid ping-pong.',
    ],
    lineSize: 12,
    lineGap: 17,
  });
  return s;
}

/* ------------------------------------------------------------------ */
/*  Step 7 — 2.5G packet data: GPRS + EDGE                             */
/* ------------------------------------------------------------------ */

function barTile(x: number, y: number, w: number, h: number, o: BarOptions) {
  const {
    name,
    title,
    sub = '',
    tone = 'accent',
    active = true,
    dim = false,
    tag = '',
    iconSize = 21,
    badge = 32,
    titleSize = 15.5,
    subSize = 12,
  } = o;
  const color = TONE_VAR[tone]!;
  const cy = y + h / 2;
  const bx = x + 10;
  const by = cy - badge / 2;
  const tx = x + 10 + badge + 10;
  const titleW = title.length * titleSize * 0.68;
  let s = `<g class="g2-node g2-fade${dim ? ' is-dim' : ''}">`;
  if (active) {
    s += `<rect x="${n(x - 3)}" y="${n(y - 3)}" width="${n(w + 6)}" height="${n(h + 6)}" rx="15" fill="none" stroke="${color}" stroke-opacity="0.16" stroke-width="4"/>`;
  }
  s += `<rect x="${n(x)}" y="${n(y + 3)}" width="${n(w)}" height="${n(h)}" rx="12" fill="var(--text)" opacity="0.05"/>`;
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="12" fill="${active ? mix(color, 9) : 'var(--panel)'}" stroke="${
    active ? color : 'var(--border)'
  }" stroke-width="${active ? 1.9 : 1.3}"/>`;
  s += `<rect x="${n(bx)}" y="${n(by)}" width="${badge}" height="${badge}" rx="${n(badge * 0.3)}" fill="${mix(
    color,
    active ? 16 : 10,
  )}" stroke="${mix(color, active ? 46 : 26, 'var(--border)')}" stroke-width="1.1"/>`;
  s += `<g style="color:${color}">${icon(name, bx + badge / 2, cy, iconSize)}</g>`;
  s += T(tx, cy + titleSize * 0.34, title, { size: titleSize, weight: 700, fill: C.text });
  if (sub)
    s += T(tx + titleW + 12, cy + subSize * 0.34, sub, {
      size: subSize,
      weight: 550,
      fill: C.muted,
    });
  if (tag)
    s += pill(x + w - 10, cy, tag, { tone, anchor: 'end', size: 10, h: 20, px: 7, mono: false });
  s += `</g>`;
  return s;
}

function rateStrip(ctx: Context, x: number, y: number, w: number, h: number, compact = false) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="var(--panel)" stroke="var(--border)" stroke-width="1.3"/>`;
  if (compact) {
    s += T(x + 14, y + 19, 'PEAK RATES · kbps, log scale', {
      size: 9.5,
      weight: 700,
      fill: C.teal,
      spacing: 1.1,
      mono: true,
    });
    s += T(x + w - 14, y + 19, 'voice: BSC → MSC → PSTN', {
      size: 10.5,
      weight: 650,
      fill: C.warm,
      anchor: 'end',
    });
    const rows: [string, number, string, number][] = [
      ['GSM CSD', 14, 'accent', 0.229],
      ['GPRS', 171, 'teal', 0.447],
      ['EDGE', 474, 'teal', 0.535],
    ];
    const trackX = x + 96;
    const trackW = w - 96 - 78;
    rows.forEach(([label, val, tone, frac], i) => {
      const cy = y + 40 + i * 21;
      const color = TONE_VAR[tone]!;
      const bw = Math.max(8, trackW * frac);
      s += T(x + 14, cy + 4, label, { size: 11.5, weight: 700, fill: i === 0 ? C.muted : C.text });
      s += `<rect x="${trackX}" y="${cy - 5.5}" width="${trackW}" height="11" rx="5.5" fill="${mix(color, 12)}"/>`;
      s += `<rect x="${trackX}" y="${cy - 5.5}" width="${n(bw)}" height="11" rx="5.5" fill="${i === 0 ? mix(color, 55, 'var(--muted)') : color}"/>`;
      s += T(trackX + bw + 7, cy + 4, `${val} kbps`, {
        size: 11.5,
        weight: 700,
        fill: i === 0 ? C.muted : color,
      });
    });
    s += T(x + 14, y + h - 26, 'GPRS: always-on IP, charged by volume;', {
      size: 11.5,
      weight: 550,
      fill: C.muted,
    });
    s += T(x + 14, y + h - 10, 'timeslots shared. EDGE: 8-PSK, ~3× GPRS.', {
      size: 11.5,
      weight: 550,
      fill: C.muted,
    });
    return s;
  }
  s += T(x + 22, y + 26, 'PEAK DATA RATES · kbps (LOG SCALE)', {
    size: 10.5,
    weight: 700,
    fill: C.teal,
    spacing: 1.3,
    mono: true,
  });
  const rows: [string, string, number, string][] = [
    ['GSM CSD', 'accent', 0.229, '14 kbps'],
    ['GPRS', 'teal', 0.447, '171 kbps'],
    ['EDGE', 'teal', 0.535, '474 kbps · 8-PSK, ~3× GPRS'],
  ];
  const bx = x + 156;
  const bwMax = 356;
  rows.forEach(([label, tone, frac, valText], i) => {
    const cy = y + 46 + i * 19;
    const color = TONE_VAR[tone]!;
    const bw = Math.max(10, bwMax * frac);
    s += T(x + 22, cy + 4, label, {
      size: 12,
      weight: 700,
      fill: i === 0 ? C.muted : C.text,
      mono: true,
    });
    s += `<rect x="${bx}" y="${cy - 5}" width="${bwMax}" height="10" rx="5" fill="${mix(color, 10)}"/>`;
    s += `<rect x="${bx}" y="${cy - 5}" width="${n(bw)}" height="10" rx="5" fill="${i === 0 ? mix(color, 55, 'var(--muted)') : color}"/>`;
    s += T(bx + bw + 8, cy + 4, valText, {
      size: 12,
      weight: 700,
      fill: i === 0 ? C.muted : color,
    });
  });
  const nx = x + 742;
  s += T(nx, y + 48, 'GPRS adds packet switching to GSM:', {
    size: 12.5,
    weight: 650,
    fill: C.text,
  });
  s += T(nx, y + 66, 'always-on IP, charged by volume; PCU at the', {
    size: 12,
    weight: 550,
    fill: C.muted,
  });
  s += T(nx, y + 83, 'BSC shares timeslots; 4 coding schemes, 8 slots.', {
    size: 12,
    weight: 550,
    fill: C.muted,
  });
  return s;
}

function s7Wide(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 1200, 680);
  s += headerW(ctx, {
    kicker: 'FIG. 2G-07 · 2.5G PACKET DATA (GPRS + EDGE)',
    title: 'Packet switching rides alongside GSM voice',
    legend: [
      { tone: 'accent', label: 'GSM radio' },
      { tone: 'teal', label: 'Packet data' },
      { tone: 'warm', label: 'Circuit voice' },
    ],
  });

  // packet chain links
  s += link(ctx, {
    id: 'um',
    d: line(154, 230, 188, 230, 2, 2),
    tone: 'accent',
    packets: 2,
    begin: -0.0 * k,
  });
  s += link(ctx, {
    id: 'abis',
    d: line(314, 230, 348, 230, 2, 2),
    tone: 'accent',
    packets: 2,
    begin: -0.14 * k,
  });
  s += link(ctx, {
    id: 'gb',
    d: line(484, 230, 570, 230, 2, 2),
    tone: 'teal',
    packets: 2,
    begin: -0.28 * k,
  });
  s += link(ctx, {
    id: 'gn',
    d: line(724, 230, 778, 230, 2, 2),
    tone: 'teal',
    packets: 2,
    begin: -0.42 * k,
  });
  s += link(ctx, {
    id: 'ip',
    d: line(934, 230, 988, 230, 2, 2),
    tone: 'teal',
    packets: 2,
    begin: -0.56 * k,
  });
  s += pill(171, 206, 'Um', { tone: 'accent', anchor: 'middle', size: 10, h: 20, px: 6 });
  s += pill(331, 206, 'Abis', { tone: 'accent', anchor: 'middle', size: 10, h: 20, px: 6 });
  s += pill(527, 206, 'Gb', { tone: 'teal', anchor: 'middle', size: 10.5, h: 20, px: 8 });
  s += pill(751, 206, 'Gn', { tone: 'teal', anchor: 'middle', size: 10.5, h: 20, px: 8 });

  // packet chain nodes
  s += nodeTile('ms', {
    x: 36,
    y: 168,
    w: 118,
    h: 124,
    active: true,
    subSize: 12.5,
    titleSize: 18,
  });
  s += nodeTile('bts', {
    x: 190,
    y: 168,
    w: 124,
    h: 124,
    active: true,
    subSize: 12,
    titleSize: 18,
  });
  s += nodeTile('bsc', {
    x: 350,
    y: 168,
    w: 134,
    h: 124,
    active: true,
    subSize: 12,
    titleSize: 18,
  });
  s += nodeTile('sgsn', {
    x: 572,
    y: 168,
    w: 152,
    h: 124,
    active: true,
    subSize: 12.5,
    titleSize: 18.5,
  });
  s += nodeTile('ggsn', {
    x: 780,
    y: 168,
    w: 154,
    h: 124,
    active: true,
    subSize: 12.5,
    titleSize: 18.5,
  });
  s += nodeTile('internet', {
    x: 990,
    y: 168,
    w: 160,
    h: 124,
    active: true,
    subSize: 12.5,
    titleSize: 18.5,
  });

  // PCU badge under BSC
  s += `<rect x="350" y="304" width="134" height="46" rx="12" fill="${mix(C.teal, 9)}" stroke="${mix(C.teal, 42, 'var(--border)')}" stroke-width="1.3"/>`;
  s += T(417, 323, 'PCU · at the BSC', {
    size: 11.5,
    weight: 700,
    fill: C.teal,
    anchor: 'middle',
    mono: true,
  });
  s += T(417, 340, 'timeslots shared', {
    size: 11.5,
    weight: 550,
    fill: C.muted,
    anchor: 'middle',
  });
  s += pill(833, 322, 'Always-on IP · charged by volume', {
    tone: 'teal',
    anchor: 'middle',
    size: 11.5,
    h: 24,
    px: 11,
    mono: false,
  });

  // circuit voice ghost path
  s += T(572, 414, 'CIRCUIT VOICE STILL USES MSC → PSTN', {
    size: 10.5,
    weight: 700,
    fill: C.muted,
    spacing: 1.2,
    mono: true,
  });
  s += link(ctx, { id: 'voice-a', d: 'M466 296 L594 426', tone: 'warm', active: false });
  s += link(ctx, { id: 'voice-b', d: line(726, 480, 778, 480, 2, 2), tone: 'warm', active: false });
  s += T(548, 374, 'circuit voice', { size: 11.5, weight: 600, fill: C.muted });
  s += nodeTile('msc', {
    x: 572,
    y: 428,
    w: 152,
    h: 104,
    dim: true,
    subSize: 12.5,
    titleSize: 17.5,
  });
  s += nodeTile('pstn', {
    x: 780,
    y: 428,
    w: 154,
    h: 104,
    dim: true,
    subSize: 12.5,
    titleSize: 17.5,
  });

  // rate strip
  s += rateStrip(ctx, 36, 546, 1128, 94, false);
  return s;
}

/* ------------------------------------------------------------------ */
/*  Step 8 — Putting it together: circuit voice + packet data          */
/* ------------------------------------------------------------------ */

function s8Wide(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 1200, 680);
  s += headerW(ctx, {
    kicker: 'FIG. 2G-08 · ONE NETWORK, TWO PATHS',
    title: 'One radio chain, two core paths',
    legend: [
      { tone: 'warm', label: 'Circuit-switched voice' },
      { tone: 'teal', label: 'Packet-switched data' },
    ],
  });

  // branch labels
  s += T(580, 78, 'CIRCUIT-SWITCHED VOICE', {
    size: 11.5,
    weight: 700,
    fill: C.warm,
    spacing: 1.3,
    mono: true,
  });
  s += T(580, 418, 'PACKET-SWITCHED DATA · GPRS', {
    size: 11.5,
    weight: 700,
    fill: C.teal,
    spacing: 1.3,
    mono: true,
  });

  // shared radio links
  s += link(ctx, {
    id: 'um',
    d: line(156, 338, 188, 338, 2, 2),
    tone: 'accent',
    packets: 2,
    begin: -0.0 * k,
  });
  s += link(ctx, {
    id: 'abis',
    d: line(316, 338, 348, 338, 2, 2),
    tone: 'accent',
    packets: 2,
    begin: -0.15 * k,
  });
  s += pill(172, 262, 'Um', { tone: 'accent', anchor: 'middle', size: 10.5, h: 21, px: 7 });
  s += pill(332, 262, 'Abis', { tone: 'accent', anchor: 'middle', size: 10.5, h: 21, px: 7 });

  // split links from BSC
  s += link(ctx, {
    id: 'a',
    d: 'M488 312 C540 312 528 160 578 156',
    tone: 'warm',
    packets: 2,
    begin: -0.15 * k,
  });
  s += pill(500, 236, 'A', { tone: 'warm', anchor: 'middle', size: 10.5, h: 21, px: 7 });
  s += link(ctx, {
    id: 'gb',
    d: 'M488 364 C540 364 530 482 578 484',
    tone: 'teal',
    packets: 2,
    begin: -0.25 * k,
  });
  s += pill(500, 424, 'Gb', { tone: 'teal', anchor: 'middle', size: 10.5, h: 21, px: 7 });

  // upper branch links
  s += link(ctx, {
    id: 'voice',
    d: line(742, 151, 818, 151, 2, 2),
    tone: 'warm',
    packets: 2,
    begin: -0.35 * k,
  });
  s += T(780, 132, 'voice', { size: 11.5, weight: 700, fill: C.warm, anchor: 'middle' });
  s += `<path d="M660 212 V230" fill="none" stroke="${C.warm}" stroke-width="2" stroke-dasharray="5 6" opacity="0.6"/>`;
  s += `<path d="M660 231 l-4.5 -8 h9 Z" fill="${C.warm}" opacity="0.7"/>`;

  // lower branch links
  s += link(ctx, {
    id: 'gn',
    d: line(734, 489, 768, 489, 2, 2),
    tone: 'teal',
    packets: 1,
    begin: -0.45 * k,
    pktR: 4.4,
  });
  s += T(751, 470, 'Gn', { size: 10.5, weight: 700, fill: C.teal, anchor: 'middle', mono: true });
  s += link(ctx, {
    id: 'ip',
    d: line(926, 489, 960, 489, 2, 2),
    tone: 'teal',
    packets: 1,
    begin: -0.6 * k,
    pktR: 4.4,
  });

  // shared radio nodes
  s += nodeTile('ms', {
    x: 36,
    y: 276,
    w: 118,
    h: 124,
    active: true,
    subSize: 12.5,
    titleSize: 18,
  });
  s += nodeTile('bts', {
    x: 190,
    y: 276,
    w: 124,
    h: 124,
    active: true,
    subSize: 12,
    titleSize: 18,
  });
  s += nodeTile('bsc', {
    x: 350,
    y: 276,
    w: 136,
    h: 124,
    active: true,
    subSize: 12,
    titleSize: 18,
  });
  s += `<rect x="350" y="410" width="136" height="42" rx="11" fill="${mix(C.teal, 9)}" stroke="${mix(C.teal, 42, 'var(--border)')}" stroke-width="1.3"/>`;
  s += T(418, 428, 'PCU', { size: 12.5, weight: 700, fill: C.teal, anchor: 'middle', mono: true });
  s += T(418, 444, 'packet control unit', {
    size: 10.5,
    weight: 550,
    fill: C.muted,
    anchor: 'middle',
  });

  // upper branch nodes
  s += nodeTile('msc', { x: 580, y: 92, w: 160, h: 118, active: true, titleSize: 19, subSize: 13 });
  s += nodeTile('pstn', {
    x: 820,
    y: 92,
    w: 156,
    h: 118,
    active: true,
    titleSize: 19,
    subSize: 12.5,
  });
  s += tile({
    x: 580,
    y: 232,
    w: 160,
    h: 82,
    name: 'database',
    title: 'HLR · AuC · EIR',
    sub: 'registers & security',
    tone: 'warm',
    active: false,
    iconSize: 24,
    titleSize: 15.5,
    subSize: 12,
  });

  // lower branch nodes
  s += nodeTile('sgsn', {
    x: 580,
    y: 430,
    w: 152,
    h: 118,
    active: true,
    titleSize: 19,
    subSize: 12.5,
  });
  s += nodeTile('ggsn', {
    x: 770,
    y: 430,
    w: 154,
    h: 118,
    active: true,
    titleSize: 19,
    subSize: 12.5,
  });
  s += nodeTile('internet', {
    x: 962,
    y: 430,
    w: 166,
    h: 118,
    active: true,
    titleSize: 19,
    subSize: 12.5,
  });

  // note under radio chain
  s += card({
    x: 36,
    y: 444,
    w: 300,
    h: 102,
    tag: 'SHARED RADIO CHAIN',
    tone: 'accent',
    lines: [
      'Voice and data both ride the same',
      'MS → BTS → BSC path; the split',
      'happens at the BSC.',
    ],
    lineSize: 12.5,
    lineGap: 18,
  });

  // bottom summary strip
  s += `<rect x="36" y="574" width="1128" height="66" rx="16" fill="var(--panel)" stroke="var(--border)" stroke-width="1.3"/>`;
  const cols: [string, string, string][] = [
    ['CIRCUIT VOICE', 'MS → BTS → BSC → MSC/VLR → PSTN', 'warm'],
    ['PACKET DATA', 'MS → BTS → BSC + PCU → SGSN → GGSN → Internet', 'teal'],
    ['PEAK DATA RATES', 'CSD 14 · GPRS 171 · EDGE 474 kbps', 'accent'],
  ];
  cols.forEach(([tag, line, tone], i) => {
    const x = 58 + i * 374;
    s += T(x, 598, tag, {
      size: 10.5,
      weight: 700,
      fill: TONE_VAR[tone]!,
      spacing: 1.2,
      mono: true,
    });
    s += T(x, 621, line, { size: 12, weight: 600, fill: C.text });
    if (i < 2) s += `<path d="M${x + 350} 588 V626" stroke="var(--border)" stroke-width="1.3"/>`;
  });
  return s;
}

/* ================================================================== */
/*  Compact landscape scenes (viewBox 640 × 440)                       */
/*  Used for every container narrower than 1120px: laptops, tablets    */
/*  and phones in the shell's landscape stage.                         */
/* ================================================================== */

function statTile(
  x: number,
  y: number,
  w: number,
  h: number,
  tag: string,
  value: string,
  sub: string,
  tone = 'accent',
) {
  const color = TONE_VAR[tone]!;
  let s = `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="11" fill="var(--panel)" stroke="var(--border)" stroke-width="1.2"/>`;
  s += `<rect x="${n(x + 8)}" y="${n(y + 10)}" width="3.5" height="${n(h - 20)}" rx="1.7" fill="${color}"/>`;
  s += T(x + 20, y + 18, tag, { size: 9.5, weight: 700, fill: color, spacing: 1.1, mono: true });
  s += T(x + 20, y + 41, value, { size: 18, weight: 700, fill: C.text });
  s += T(x + 20, y + h - 10, sub, { size: 11.5, weight: 550, fill: C.muted });
  return s;
}

function compactAuthBox(
  x: number,
  y: number,
  w: number,
  h: number,
  num: number,
  title: string,
  sub: string,
  tone: string,
) {
  const color = TONE_VAR[tone]!;
  let s = `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="10" fill="${mix(color, 7)}" stroke="${mix(color, 34, 'var(--border)')}" stroke-width="1.2"/>`;
  s += `<circle cx="${n(x + 20)}" cy="${n(y + h / 2)}" r="10.5" fill="${color}"/>`;
  s += T(x + 20, y + h / 2 + 4, String(num), {
    size: 11.5,
    weight: 700,
    fill: C.bg,
    anchor: 'middle',
    mono: true,
  });
  s += T(x + 38, y + 25, title, { size: 12.5, weight: 700, fill: C.text });
  s += T(x + 38, y + 43, sub, { size: 11.5, weight: 550, fill: C.muted });
  return s;
}

function miniReg(x: number, y: number, w: number, h: number, o: RegOptions) {
  const { name, title, lines = [], tone = 'warm', active = false } = o;
  const color = TONE_VAR[tone]!;
  const bs = 32;
  let s = `<g class="g2-fade">`;
  if (active) {
    s += `<rect x="${n(x - 3)}" y="${n(y - 3)}" width="${n(w + 6)}" height="${n(h + 6)}" rx="15" fill="none" stroke="${color}" stroke-opacity="0.16" stroke-width="4"/>`;
  }
  s += `<rect x="${n(x)}" y="${n(y + 3)}" width="${n(w)}" height="${n(h)}" rx="12" fill="${active ? mix(color, 7) : 'var(--panel)'}" stroke="${
    active ? color : 'var(--border)'
  }" stroke-width="${active ? 1.8 : 1.2}"/>`;
  s += `<rect x="${n(x + 10)}" y="${n(y + 9)}" width="${bs}" height="${bs}" rx="9" fill="${mix(color, active ? 16 : 10)}" stroke="${mix(
    color,
    active ? 46 : 26,
    'var(--border)',
  )}" stroke-width="1.1"/>`;
  s += `<g style="color:${color}">${icon(name, x + 10 + bs / 2, y + 9 + bs / 2, 21)}</g>`;
  s += T(x + 46, y + 30, title, { size: 12, weight: 700, fill: C.text });
  lines.forEach((line, i) => {
    s += T(x + 12, y + 60 + i * 16, line, { size: 11.5, weight: 550, fill: C.muted });
  });
  s += `</g>`;
  return s;
}

function rateStripC(x: number, y: number, w: number, h: number) {
  let s = `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="13" fill="var(--panel)" stroke="var(--border)" stroke-width="1.2"/>`;
  s += T(x + 14, y + 20, 'PEAK DATA RATES · kbps (LOG SCALE)', {
    size: 9.5,
    weight: 700,
    fill: C.teal,
    spacing: 1.1,
    mono: true,
  });
  s += T(x + w - 14, y + 20, 'always-on IP · charged by volume', {
    size: 11,
    weight: 600,
    fill: C.muted,
    anchor: 'end',
  });
  const cols: [string, string, string, string, number][] = [
    ['GSM CSD', '14 kbps', 'circuit data', 'accent', 0.229],
    ['GPRS', '171 kbps', '4 schemes, 8 slots', 'teal', 0.447],
    ['EDGE', '474 kbps', '8-PSK · ~3× GPRS', 'teal', 0.535],
  ];
  cols.forEach(([label, value, sub, tone, frac], i) => {
    const cx = x + 14 + i * ((w - 28) / 3);
    const cw = (w - 28) / 3 - 14;
    const color = TONE_VAR[tone]!;
    s += T(cx, y + 40, label, {
      size: 11,
      weight: 700,
      fill: i === 0 ? C.muted : C.text,
      mono: true,
    });
    s += `<rect x="${n(cx)}" y="${n(y + 47)}" width="${n(cw)}" height="9" rx="4.5" fill="${mix(color, 10)}"/>`;
    s += `<rect x="${n(cx)}" y="${n(y + 47)}" width="${n(Math.max(8, cw * frac))}" height="9" rx="4.5" fill="${
      i === 0 ? mix(color, 55, 'var(--muted)') : color
    }"/>`;
    s += T(cx, y + h - 14, value, { size: 13.5, weight: 700, fill: i === 0 ? C.muted : color });
    s += T(cx + cw, y + h - 14, sub, { size: 10, weight: 550, fill: C.muted, anchor: 'end' });
  });
  return s;
}

/* ---------- C1: GSM architecture ---------- */

function s1C(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 640, 440);
  s += headerC(ctx, {
    kicker: 'FIG. 2G-01 · GSM NETWORK ARCHITECTURE',
    title: 'How a 2G network is wired',
    legend: [
      { tone: 'accent', label: 'BSS radio' },
      { tone: 'warm', label: 'NSS core' },
      { tone: 'violet', label: 'External' },
    ],
  });
  // main chain
  s += link(ctx, {
    id: 'um',
    d: line(114, 140, 134, 140, 2, 2),
    tone: 'accent',
    packets: 2,
    begin: -0.0 * k,
    pktR: 4.2,
  });
  s += link(ctx, {
    id: 'abis',
    d: line(230, 140, 250, 140, 2, 2),
    tone: 'accent',
    packets: 2,
    begin: -0.2 * k,
    pktR: 4.2,
  });
  s += link(ctx, {
    id: 'a',
    d: line(346, 140, 382, 140, 2, 2),
    tone: 'warm',
    packets: 2,
    begin: -0.4 * k,
    pktR: 4.4,
  });
  s += link(ctx, {
    id: 'ext',
    d: line(490, 140, 534, 140, 2, 2),
    tone: 'warm',
    packets: 2,
    begin: -0.6 * k,
    pktR: 4.4,
  });
  s += pill(124, 204, 'Um', { tone: 'accent', anchor: 'middle', size: 10, h: 19, px: 6 });
  s += pill(240, 204, 'Abis', { tone: 'accent', anchor: 'middle', size: 10, h: 19, px: 6 });
  s += pill(365, 204, 'A', { tone: 'warm', anchor: 'middle', size: 10, h: 19, px: 7 });
  s += T(512, 84, 'external trunk', { size: 10.5, weight: 600, fill: C.muted, anchor: 'middle' });

  s += tile({
    x: 20,
    y: 96,
    w: 92,
    h: 88,
    name: 'phone',
    title: 'MS',
    sub: 'ME + SIM',
    tone: 'accent',
    active: true,
    titleSize: 17,
    subSize: 11.5,
    iconSize: 26,
  });
  s += tile({
    x: 136,
    y: 96,
    w: 92,
    h: 88,
    name: 'tower',
    title: 'BTS',
    sub: 'Transceiver',
    tone: 'accent',
    active: true,
    titleSize: 17,
    subSize: 11.5,
    iconSize: 26,
  });
  s += tile({
    x: 252,
    y: 96,
    w: 92,
    h: 88,
    name: 'controller',
    title: 'BSC',
    sub: 'Station ctrl',
    tone: 'accent',
    active: true,
    titleSize: 17,
    subSize: 11.5,
    iconSize: 26,
  });
  s += tile({
    x: 384,
    y: 96,
    w: 104,
    h: 88,
    name: 'switch',
    title: 'MSC / VLR',
    sub: 'Switching',
    tone: 'warm',
    active: true,
    titleSize: 16.5,
    subSize: 11.5,
    iconSize: 26,
  });
  s += tile({
    x: 536,
    y: 96,
    w: 88,
    h: 88,
    name: 'cloud',
    title: 'PSTN',
    sub: 'ISDN / PLMN',
    tone: 'violet',
    active: true,
    titleSize: 17,
    subSize: 11.5,
    iconSize: 26,
  });

  // register bus
  s += `<path d="M436 186 V210 M115 210 H525 M115 210 V226 M320 210 V226 M525 210 V226" fill="none" stroke="var(--muted)" stroke-width="1.6" stroke-dasharray="5 6" opacity="0.55"/>`;
  [115, 320, 525].forEach((x) => {
    s += `<path d="M${x} 231 l-7 -4 v8 Z" fill="var(--muted)" opacity="0.65"/>`;
  });
  s += T(448, 205, 'queries', { size: 11, weight: 600, fill: C.muted });
  const regs: [number, string, string, string, string, string, boolean][] = [
    [20, 'database', 'HLR', 'Permanent profile', 'current location', 'warm', true],
    [225, 'server', 'AuC', 'Keys & algorithms', 'RAND / SRES check', 'violet', true],
    [430, 'database', 'EIR', 'IMEI lists: white,', 'grey and black', 'violet', false],
  ];
  regs.forEach(([x, name, title, l1, l2, tone, active]) => {
    const color = TONE_VAR[tone]!;
    s += `<rect x="${x}" y="234" width="190" height="76" rx="12" fill="${active ? mix(color, 7) : 'var(--panel)'}" stroke="${
      active ? color : 'var(--border)'
    }" stroke-width="${active ? 1.8 : 1.2}"/>`;
    s += `<rect x="${x + 10}" y="244" width="40" height="40" rx="11" fill="${mix(color, active ? 16 : 10)}" stroke="${mix(color, 40, 'var(--border)')}" stroke-width="1.1"/>`;
    s += `<g style="color:${color}">${icon(name, x + 30, 264, 26)}</g>`;
    s += T(x + 60, 262, title, { size: 17, weight: 700, fill: C.text });
    s += T(x + 60, 281, l1, { size: 11.5, weight: 550, fill: C.muted });
    s += T(x + 60, 297, l2, { size: 11.5, weight: 550, fill: C.muted });
  });

  // interfaces strip
  s += `<rect x="20" y="330" width="600" height="86" rx="14" fill="var(--panel)" stroke="var(--border)" stroke-width="1.2"/>`;
  const ifaces: [string, string, string, string][] = [
    ['Um', 'accent', 'air interface', 'MS ↔ BTS · LAPDm'],
    ['Abis', 'accent', 'BTS ↔ BSC', 'LAPD'],
    ['A', 'warm', 'BSC ↔ MSC', 'BSSAP / SCCP'],
  ];
  ifaces.forEach(([tag, tone, title, sub], i) => {
    const x = 36 + i * 198;
    s += pill(x, 358, tag, { tone, solid: true, size: 10.5, h: 22, px: 9 });
    s += T(x + 54, 354, title, { size: 13.5, weight: 700, fill: C.text });
    s += T(x + 54, 374, sub, { size: 11.5, weight: 600, fill: C.muted, mono: true });
  });
  s += T(36, 400, 'BSS: radio resources · NSS: call control, mobility, subscriber data', {
    size: 11,
    weight: 550,
    fill: C.muted,
  });
  return s;
}

/* ---------- C2: Um air interface ---------- */

function tdmaC(ctx: Context, x: number, y: number, w: number, h: number) {
  const gap = 5;
  const sw = (w - gap * 7) / 8;
  let s = '';
  for (let i = 0; i < 8; i += 1) {
    const sx = x + i * (sw + gap);
    s += `<rect x="${n(sx)}" y="${n(y)}" width="${n(sw)}" height="${n(h)}" rx="8" fill="var(--panel)" stroke="var(--border)" stroke-width="1.2"/>`;
    s += T(sx + sw / 2, y + h / 2 + 6.5, String(i), {
      size: 19,
      weight: 700,
      fill: C.muted,
      anchor: 'middle',
      mono: true,
    });
  }
  if (ctx.animate) {
    const xs = Array.from({ length: 8 }, (_, i) => n(x + i * (sw + gap)));
    s += `<rect x="${xs[0]}" y="${n(y)}" width="${n(sw)}" height="${n(h)}" rx="8" fill="${mix(C.warm, 14)}" stroke="${C.warm}" stroke-width="2.6"><animate attributeName="x" values="${xs.join(
      ';',
    )}" keyTimes="0;0.125;0.25;0.375;0.5;0.625;0.75;0.875;1" calcMode="discrete" dur="${ctx.D.toFixed(2)}s" repeatCount="indefinite"/></rect>`;
  } else {
    const sx = x + 3 * (sw + gap);
    s += `<rect x="${n(sx)}" y="${n(y)}" width="${n(sw)}" height="${n(h)}" rx="8" fill="${mix(C.warm, 14)}" stroke="${C.warm}" stroke-width="2.6"/>`;
  }
  return s;
}

function s2C(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 640, 440);
  s += headerC(ctx, {
    kicker: 'FIG. 2G-02 · AIR INTERFACE (Um)',
    title: 'One 200 kHz carrier, eight timeslots',
    legend: [
      { tone: 'warm', label: 'Downlink' },
      { tone: 'accent', label: 'Uplink' },
    ],
  });
  s += tile({
    x: 24,
    y: 82,
    w: 128,
    h: 112,
    name: 'phone',
    title: 'MS',
    sub: 'ME + SIM',
    tone: 'accent',
    active: true,
    iconSize: 38,
    titleSize: 19,
    subSize: 12.5,
  });
  s += tile({
    x: 488,
    y: 82,
    w: 128,
    h: 112,
    name: 'tower',
    title: 'BTS',
    sub: 'Base Transceiver',
    tone: 'accent',
    active: true,
    iconSize: 38,
    titleSize: 19,
    subSize: 11.5,
  });

  s += link(ctx, {
    id: 'dl',
    d: line(486, 110, 154, 110, 4, 4),
    tone: 'warm',
    packets: 2,
    begin: -0.3 * k,
    pktR: 4.8,
  });
  s += link(ctx, {
    id: 'ul',
    d: line(154, 188, 486, 188, 4, 4),
    tone: 'accent',
    packets: 2,
    begin: -0.1 * k,
    pktR: 4.8,
  });
  s += T(320, 97, 'DOWNLINK · 935–960 MHz · BTS → MS', {
    size: 11,
    weight: 700,
    fill: C.warm,
    anchor: 'middle',
    mono: true,
  });
  s += T(320, 208, 'UPLINK · 890–915 MHz · MS → BTS', {
    size: 11,
    weight: 700,
    fill: C.accent,
    anchor: 'middle',
    mono: true,
  });
  s += T(320, 143, 'Um', { size: 31, weight: 700, fill: C.accent, anchor: 'middle' });
  s += pill(320, 168, 'FDMA + TDMA · FDD 45 MHz', {
    tone: 'accent',
    anchor: 'middle',
    size: 11,
    h: 21,
    px: 10,
    mono: false,
  });

  s += T(24, 240, 'TDMA FRAME · 8 TIMESLOTS', {
    size: 10.5,
    weight: 700,
    fill: C.accent,
    spacing: 1.2,
    mono: true,
  });
  s += T(616, 240, '4.615 ms · 577 µs per slot', {
    size: 12,
    weight: 600,
    fill: C.muted,
    anchor: 'end',
  });
  s += tdmaC(ctx, 24, 250, 592, 56);
  s += T(
    24,
    326,
    'Highlight = one user’s traffic channel (TCH); 8 users share each 200 kHz carrier.',
    { size: 12, weight: 550, fill: C.muted },
  );

  const cards: [string, string, string, string][] = [
    ['CARRIER', '200 kHz', 'FDMA spacing', 'accent'],
    ['MODULATION', 'GMSK', '270.8 kbit/s', 'accent'],
    ['SPEECH CODEC', '13 kbit/s', 'RPE-LTP codec', 'warm'],
    ['FRAME', '4.615 ms', '8 × 577 µs', 'warm'],
  ];
  cards.forEach(([tag, value, sub, tone], i) => {
    s += statTile(24 + i * 150, 346, 142, 72, tag, value, sub, tone);
  });
  return s;
}

/* ---------- C3: BSS — BTS + BSC ---------- */

function s3C(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 640, 440);
  s += headerC(ctx, {
    kicker: 'FIG. 2G-03 · BASE STATION SUBSYSTEM (BSS)',
    title: 'One BSC manages many base stations',
    legend: [
      { tone: 'accent', label: 'BSS' },
      { tone: 'warm', label: 'Core' },
    ],
  });
  s += zone({ x: 12, y: 74, w: 316, h: 344, label: 'BSS · RADIO ACCESS', tone: 'accent', rx: 20 });

  // cells
  s += cellCircle(92, 178, 72, 'CELL A', 'accent', { fill: 4 });
  s += cellCircle(92, 336, 72, 'CELL B', 'accent', { fill: 4 });
  s += rowTile({
    x: 32,
    y: 138,
    w: 120,
    h: 42,
    name: 'tower',
    title: 'BTS-A',
    sub: 'Cell A',
    tone: 'accent',
    active: true,
    badge: 28,
    iconSize: 18,
    titleSize: 14.5,
    subSize: 11,
  });
  s += rowTile({
    x: 32,
    y: 296,
    w: 120,
    h: 42,
    name: 'tower',
    title: 'BTS-B',
    sub: 'Cell B',
    tone: 'accent',
    active: true,
    badge: 28,
    iconSize: 18,
    titleSize: 14.5,
    subSize: 11,
  });
  s += miniPhone(92, 214, { r: 14, size: 18, label: 'MS', labelSize: 11.5 });
  s += miniPhone(92, 372, { r: 14, size: 18, label: 'MS', labelSize: 11.5, active: false });
  s += link(ctx, { id: 'um-a', d: 'M92 182 V196', tone: 'accent', packets: 1, pktR: 3.4 });
  s += link(ctx, {
    id: 'um-b',
    d: 'M92 340 V354',
    tone: 'accent',
    packets: 1,
    pktR: 3.4,
    begin: -0.3 * k,
  });

  s += link(ctx, {
    id: 'abis-a',
    d: 'M154 159 L196 206',
    tone: 'accent',
    packets: 2,
    begin: -0.1 * k,
    pktR: 4.2,
  });
  s += link(ctx, {
    id: 'abis-b',
    d: 'M154 317 L196 252',
    tone: 'accent',
    packets: 2,
    begin: -0.35 * k,
    pktR: 4.2,
  });
  s += pill(186, 166, 'Abis', { tone: 'accent', anchor: 'middle', size: 9.5, h: 17, px: 6, rx: 5 });
  s += pill(186, 300, 'Abis', { tone: 'accent', anchor: 'middle', size: 9.5, h: 17, px: 6, rx: 5 });

  s += tile({
    x: 196,
    y: 178,
    w: 112,
    h: 96,
    name: 'controller',
    title: 'BSC',
    sub: 'Station ctrl',
    tone: 'accent',
    active: true,
    titleSize: 17,
    subSize: 11.5,
    iconSize: 28,
  });
  s += link(ctx, {
    id: 'a',
    d: line(310, 226, 338, 226, 2, 2),
    tone: 'warm',
    packets: 2,
    begin: -0.3 * k,
    pktR: 4.2,
  });
  s += pill(342, 160, 'A', { tone: 'warm', anchor: 'middle', size: 9.5, h: 17, px: 6, rx: 5 });
  s += tile({
    x: 340,
    y: 178,
    w: 108,
    h: 96,
    name: 'switch',
    title: 'MSC / VLR',
    sub: 'Switching',
    tone: 'warm',
    active: true,
    titleSize: 15.5,
    subSize: 11.5,
    iconSize: 28,
  });

  // right cards
  s += card({
    x: 458,
    y: 84,
    w: 170,
    h: 152,
    tag: 'BTS · TRANSCEIVER',
    tone: 'accent',
    title: 'Radio unit',
    titleSize: 15.5,
    lines: ['Antennas, TDMA', 'framing, TRX units,', 'frequency hopping'],
    lineSize: 12,
    lineGap: 17,
  });
  s += card({
    x: 458,
    y: 246,
    w: 170,
    h: 152,
    tag: 'BSC · CONTROLLER',
    tone: 'accent',
    title: 'Manages many BTSs',
    titleSize: 14,
    lines: ['Channel allocation,', 'handover & power', 'control; Abis and A'],
    lineSize: 12,
    lineGap: 17,
  });
  s += T(20, 432, 'The BSC pools radio resources across every BTS under it.', {
    size: 11.5,
    weight: 600,
    fill: C.muted,
  });
  return s;
}

/* ---------- C4: switching core ---------- */

function s4C(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 640, 440);
  s += headerC(ctx, {
    kicker: 'FIG. 2G-04 · SWITCHING CORE (NSS)',
    title: 'MSC switches calls; VLR remembers visitors',
    legend: [
      { tone: 'warm', label: 'MSC · VLR' },
      { tone: 'violet', label: 'External' },
    ],
  });
  s += rowTile({
    x: 20,
    y: 86,
    w: 160,
    h: 56,
    name: 'controller',
    title: 'BSC-1',
    sub: 'Base Station',
    tone: 'accent',
    active: true,
    badge: 34,
    iconSize: 23,
    titleSize: 15.5,
    subSize: 10.5,
  });
  s += rowTile({
    x: 20,
    y: 152,
    w: 160,
    h: 56,
    name: 'controller',
    title: 'BSC-2',
    sub: 'Base Station',
    tone: 'accent',
    active: true,
    badge: 34,
    iconSize: 23,
    titleSize: 15.5,
    subSize: 10.5,
  });
  s += tile({
    x: 248,
    y: 84,
    w: 152,
    h: 124,
    name: 'switch',
    title: 'MSC / VLR',
    sub: 'Switching centre',
    tone: 'warm',
    active: true,
    iconSize: 38,
    titleSize: 20,
    subSize: 12.5,
  });
  s += link(ctx, {
    id: 'a1',
    d: 'M182 108 L246 128',
    tone: 'warm',
    packets: 2,
    begin: -0.1 * k,
    pktR: 4.4,
  });
  s += link(ctx, {
    id: 'a2',
    d: 'M182 168 L246 160',
    tone: 'warm',
    packets: 1,
    begin: -0.4 * k,
    pktR: 4.2,
  });
  s += pill(214, 101, 'A', { tone: 'warm', anchor: 'middle', size: 9.5, h: 17, px: 6, rx: 5 });
  s += pill(214, 182, 'A', { tone: 'warm', anchor: 'middle', size: 9.5, h: 17, px: 6, rx: 5 });

  s += link(ctx, {
    id: 'to-pstn',
    d: line(402, 134, 478, 134, 2, 2),
    tone: 'warm',
    packets: 2,
    begin: -0.1 * k,
    pktR: 4.4,
  });
  s += link(ctx, {
    id: 'from-pstn',
    d: line(478, 158, 402, 158, 2, 2),
    tone: 'warm',
    packets: 2,
    begin: -0.4 * k,
    pktR: 4.4,
  });
  s += T(440, 182, 'to PSTN', { size: 11, weight: 600, fill: C.muted, anchor: 'middle' });
  s += tile({
    x: 480,
    y: 88,
    w: 132,
    h: 116,
    name: 'cloud',
    title: 'PSTN',
    sub: 'ISDN / PLMN',
    tone: 'violet',
    active: true,
    iconSize: 36,
    titleSize: 19,
    subSize: 11.5,
  });

  s += card({
    x: 20,
    y: 234,
    w: 292,
    h: 104,
    tag: 'MSC · MOBILE SWITCHING CENTRE',
    tone: 'warm',
    title: 'Heart of the network',
    titleSize: 15.5,
    lines: ['Call set-up, routing, billing;', 'handover between BSCs.'],
    lineSize: 12,
    lineGap: 17,
  });
  s += card({
    x: 328,
    y: 234,
    w: 292,
    h: 104,
    tag: 'VLR · VISITOR LOCATION REGISTER',
    tone: 'warm',
    title: 'Temporary subscriber data',
    titleSize: 15.5,
    lines: ['Visitors in this MSC area;', 'updated on location update.'],
    lineSize: 12,
    lineGap: 17,
  });
  s += card({
    x: 20,
    y: 348,
    w: 600,
    h: 70,
    tag: 'A INTERFACE · BSSAP / SCCP',
    tone: 'violet',
    lines: ['BSC hands the call to the MSC; it routes it to PSTN, ISDN or another PLMN.'],
    lineSize: 12,
  });
  return s;
}

/* ---------- C5: subscriber data & security ---------- */

function s5C(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 640, 440);
  s += headerC(ctx, {
    kicker: 'FIG. 2G-05 · SUBSCRIBER DATA & SECURITY',
    title: 'Subscriber registers & authentication',
    legend: [
      { tone: 'warm', label: 'Register' },
      { tone: 'violet', label: 'Security' },
      { tone: 'good', label: 'Verified' },
    ],
  });
  s += rowTile({
    x: 20,
    y: 86,
    w: 150,
    h: 58,
    name: 'phone',
    title: 'MS',
    sub: 'ME + SIM',
    tone: 'accent',
    active: true,
    badge: 36,
    iconSize: 24,
    titleSize: 16,
    subSize: 12,
  });
  s += `<rect x="20" y="152" width="150" height="28" rx="9" fill="${mix(C.violet, 11)}" stroke="${mix(C.violet, 40, 'var(--border)')}" stroke-width="1.2"/>`;
  s += T(95, 171, 'SIM · IMSI + Ki', {
    size: 11.5,
    weight: 700,
    fill: C.violet,
    anchor: 'middle',
    mono: true,
  });
  s += link(ctx, {
    id: 'rand',
    d: line(248, 108, 172, 108, 2, 2),
    tone: 'violet',
    packets: 2,
    begin: -0.05 * k,
    pktR: 4.2,
  });
  s += link(ctx, {
    id: 'sres',
    d: line(172, 130, 248, 130, 2, 2),
    tone: 'good',
    packets: 2,
    begin: -0.35 * k,
    pktR: 4.2,
  });
  s += pill(210, 92, 'RAND', { tone: 'violet', anchor: 'middle', size: 9.5, h: 18, px: 6 });
  s += pill(210, 146, 'SRES', { tone: 'good', anchor: 'middle', size: 9.5, h: 18, px: 6 });
  s += T(210, 170, 'via BTS/BSC', { size: 10.5, weight: 600, fill: C.muted, anchor: 'middle' });
  s += tile({
    x: 250,
    y: 82,
    w: 140,
    h: 104,
    name: 'switch',
    title: 'MSC / VLR',
    sub: 'Switching centre',
    tone: 'warm',
    active: true,
    iconSize: 32,
    titleSize: 17.5,
    subSize: 12,
  });
  s += card({
    x: 406,
    y: 86,
    w: 214,
    h: 100,
    tag: 'REGISTER LOOKUPS',
    tone: 'warm',
    lines: ['HLR: profile + location', 'AuC: keys, RAND / SRES', 'EIR: IMEI white/grey/black'],
    lineSize: 11.5,
    lineGap: 16,
  });

  // bus to registers
  s += `<path d="M320 188 V200 M115 200 H525 M115 200 V210 M320 200 V210 M525 200 V210" fill="none" stroke="var(--muted)" stroke-width="1.6" stroke-dasharray="5 6" opacity="0.55"/>`;
  [115, 320, 525].forEach((x) => {
    s += `<path d="M${x} 215 l-7 -4 v8 Z" fill="var(--muted)" opacity="0.65"/>`;
  });

  s += miniReg(20, 218, 190, 88, {
    name: 'database',
    title: 'HLR · Home Location',
    lines: ['Permanent profile +', 'current location'],
    tone: 'warm',
    active: true,
  });
  s += miniReg(225, 218, 190, 88, {
    name: 'server',
    title: 'AuC · Auth Centre',
    lines: ['Keys, authentication;', 'RAND / SRES check'],
    tone: 'violet',
    active: true,
  });
  s += miniReg(430, 218, 190, 88, {
    name: 'database',
    title: 'EIR · Equipment ID',
    lines: ['Equipment IMEI list;', 'white / grey / black'],
    tone: 'violet',
  });

  // authentication strip
  s += `<rect x="20" y="318" width="600" height="108" rx="14" fill="var(--panel)" stroke="var(--border)" stroke-width="1.2"/>`;
  s += T(34, 339, 'AUTHENTICATION · CHALLENGE–RESPONSE', {
    size: 10,
    weight: 700,
    fill: C.violet,
    spacing: 1.2,
    mono: true,
  });
  s += T(606, 339, 'Ki lives only in the SIM and the AuC.', {
    size: 11.5,
    weight: 650,
    fill: C.violet,
    anchor: 'end',
  });
  s += compactAuthBox(32, 352, 184, 60, 1, 'Network sends RAND', 'Challenge to the MS', 'violet');
  s += compactAuthBox(228, 352, 184, 60, 2, 'SIM computes SRES', 'SRES = A3(Ki, RAND)', 'violet');
  s += compactAuthBox(424, 352, 184, 60, 3, 'Compare SRES', 'Match → cipher key', 'good');
  return s;
}

/* ---------- C6: mobility ---------- */

function s6C(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 640, 440);
  s += headerC(ctx, {
    kicker: 'FIG. 2G-06 · MOBILITY MANAGEMENT',
    title: 'Stay reachable: update, page, hand over',
    legend: [
      { tone: 'accent', label: 'Released' },
      { tone: 'warm', label: 'New serving' },
    ],
  });
  // top chain
  s += rowTile({
    x: 20,
    y: 84,
    w: 146,
    h: 54,
    name: 'controller',
    title: 'BSC',
    sub: 'Station ctrl',
    tone: 'warm',
    active: true,
    badge: 32,
    iconSize: 22,
    titleSize: 15,
    subSize: 11,
  });
  s += rowTile({
    x: 190,
    y: 84,
    w: 146,
    h: 54,
    name: 'switch',
    title: 'MSC / VLR',
    sub: 'Switching',
    tone: 'warm',
    active: true,
    badge: 32,
    iconSize: 22,
    titleSize: 14.5,
    subSize: 10.5,
  });
  s += rowTile({
    x: 374,
    y: 84,
    w: 138,
    h: 54,
    name: 'database',
    title: 'HLR',
    sub: 'Home DB',
    tone: 'warm',
    active: true,
    badge: 32,
    iconSize: 22,
    titleSize: 15,
    subSize: 10.5,
  });
  s += link(ctx, {
    id: 'a',
    d: line(168, 111, 188, 111, 1, 1),
    tone: 'warm',
    packets: 1,
    begin: -0.1 * k,
    pktR: 4,
  });
  s += link(ctx, {
    id: 'upd',
    d: line(338, 111, 372, 111, 2, 2),
    tone: 'warm',
    packets: 2,
    begin: -0.3 * k,
    pktR: 4,
  });
  s += pill(178, 93, 'A', { tone: 'warm', anchor: 'middle', size: 9, h: 15, px: 5, rx: 4 });

  // cells
  s += `<rect x="20" y="172" width="176" height="216" rx="18" fill="${mix(C.accent, 4, 'transparent')}" stroke="${mix(C.accent, 42, 'var(--border)')}" stroke-width="1.4" stroke-dasharray="5 6"/>`;
  s += `<rect x="208" y="172" width="176" height="216" rx="18" fill="${mix(C.warm, 5, 'transparent')}" stroke="${mix(C.warm, 48, 'var(--border)')}" stroke-width="1.4" stroke-dasharray="5 6"/>`;
  s += T(32, 193, 'CELL A · OLD', {
    size: 10.5,
    weight: 700,
    fill: C.accent,
    spacing: 1.2,
    mono: true,
  });
  s += T(220, 193, 'CELL B · TARGET', {
    size: 10.5,
    weight: 700,
    fill: C.warm,
    spacing: 1.2,
    mono: true,
  });
  s += tile({
    x: 60,
    y: 208,
    w: 96,
    h: 82,
    name: 'tower',
    title: 'BTS-A',
    sub: 'Serving cell',
    tone: 'accent',
    active: false,
    dim: true,
    titleSize: 15.5,
    subSize: 11.5,
    iconSize: 24,
  });
  s += tile({
    x: 248,
    y: 208,
    w: 96,
    h: 82,
    name: 'tower',
    title: 'BTS-B',
    sub: 'New serving',
    tone: 'warm',
    active: true,
    titleSize: 15.5,
    subSize: 11.5,
    iconSize: 24,
  });
  s += link(ctx, {
    id: 'old',
    d: 'M152 292 L183 300',
    tone: 'accent',
    dashed: true,
    opacity: 0.55,
    width: 2,
    arrow: true,
  });
  s += link(ctx, {
    id: 'new',
    d: 'M252 292 L221 300',
    tone: 'warm',
    packets: 2,
    begin: -0.1 * k,
    pktR: 4.4,
  });
  s += miniPhone(202, 306, { tone: 'warm', r: 21, size: 26, label: 'MS', labelSize: 12 });
  s += link(ctx, {
    id: 'travel',
    d: 'M56 342 Q202 362 348 342',
    tone: 'accent',
    dashed: true,
    packets: 1,
    loop: ctx.slow,
    pktR: 4,
    width: 2,
  });
  s += T(202, 380, 'MS moves A → B', { size: 11.5, weight: 600, fill: C.muted, anchor: 'middle' });
  s += T(20, 406, 'Trigger: RXLEV_n − RXLEV_s > HO margin (PBGT);', {
    size: 11.5,
    weight: 600,
    fill: C.muted,
  });
  s += T(20, 423, 'averaging and hysteresis avoid ping-pong.', {
    size: 11.5,
    weight: 550,
    fill: C.muted,
  });

  // right cards
  s += card({
    x: 398,
    y: 152,
    w: 222,
    h: 92,
    tag: '1 · LOCATION UPDATE',
    tone: 'warm',
    lines: ['New location area: VLR', 'updates, HLR informed.'],
    lineSize: 11.5,
    lineGap: 16,
  });
  s += card({
    x: 398,
    y: 250,
    w: 222,
    h: 76,
    tag: '2 · PAGING',
    tone: 'warm',
    lines: ['Incoming call → pages MS', 'across its location area.'],
    lineSize: 11.5,
    lineGap: 16,
  });
  s += card({
    x: 398,
    y: 332,
    w: 222,
    h: 94,
    tag: '3 · HANDOVER (HARD)',
    tone: 'accent',
    active: true,
    lines: ['MS reports neighbour cells;', 'BSC or MSC moves the call', 'to a better cell (hard).'],
    lineSize: 11.5,
    lineGap: 16,
  });
  return s;
}

/* ---------- C7: GPRS + EDGE ---------- */

function s7C(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 640, 440);
  s += headerC(ctx, {
    kicker: 'FIG. 2G-07 · 2.5G PACKET DATA (GPRS + EDGE)',
    title: 'Packet switching rides alongside GSM voice',
    legend: [
      { tone: 'accent', label: 'GSM radio' },
      { tone: 'teal', label: 'Packet data' },
    ],
  });

  // left radio column
  s += barTile(16, 88, 180, 44, {
    name: 'phone',
    title: 'MS',
    sub: 'ME + SIM',
    tone: 'accent',
    active: true,
    badge: 30,
    iconSize: 20,
    titleSize: 15,
    subSize: 11.5,
  });
  s += barTile(16, 146, 180, 44, {
    name: 'tower',
    title: 'BTS',
    sub: 'Transceiver',
    tone: 'accent',
    active: true,
    badge: 30,
    iconSize: 20,
    titleSize: 15,
    subSize: 11.5,
  });
  s += barTile(16, 204, 180, 44, {
    name: 'controller',
    title: 'BSC',
    sub: 'Station ctrl',
    tone: 'accent',
    active: true,
    badge: 30,
    iconSize: 20,
    titleSize: 15,
    subSize: 11.5,
  });
  s += link(ctx, {
    id: 'um',
    d: line(106, 132, 106, 146, 1, 1),
    tone: 'accent',
    packets: 1,
    pktR: 3.8,
  });
  s += link(ctx, {
    id: 'abis',
    d: line(106, 190, 106, 204, 1, 1),
    tone: 'accent',
    packets: 1,
    pktR: 3.8,
    begin: -0.3 * k,
  });
  s += T(16, 266, 'PCU at BSC · timeslots shared', { size: 11.5, weight: 650, fill: C.teal });
  s += T(16, 282, 'Packet path: PCU → SGSN → GGSN', { size: 11.5, weight: 550, fill: C.muted });

  // packet chain
  s += link(ctx, {
    id: 'gb',
    d: 'M198 222 C218 222 214 172 234 168',
    tone: 'teal',
    packets: 2,
    begin: -0.1 * k,
    pktR: 4.2,
  });
  s += pill(212, 152, 'Gb', { tone: 'teal', anchor: 'middle', size: 9.5, h: 17, px: 6, rx: 5 });
  s += link(ctx, {
    id: 'gn',
    d: line(342, 148, 372, 148, 2, 2),
    tone: 'teal',
    packets: 2,
    begin: -0.3 * k,
    pktR: 4.4,
  });
  s += pill(357, 128, 'Gn', { tone: 'teal', anchor: 'middle', size: 9.5, h: 17, px: 6, rx: 5 });
  s += link(ctx, {
    id: 'ip',
    d: line(480, 148, 510, 148, 2, 2),
    tone: 'teal',
    packets: 2,
    begin: -0.5 * k,
    pktR: 4.4,
  });

  s += tile({
    x: 236,
    y: 100,
    w: 106,
    h: 96,
    name: 'router',
    title: 'SGSN',
    sub: 'mobility',
    tone: 'teal',
    active: true,
    titleSize: 17,
    subSize: 11.5,
    iconSize: 28,
  });
  s += tile({
    x: 374,
    y: 100,
    w: 106,
    h: 96,
    name: 'gateway',
    title: 'GGSN',
    sub: 'to Internet',
    tone: 'teal',
    active: true,
    titleSize: 17,
    subSize: 11.5,
    iconSize: 28,
  });
  s += tile({
    x: 512,
    y: 100,
    w: 108,
    h: 96,
    name: 'internet',
    title: 'Internet',
    sub: 'packet data',
    tone: 'teal',
    active: true,
    titleSize: 17,
    subSize: 11.5,
    iconSize: 28,
  });
  s += pill(566, 214, 'Always-on IP', {
    tone: 'teal',
    anchor: 'middle',
    size: 10.5,
    h: 20,
    px: 8,
    mono: false,
  });

  // circuit voice ghost
  s += T(236, 236, 'CIRCUIT VOICE STILL USES MSC → PSTN', {
    size: 10,
    weight: 700,
    fill: C.muted,
    spacing: 1.1,
    mono: true,
  });
  s += link(ctx, { id: 'voice', d: 'M198 228 L230 262', tone: 'warm', active: false });
  s += rowTile({
    x: 236,
    y: 246,
    w: 172,
    h: 50,
    name: 'switch',
    title: 'MSC / VLR',
    sub: 'Switching centre',
    tone: 'warm',
    active: false,
    dim: true,
    badge: 30,
    iconSize: 20,
    titleSize: 14.5,
    subSize: 11,
  });
  s += link(ctx, { id: 'voice2', d: line(408, 271, 424, 271, 2, 2), tone: 'warm', active: false });
  s += rowTile({
    x: 428,
    y: 246,
    w: 192,
    h: 50,
    name: 'cloud',
    title: 'PSTN',
    sub: 'ISDN / other PLMN',
    tone: 'violet',
    active: false,
    dim: true,
    badge: 30,
    iconSize: 20,
    titleSize: 14.5,
    subSize: 11,
  });

  // rate strip
  s += rateStripC(16, 316, 608, 110);
  return s;
}

/* ---------- C8: voice + data paths ---------- */

function s8C(ctx: Context) {
  const k = ctx.loop;
  let s = backdrop(ctx, 640, 440);
  s += headerC(ctx, {
    kicker: 'FIG. 2G-08 · ONE NETWORK, TWO PATHS',
    title: 'One radio chain, two core paths',
    legend: [
      { tone: 'warm', label: 'Circuit voice' },
      { tone: 'teal', label: 'Packet data' },
    ],
  });

  // shared radio column
  s += barTile(10, 126, 168, 44, {
    name: 'phone',
    title: 'MS',
    sub: 'ME + SIM',
    tone: 'accent',
    active: true,
    badge: 30,
    iconSize: 20,
    titleSize: 15,
    subSize: 11.5,
  });
  s += barTile(10, 182, 168, 44, {
    name: 'tower',
    title: 'BTS',
    sub: 'Transceiver',
    tone: 'accent',
    active: true,
    badge: 30,
    iconSize: 20,
    titleSize: 15,
    subSize: 10.5,
  });
  s += barTile(10, 238, 168, 44, {
    name: 'controller',
    title: 'BSC',
    sub: 'Radio ctrl',
    tone: 'accent',
    active: true,
    badge: 30,
    iconSize: 20,
    titleSize: 15,
    subSize: 11.5,
  });
  s += link(ctx, {
    id: 'l0',
    d: line(94, 170, 94, 182, 1, 1),
    tone: 'accent',
    packets: 1,
    pktR: 3.8,
  });
  s += link(ctx, {
    id: 'l1',
    d: line(94, 226, 94, 238, 1, 1),
    tone: 'accent',
    packets: 1,
    pktR: 3.8,
    begin: -0.3 * k,
  });

  // split curves
  s += link(ctx, {
    id: 'a',
    d: 'M180 250 C200 250 200 150 230 138',
    tone: 'warm',
    packets: 2,
    begin: -0.15 * k,
    pktR: 4.2,
  });
  s += pill(214, 200, 'A', { tone: 'warm', anchor: 'middle', size: 9.5, h: 17, px: 6, rx: 5 });
  s += link(ctx, {
    id: 'gb',
    d: 'M180 270 C198 270 204 312 230 316',
    tone: 'teal',
    packets: 2,
    begin: -0.35 * k,
    pktR: 4.2,
  });
  s += pill(206, 340, 'Gb', { tone: 'teal', anchor: 'middle', size: 9.5, h: 17, px: 6, rx: 5 });

  // voice branch
  s += T(232, 74, 'CIRCUIT-SWITCHED VOICE', {
    size: 10.5,
    weight: 700,
    fill: C.warm,
    spacing: 1.2,
    mono: true,
  });
  s += link(ctx, {
    id: 'voice',
    d: line(334, 128, 386, 128, 2, 2),
    tone: 'warm',
    packets: 2,
    begin: -0.4 * k,
    pktR: 4.4,
  });
  s += T(360, 110, 'voice', { size: 11, weight: 700, fill: C.warm, anchor: 'middle' });
  s += tile({
    x: 232,
    y: 84,
    w: 100,
    h: 88,
    name: 'switch',
    title: 'MSC / VLR',
    sub: 'Switching',
    tone: 'warm',
    active: true,
    titleSize: 15,
    subSize: 11.5,
    iconSize: 26,
  });
  s += tile({
    x: 388,
    y: 84,
    w: 100,
    h: 88,
    name: 'cloud',
    title: 'PSTN',
    sub: 'External',
    tone: 'violet',
    active: true,
    titleSize: 16.5,
    subSize: 11.5,
    iconSize: 26,
  });
  s += pill(566, 128, 'HLR · AuC · EIR', {
    tone: 'warm',
    anchor: 'middle',
    size: 10,
    h: 22,
    px: 8,
    mono: false,
  });
  s += T(566, 154, 'registers & security', {
    size: 10.5,
    weight: 550,
    fill: C.muted,
    anchor: 'middle',
  });

  // note
  s += miniNote(
    232,
    186,
    386,
    66,
    'THE SPLIT AT THE BSC',
    ['Voice: BSC → MSC/VLR → PSTN (HLR/AuC/EIR).', 'Data: BSC + PCU → SGSN → GGSN → Internet.'],
    'accent',
  );

  // data branch
  s += T(232, 268, 'PACKET-SWITCHED DATA · GPRS', {
    size: 10.5,
    weight: 700,
    fill: C.teal,
    spacing: 1.2,
    mono: true,
  });
  s += link(ctx, {
    id: 'gn',
    d: line(334, 314, 358, 314, 2, 2),
    tone: 'teal',
    packets: 1,
    begin: -0.45 * k,
    pktR: 4.2,
  });
  s += link(ctx, {
    id: 'ip',
    d: line(462, 314, 486, 314, 2, 2),
    tone: 'teal',
    packets: 1,
    begin: -0.6 * k,
    pktR: 4.2,
  });
  s += T(346, 300, 'Gn', { size: 9.5, weight: 700, fill: C.teal, anchor: 'middle', mono: true });
  s += tile({
    x: 232,
    y: 274,
    w: 100,
    h: 86,
    name: 'router',
    title: 'SGSN',
    sub: 'mobility',
    tone: 'teal',
    active: true,
    titleSize: 16.5,
    subSize: 11.5,
    iconSize: 26,
  });
  s += tile({
    x: 360,
    y: 274,
    w: 100,
    h: 86,
    name: 'gateway',
    title: 'GGSN',
    sub: 'gateway',
    tone: 'teal',
    active: true,
    titleSize: 16.5,
    subSize: 11.5,
    iconSize: 26,
  });
  s += tile({
    x: 488,
    y: 274,
    w: 116,
    h: 86,
    name: 'internet',
    title: 'Internet',
    sub: 'packet data',
    tone: 'teal',
    active: true,
    titleSize: 16.5,
    subSize: 11.5,
    iconSize: 26,
  });

  // footer
  s += `<rect x="16" y="372" width="608" height="56" rx="13" fill="var(--panel)" stroke="var(--border)" stroke-width="1.2"/>`;
  s += T(30, 394, 'Voice: BSC → MSC → PSTN   ·   Data: BSC + PCU → SGSN → GGSN → Internet', {
    size: 12,
    weight: 650,
    fill: C.text,
  });
  s += T(30, 415, 'Both share the MS → BTS → BSC radio · peak CSD 14 / GPRS 171 / EDGE 474 kbps', {
    size: 11.5,
    weight: 550,
    fill: C.muted,
  });
  return s;
}

const STEPS = [
  {
    title: 'Follow a GSM call from the phone to the switch',
    description:
      'Your handset and SIM (MS) reach the base station (BTS) over Um. The BTS connects to its controller (BSC) over Abis. The controller passes the call over A to the switch (MSC), which routes it to the telephone network. The VLR, HLR, AuC and EIR support the switch.',
    ref: 'Lecture 08 · pp. 9–11',
    wide: s1Wide,
    narrow: s1C,
  },
  {
    title: 'How phones share the Um radio link',
    description:
      'GSM divides radio capacity by frequency (FDMA) and time (TDMA). Each 200 kHz carrier has eight 577 µs slots per 4.615 ms frame. GMSK carries 270.8 kbit/s per carrier; full-rate speech uses 13 kbit/s. In GSM 900, phones transmit at 890–915 MHz and receive 45 MHz higher at 935–960 MHz (FDD).',
    ref: 'Lecture 08 · pp. 8, 12–14',
    wide: s2Wide,
    narrow: s2C,
  },
  {
    title: 'Who controls the radio channels?',
    description:
      'In the base station subsystem (BSS), each BTS uses antennas and transceivers (TRXs) to send and receive radio signals. It handles TDMA framing and frequency hopping. Over Abis, one BSC assigns channels, adjusts power and manages handovers for many stations.',
    ref: 'Lecture 08 · pp. 9–11; Lecture 07 · pp. 14–16',
    wide: s3Wide,
    narrow: s3C,
  },
  {
    title: 'How the switch routes a call',
    description:
      'The BSC signals the MSC over A using BSSAP/SCCP. The MSC sets up calls to the PSTN, ISDN or another mobile network (PLMN). It also records billing details and manages handovers between controllers. Its visitor location register (VLR) temporarily stores local subscriber data.',
    ref: 'Lecture 08 · pp. 9–11, 15; Lecture 07 · pp. 17–18',
    wide: s4Wide,
    narrow: s4C,
  },
  {
    title: 'How the network checks a subscriber',
    description:
      'The home register (HLR) keeps your profile and current location. The authentication centre (AuC) holds your secret key Ki. The network sends a random challenge (RAND) and checks the SIM’s reply, SRES = A3(Ki, RAND). A8 derives the cipher key. The equipment register (EIR) checks the handset by IMEI.',
    ref: 'Lecture 08 · pp. 9–10, 17; Lecture 07 · pp. 18–19, 27–28',
    wide: s5Wide,
    narrow: s5C,
  },
  {
    title: 'How a call follows you between cells',
    description:
      'Entering a new location area updates the VLR and alerts the HLR. The network pages your phone there for incoming calls. During a call, your phone reports signal level and quality (RXLEV/RXQUAL) over SACCH every 480 ms. The BSC or MSC uses these reports and a hysteresis margin to choose a new cell. GSM drops the old link before opening the new one (hard handover).',
    ref: 'Lecture 08 · pp. 15–16; Lecture 07 · pp. 23–26, 30',
    wide: s6Wide,
    narrow: s6C,
  },
  {
    title: 'How GPRS shares radio slots for data',
    description:
      'GPRS shares GSM timeslots through the PCU at the BSC. Users stay connected and pay by data volume. The SGSN manages sessions and mobility; the GGSN connects to the Internet. GPRS offers four coding schemes and peaks at 171 kbps with eight slots. EDGE uses 8-PSK to raise the peak to 474 kbps.',
    ref: 'Lecture 08 · pp. 11, 18',
    wide: s7Wide,
    narrow: s7C,
  },
  {
    title: 'Where voice and data part ways',
    description:
      'Both routes start at the phone and pass through the BTS to the BSC. Follow circuit-switched voice over A to the MSC and on to the PSTN. Then return to the BSC: packet data leaves the PCU over Gb for the SGSN, crosses Gn to the GGSN and reaches the Internet.',
    ref: 'Lecture 08 · pp. 9–11, 18, 28',
    wide: s8Wide,
    narrow: s8C,
  },
];

/* ------------------------------------------------------------------ */
/*  Renderer                                                           */
/* ------------------------------------------------------------------ */

const WIDE_MIN = 1120;

function drawStep(
  container: HTMLElement,
  index: number,
  options: Partial<DiagramOptions>,
  ctx: Context,
  mode: string,
) {
  const step = STEPS[index]!;
  const body = mode === 'wide' ? step.wide(ctx) : step.narrow(ctx);
  const view = mode === 'wide' ? '0 0 1200 680' : '0 0 640 440';
  const label = `${step.title}. ${step.description}`;
  container.innerHTML = `<div class="g2-root${ctx.playing ? ' is-anim' : ctx.frozen ? ' is-paused' : ''}" data-mode="${mode}">
  <style>${STYLE}</style>
  <svg class="g2-svg" viewBox="${view}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(label)}">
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
  let disposed = false;

  const paint = () => {
    if (disposed) return;
    const width =
      container.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1000) || 1000;
    const mode = width >= WIDE_MIN ? 'wide' : 'compact';
    lastMode = mode;
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reducedMotion = opts.reducedMotion ?? prefersReduced;
    const build = (duration?: number) =>
      makeCtx(
        { ...opts, progress, reducedMotion, ...(duration !== undefined ? { duration } : {}) },
        index,
      );
    let ctx = build();
    motionCleanup();
    drawStep(container, index, opts, ctx, mode);
    if (ctx.animate) {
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
      if (disposed || !container.isConnected) return;
      const width = container.clientWidth || 1000;
      const mode = width >= WIDE_MIN ? 'wide' : 'compact';
      if (mode !== lastMode) {
        progress = liveProgress(container, lastDurS, progress);
        paint();
      }
    });
    observer.observe(container);
  }

  return () => {
    disposed = true;
    motionCleanup();
    if (observer) observer.disconnect();
    observer = null;
  };
}

/* ------------------------------------------------------------------ */
/*  Lesson export                                                      */
/* ------------------------------------------------------------------ */

export const lesson = {
  id: '2g',
  title: '2G Infrastructure',
  subtitle: 'GSM radio access, switching core, mobility and the GPRS packet add-on',
  baseDuration: 8200,
  summary:
    'Follow a GSM call from the handset through the BTS and BSC to the MSC. See how the network authenticates subscribers and hands calls between cells, then trace how GPRS uses the same radio network to carry packet data to the Internet.',
  sources: [
    'Lecture 08 — 2G 3G Infrastructure (2G_3G_Networks New Slide.pdf), p. 8: GSM overview — 1991, 900/1800 MHz, TDMA timeslots per 200 kHz carrier, 13 kbit/s speech.',
    'Lecture 08 — 2G 3G Infrastructure (2G_3G_Networks New Slide.pdf), pp. 9–10: GSM network architecture and element roles (MS, BTS, BSC, MSC, VLR, HLR, AuC, EIR).',
    'Lecture 08 — 2G 3G Infrastructure (2G_3G_Networks New Slide.pdf), p. 11: signalling stack and interfaces (Um, Abis, A, Gb, Gn; LAPDm, LAPD, BSSAP/SCCP, BSSGP/FR, GTP; SS7 ISUP/MAP/BSSAP).',
    'Lecture 08 — 2G 3G Infrastructure (2G_3G_Networks New Slide.pdf), pp. 12–14: GSM air interface, frame and burst structure, speech and channel coding chain.',
    'Lecture 08 — 2G 3G Infrastructure (2G_3G_Networks New Slide.pdf), pp. 15–16: call handling and mobility management; handover algorithms (RXLEV/RXQUAL, SACCH, hysteresis, PBGT).',
    'Lecture 08 — 2G 3G Infrastructure (2G_3G_Networks New Slide.pdf), p. 17: GSM security — Ki, RAND, SRES = A3(Ki, RAND), A8, A5, TMSI.',
    'Lecture 08 — 2G 3G Infrastructure (2G_3G_Networks New Slide.pdf), p. 18: 2.5G GPRS and EDGE — SGSN, GGSN, PCU, peak data rates (CSD 14, GPRS 171, EDGE 474 kbps).',
    'Lecture 08 — 2G 3G Infrastructure (2G_3G_Networks New Slide.pdf), p. 28: summary — GSM radio and core; GPRS/EDGE packet core added to GSM.',
    'Lecture 07 — Cellular System Infrastructure (Lecture 07 Cellular System Infarstructure.pdf), pp. 9–19: GSM system architecture; MS/ME/SIM; BSS (BTS, BSC); NSS (MSC, HLR, VLR, AuC, EIR).',
    'Lecture 07 — Cellular System Infrastructure (Lecture 07 Cellular System Infarstructure.pdf), pp. 23–30, 34–35: hard/soft handoff, roaming, GSM addresses, MS start-up and GSM radio specifications.',
  ],
  steps: STEPS.map(({ title, description, ref }) => ({ title, description, ref })),
  gaps: [
    'The lecture names SS7/MAP signalling for mobility and HLR queries (Lecture 08, pp. 11 and 15) but does not name separate interfaces between the MSC and HLR/AuC/EIR, so those links are drawn as logical lookups.',
    'GPRS and EDGE rates are lecture headline peaks (Lecture 08, p. 18); per-coding-scheme tables and EDGE radio-block details are not in the slides and are not shown.',
  ],
  render,
};
