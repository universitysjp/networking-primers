/**
 * Advanced Mobile Technologies (ITN3152) — 4G infrastructure lesson.
 *
 * Sources: Faculty of Technology LMS, Advanced Mobile Technologies B8 (course 2908).
 *   • LTE.pdf — Lecture 13 "LTE" reading (LMS cmid 48449, 12 pp.)
 *   • 2G_3G_Networks New Slide.pdf — Lecture 08 "2G 3G Infrastructure" (LMS cmid 49011, 31 pp.)
 *   • 5G.pdf — 5G reading (LMS cmid 48451, 22 pp.)
 * All facts, node roles and flows below are taken from those lecture files;
 * page numbers are PDF page numbers, not the slide numbers printed inside a deck.
 *
 * Contract: export const lesson = { id, title, subtitle, sources, steps, render }.
 * `render(container, stepIndex, options)` draws only the responsive diagram and
 * returns a cleanup function.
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
  spacing?: number;
  bg?: string;
  weight?: number;
};
type TileOptions = Rect & {
  name: string;
  title: string;
  sub?: string;
  tone?: string;
  active?: boolean;
  dim?: boolean;
  ghost?: boolean;
  titleSize?: number;
  subSize?: number;
  badge?: number;
  iconSize?: number;
  iconCy?: number;
  titleY?: number;
  subY?: number;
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
  staticAt?: number[];
  opacity?: number;
  pktR?: number;
  dim?: boolean;
  flow?: boolean;
  begin?: number;
  loop?: number;
};
type Context = ReturnType<typeof makeCtx>;
type Pair = [number, number];
type Segment =
  | { type: 'L'; p0: Pair; p1: Pair }
  | { type: 'Q'; p0: Pair; p1: Pair; c: Pair }
  | { type: 'C'; p0: Pair; p1: Pair; c1: Pair; c2: Pair };
type PathSample = { at: (fraction: number) => { x: number; y: number } };

/* ------------------------------------------------------------------ */
/*  Tokens, tiny utilities                                             */
/* ------------------------------------------------------------------ */

const TONE: Record<string, string> & {
  accent: string;
  warm: string;
  teal: string;
  violet: string;
  muted: string;
} = {
  accent: 'var(--g4-accent)',
  warm: 'var(--g4-warm)',
  teal: 'var(--g4-teal)',
  violet: 'var(--g4-violet)',
  muted: 'var(--muted)',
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
.g4-root{
  --g4-accent:var(--accent);
  --g4-warm:var(--warn,light-dark(#a86700,#ffc857));
  --g4-teal:var(--teal,light-dark(#067d76,#49d8ca));
  --g4-violet:var(--violet,light-dark(#5b43cf,#b3a0ff));
  position:relative;display:flex;align-items:center;justify-content:center;
  width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;
  color:var(--text);-webkit-tap-highlight-color:transparent;user-select:none;
}
.g4-root .g4-svg{display:block;width:100%;height:100%;max-height:100%;font-family:inherit}
.g4-root text{font-family:inherit}
.g4-root .g4-mono{font-family:ui-monospace,"IBM Plex Mono","SFMono-Regular",Menlo,Consolas,monospace}
@keyframes g4-dash{to{stroke-dashoffset:-10}}
@keyframes g4-fade{from{opacity:0}to{opacity:1}}
@keyframes g4-ra{0%{opacity:0}5%{opacity:1}22%{opacity:1}26%,100%{opacity:0}}
@keyframes g4-wave{0%,100%{opacity:.25}50%{opacity:.95}}
.g4-root .g4-ra{opacity:0}
.g4-root .g4-wave{opacity:.55}
.g4-root.is-anim .g4-flow{animation:g4-dash var(--g4-flow,1s) linear infinite}
.g4-root.is-anim .g4-fade{animation:g4-fade var(--g4-fade,.45s) ease both}
.g4-root.is-anim .g4-ra{animation:g4-ra var(--g4-dur,8s) linear infinite both}
.g4-root.is-anim .g4-wave{animation:g4-wave calc(var(--g4-flow,1s) * 2) ease-in-out infinite}
@media (prefers-reduced-motion:reduce){
  .g4-root.is-anim .g4-flow,.g4-root.is-anim .g4-fade,.g4-root.is-anim .g4-ra,.g4-root.is-anim .g4-wave{animation:none}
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
  }${opacity !== undefined ? ` opacity="${opacity}"` : ''}${mono ? ' class="g4-mono"' : ''}>${esc(
    upper ? text.toUpperCase() : text,
  )}</text>`;
}

function textW(text: string, size: number, mono = false, spacing = 0) {
  const len = String(text).length;
  return len * size * (mono ? 0.63 : 0.57) + spacing * Math.max(0, len - 1);
}

/** Rounded pill label. `x` is left / centre / right edge depending on anchor. */
function pill(x: number, y: number, text: string, o: PillOptions = {}) {
  const {
    tone = 'muted',
    solid = false,
    size = 9.5,
    mono = true,
    anchor = 'start',
    h = 20,
    px = 8,
    upper = true,
    opacity = 1,
    spacing = 0.5,
    bg,
    weight = 700,
  } = o;
  const label = upper ? text.toUpperCase() : text;
  const w = Math.ceil(textW(label, size, mono, spacing) + px * 2);
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const top = y - h / 2;
  const color = TONE[tone] ?? tone;
  const style = solid
    ? `fill:${color};stroke:${color}`
    : `fill:${bg ?? mix(color, 10)};stroke:${mix(color, 38, 'var(--border)')}`;
  return `<g${opacity < 1 ? ` opacity="${opacity}"` : ''}><rect x="${n(left)}" y="${n(top)}" width="${w}" height="${h}" rx="${n(
    Math.min(h / 2, 7),
  )}" style="${style}" stroke-width="1.15"/>${T(left + w / 2, y + size * 0.36, label, {
    size,
    weight,
    fill: solid ? 'var(--bg)' : color,
    anchor: 'middle',
    mono,
    spacing,
  })}</g>`;
}

/** Dashed boundary with an optional pill label sitting on its border. */
function zone(
  o: Rect & { label?: string; labelX?: number; labelY?: number; active?: boolean; rx?: number },
) {
  const { x, y, w, h, label = '', labelX, labelY, active = false, rx = 18 } = o;
  const color = TONE.accent;
  const stroke = active ? mix(color, 42, 'var(--border)') : 'var(--border)';
  const fill = active
    ? mix(color, 3.6, 'transparent')
    : 'color-mix(in srgb, var(--panel) 40%, transparent)';
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="1.3" stroke-dasharray="5 6"/>`;
  if (label) {
    const size = 9.3;
    const spacing = 0.9;
    const lw = Math.ceil(textW(label, size, true, spacing) + 22);
    const lx = (labelX ?? x + w / 2) - lw / 2;
    const ly = (labelY ?? y) - 11;
    s += `<rect x="${n(lx)}" y="${n(ly)}" width="${lw}" height="22" rx="11" fill="var(--bg)" stroke="${
      active ? mix(color, 52, 'var(--border)') : 'var(--border)'
    }" stroke-width="1.2"/>`;
    s += T(lx + lw / 2, ly + 14.3, label, {
      size,
      weight: 700,
      fill: active ? color : 'var(--muted)',
      anchor: 'middle',
      mono: true,
      spacing,
    });
  }
  return s;
}

/** Stacked node card: icon badge over title and subtitle. */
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
    ghost = false,
    titleSize,
    subSize,
  } = o;
  const color = TONE[tone] ?? tone;
  const cx = x + w / 2;
  const bs = Math.round(clamp(h * 0.42, 28, 44));
  const iconCy = y + h * 0.35;
  const ts = titleSize ?? (w < 100 ? 14 : w < 120 ? 15 : 16.5);
  const ss = subSize ?? (w < 100 ? 10.5 : 11.5);
  const titleY = y + h - 32;
  const subY = titleY + 17;
  const fill = active ? mix(color, 8) : 'var(--panel)';
  const stroke = ghost ? 'var(--muted)' : active ? color : 'var(--border)';
  const op = ghost ? 0.38 : dim ? 0.5 : 1;
  let s = `<g class="g4-node g4-fade" opacity="${op}">`;
  if (active) {
    s += `<rect x="${n(x - 4)}" y="${n(y - 4)}" width="${n(w + 8)}" height="${n(h + 8)}" rx="18" fill="none" stroke="${color}" stroke-opacity="0.16" stroke-width="5"/>`;
  }
  s += `<rect x="${n(x)}" y="${n(y + 4)}" width="${n(w)}" height="${n(h)}" rx="14" fill="var(--text)" opacity="0.055"/>`;
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="${
    active ? 2.2 : 1.4
  }"${ghost ? ' stroke-dasharray="5 5"' : ''}/>`;
  const bx = cx - bs / 2;
  const by = iconCy - bs / 2;
  s += `<rect x="${n(bx)}" y="${n(by)}" width="${bs}" height="${bs}" rx="${n(bs * 0.3)}" fill="${mix(
    color,
    active ? 14 : 8,
  )}" stroke="${mix(color, active ? 40 : 22, 'var(--border)')}" stroke-width="1.1"/>`;
  s += `<g style="color:${color}">${icon(name, cx, iconCy, Math.round(bs * 0.8))}</g>`;
  s += T(cx, titleY, title, { size: ts, weight: 700, fill: 'var(--text)', anchor: 'middle' });
  if (sub) s += T(cx, subY, sub, { size: ss, weight: 600, fill: 'var(--muted)', anchor: 'middle' });
  s += '</g>';
  return s;
}

/** Compact stacked card for the narrow layout. */
function miniTile(o: TileOptions) {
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
    ghost = false,
    badge = 30,
    iconSize = 21,
    titleSize = 14.5,
    subSize = 10,
    iconCy,
    titleY,
    subY,
  } = o;
  const color = TONE[tone] ?? tone;
  const cx = x + w / 2;
  const bs = badge;
  const icy = iconCy ?? y + h * 0.35;
  const ty = titleY ?? y + h - 26;
  const sy = subY ?? ty + 12.5;
  const fill = active ? mix(color, 8) : 'var(--panel)';
  const stroke = ghost ? 'var(--muted)' : active ? color : 'var(--border)';
  let s = `<g class="g4-node g4-fade"${ghost ? ' opacity="0.36"' : ''}>`;
  if (active) {
    s += `<rect x="${n(x - 3)}" y="${n(y - 3)}" width="${n(w + 6)}" height="${n(h + 6)}" rx="15" fill="none" stroke="${color}" stroke-opacity="0.16" stroke-width="4.5"/>`;
  }
  s += `<rect x="${n(x)}" y="${n(y + 3.5)}" width="${n(w)}" height="${n(h)}" rx="12" fill="var(--text)" opacity="0.055"/>`;
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="${
    active ? 2 : 1.3
  }"${ghost ? ' stroke-dasharray="4 4"' : ''}/>`;
  s += `<rect x="${n(cx - bs / 2)}" y="${n(icy - bs / 2)}" width="${bs}" height="${bs}" rx="${n(bs * 0.3)}" fill="${mix(
    color,
    active ? 14 : 8,
  )}" stroke="${mix(color, active ? 40 : 22, 'var(--border)')}" stroke-width="1"/>`;
  s += `<g style="color:${color}">${icon(name, cx, icy, iconSize)}</g>`;
  s += T(cx, ty, title, { size: titleSize, weight: 700, anchor: 'middle' });
  if (sub)
    s += T(cx, sy, sub, { size: subSize, weight: 600, fill: 'var(--muted)', anchor: 'middle' });
  s += '</g>';
  return s;
}

/** Horizontal row card (icon left, two text lines right) for the narrow EPC. */
function rowTile(o: Omit<TileOptions, 'h'> & { h?: number }) {
  const {
    x,
    y,
    w,
    h = 36,
    name,
    title,
    sub = '',
    tone = 'accent',
    active = false,
    dim = false,
  } = o;
  const color = TONE[tone] ?? tone;
  const cy = y + h / 2;
  const bs = 26;
  const fill = active ? mix(color, 8) : 'var(--panel)';
  const stroke = active ? color : 'var(--border)';
  let s = `<g class="g4-node g4-fade"${dim ? ' opacity="0.55"' : ''}>`;
  if (active) {
    s += `<rect x="${n(x - 2.5)}" y="${n(y - 2.5)}" width="${n(w + 5)}" height="${n(h + 5)}" rx="12" fill="none" stroke="${color}" stroke-opacity="0.16" stroke-width="4"/>`;
  }
  s += `<rect x="${n(x)}" y="${n(y + 2.5)}" width="${n(w)}" height="${h}" rx="9.5" fill="var(--text)" opacity="0.05"/>`;
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${h}" rx="9.5" fill="${fill}" stroke="${stroke}" stroke-width="${
    active ? 1.8 : 1.2
  }"/>`;
  s += `<rect x="${n(x + 7)}" y="${n(cy - bs / 2)}" width="${bs}" height="${bs}" rx="8" fill="${mix(
    color,
    active ? 15 : 8,
  )}" stroke="${mix(color, active ? 40 : 22, 'var(--border)')}" stroke-width="1"/>`;
  s += `<g style="color:${color}">${icon(name, x + 7 + bs / 2, cy, 18)}</g>`;
  s += T(x + 40, y + 15, title, { size: 13, weight: 700 });
  if (sub) s += T(x + 40, y + 29, sub, { size: 9.2, weight: 600, fill: 'var(--muted)' });
  s += '</g>';
  return s;
}

/* ------------------------------------------------------------------ */
/*  Path sampling, arrows, links                                       */
/* ------------------------------------------------------------------ */

const PATH_CACHE = new Map<string, PathSample>();

function parsePath(d: string): Segment[] {
  const toks = d.match(/[MLHVQCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  const segs: Segment[] = [];
  const next = () => parseFloat(toks[i++]!);
  while (i < toks.length) {
    if (/[A-Za-z]/.test(toks[i]!)) cmd = toks[i++]!.toUpperCase();
    if (cmd === 'M') {
      cx = next();
      cy = next();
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
  const steps = 20;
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
  const p0 = s.at(0.955);
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const bx = p1.x - ux * size;
  const by = p1.y - uy * size;
  const half = size * 0.5;
  return `M${n(p1.x)} ${n(p1.y)} L${n(bx - uy * half)} ${n(by + ux * half)} L${n(bx + uy * half)} ${n(
    by - ux * half,
  )} Z`;
}

/**
 * Directed link. Active links glow, carry marching dashes and moving packets;
 * inactive links stay as muted dashed rails. When paused / reduced motion the
 * packets are drawn as static dots so the path still reads at a glance.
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
    staticAt,
    opacity = 1,
    pktR = 5,
    dim = false,
    flow = true,
    begin = 0,
    loop = ctx.loop,
  } = o;
  const color = TONE[tone] ?? tone;
  const pid = `${ctx.u}-p-${id}`;
  const sw = width ?? (active ? 2.4 : 1.5);
  const op = dim ? 0.3 : active ? opacity : 0.42 * opacity;
  let s = '';
  if (active) {
    s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw + 5}" stroke-linecap="round" opacity="${n(
      0.1 * opacity,
    )}"/>`;
    s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" opacity="${n(
      0.32 * opacity,
    )}"/>`;
    s += `<path id="${pid}" d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" pathLength="100" stroke-dasharray="${
      dashed ? '3 7' : '2.6 7.4'
    }"${flow ? ' class="g4-flow"' : ''} opacity="${opacity}"/>`;
  } else {
    s += `<path id="${pid}" d="${d}" fill="none" stroke="var(--muted)" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="3.5 6" opacity="${n(
      op,
    )}"/>`;
  }
  if (arrow) {
    s += `<path d="${arrowPath(d, active ? 9 : 7.5)}" fill="${
      active ? color : 'var(--muted)'
    }" opacity="${active ? opacity : Math.min(1, op + 0.22)}"/>`;
  }
  if (active && packets > 0) {
    const dot = (x: number, y: number) =>
      `<g><circle cx="${n(x)}" cy="${n(y)}" r="${n(pktR + 3.6)}" fill="${color}" opacity="0.16"/><circle cx="${n(
        x,
      )}" cy="${n(y)}" r="${pktR}" fill="${color}" stroke="var(--panel)" stroke-width="1.4"/><circle cx="${n(x)}" cy="${n(
        y,
      )}" r="${n(pktR * 0.3)}" fill="var(--panel)" opacity="0.9"/></g>`;
    if (ctx.animate) {
      for (let i = 0; i < packets; i += 1) {
        const phase = (((i / packets + begin / loop) % 1) + 1) % 1;
        s += `<g>${dot(0, 0)}<animateMotion data-motion="free" data-phase="${phase.toFixed(
          4,
        )}" dur="${loop.toFixed(2)}s" begin="${(-phase * loop).toFixed(
          2,
        )}s" repeatCount="indefinite" rotate="auto"><mpath href="#${pid}"/></animateMotion></g>`;
      }
    } else {
      const fracs =
        staticAt ??
        (packets === 1
          ? [0.5]
          : Array.from({ length: packets }, (_, i) => (i + 1) / (packets + 1)));
      const smp = samplePath(d);
      for (const f of fracs) {
        const p = smp.at(f);
        s += dot(p.x, p.y);
      }
    }
  }
  return s;
}

/** Pill label that sits on a link; muted while the link is idle. */
function linkLabel(x: number, y: number, text: string, tone: string, active: boolean, opacity = 1) {
  return pill(x, y, text, {
    tone: active ? tone : 'muted',
    size: 8.5,
    h: 18,
    px: 7,
    anchor: 'middle',
    bg: 'var(--bg)',
    opacity: active ? opacity : 0.85 * opacity,
    spacing: 0.4,
  });
}

function radioWaves(
  cx: number,
  cy: number,
  radii: number[],
  tone: string,
  active: boolean,
  ctx: Context,
) {
  const color = TONE[tone] ?? tone;
  let s = '';
  radii.forEach((r, i) => {
    const dx = r * 0.743;
    const dy = r * 0.669;
    const d = `M${n(cx - dx)} ${n(cy - dy)} A${r} ${r} 0 0 0 ${n(cx - dx)} ${n(cy + dy)}`;
    if (active && ctx.animate) {
      s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" class="g4-wave" style="animation-delay:${
        i * 170
      }ms"/>`;
    } else {
      s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" opacity="${
        active ? 0.85 : 0.24
      }"/>`;
    }
  });
  return s;
}

/* ------------------------------------------------------------------ */
/*  Backdrop, headers, legend                                          */
/* ------------------------------------------------------------------ */

function backdrop(ctx: Context, w: number, h: number) {
  return `<defs>
    <pattern id="${ctx.u}-dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="var(--border)" opacity="0.7"/></pattern>
    <radialGradient id="${ctx.u}-ga" cx="88%" cy="2%" r="60%"><stop offset="0%" stop-color="${TONE.accent}" stop-opacity="0.1"/><stop offset="100%" stop-color="${TONE.accent}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${ctx.u}-gb" cx="4%" cy="98%" r="52%"><stop offset="0%" stop-color="${TONE.warm}" stop-opacity="0.06"/><stop offset="100%" stop-color="${TONE.warm}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="var(--bg)"/>
  <rect width="${w}" height="${h}" fill="url(#${ctx.u}-dots)"/>
  <rect width="${w}" height="${h}" fill="url(#${ctx.u}-ga)"/>
  <rect width="${w}" height="${h}" fill="url(#${ctx.u}-gb)"/>`;
}

function legendRow(
  xRight: number,
  y: number,
  items: { tone: string; label: string; kind: string; size?: number }[],
) {
  let x = xRight;
  let s = '';
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const it = items[i]!;
    const color = TONE[it.tone] ?? it.tone;
    const size = it.size ?? 9.1;
    const spacing = 0.5;
    const tw = Math.ceil(textW(it.label, size, true, spacing));
    x -= 22 + 6 + tw;
    if (it.kind === 'dash') {
      s += `<path d="M${n(x)} ${n(y - 4)} h22" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="3 5"/>`;
    } else {
      s += `<path d="M${n(x)} ${n(y - 4)} h22" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" opacity=".34"/>`;
      s += `<path d="M${n(x)} ${n(y - 4)} h22" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="2.6 7.4"/>`;
      s += `<circle cx="${n(x + 11)}" cy="${n(y - 4)}" r="3.3" fill="${color}"/>`;
    }
    s += T(x + 28, y, it.label, {
      size,
      weight: 700,
      fill: 'var(--muted)',
      mono: true,
      spacing,
      upper: true,
    });
    x -= 18;
  }
  return s;
}

const LEGEND = [
  { label: 'user plane', tone: 'accent', kind: 'flow' },
  { label: 'control', tone: 'warm', kind: 'dash' },
  { label: 'X2', tone: 'teal', kind: 'dash' },
];

function wideHeader() {
  return (
    T(24, 24, '4G · LTE / EVOLVED PACKET SYSTEM', {
      size: 10.5,
      weight: 700,
      fill: TONE.accent,
      mono: true,
      spacing: 1.4,
    }) + legendRow(876, 24, LEGEND)
  );
}

function narrowHeader() {
  return (
    T(14, 15, '4G · LTE / EPS', {
      size: 9.3,
      weight: 700,
      fill: TONE.accent,
      mono: true,
      spacing: 1.1,
    }) +
    legendRow(468, 15, [
      { label: 'user', tone: 'accent', kind: 'flow', size: 8.4 },
      { label: 'control', tone: 'warm', kind: 'dash', size: 8.4 },
      { label: 'X2', tone: 'teal', kind: 'dash', size: 8.4 },
    ])
  );
}

/* ------------------------------------------------------------------ */
/*  Info cards                                                         */
/* ------------------------------------------------------------------ */

/** Card with a left colour bar, mono kicker and explicit lines. */
function infoCard(
  o: Rect & {
    tone?: string;
    kicker: string;
    lines?: string[];
    lineSize?: number;
    lineGap?: number;
    lineStart?: number;
    kickerAt?: number;
    bg?: string;
    overlayDelay?: number;
    ctx?: Context;
    radius?: number;
  },
) {
  const {
    x,
    y,
    w,
    h,
    tone = 'accent',
    kicker,
    lines = [],
    lineSize = 10,
    lineGap = 15,
    lineStart = 40,
    kickerAt = 21,
    bg = 'var(--bg)',
    overlayDelay,
    ctx,
    radius = 12,
  } = o;
  const color = TONE[tone] ?? tone;
  let s = '<g>';
  s += `<rect x="${n(x)}" y="${n(y + 2.5)}" width="${n(w)}" height="${n(h)}" rx="${radius}" fill="var(--text)" opacity="0.04"/>`;
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${radius}" fill="${bg}" stroke="var(--border)" stroke-width="1.2"/>`;
  s += `<rect x="${n(x + 10)}" y="${n(y + 10)}" width="3.4" height="${n(h - 20)}" rx="1.7" fill="${color}"/>`;
  s += T(x + 22, y + kickerAt, kicker, {
    size: 9.1,
    weight: 700,
    fill: color,
    mono: true,
    spacing: 0.8,
    upper: true,
  });
  lines.forEach((ln, i) => {
    s += T(x + 22, y + lineStart + i * lineGap, ln, {
      size: lineSize,
      weight: 500,
      fill: 'var(--muted)',
    });
  });
  if (ctx && ctx.animate && overlayDelay != null) {
    s += `<rect class="g4-ra" style="animation-delay:${overlayDelay}ms" x="${n(x - 2)}" y="${n(y - 2)}" width="${n(
      w + 4,
    )}" height="${n(h + 4)}" rx="${radius + 2}" fill="none" stroke="${color}" stroke-width="2.4"/>`;
  }
  s += '</g>';
  return s;
}

/** Stat tile: tiny source ref, big value, label and supporting lines. */
function statTile(
  o: Rect & {
    value: string;
    label: string;
    lines?: string[];
    tone?: string;
    ref?: string;
    valueSize?: number;
    labelSize?: number;
    lineSize?: number;
  },
) {
  const {
    x,
    y,
    w,
    h,
    value,
    label,
    lines = [],
    tone = 'accent',
    ref = '',
    valueSize = 20,
    labelSize = 10.4,
    lineSize = 9.6,
  } = o;
  const color = TONE[tone] ?? tone;
  let s = '<g>';
  s += `<rect x="${n(x)}" y="${n(y + 3)}" width="${n(w)}" height="${n(h)}" rx="12" fill="var(--text)" opacity="0.045"/>`;
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="12" fill="var(--bg)" stroke="var(--border)" stroke-width="1.2"/>`;
  s += `<rect x="${n(x)}" y="${n(y + 12)}" width="3.4" height="${n(h - 24)}" rx="1.7" fill="${color}"/>`;
  if (ref) {
    s += T(x + w - 11, y + 14, ref, {
      size: 7.8,
      weight: 600,
      fill: 'var(--muted)',
      anchor: 'end',
      mono: true,
      opacity: 0.9,
    });
  }
  s += T(x + 15, y + 36, value, { size: valueSize, weight: 800, fill: color });
  s += T(x + 15, y + 54, label, { size: labelSize, weight: 700 });
  lines.forEach((ln, i) => {
    s += T(x + 15, y + 69 + i * 14, ln, { size: lineSize, weight: 500, fill: 'var(--muted)' });
  });
  s += '</g>';
  return s;
}

/* ------------------------------------------------------------------ */
/*  Node catalogue                                                     */
/* ------------------------------------------------------------------ */

const WIDE_NODE = {
  ue: {
    x: 24,
    y: 284,
    w: 96,
    h: 96,
    name: 'phone',
    title: 'UE / MS',
    sub: 'handset',
    tone: 'accent',
  },
  enbS: {
    x: 180,
    y: 282,
    w: 124,
    h: 100,
    name: 'tower',
    title: 'eNodeB',
    sub: 'serving cell',
    tone: 'accent',
  },
  enbN: {
    x: 180,
    y: 88,
    w: 124,
    h: 100,
    name: 'tower',
    title: 'eNodeB',
    sub: 'neighbour cell',
    tone: 'accent',
  },
  mme: {
    x: 376,
    y: 100,
    w: 124,
    h: 98,
    name: 'controller',
    title: 'MME',
    sub: 'mobility · control',
    tone: 'warm',
  },
  hss: {
    x: 582,
    y: 100,
    w: 124,
    h: 98,
    name: 'database',
    title: 'HSS',
    sub: 'subscriber · IMS',
    tone: 'warm',
  },
  sgw: {
    x: 376,
    y: 280,
    w: 124,
    h: 98,
    name: 'router',
    title: 'S-GW',
    sub: 'Serving Gateway',
    tone: 'accent',
  },
  pgw: {
    x: 582,
    y: 280,
    w: 124,
    h: 98,
    name: 'gateway',
    title: 'PDN-GW',
    sub: 'PDN Gateway',
    tone: 'accent',
  },
  pdn: {
    x: 762,
    y: 280,
    w: 116,
    h: 98,
    name: 'internet',
    title: 'PDN',
    sub: 'packet data network',
    tone: 'accent',
    subSize: 10.2,
  },
};

const WIDE_ACTIVE = [
  ['ue', 'enbS', 'mme', 'hss', 'sgw', 'pgw', 'pdn'],
  ['enbS', 'enbN', 'mme'],
  ['ue', 'enbS'],
  ['ue', 'enbS'],
  ['ue', 'enbS'],
  ['ue', 'enbS', 'mme', 'hss', 'sgw', 'pgw', 'pdn'],
  ['enbN', 'mme', 'sgw', 'pgw', 'pdn'],
];

const WIDE_DIM = [
  ['enbN'],
  ['hss', 'sgw', 'pgw', 'pdn'],
  ['enbN', 'mme', 'hss', 'sgw', 'pgw', 'pdn'],
  ['enbN', 'mme', 'hss', 'sgw', 'pgw', 'pdn'],
  ['enbN', 'mme', 'hss', 'sgw', 'pgw', 'pdn'],
  ['enbN'],
  ['hss'],
];

/* ------------------------------------------------------------------ */
/*  Wide map (viewBox 0 0 900 600)                                     */
/* ------------------------------------------------------------------ */

function wideMap(ctx: Context, index: number) {
  const { animate } = ctx;
  const hi = new Set(WIDE_ACTIVE[index]);
  const lo = new Set(WIDE_DIM[index]);
  let s = '';

  // Zones
  s += zone({
    x: 152,
    y: 66,
    w: 182,
    h: 342,
    label: 'E-UTRAN',
    labelX: 242,
    labelY: 66,
    active: index === 0 || index === 1,
  });
  s += zone({
    x: 356,
    y: 66,
    w: 374,
    h: 342,
    label: 'EPC · ALL-IP CORE',
    labelX: 438,
    labelY: 66,
    active: index === 0 || index === 5,
  });

  // Link geometry
  const L = {
    radio: 'M 120 332 H 178',
    x2: 'M 242 188 V 280',
    sMme: 'M 304 310 C 340 310 340 166 374 166',
    sSgw: 'M 304 356 H 374',
    nMme: 'M 304 120 H 374',
    nSgw: 'M 304 164 C 340 164 340 310 374 310',
    mmeHss: 'M 500 149 H 580',
    mmeSgw: 'M 438 198 V 280',
    sgwPgw: 'M 500 329 H 580',
    pgwPdn: 'M 706 329 H 760',
    dl: 'M 178 324 C 160 315 140 315 122 324',
    ul: 'M 122 340 C 140 349 160 349 178 340',
  };
  const labels = [];

  if (index === 2) {
    // Air interface: two curved radio links, downlink above / uplink below.
    s += link(ctx, { id: 'dl', d: L.dl, tone: 'accent', packets: 2, pktR: 4.6 });
    s += link(ctx, { id: 'ul', d: L.ul, tone: 'violet', packets: 2, pktR: 4.6 });
    labels.push(
      T(150, 304, 'DL', {
        size: 8.8,
        weight: 700,
        fill: TONE.accent,
        anchor: 'middle',
        mono: true,
        spacing: 0.6,
      }),
    );
    labels.push(
      T(150, 365, 'UL', {
        size: 8.8,
        weight: 700,
        fill: TONE.violet,
        anchor: 'middle',
        mono: true,
        spacing: 0.6,
      }),
    );
  } else if (index === 6) {
    // Handoff: old radio link fades, neighbour radio link takes over.
    s += link(ctx, { id: 'radio', d: L.radio, active: false, opacity: 0.3 });
    s += radioWaves(180, 332, [16, 26, 36], 'accent', false, ctx);
  } else {
    const radioTone = index === 3 || index === 4 ? 'violet' : 'accent';
    const radioPkts = index === 4 ? 2 : index === 3 ? 1 : 2;
    s += link(ctx, { id: 'radio', d: L.radio, tone: radioTone, packets: radioPkts, pktR: 4.8 });
    s += radioWaves(180, 332, [16, 26, 36], 'accent', true, ctx);
  }

  // X2
  const x2Active = index === 1 || index === 6;
  s += link(ctx, {
    id: 'x2',
    d: L.x2,
    tone: 'teal',
    active: x2Active,
    dashed: true,
    packets: 2,
    pktR: 4.6,
  });
  labels.push(
    pill(242, 235, 'X2', {
      tone: x2Active ? 'teal' : 'muted',
      size: 8.8,
      h: 18,
      px: 8,
      anchor: 'middle',
      bg: 'var(--bg)',
      opacity: x2Active ? 1 : 0.8,
    }),
  );

  // Control plane links
  const mmeLinkActive = index === 1 || index === 5;
  const hssActive = index === 5;
  const mmeSgwActive = index === 5 || index === 6;
  if (index !== 6) {
    s += link(ctx, {
      id: 'sMme',
      d: L.sMme,
      tone: 'warm',
      active: mmeLinkActive,
      dashed: true,
      packets: 2,
      pktR: 4.6,
    });
    labels.push(linkLabel(339, 238, 'control', 'warm', mmeLinkActive));
    s += link(ctx, {
      id: 'sSgw',
      d: L.sSgw,
      tone: 'accent',
      active: index === 0 || index === 5,
      packets: 2,
      pktR: 4.6,
    });
    labels.push(linkLabel(339, 342, 'user data', 'accent', index === 0 || index === 5));
    s += link(ctx, {
      id: 'nMme',
      d: L.nMme,
      tone: 'warm',
      active: false,
      dashed: true,
      opacity: 0.7,
    });
    labels.push(linkLabel(339, 106, 'control', 'warm', false, 0.85));
  } else {
    // Serving cell user link is fading out; neighbour links are live.
    s += link(ctx, { id: 'sSgw', d: L.sSgw, tone: 'accent', active: false, opacity: 0.32 });
    s += link(ctx, {
      id: 'nMme',
      d: L.nMme,
      tone: 'warm',
      active: true,
      dashed: true,
      packets: 2,
      pktR: 4.6,
    });
    labels.push(linkLabel(339, 106, 'control', 'warm', true));
    s += link(ctx, { id: 'nSgw', d: L.nSgw, tone: 'accent', active: true, packets: 2, pktR: 4.6 });
    labels.push(linkLabel(339, 238, 'user data', 'accent', true));
  }

  s += link(ctx, {
    id: 'mmeHss',
    d: L.mmeHss,
    tone: 'warm',
    active: hssActive,
    dashed: true,
    packets: 2,
    pktR: 4.6,
  });
  labels.push(linkLabel(540, 135, 'subscriber', 'warm', hssActive));
  s += link(ctx, {
    id: 'mmeSgw',
    d: L.mmeSgw,
    tone: 'warm',
    active: mmeSgwActive,
    dashed: true,
    packets: 1,
    pktR: 4.6,
  });
  labels.push(linkLabel(438, 239, 'control', 'warm', mmeSgwActive));

  // User plane links
  const userActive = index === 0 || index === 5 || index === 6;
  s += link(ctx, {
    id: 'sgwPgw',
    d: L.sgwPgw,
    tone: 'accent',
    active: userActive,
    packets: 2,
    pktR: 4.6,
  });
  labels.push(linkLabel(540, 315, 'user data', 'accent', userActive));
  s += link(ctx, {
    id: 'pgwPdn',
    d: L.pgwPdn,
    tone: 'accent',
    active: userActive,
    packets: 2,
    pktR: 4.6,
  });
  labels.push(linkLabel(733, 315, 'IP data', 'accent', userActive));

  s += labels.join('');

  // Step 6 handoff choreography: dashed travel path + moving UE puck + neighbour radio waves.
  if (index === 6) {
    const travel = 'M 114 298 C 84 232 90 142 132 142';
    const travelId = `${ctx.u}-travel`;
    s += `<path id="${travelId}" d="${travel}" fill="none" stroke="${TONE.teal}" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="4 5" opacity="0.75"/>`;
    s += `<path d="${arrowPath(travel, 8)}" fill="${TONE.teal}" opacity="0.85"/>`;
    s += pill(60, 242, 'UE moves', {
      tone: 'teal',
      size: 8.4,
      h: 18,
      px: 7,
      anchor: 'middle',
      bg: 'var(--bg)',
    });
    s += radioWaves(180, 142, [18, 28, 38], 'accent', true, ctx);
    if (animate) {
      s += `<g><circle r="13" fill="var(--panel)" stroke="${TONE.teal}" stroke-width="2"/><g style="color:${TONE.teal}">${icon(
        'phone',
        0,
        0,
        17,
      )}</g><animateMotion data-motion="free" data-phase="0.2200" dur="${ctx.slow.toFixed(
        2,
      )}s" begin="${(-ctx.slow * 0.22).toFixed(
        2,
      )}s" repeatCount="indefinite" rotate="0"><mpath href="#${travelId}"/></animateMotion></g>`;
    } else {
      s += `<g><circle cx="132" cy="142" r="13" fill="var(--panel)" stroke="${TONE.teal}" stroke-width="2"/><g style="color:${TONE.teal}">${icon(
        'phone',
        132,
        142,
        17,
      )}</g></g>`;
    }
    s += T(132, 168, 'UE', {
      size: 9.6,
      weight: 700,
      fill: TONE.accent,
      anchor: 'middle',
      mono: true,
      spacing: 0.6,
    });
  }

  // Nodes
  for (const key of Object.keys(WIDE_NODE)) {
    const base = WIDE_NODE[key as keyof typeof WIDE_NODE];
    const overrides: { sub?: string } = {};
    if (index === 6 && key === 'enbN') overrides.sub = 'new serving cell';
    if (index === 6 && key === 'enbS') overrides.sub = 'old cell';
    s += tile({
      ...base,
      ...overrides,
      active: hi.has(key),
      dim: lo.has(key),
      ghost: index === 6 && key === 'enbS',
    });
  }

  // In-map badge inside E-UTRAN (flat radio edge)
  const noBsc = index === 1;
  s += pill(242, 395, 'no BSC / no RNC', {
    tone: noBsc ? 'warm' : 'muted',
    size: 8.2,
    h: 18,
    px: 8,
    anchor: 'middle',
    bg: 'var(--bg)',
    opacity: noBsc ? 1 : 0.85,
  });

  return s;
}

/* ------------------------------------------------------------------ */
/*  Wide dock (viewBox 0 0 900 600, tray at y 436–588)                 */
/* ------------------------------------------------------------------ */

function wideDock(ctx: Context, index: number) {
  const { animate, dur } = ctx;
  const X = 24;
  const Y = 436;
  const W = 852;
  const H = 152;
  const meta = [
    {
      kicker: 'EVOLVED PACKET SYSTEM · TWO HALVES, ALL-IP',
      ref: 'LTE.pdf pp. 3–4 · 2G/3G slide p. 3',
    },
    { kicker: 'E-UTRAN · ONE RADIO NODE, MORE JOBS', ref: 'LTE.pdf pp. 3–4 · 2G/3G slide p. 25' },
    { kicker: 'AIR INTERFACE · OFDMA DOWN, SC-FDMA UP', ref: 'LTE.pdf pp. 5–6' },
    { kicker: 'RANDOM ACCESS · ALIGNING THE UPLINK', ref: 'LTE.pdf p. 9' },
    { kicker: 'UPLINK SCHEDULING · A GRANT EVERY 1 MS', ref: 'LTE.pdf pp. 10–11' },
    { kicker: 'EVOLVED PACKET CORE · CONTROL vs USER PLANE', ref: 'LTE.pdf pp. 3–4' },
    { kicker: 'MOBILITY · X2 HANDOFF, DRX AND REUSE', ref: 'LTE.pdf pp. 9, 11–12' },
  ][index]!;

  let s = '';
  s += `<rect x="${X}" y="${Y + 4}" width="${W}" height="${H}" rx="16" fill="var(--text)" opacity="0.05"/>`;
  s += `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="16" fill="var(--panel)" stroke="var(--border)" stroke-width="1.3"/>`;
  s += T(44, 461, meta.kicker, {
    size: 9.6,
    weight: 700,
    fill: TONE.accent,
    mono: true,
    spacing: 1.2,
    upper: true,
  });
  s += T(856, 461, meta.ref, {
    size: 8.8,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'end',
    mono: true,
  });

  if (index === 0) {
    s += T(44, 500, 'EPS = E-UTRAN + EPC', { size: 17, weight: 700 });
    s += T(44, 521, 'E-UTRAN: one node type — the eNodeB', {
      size: 10.6,
      weight: 500,
      fill: 'var(--muted)',
    });
    s += T(44, 538, 'EPC: fully IP-based core — MME, S-GW, PDN-GW, HSS', {
      size: 10.6,
      weight: 500,
      fill: 'var(--muted)',
    });
    s += pill(44, 560, 'eNodeB only', { tone: 'accent', size: 9.2, h: 22, px: 9 });
    s += pill(131, 560, 'all-IP core', { tone: 'accent', size: 9.2, h: 22, px: 9 });
    s += pill(214, 560, 'no BSC / no RNC', { tone: 'warm', size: 9.2, h: 22, px: 9 });
    s += statTile({
      x: 360,
      y: 472,
      w: 158,
      h: 92,
      value: '2010',
      label: '4G · all-IP LTE',
      lines: ['OFDMA · 100 Mbps+', 'flat all-IP network'],
      ref: '2G/3G p.3, 28',
      valueSize: 24,
    });
    s += statTile({
      x: 530,
      y: 472,
      w: 158,
      h: 92,
      value: '1.4–20 MHz',
      label: 'channel bandwidth',
      lines: ['6–100 resource blocks', 'RB: 180 kHz × 0.5 ms'],
      ref: 'LTE p.5',
      valueSize: 18.5,
    });
    s += statTile({
      x: 700,
      y: 472,
      w: 156,
      h: 92,
      value: '326.4 Mbps',
      label: 'FDD downlink peak · 64 QAM',
      lines: ['4×4 MIMO · SISO 100 Mbps', '2×2 MIMO: 172.8 Mbps'],
      ref: 'LTE p.2',
      valueSize: 18.5,
    });
  } else if (index === 1) {
    const cards = [
      {
        tone: 'accent',
        kicker: '01 · SELECTS THE MME',
        lines: [
          'The eNodeB chooses which MME',
          'will serve the handset — one of',
          'the jobs it takes on now that',
          'there is no RNC or BSC above it.',
        ],
      },
      {
        tone: 'warm',
        kicker: '02 · RRM FUNCTIONS',
        lines: [
          'Radio resource management',
          '(RRM) runs in the eNodeB itself.',
          'No BSC or RNC sits above it, so',
          'the radio edge is flat.',
        ],
      },
      {
        tone: 'teal',
        kicker: '03 · HANDLING MOBILITY',
        lines: [
          'Mobility is handled at the eNodeB.',
          'Neighbouring eNodeBs connect',
          'over the X2 interface and',
          'negotiate whether the MS hands off.',
        ],
      },
    ];
    cards.forEach((c, i) => {
      s += infoCard({
        x: 44 + i * 276,
        y: 470,
        w: 264,
        h: 98,
        tone: c.tone,
        kicker: c.kicker,
        lines: c.lines,
        lineSize: 10.3,
        lineGap: 15,
        lineStart: 42,
        ctx,
      });
    });
  } else if (index === 2) {
    // Mini resource grid: 12 subcarriers × 12 columns; 2 columns = 0.5 ms = 1 RB.
    s += T(44, 493, 'RESOURCE BLOCK · 180 kHz × 0.5 ms', {
      size: 9.2,
      weight: 700,
      fill: TONE.accent,
      mono: true,
      spacing: 0.8,
      upper: true,
    });
    const gx = 48;
    const gy = 504;
    const cw = 10;
    const ch = 5;
    let grid = '';
    for (let r = 0; r < 12; r += 1) {
      for (let c = 0; c < 12; c += 1) {
        grid += `<rect x="${gx + c * cw}" y="${gy + r * ch}" width="${cw - 1.2}" height="${ch - 1.2}" rx="1" fill="var(--border)" opacity="0.62"/>`;
      }
    }
    s += grid;
    const hl = `<rect x="${gx + 40}" y="${gy - 2}" width="${cw * 2 - 1.2}" height="${ch * 12 + 1.2}" rx="3.5" fill="${TONE.accent}" fill-opacity="0.16" stroke="${TONE.accent}" stroke-width="1.8"/>`;
    if (animate) {
      s += hl.replace(
        '/>',
        `><animate attributeName="x" values="${gx + 0};${gx + 20};${gx + 40};${gx + 60};${gx + 80};${gx + 100}" dur="${ctx.slow.toFixed(
          2,
        )}s" repeatCount="indefinite" calcMode="discrete"/></rect>`,
      );
    } else {
      s += hl;
    }
    s += T(180, 515, '12 subcarriers × 15 kHz', { size: 10.4, weight: 700 });
    s += T(180, 531, '= 180 kHz wide (one RB)', { size: 9.5, weight: 500, fill: 'var(--muted)' });
    s += T(180, 546, '2 columns = 0.5 ms long', { size: 9.5, weight: 500, fill: 'var(--muted)' });
    s += T(180, 561, 'channel: 1.4–20 MHz → 6–100 RBs', {
      size: 9.5,
      weight: 500,
      fill: 'var(--muted)',
    });
    s += infoCard({
      x: 364,
      y: 474,
      w: 240,
      h: 92,
      tone: 'accent',
      kicker: '↓ DOWNLINK',
      lines: ['OFDMA shares subcarriers', 'and symbol times across users.'],
      lineSize: 10.2,
      lineGap: 15,
      lineStart: 66,
      ctx,
    });
    s += T(386, 519, 'OFDMA', { size: 19, weight: 700, fill: 'var(--text)' });
    s += infoCard({
      x: 616,
      y: 474,
      w: 240,
      h: 92,
      tone: 'violet',
      kicker: '↑ UPLINK',
      lines: ['Chosen to avoid high peak-to-average', 'power ratio (PAPR) in the handset.'],
      lineSize: 10.2,
      lineGap: 15,
      lineStart: 66,
      ctx,
    });
    s += T(638, 519, 'SC-FDMA', { size: 19, weight: 700, fill: 'var(--text)' });
  } else if (index === 3) {
    const cards = [
      {
        tone: 'violet',
        title: ['PREAMBLE'],
        body: ['UE sends a shared preamble', 'with a guard period.'],
        start: 43,
      },
      {
        tone: 'accent',
        title: ['TIMING ADVANCE +', 'UL RESOURCE'],
        body: [
          "eNodeB estimates the UE's",
          'timing and replies with the',
          'correction and a resource.',
        ],
        start: 49,
      },
      {
        tone: 'violet',
        title: ['IDENTITY + DATA'],
        body: ['UE sends its identity in the', 'allocated resource, plus data.'],
        start: 43,
      },
      {
        tone: 'accent',
        title: ['ECHO IDENTITY'],
        body: [
          'eNodeB echoes the identity;',
          'a mismatch repeats the',
          'procedure. Backoff reduces',
          'contention.',
        ],
        start: 39,
      },
    ];
    cards.forEach((c, i) => {
      const x = 44 + i * 208;
      const y = 472;
      const w = 190;
      const h = 88;
      const color = TONE[c.tone];
      let cs = '<g>';
      cs += `<rect x="${x}" y="${y + 2.5}" width="${w}" height="${h}" rx="12" fill="var(--text)" opacity="0.04"/>`;
      cs += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="var(--bg)" stroke="var(--border)" stroke-width="1.2"/>`;
      cs += `<rect x="${x + 9}" y="${y + 11}" width="3.2" height="${h - 22}" rx="1.6" fill="${color}"/>`;
      cs += `<circle cx="${x + 27}" cy="${y + 21}" r="8.6" fill="${color}"/>`;
      cs += T(x + 27, y + 24.3, String(i + 1), {
        size: 9.6,
        weight: 800,
        fill: 'var(--bg)',
        anchor: 'middle',
        mono: true,
      });
      c.title.forEach((ln, k) => {
        cs += T(x + 41, y + 23.5 + k * 11, ln, {
          size: 8.8,
          weight: 700,
          fill: color,
          mono: true,
          spacing: 0.5,
        });
      });
      c.body.forEach((ln, k) => {
        cs += T(x + 13, y + c.start + k * 13.4, ln, {
          size: 10,
          weight: 500,
          fill: 'var(--muted)',
        });
      });
      if (animate) {
        cs += `<rect class="g4-ra" style="animation-delay:${(i * dur) / 4}ms" x="${x - 2}" y="${y - 2}" width="${
          w + 4
        }" height="${h + 4}" rx="14" fill="none" stroke="${color}" stroke-width="2.4"/>`;
      }
      cs += '</g>';
      s += cs;
      if (i < 3) {
        const ax = x + w + 9;
        s += `<path d="M${ax - 4} ${y + 44} h8 m-3 -3.4 3.4 3.4 -3.4 3.4" fill="none" stroke="var(--muted)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.7"/>`;
      }
    });
    s += T(
      44,
      580,
      'After an inter-eNodeB handoff, RA is imminent — contention-free RA is possible with a unique preamble assigned to the MS.',
      {
        size: 9.2,
        weight: 500,
        fill: 'var(--muted)',
      },
    );
  } else if (index === 4) {
    const rows = [
      {
        tone: 'violet',
        title: 'SR bit → eNodeB',
        sub: 'via random access or a dedicated SR on the PUCCH',
      },
      {
        tone: 'violet',
        title: 'Buffer status report',
        sub: 'sent in the first allocated resource — how much data is waiting',
      },
      {
        tone: 'accent',
        title: 'Allocation every 1 ms',
        sub: 'eNodeB allocates per sub-frame; the scheduler handles QoS',
      },
    ];
    rows.forEach((r, i) => {
      const yc = 492 + i * 32;
      s += `<circle cx="56" cy="${yc - 4}" r="9.6" fill="${TONE[r.tone]}"/>`;
      s += T(56, yc - 0.6, String(i + 1), {
        size: 9.8,
        weight: 800,
        fill: 'var(--bg)',
        anchor: 'middle',
        mono: true,
      });
      s += T(74, yc, r.title, { size: 10.8, weight: 700 });
      s += T(74, yc + 15.5, r.sub, { size: 9.6, weight: 500, fill: 'var(--muted)' });
    });
    s += T(430, 492, '1 FRAME = 10 SUB-FRAMES = 10 MS', {
      size: 9.2,
      weight: 700,
      fill: 'var(--muted)',
      mono: true,
      spacing: 0.6,
      upper: true,
    });
    const bx = 430;
    const by = 502;
    const cellW = 38;
    const cellH = 36;
    let bar = '';
    for (let i = 0; i < 10; i += 1) {
      const cx = bx + i * cellW;
      bar += `<rect x="${cx + 1}" y="${by}" width="${cellW - 2}" height="${cellH}" rx="6" fill="var(--bg)" stroke="var(--border)" stroke-width="1.2"/>`;
      bar += T(cx + cellW / 2, by + 21.5, String(i + 1), {
        size: 8.6,
        weight: 600,
        fill: 'var(--muted)',
        anchor: 'middle',
        mono: true,
      });
    }
    s += bar;
    const hlStart = bx + 2 * cellW + 1;
    const hlW = cellW - 2;
    if (animate) {
      const vals = Array.from({ length: 10 }, (_, i) => bx + i * cellW + 1).join(';');
      s += `<rect x="${hlStart}" y="${by}" width="${hlW}" height="${cellH}" rx="6" fill="${TONE.accent}" fill-opacity="0.16" stroke="${TONE.accent}" stroke-width="2"><animate attributeName="x" values="${vals}" dur="${ctx.slow.toFixed(
        2,
      )}s" repeatCount="indefinite" calcMode="discrete"/></rect>`;
    } else {
      s += `<rect x="${hlStart}" y="${by}" width="${hlW}" height="${cellH}" rx="6" fill="${TONE.accent}" fill-opacity="0.16" stroke="${TONE.accent}" stroke-width="2"/>`;
    }
    s += pill(834, 520, 'QoS', { tone: 'accent', size: 9.4, h: 22, px: 10, anchor: 'middle' });
    s += T(430, 556, '1 sub-frame = 2 slots = 1 ms', {
      size: 9.6,
      weight: 600,
      fill: 'var(--muted)',
    });
    s += T(430, 572, 'Every sub-frame, the eNodeB makes a fresh allocation.', {
      size: 9.3,
      weight: 500,
      fill: 'var(--muted)',
    });
  } else if (index === 5) {
    s += infoCard({
      x: 44,
      y: 474,
      w: 386,
      h: 92,
      tone: 'warm',
      kicker: 'CONTROL PLANE · MME + HSS',
      lines: [
        'MME — pages eNodeBs, security, idle-state mobility',
        'HSS — Home Subscriber Server, shown as part of IMS',
        'MME is like the SGSN; the eNodeB selects the MME',
      ],
      lineSize: 10,
      lineGap: 15.5,
      lineStart: 43,
      ctx,
    });
    s += infoCard({
      x: 442,
      y: 474,
      w: 258,
      h: 92,
      tone: 'accent',
      kicker: 'USER PLANE · S-GW + PDN-GW',
      lines: [
        'S-GW — terminates the user plane',
        'S-GW — switches user plane for mobility',
        'PDN-GW — Packet Data Network Gateway',
      ],
      lineSize: 9.7,
      lineGap: 15.5,
      lineStart: 43,
      ctx,
    });
    s += infoCard({
      x: 712,
      y: 474,
      w: 144,
      h: 92,
      tone: 'violet',
      kicker: 'IMS',
      lines: ['HSS is part of IMS.', 'Voice and real-time', 'applications use IMS.'],
      lineSize: 9.5,
      lineGap: 15.5,
      lineStart: 43,
      ctx,
    });
  } else if (index === 6) {
    const cards = [
      {
        tone: 'teal',
        kicker: 'X2 HANDOFF',
        lines: [
          'Neighbouring eNodeBs connect',
          'over X2 and negotiate whether',
          'the MS must hand off.',
        ],
        start: 40,
      },
      {
        tone: 'warm',
        kicker: 'RA AFTER HANDOFF',
        lines: [
          'An inter-eNodeB handoff makes',
          'RA imminent; contention-free',
          'RA with a unique preamble',
          'is possible.',
        ],
        start: 38,
        gap: 12.5,
        size: 9.3,
      },
      {
        tone: 'warm',
        kicker: 'SWITCH & IDLE',
        lines: [
          'S-GW switches the user plane',
          'for mobility; MME handles',
          'idle-state mobility.',
        ],
        start: 40,
      },
      {
        tone: 'accent',
        kicker: 'DRX · BATTERY SAVING',
        lines: ['The MS checks the paging', 'channel once every DRX cycle', 'to save battery.'],
        start: 40,
      },
    ];
    cards.forEach((c, i) => {
      s += infoCard({
        x: 44 + i * 208,
        y: 472,
        w: 190,
        h: 88,
        tone: c.tone,
        kicker: c.kicker,
        lines: c.lines,
        lineSize: c.size ?? 9.5,
        lineGap: c.gap ?? 13,
        lineStart: c.start,
        ctx,
      });
    });
    s += T(
      44,
      580,
      'Frequency reuse of 1 is possible at the centre of a cell; some frequency management is essential at cell edges.',
      {
        size: 9.2,
        weight: 500,
        fill: 'var(--muted)',
      },
    );
  }

  return s;
}

/* ------------------------------------------------------------------ */
/*  Narrow map (viewBox 0 0 480 400)                                   */
/* ------------------------------------------------------------------ */

const NARROW_ACTIVE = [
  ['ue', 'enbL', 'mme', 'hss', 'sgw', 'pgw', 'pdn'],
  ['ue', 'enbL', 'enbR', 'mme'],
  ['ue', 'enbL'],
  ['ue', 'enbL'],
  ['ue', 'enbL'],
  ['ue', 'enbL', 'mme', 'hss', 'sgw', 'pgw', 'pdn'],
  ['ue', 'enbL', 'mme', 'sgw', 'pgw', 'pdn'],
];

const NARROW_DIM = [
  ['enbR'],
  ['hss', 'sgw', 'pgw', 'pdn'],
  ['enbR', 'mme', 'hss', 'sgw', 'pgw', 'pdn'],
  ['enbR', 'mme', 'hss', 'sgw', 'pgw', 'pdn'],
  ['enbR', 'mme', 'hss', 'sgw', 'pgw', 'pdn'],
  ['enbR'],
  ['hss'],
];

function narrowMap(ctx: Context, index: number) {
  const hi = new Set(NARROW_ACTIVE[index]);
  const lo = new Set(NARROW_DIM[index]);
  const handoff = index === 6;
  let s = '';

  // Zones
  s += zone({
    x: 8,
    y: 32,
    w: 464,
    h: 90,
    label: 'E-UTRAN',
    labelX: 58,
    labelY: 32,
    active: index === 0 || index === 1,
  });
  s += zone({
    x: 38,
    y: 132,
    w: 338,
    h: 106,
    label: 'EPC · ALL-IP CORE',
    labelX: 118,
    labelY: 238,
    active: index === 0 || index === 5,
  });

  // Geometry
  const L = {
    radio: 'M 80 76 H 114',
    dl: 'M 112 73 Q 97 63 82 73',
    ul: 'M 82 79 Q 97 89 112 79',
    x2: 'M 210 76 H 238',
    wrap: 'M 128 116 C 72 116 20 126 20 172 V 190 C 20 200 28 204 40 204 H 44',
    enbMme: 'M 158 116 C 158 130 140 131 140 144',
    mmeHss: 'M 190 164 H 214',
    mmeSgw: 'M 118 182 V 186',
    sgwPgw: 'M 190 206 H 214',
    pgwPdn: 'M 360 206 H 390',
  };

  // Radio link
  if (index === 2) {
    s += link(ctx, { id: 'dl', d: L.dl, tone: 'accent', packets: 1, pktR: 4.2 });
    s += link(ctx, { id: 'ul', d: L.ul, tone: 'violet', packets: 1, pktR: 4.2 });
  } else {
    const radioTone = index === 3 || index === 4 ? 'violet' : 'accent';
    s += link(ctx, { id: 'radio', d: L.radio, tone: radioTone, packets: 2, pktR: 4.4 });
    s += radioWaves(114, 76, [13, 21, 29], 'accent', true, ctx);
  }

  // X2
  const x2Active = index === 1 || handoff;
  s += link(ctx, {
    id: 'x2',
    d: L.x2,
    tone: 'teal',
    active: x2Active,
    dashed: true,
    packets: 2,
    pktR: 4,
    arrow: true,
  });
  s += pill(224, 59, 'X2', {
    tone: x2Active ? 'teal' : 'muted',
    size: 8.2,
    h: 16,
    px: 7,
    anchor: 'middle',
    bg: 'var(--bg)',
    opacity: x2Active ? 1 : 0.8,
  });

  // Control links
  const mmeActive = index === 1 || index === 5 || handoff;
  const hssActive = index === 5;
  s += link(ctx, {
    id: 'enbMme',
    d: L.enbMme,
    tone: 'warm',
    active: mmeActive,
    dashed: true,
    packets: 2,
    pktR: 4,
  });
  s += link(ctx, {
    id: 'mmeHss',
    d: L.mmeHss,
    tone: 'warm',
    active: hssActive,
    dashed: true,
    packets: 2,
    pktR: 4,
  });
  s += link(ctx, {
    id: 'mmeSgw',
    d: L.mmeSgw,
    tone: 'warm',
    active: index === 5 || handoff,
    dashed: true,
    arrow: false,
    width: 2.2,
  });

  // User links
  const userActive = index === 0 || index === 5 || handoff;
  s += link(ctx, {
    id: 'wrap',
    d: L.wrap,
    tone: 'accent',
    active: userActive,
    packets: 2,
    pktR: 4.4,
  });
  s += link(ctx, {
    id: 'sgwPgw',
    d: L.sgwPgw,
    tone: 'accent',
    active: userActive,
    packets: 2,
    pktR: 4,
  });
  s += link(ctx, {
    id: 'pgwPdn',
    d: L.pgwPdn,
    tone: 'accent',
    active: userActive,
    packets: 2,
    pktR: 4,
  });

  // Nodes: phone
  s += miniTile({
    x: 10,
    y: 42,
    w: 70,
    h: 68,
    name: 'phone',
    title: 'UE / MS',
    sub: 'handset',
    tone: 'accent',
    active: hi.has('ue'),
    badge: 28,
    iconSize: 19,
    iconCy: 65,
    titleSize: 13,
    subSize: 9.4,
    titleY: 92,
    subY: 104,
  });

  // eNodeB left slot: serving cell, or the neighbour (new cell) during handoff.
  s += miniTile({
    x: 114,
    y: 36,
    w: 96,
    h: 80,
    name: 'tower',
    title: 'eNodeB',
    sub: handoff ? 'new cell' : 'serving cell',
    tone: 'accent',
    active: hi.has('enbL'),
    badge: 34,
    iconSize: 23,
    iconCy: 63,
    titleSize: 14.5,
    subSize: 10,
    titleY: 95,
    subY: 108.5,
  });

  // eNodeB right slot: neighbour cell, or the old serving cell ghosted during handoff.
  s += miniTile({
    x: 238,
    y: 36,
    w: 96,
    h: 80,
    name: 'tower',
    title: 'eNodeB',
    sub: handoff ? 'old cell' : 'neighbour',
    tone: handoff ? 'muted' : 'accent',
    active: !handoff && hi.has('enbR'),
    ghost: handoff,
    badge: 34,
    iconSize: 23,
    iconCy: 63,
    titleSize: 14.5,
    subSize: 10,
    titleY: 95,
    subY: 108.5,
  });

  // Note beside the radio row
  if (handoff) {
    s += T(346, 68, 'X2 handoff', { size: 11.6, weight: 700, fill: TONE.teal });
    s += T(346, 84, 'negotiated by', { size: 9.4, weight: 500, fill: 'var(--muted)' });
    s += T(346, 97, 'eNodeBs', { size: 9.4, weight: 500, fill: 'var(--muted)' });
  } else {
    s += T(346, 68, 'one radio node', { size: 9.4, weight: 500, fill: 'var(--muted)' });
    s += T(346, 84, 'eNodeB only', { size: 12, weight: 700 });
    s += T(346, 98, 'no BSC / no RNC', { size: 9, weight: 500, fill: 'var(--muted)' });
  }

  // EPC cards
  s += rowTile({
    x: 46,
    y: 146,
    w: 144,
    h: 36,
    name: 'controller',
    title: 'MME',
    sub: 'mobility · control',
    tone: 'warm',
    active: hi.has('mme'),
    dim: lo.has('mme'),
  });
  s += rowTile({
    x: 216,
    y: 146,
    w: 144,
    h: 36,
    name: 'database',
    title: 'HSS',
    sub: 'subscriber · IMS',
    tone: 'warm',
    active: hi.has('hss'),
    dim: lo.has('hss'),
  });
  s += rowTile({
    x: 46,
    y: 188,
    w: 144,
    h: 36,
    name: 'router',
    title: 'S-GW',
    sub: 'Serving Gateway',
    tone: 'accent',
    active: hi.has('sgw'),
    dim: lo.has('sgw'),
  });
  s += rowTile({
    x: 216,
    y: 188,
    w: 144,
    h: 36,
    name: 'gateway',
    title: 'PDN-GW',
    sub: 'PDN Gateway',
    tone: 'accent',
    active: hi.has('pgw'),
    dim: lo.has('pgw'),
  });

  // PDN endpoint
  const pdnColor = TONE.accent;
  s += `<g class="g4-node g4-fade"${lo.has('pdn') ? ' opacity="0.55"' : ''}>`;
  s += `<rect x="392" y="149" width="78" height="78" rx="12" fill="${hi.has('pdn') ? mix(pdnColor, 8) : 'var(--panel)'}" stroke="${
    hi.has('pdn') ? pdnColor : 'var(--border)'
  }" stroke-width="${hi.has('pdn') ? 2 : 1.3}"/>`;
  s += `<rect x="416" y="156" width="30" height="30" rx="9" fill="${mix(pdnColor, 8)}" stroke="${mix(pdnColor, 22, 'var(--border)')}" stroke-width="1"/>`;
  s += `<g style="color:${pdnColor}">${icon('internet', 431, 171, 21)}</g>`;
  s += T(431, 199, 'PDN', { size: 13.5, weight: 700, anchor: 'middle' });
  s += T(431, 210, 'packet data', {
    size: 8.6,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'middle',
  });
  s += T(431, 220, 'network', { size: 8.6, weight: 600, fill: 'var(--muted)', anchor: 'middle' });
  s += '</g>';

  return s;
}

/* ------------------------------------------------------------------ */
/*  Narrow dock (viewBox 0 0 480 400, tray at y 260–394)               */
/* ------------------------------------------------------------------ */

function narrowDock(ctx: Context, index: number) {
  const { animate, dur } = ctx;
  const meta = [
    { kicker: 'EPS · TWO HALVES, ALL-IP', ref: 'LTE pp. 3–4' },
    { kicker: 'E-UTRAN · ONE NODE, MORE JOBS', ref: 'LTE pp. 3–4' },
    { kicker: 'AIR INTERFACE · OFDMA / SC-FDMA', ref: 'LTE pp. 5–6' },
    { kicker: 'RANDOM ACCESS · 4 MESSAGES', ref: 'LTE p. 9' },
    { kicker: 'SCHEDULING · EVERY 1 MS', ref: 'LTE pp. 10–11' },
    { kicker: 'EPC · CONTROL vs USER PLANE', ref: 'LTE pp. 3–4' },
    { kicker: 'MOBILITY · X2, DRX & REUSE', ref: 'LTE pp. 9, 11–12' },
  ][index]!;

  let s = '';
  s += `<rect x="10" y="264" width="460" height="134" rx="14" fill="var(--text)" opacity="0.05"/>`;
  s += `<rect x="10" y="260" width="460" height="134" rx="14" fill="var(--panel)" stroke="var(--border)" stroke-width="1.3"/>`;
  s += T(24, 278, meta.kicker, {
    size: 8.8,
    weight: 700,
    fill: TONE.accent,
    mono: true,
    spacing: 0.9,
    upper: true,
  });
  s += T(456, 278, meta.ref, {
    size: 8.2,
    weight: 600,
    fill: 'var(--muted)',
    anchor: 'end',
    mono: true,
  });

  if (index === 0) {
    s += statTile({
      x: 22,
      y: 288,
      w: 142,
      h: 94,
      value: '2010',
      label: '4G · all-IP LTE',
      lines: ['OFDMA · 100 Mbps+', 'flat all-IP network'],
      valueSize: 19,
      labelSize: 10,
      lineSize: 8.9,
    });
    s += statTile({
      x: 168,
      y: 288,
      w: 142,
      h: 94,
      value: '1.4–20 MHz',
      label: 'channel bandwidth',
      lines: ['6–100 resource blocks', 'RB: 180 kHz × 0.5 ms'],
      valueSize: 16.5,
      labelSize: 10,
      lineSize: 8.9,
    });
    s += statTile({
      x: 314,
      y: 288,
      w: 142,
      h: 94,
      value: '326.4 Mbps',
      label: 'FDD downlink peak',
      lines: ['64 QAM · 4×4 MIMO', 'SISO: 100 Mbps'],
      valueSize: 16.5,
      labelSize: 10,
      lineSize: 8.9,
    });
  } else if (index === 1) {
    const rows = [
      {
        tone: 'accent',
        title: 'Selects the MME',
        sub: 'eNodeB chooses the MME — no BSC or RNC above it',
      },
      {
        tone: 'accent',
        title: 'RRM functions',
        sub: 'radio resource management runs in the eNodeB',
      },
      {
        tone: 'teal',
        title: 'Handling mobility',
        sub: 'neighbouring eNodeBs negotiate handoff over X2',
      },
    ];
    rows.forEach((r, i) => {
      const yc = 306 + i * 31;
      s += `<circle cx="34" cy="${yc - 4}" r="9.4" fill="${TONE[r.tone]}"/>`;
      s += T(34, yc - 0.6, String(i + 1), {
        size: 9.4,
        weight: 800,
        fill: 'var(--bg)',
        anchor: 'middle',
        mono: true,
      });
      s += T(52, yc, r.title, { size: 11.6, weight: 700 });
      s += T(52, yc + 14, r.sub, { size: 9.2, weight: 500, fill: 'var(--muted)' });
    });
  } else if (index === 2) {
    // 12 × 12 resource grid on the left
    const gx = 22;
    const gy = 310;
    const cw = 6;
    const ch = 5;
    let grid = '';
    for (let r = 0; r < 12; r += 1) {
      for (let c = 0; c < 12; c += 1) {
        grid += `<rect x="${gx + c * cw}" y="${gy + r * ch}" width="${cw - 1}" height="${ch - 1}" rx="0.8" fill="var(--border)" opacity="0.7"/>`;
      }
    }
    s += grid;
    const hl = `<rect x="${gx + 24}" y="${gy - 2}" width="${cw * 2 - 1}" height="${ch * 12 + 1}" rx="3" fill="${TONE.accent}" fill-opacity="0.16" stroke="${TONE.accent}" stroke-width="1.7"/>`;
    if (animate) {
      s += hl.replace(
        '/>',
        `><animate attributeName="x" values="${gx};${gx + 12};${gx + 24};${gx + 36};${gx + 48};${gx + 60}" dur="${ctx.slow.toFixed(
          2,
        )}s" repeatCount="indefinite" calcMode="discrete"/></rect>`,
      );
    } else {
      s += hl;
    }
    s += T(102, 314, '1 RB = 180 kHz × 0.5 ms', { size: 10.8, weight: 700 });
    s += T(102, 329, '12 subcarriers × 15 kHz', { size: 9.2, weight: 500, fill: 'var(--muted)' });
    s += T(102, 343, '2 columns = 0.5 ms', { size: 9.2, weight: 500, fill: 'var(--muted)' });
    s += T(102, 357, 'channel: 1.4–20 MHz', { size: 9.2, weight: 500, fill: 'var(--muted)' });
    s += T(102, 371, '→ 6–100 resource blocks', { size: 9.2, weight: 500, fill: 'var(--muted)' });

    s += infoCard({
      x: 282,
      y: 288,
      w: 88,
      h: 98,
      tone: 'accent',
      kicker: '↓ DOWNLINK',
      lines: ['subcarriers', 'and symbol', 'times shared', 'across users'],
      lineSize: 8.7,
      lineGap: 11.2,
      lineStart: 57,
      kickerAt: 18,
      radius: 11,
      ctx,
    });
    s += T(304, 327, 'OFDMA', { size: 13, weight: 700 });
    s += infoCard({
      x: 376,
      y: 288,
      w: 84,
      h: 98,
      tone: 'violet',
      kicker: '↑ UPLINK',
      lines: ['single carrier', 'FDMA avoids', 'high PAPR in', 'the handset'],
      lineSize: 8.5,
      lineGap: 11.2,
      lineStart: 57,
      kickerAt: 18,
      radius: 11,
      ctx,
    });
    s += T(398, 327, 'SC-FDMA', { size: 12.2, weight: 700 });
  } else if (index === 3) {
    const cards = [
      {
        tone: 'violet',
        kicker: 'PREAMBLE → eNodeB',
        lines: ['UE sends a shared preamble', 'with a guard period'],
      },
      {
        tone: 'accent',
        kicker: 'TIMING ADVANCE + GRANT ←',
        lines: ['eNodeB estimates timing,', 'replies with correction + resource'],
      },
      {
        tone: 'violet',
        kicker: 'IDENTITY + DATA →',
        lines: ['UE sends its identity in the', 'allocated resource, plus data'],
      },
      {
        tone: 'accent',
        kicker: 'ECHO IDENTITY ←',
        lines: ['wrong echo → repeat procedure;', 'backoff reduces contention'],
      },
    ];
    cards.forEach((c, i) => {
      const x = i % 2 === 0 ? 22 : 244;
      const y = i < 2 ? 286 : 340;
      s += seqCard({ x, y, w: 214, h: 48, num: i + 1, ...c, ctx, delay: (i * dur) / 4 });
    });
  } else if (index === 4) {
    s += T(24, 302, 'SR bit → buffer status report → 1 ms allocations', {
      size: 11.2,
      weight: 700,
    });
    s += T(24, 317, 'SR via random access or dedicated SR on PUCCH; scheduler handles QoS', {
      size: 9.3,
      weight: 500,
      fill: 'var(--muted)',
    });
    const bx = 24;
    const by = 328;
    const cw = 43.5;
    const cellW = 42;
    const cellH = 32;
    let bar = '';
    for (let i = 0; i < 10; i += 1) {
      const cx = bx + i * cw;
      bar += `<rect x="${cx}" y="${by}" width="${cellW}" height="${cellH}" rx="6" fill="var(--bg)" stroke="var(--border)" stroke-width="1.2"/>`;
      bar += T(cx + cellW / 2, by + 20, String(i + 1), {
        size: 8.4,
        weight: 600,
        fill: 'var(--muted)',
        anchor: 'middle',
        mono: true,
      });
    }
    s += bar;
    const hlStart = bx + 2 * cw;
    if (animate) {
      const vals = Array.from({ length: 10 }, (_, i) => n(bx + i * cw)).join(';');
      s += `<rect x="${hlStart}" y="${by}" width="${cellW}" height="${cellH}" rx="6" fill="${TONE.accent}" fill-opacity="0.16" stroke="${TONE.accent}" stroke-width="2"><animate attributeName="x" values="${vals}" dur="${ctx.slow.toFixed(
        2,
      )}s" repeatCount="indefinite" calcMode="discrete"/></rect>`;
    } else {
      s += `<rect x="${hlStart}" y="${by}" width="${cellW}" height="${cellH}" rx="6" fill="${TONE.accent}" fill-opacity="0.16" stroke="${TONE.accent}" stroke-width="2"/>`;
    }
    s += T(24, 378, '1 sub-frame = 2 slots = 1 ms · 1 frame = 10 ms', {
      size: 9.2,
      weight: 500,
      fill: 'var(--muted)',
    });
    s += pill(456, 375, 'QoS', { tone: 'accent', size: 8.8, h: 20, px: 9, anchor: 'end' });
  } else if (index === 5) {
    s += infoCard({
      x: 22,
      y: 286,
      w: 436,
      h: 48,
      tone: 'warm',
      kicker: 'CONTROL PLANE · MME + HSS',
      lines: [
        'MME: paging · security · idle-state mobility',
        'HSS: Home Subscriber Server, part of IMS · MME like SGSN',
      ],
      lineSize: 9.2,
      lineGap: 11.5,
      lineStart: 30,
      kickerAt: 16,
      ctx,
    });
    s += infoCard({
      x: 22,
      y: 340,
      w: 436,
      h: 48,
      tone: 'accent',
      kicker: 'USER PLANE · S-GW + PDN-GW',
      lines: [
        'S-GW: termination + switching of user plane (mobility)',
        'PDN-GW: Packet Data Network Gateway',
      ],
      lineSize: 9.2,
      lineGap: 11.5,
      lineStart: 30,
      kickerAt: 16,
      ctx,
    });
  } else if (index === 6) {
    const cards = [
      {
        tone: 'teal',
        kicker: 'X2 HANDOFF',
        lines: ['eNodeBs negotiate whether', 'the MS must hand off'],
      },
      {
        tone: 'warm',
        kicker: 'RA AFTER HANDOFF',
        lines: ['RA is imminent; contention-', 'free RA with unique preamble'],
      },
      {
        tone: 'warm',
        kicker: 'SWITCH & IDLE',
        lines: ['S-GW switches the user plane;', 'MME handles idle mobility'],
      },
      {
        tone: 'accent',
        kicker: 'DRX & REUSE 1',
        lines: ['DRX paging once per cycle;', 'reuse 1 at cell centre'],
      },
    ];
    cards.forEach((c, i) => {
      const x = i % 2 === 0 ? 22 : 244;
      const y = i < 2 ? 286 : 340;
      s += seqCard({ x, y, w: 214, h: 48, num: i + 1, ...c, ctx, delay: null });
    });
  }

  return s;
}

/** Compact numbered sequence card used by the narrow random-access / mobility trays. */
function seqCard(
  o: Rect & {
    num: number;
    tone: string;
    kicker: string;
    lines: string[];
    ctx?: Context;
    delay?: number | null;
  },
) {
  const { x, y, w, h, num, tone, kicker, lines, ctx, delay } = o;
  const color = TONE[tone] ?? tone;
  let s = '<g>';
  s += `<rect x="${n(x)}" y="${n(y + 2)}" width="${w}" height="${h}" rx="11" fill="var(--text)" opacity="0.04"/>`;
  s += `<rect x="${n(x)}" y="${y}" width="${w}" height="${h}" rx="11" fill="var(--bg)" stroke="var(--border)" stroke-width="1.2"/>`;
  s += `<circle cx="${x + 18}" cy="${y + 16}" r="8.6" fill="${color}"/>`;
  s += T(x + 18, y + 19.2, String(num), {
    size: 9.4,
    weight: 800,
    fill: 'var(--bg)',
    anchor: 'middle',
    mono: true,
  });
  s += T(x + 32, y + 19, kicker, { size: 8.8, weight: 700, fill: color, mono: true, spacing: 0.4 });
  lines.forEach((ln, i) => {
    s += T(x + 32, y + 32 + i * 11.5, ln, { size: 8.8, weight: 500, fill: 'var(--muted)' });
  });
  if (ctx && ctx.animate && delay != null) {
    s += `<rect class="g4-ra" style="animation-delay:${delay}ms" x="${x - 2}" y="${y - 2}" width="${w + 4}" height="${
      h + 4
    }" rx="13" fill="none" stroke="${color}" stroke-width="2.3"/>`;
  }
  s += '</g>';
  return s;
}

/* ------------------------------------------------------------------ */
/*  Animation context                                                  */
/* ------------------------------------------------------------------ */

function makeCtx(options: Partial<DiagramOptions>, index: number) {
  const o = options || {};
  const m = motionState(o, 8800);
  const baseSec = m.durS * m.speed;
  return {
    u: `g4-${(UID += 1).toString(36)}-${index}`,
    D: m.durS,
    durMs: m.durMs,
    dur: m.durMs,
    fallbackDurMs: m.durMs,
    explicitDuration: Number(o.duration) > 0,
    defaultBaseMs: 8800,
    setBaseDuration: typeof o.setBaseDuration === 'function' ? o.setBaseDuration : undefined,
    speed: m.speed,
    progress: m.progress,
    animate: m.animate,
    playing: m.playing,
    reduced: m.reduced,
    frozen: m.frozen,
    loop: clamp(baseSec * 0.5, 1.1, 4) / m.speed,
    slow: clamp(baseSec * 0.72, 1.6, 6) / m.speed,
  };
}

/* ------------------------------------------------------------------ */
/*  Lesson steps                                                       */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    title: 'How the LTE radio network connects to the core',
    ref: 'LTE.pdf pp. 3–4 · 2G/3G slide p. 3',
    description:
      'The handset connects by radio to an eNodeB. This is the only type of node in the LTE radio access network (E-UTRAN). Beyond it lies the all-IP Evolved Packet Core (EPC), which includes the MME, S-GW, PDN-GW and HSS. Together, E-UTRAN and the EPC form the Evolved Packet System (EPS). The 2G/3G lecture describes 4G (2010) as all-IP LTE with OFDMA and data rates of 100 Mbps or more.',
  },
  {
    title: 'What the eNodeB manages',
    ref: 'LTE.pdf pp. 3–4 · 2G/3G slide p. 25',
    description:
      'E-UTRAN has just one type of node: the eNodeB. There is no separate BSC or RNC above it. The eNodeB selects the MME, handles mobility and manages radio resources (RRM). The 2G/3G lecture traces this shift back to HSPA, when scheduling moved to Node B.',
  },
  {
    title: 'How LTE divides radio time and bandwidth',
    ref: 'LTE.pdf pp. 5–6',
    description:
      'An LTE resource block spans 180 kHz for 0.5 ms. It contains 12 subcarriers spaced 15 kHz apart. Channel widths range from 1.4 MHz (6 blocks) to 20 MHz (100 blocks). The eNodeB sends data down to the handset using OFDMA. The handset sends data up using Single-Carrier FDMA (SC-FDMA) to avoid a high peak-to-average power ratio (PAPR).',
  },
  {
    title: 'How random access aligns uplink timing',
    ref: 'LTE.pdf p. 9',
    description:
      'At power-up or after a long idle period, the handset aligns with the eNodeB’s frame timing. This keeps uplink transmissions in the cell orthogonal. First, the handset sends one of several shared preambles with a guard period. The eNodeB estimates the timing and replies with a timing advance and an uplink resource. The handset then sends its identity and data. The eNodeB echoes the identity. If the identities differ, the handset retries. Waiting before retrying (backoff) reduces contention.',
  },
  {
    title: 'How the handset requests uplink resources',
    ref: 'LTE.pdf pp. 10–11',
    description:
      'When data is waiting, the handset requests uplink resources with a single scheduling-request (SR) bit. It can use random access or a dedicated SR on the PUCCH. With its first allocation, the handset sends a buffer status report telling the eNodeB how much data is waiting. The eNodeB schedules resources every 1 ms (one subframe) and manages quality of service (QoS).',
  },
  {
    title: 'How the core separates control from user data',
    ref: 'LTE.pdf pp. 3–4',
    description:
      'In the all-IP EPC, the MME handles the control plane. It pages eNodeBs, manages security and tracks mobility while the handset is idle. User data takes a separate path through the S-GW and the Packet Data Network Gateway (PDN-GW). The S-GW terminates the user plane and switches its path as the handset moves. The lecture diagram places the Home Subscriber Server (HSS) in the IP Multimedia Subsystem used by voice and real-time applications.',
  },
  {
    title: 'What changes during handoff and idle mode',
    ref: 'LTE.pdf pp. 9, 11–12',
    description:
      'Neighbouring eNodeBs use the X2 interface to decide together whether the handset needs a handoff. After a handoff, the handset uses random access at the new eNodeB. A unique preamble can make this access contention-free. The S-GW switches the user data path. In idle mode, the MME tracks mobility. The handset saves battery by checking the paging channel only once per DRX cycle.',
  },
];

/* ------------------------------------------------------------------ */
/*  Renderer                                                           */
/* ------------------------------------------------------------------ */

function pickMode(container: HTMLElement) {
  const w = container.clientWidth || 0;
  const h = container.clientHeight || 0;
  if (!w) return 'wide';
  if (w < 560) return 'narrow';
  if (h > 0 && w / h < 1.02) return 'narrow';
  return 'wide';
}

function draw(container: HTMLElement, index: number, ctx: Context, mode: string) {
  const step = STEPS[index]!;
  const wide = mode === 'wide';
  const view = wide ? '0 0 900 600' : '0 0 480 400';
  const label = `4G LTE infrastructure — step ${index + 1}: ${step.title}. ${step.description}`;
  const body = wide
    ? `${backdrop(ctx, 900, 600)}${wideHeader()}${wideMap(ctx, index)}${wideDock(ctx, index)}`
    : `${backdrop(ctx, 480, 400)}${narrowHeader()}${narrowMap(ctx, index)}${narrowDock(ctx, index)}`;
  container.innerHTML = `<div class="g4-root${ctx.playing ? ' is-anim' : ctx.frozen ? ' is-paused' : ''}" data-mode="${mode}" data-step="${index}" style="--g4-dur:${ctx.dur}ms;--g4-flow:${Math.max(
    420,
    Math.round(ctx.dur / 8),
  )}ms;--g4-fade:${(0.45 / ctx.speed).toFixed(2)}s">
  <style>${STYLE}</style>
  <svg class="g4-svg" viewBox="${view}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(label)}">
    <title>${esc(step.title)}</title>
    <desc>${esc(step.description)}</desc>
    ${body}
  </svg>
</div>`;
  return ctx.animate ? syncMotion(container, ctx) : () => {};
}

function render(container: HTMLElement, stepIndex: number, options: Partial<DiagramOptions> = {}) {
  if (!container || typeof container !== 'object') return () => {};
  const index = clamp(Math.round(Number(stepIndex) || 0), 0, STEPS.length - 1);
  const opts = options || {};
  let progress = clamp(Number(opts.progress) || 0, 0, 1);
  let mode = pickMode(container);
  let lastDurS = 1;
  let motionCleanup = () => {};
  let observer: ResizeObserver | null = null;

  const paint = () => {
    motionCleanup();
    const build = (duration?: number) =>
      makeCtx({ ...opts, progress, ...(duration !== undefined ? { duration } : {}) }, index);
    let ctx = build();
    motionCleanup = draw(container, index, ctx, mode);
    if (ctx.animate) {
      const resolved = resolveBaseDuration(ctx, measureBaseMs(container, ctx));
      if (Math.abs(resolved - ctx.durMs) > 0.5) {
        motionCleanup();
        ctx = build(resolved);
        motionCleanup = draw(container, index, ctx, mode);
      }
      lastDurS = ctx.D;
    } else {
      lastDurS = ctx.D;
    }
  };

  paint();

  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => {
      if (!container.isConnected) return;
      const next = pickMode(container);
      if (next !== mode) {
        progress = liveProgress(container, lastDurS, progress);
        mode = next;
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
  id: '4g',
  title: '4G LTE: The Flat All-IP Network',
  subtitle:
    'E-UTRAN, the Evolved Packet Core, and the signalling that carries IP traffic from handset to packet network',
  baseDuration: 8800,
  summary:
    '4G LTE replaces the 2G/3G radio hierarchy with a single type of radio node, the eNodeB. Follow a session through OFDMA, random access and 1 ms scheduling to the all-IP Evolved Packet Core. See how the MME, HSS, S-GW and PDN-GW separate control from user data and how X2 handoff keeps the session active. The 5G reading identifies four goals for 4G: higher capacity, faster data rates, better spectrum use and lower latency.',
  facts: [
    { label: 'Generation', value: '4G · all-IP LTE · OFDMA · 100 Mbps+ (2010)' },
    { label: 'Radio edge', value: 'E-UTRAN — eNodeB only; no BSC or RNC' },
    { label: 'Core', value: 'EPC — MME · S-GW · PDN-GW · HSS, fully IP-based' },
    { label: 'Air interface', value: 'OFDMA downlink · SC-FDMA uplink · 1.4–20 MHz' },
    { label: 'Peak downlink', value: '100 / 172.8 / 326.4 Mbps (64 QAM; SISO / 2×2 / 4×4 MIMO)' },
    { label: 'Scheduling', value: 'Per sub-frame — every 1 ms' },
  ],
  sources: [
    'LTE.pdf — Lecture 13 “LTE” reading (LMS cmid 48449), p. 2: LTE highlights (packet-based architecture, all-IP core, OFDMA, 1.4–20 MHz, broadband) and FDD downlink peak data rates with 64 QAM — SISO 100, 2×2 MIMO 172.8, 4×4 MIMO 326.4 Mbps.',
    'LTE.pdf — Lecture 13 “LTE” reading (LMS cmid 48449), p. 3: 3GPP Release 8 and beyond; EPS = E-UTRAN + EPC; E-UTRAN has only one node type (eNode-B); EPC elements MME (like SGSN), S-GW & PDN-GW, HSS; voice and real-time applications use IMS.',
    'LTE.pdf — Lecture 13 “LTE” reading (LMS cmid 48449), p. 4: LTE Network Architecture diagram (E-UTRAN, EPC, MME/S-GW, PDN-GW, Home Subscriber Server — part of the IP Multimedia Subsystem) and functional changes (eNodeB selects MME, RRM, mobility, no RNC or BSC; MME paging, security, idle-state mobility; S-GW termination and switching of user plane).',
    'LTE.pdf — Lecture 13 “LTE” reading (LMS cmid 48449), pp. 5–6: channel bandwidths 1.4–20 MHz (6, 15, 25, 50, 75, 100 resource blocks); resource block 180 kHz wide and 0.5 ms long with 12 subcarriers at 15 kHz; downlink OFDMA; uplink Single-Carrier FDMA to avoid high peak-to-average power ratio (PAPR) in the MS.',
    'LTE.pdf — Lecture 13 “LTE” reading (LMS cmid 48449), pp. 9–10: random access procedure (shared preamble with guard period, timing advance and uplink resource, identity echo, backoff, contention-free RA with unique preamble after inter-eNodeB handoff); uplink scheduling (SR bit via RA or dedicated SR on PUCCH, buffer status report, per-sub-frame allocation every 1 ms, scheduler QoS); FDD frame timing (Ts, OFDM symbol).',
    'LTE.pdf — Lecture 13 “LTE” reading (LMS cmid 48449), pp. 11–12: discontinuous reception (paging channel checked once every DRX cycle); handoff over the X2 interface negotiated between eNodeBs; Hybrid ARQ; frequency reuse of 1 at cell centre and frequency management at cell edges.',
    '2G_3G_Networks New Slide.pdf — Lecture 08 “2G 3G Infrastructure” (LMS cmid 49011), p. 3: generation timeline — 4G (2010), all-IP, LTE, OFDMA, 100 Mbps+.',
    '2G_3G_Networks New Slide.pdf — Lecture 08 “2G 3G Infrastructure” (LMS cmid 49011), p. 25: HSPA moves intelligence into the Node B, paving the way to LTE.',
    '2G_3G_Networks New Slide.pdf — Lecture 08 “2G 3G Infrastructure” (LMS cmid 49011), p. 28: LTE/5G — flat all-IP architecture, OFDMA, lower latency.',
    '5G.pdf — 5G reading (LMS cmid 48451), p. 2: “4G was designed to enhance capacity, user-data rates, spectrum usage and latency.”',
    'Lecture 07 — Cellular System Infrastructure (Lecture 07 Cellular System Infarstructure.pdf, LMS cmid 48446), p. 2: generation list — 4G: Mobile WiMAX (2006), LTE (2009); cited only for the date difference noted under gaps.',
  ],
  gaps: [
    'The LTE reading names only one network interface — X2 between eNodeBs (p. 11) — so links are labelled by function (control, user data, subscriber, IP data) rather than by unsourced interface numbers; the MME–S-GW and MME–HSS links follow the combined MME/S-GW and HSS connections drawn on LTE.pdf p. 4.',
    'HSS is listed as an EPC element (LTE.pdf p. 3) and drawn connected to the MME/S-GW as part of the IP Multimedia Subsystem (p. 4); the reading does not detail HSS protocols or internal EPC interfaces.',
    'Dates differ across decks: Lecture 07 (LMS cmid 48446) p. 2 lists 4G as Mobile WiMAX (2006) and LTE (2009), while the 2G/3G slide (p. 3) labels 4G as 2010 and the LTE reading expects LTE deployment in 2010 and beyond (p. 3). This lesson uses the LTE reading for architecture and the 2G/3G slide for the generation label.',
    'LTE-Advanced / IMT-Advanced appears only as “considered true 4G” beyond Release 8 (LTE.pdf p. 3) and is not detailed in these notes.',
  ],
  steps: STEPS.map(({ title, description, ref }) => ({ title, description, ref })),
  render,
};
