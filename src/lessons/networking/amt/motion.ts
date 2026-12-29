import type { DiagramOptions } from '../../../types';

type MotionContext = Partial<DiagramOptions> & {
  defaultBaseMs?: number;
  explicitDuration?: boolean;
  fallbackDurMs?: number;
  durMs?: number;
  animate?: boolean;
  frozen?: boolean;
  timeS?: number;
};

import { travelMs } from '@/lessons/networking/utils/motion.js';

const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));
const mod1 = (value: number) => ((value % 1) + 1) % 1;

/**
 * Shared animation clock for the AMT SVG renderers.
 * options.duration is real step time at the current speed; options.speed is
 * applied to travel times, never to distances.
 */
export function motionState(options: Partial<DiagramOptions>, baseDurationMs: number) {
  const o = options || {};
  const speed = clamp(Number(o.speed) > 0 ? Number(o.speed) : 1, 0.1, 10);
  const raw = Number(o.duration);
  const durMs = clamp(Number.isFinite(raw) && raw > 0 ? raw : baseDurationMs / speed, 300, 120000);
  const progress = clamp(Number(o.progress) || 0, 0, 1);
  const reduced = !!o.reducedMotion;
  const playing = !!o.playing && !reduced;
  const frozen = !playing && !reduced && progress > 0 && progress < 1;
  return {
    speed,
    durMs,
    durS: durMs / 1000,
    progress,
    playing,
    reduced,
    frozen,
    animate: playing || frozen,
  };
}

/** Current fraction of the mounted step, read back from the SVG clock when available. */
export function liveProgress(container: Element, durS: number, fallback = 0) {
  try {
    const svg = container?.querySelector?.('svg');
    if (svg && typeof svg.getCurrentTime === 'function' && durS > 0) {
      const t = svg.getCurrentTime();
      if (Number.isFinite(t)) return clamp(t / durS, 0, 1);
    }
  } catch {
    /* fall through to fallback */
  }
  return clamp(Number(fallback) || 0, 0, 1);
}

const LENGTH_CACHE = new Map<string, number>();

/** Distance of an SVG path string in user units. */
export function pathLength(d: string) {
  if (!d) return 0;
  const cached = LENGTH_CACHE.get(d);
  if (cached !== undefined) return cached;
  const toks = String(d).match(/[MLHVQCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let total = 0;
  const next = () => parseFloat(toks[i++]!);
  const line = (x: number, y: number) => {
    total += Math.hypot(x - cx, y - cy);
    cx = x;
    cy = y;
  };
  const steps = 24;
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
      line(x, y);
    } else if (cmd === 'H') {
      line(next(), cy);
    } else if (cmd === 'V') {
      line(cx, next());
    } else if (cmd === 'Q') {
      const x1 = next();
      const y1 = next();
      const x = next();
      const y = next();
      let px = cx;
      let py = cy;
      for (let k = 1; k <= steps; k += 1) {
        const t = k / steps;
        const u = 1 - t;
        const qx = u * u * px + 2 * u * t * x1 + t * t * x;
        const qy = u * u * py + 2 * u * t * y1 + t * t * y;
        total += Math.hypot(qx - cx, qy - cy);
        cx = qx;
        cy = qy;
      }
      cx = x;
      cy = y;
    } else if (cmd === 'C') {
      const x1 = next();
      const y1 = next();
      const x2 = next();
      const y2 = next();
      const x = next();
      const y = next();
      let px = cx;
      let py = cy;
      for (let k = 1; k <= steps; k += 1) {
        const t = k / steps;
        const u = 1 - t;
        const bx = u * u * u * px + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x;
        const by = u * u * u * py + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y;
        total += Math.hypot(bx - cx, by - cy);
        cx = bx;
        cy = by;
      }
      cx = x;
      cy = y;
    } else if (cmd === 'Z') {
      line(sx, sy);
    } else {
      break;
    }
  }
  LENGTH_CACHE.set(d, total);
  return total;
}

function matrixScale(node: SVGGraphicsElement | SVGSVGElement | null) {
  if (!node) return 0;
  for (const method of ['getCTM', 'getScreenCTM'] as const) {
    try {
      if (typeof node[method] !== 'function') continue;
      const m = node[method]();
      if (!m) continue;
      const scale = Math.hypot(Number(m.a) || 0, Number(m.b) || 0);
      if (Number.isFinite(scale) && scale > 0) return scale;
    } catch {
      /* try the next source */
    }
  }
  return 0;
}

function viewBoxScale(svg: SVGSVGElement) {
  const raw = svg?.getAttribute?.('viewBox');
  if (!raw) return 0;
  const parts = raw
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (parts.length < 4 || !(parts[2]! > 0) || !(parts[3]! > 0)) return 0;
  let w = Number(svg.clientWidth) || 0;
  let h = Number(svg.clientHeight) || 0;
  try {
    const rect = svg.getBoundingClientRect?.();
    if (rect && rect.width > 0 && rect.height > 0) {
      w = w || rect.width;
      h = h || rect.height;
    }
  } catch {
    /* no layout box */
  }
  return w > 0 && h > 0 ? Math.min(w / parts[2]!, h / parts[3]!) : 0;
}

function scaleOf(node: SVGGraphicsElement | SVGSVGElement | null, svg: SVGSVGElement) {
  return matrixScale(node) || matrixScale(svg) || viewBoxScale(svg) || 1;
}

function elementCssLength(target: SVGGeometryElement, svg: SVGSVGElement) {
  let user = 0;
  try {
    if (typeof target.getTotalLength === 'function') user = target.getTotalLength();
  } catch {
    /* fall back to path data */
  }
  if (!(user > 0)) user = pathLength(target.getAttribute?.('d') || '');
  return Math.max(0, user * scaleOf(target, svg));
}

function motionCssLength(el: Element, svg: SVGSVGElement) {
  const mpath = Array.from(el.children || []).find(
    (child) => child.tagName?.toLowerCase() === 'mpath',
  );
  if (mpath) {
    const href =
      mpath.getAttribute('href') ||
      mpath.getAttribute('xlink:href') ||
      (typeof mpath.getAttributeNS === 'function'
        ? mpath.getAttributeNS('http://www.w3.org/1999/xlink', 'href')
        : '');
    if (href && href.charAt(0) === '#') {
      const id = href.slice(1).replace(/["\\]/g, '\\$&');
      const target = svg.querySelector<SVGGeometryElement>(`[id="${id}"]`);
      if (target) return elementCssLength(target, svg);
    }
    return 0;
  }
  const d = el.getAttribute('path');
  if (!d) return 0;
  return Math.max(
    0,
    pathLength(d) * scaleOf((el.parentElement as SVGGraphicsElement | null) || svg, svg),
  );
}

const isSequence = (el: Element) => el.getAttribute('data-motion') === 'sequence';

function sequenceItems(seqs: Element[], svg: SVGSVGElement, authoredBaseMs: number) {
  const base = Number(authoredBaseMs) || 8400;
  return seqs
    .map((el, order) => {
      const len = motionCssLength(el, svg);
      const t0 = clamp(Number(el.getAttribute('data-t0')) || 0, 0, 1);
      const t1 = clamp(Number(el.getAttribute('data-t1')) || 0, 0, 1);
      return { el, order, t0, t1, travel: len > 0 ? travelMs(len) : 0 };
    })
    .sort((a, b) => a.t0 - b.t0 || a.order - b.order)
    .map((it, i, list) => ({
      ...it,
      lead: i === 0 ? it.t0 * base : 0,
      gap: i === 0 ? 0 : Math.max(0, it.t0 - list[i - 1]!.t1) * base,
      tail: i === list.length - 1 ? Math.max(0, 1 - it.t1) * base : 0,
    }));
}

function svgOf(container: Element) {
  if (!container || typeof container.querySelector !== 'function') return null;
  return container.querySelector('svg');
}

/** Full step time at 1x needed by the measured scene (longest travel / sequence). */
export function measureBaseMs(container: Element, ctx: MotionContext) {
  const svg = svgOf(container);
  if (!svg) return 5500;
  const motions = Array.from(svg.querySelectorAll('animateMotion'));
  const authoredBaseMs = Number(ctx?.defaultBaseMs) || 8400;
  let need = 0;
  for (const el of motions) {
    if (isSequence(el)) continue;
    const len = motionCssLength(el, svg);
    if (len > 0) need = Math.max(need, travelMs(len));
  }
  const seqs = motions.filter(isSequence);
  if (seqs.length) {
    const items = sequenceItems(seqs, svg, authoredBaseMs);
    const total = items.reduce((sum, it) => sum + it.lead + it.gap + it.travel + it.tail, 0) || 0;
    need = Math.max(need, total);
  }
  return Math.max(5500, Math.ceil(need));
}

/** Report the 1x step length to the shell and take back the scaled duration. */
export function resolveBaseDuration(ctx: MotionContext, baseMs: number) {
  const speed = Number(ctx?.speed) > 0 ? Number(ctx.speed) : 1;
  if (typeof ctx?.setBaseDuration === 'function') {
    try {
      const next = Number(ctx.setBaseDuration(baseMs));
      if (Number.isFinite(next) && next > 0) return next;
    } catch {
      /* use unscaled fallback */
    }
    return baseMs / speed;
  }
  if (ctx?.explicitDuration && Number(ctx.fallbackDurMs) > 0) return Number(ctx.fallbackDurMs);
  return baseMs / speed;
}

function applySequence(seqs: Element[], svg: SVGSVGElement, ctx: MotionContext) {
  const speed = Number(ctx.speed) > 0 ? Number(ctx.speed) : 1;
  const durMs = Number(ctx.durMs) || 0;
  const baseStepMs = durMs > 0 ? durMs * speed : 8400;
  const authoredBaseMs = Number(ctx.defaultBaseMs) || 8400;
  const items = sequenceItems(seqs, svg, authoredBaseMs);
  const leadRaw = items[0]!.lead;
  const gaps = items.map((it) => it.gap);
  const tailRaw = items[items.length - 1]!.tail;
  const nonTravelRaw = leadRaw + gaps.reduce((sum, gap) => sum + gap, 0) + tailRaw;
  const travelSum = items.reduce((sum, it) => sum + it.travel, 0);
  const budget = baseStepMs - travelSum;
  let gapScale = 0;
  let extraHold = 0;
  if (budget >= 0) {
    gapScale = nonTravelRaw > 0 ? Math.min(1, budget / nonTravelRaw) : 0;
    extraHold = Math.max(0, budget - nonTravelRaw);
  }
  let cursor = leadRaw * gapScale;
  const schedule = items.map((it, i) => {
    if (i > 0) cursor += gaps[i]! * gapScale;
    const start = cursor;
    cursor += it.travel;
    return { ...it, start, end: cursor };
  });
  cursor += tailRaw * gapScale + extraHold;
  const cycle1 = Math.max(baseStepMs, cursor, 1);
  const cycleSec = cycle1 / speed / 1000;
  for (const it of schedule) {
    const a = clamp(it.start / cycle1, 0, 1);
    const b = clamp(it.end / cycle1, 0, 1);
    const el = it.el;
    el.setAttribute('dur', `${cycleSec.toFixed(3)}s`);
    el.setAttribute('begin', '0s');
    el.setAttribute('calcMode', 'linear');
    el.setAttribute('keyPoints', '0;0;1;1');
    el.setAttribute('keyTimes', `0;${a.toFixed(4)};${b.toFixed(4)};1`);
    if (!el.getAttribute('repeatCount')) el.setAttribute('repeatCount', 'indefinite');
    const holder = el.parentElement;
    const op = holder
      ? Array.from(holder.children).find(
          (child) =>
            child.tagName?.toLowerCase() === 'animate' &&
            child.getAttribute('data-motion') === 'opacity',
        )
      : null;
    if (op) {
      const span = Math.max(1e-4, b - a);
      const pad = Math.min(0.016, span * 0.22);
      const mid = (a + b) / 2;
      op.setAttribute('dur', `${cycleSec.toFixed(3)}s`);
      op.setAttribute('begin', '0s');
      op.setAttribute('values', '0;0;1;1;1;0;0');
      op.setAttribute(
        'keyTimes',
        `0;${a.toFixed(4)};${Math.min(a + pad, b).toFixed(4)};${mid.toFixed(4)};${Math.max(b - pad, a).toFixed(4)};${b.toFixed(4)};1`,
      );
    }
  }
}

function applyTiming(svg: SVGSVGElement, ctx: MotionContext) {
  const motions = Array.from(svg.querySelectorAll('animateMotion'));
  if (!motions.length) return;
  const sequences = motions.filter(isSequence);
  if (sequences.length) applySequence(sequences, svg, ctx);
  const speed = Number(ctx.speed) > 0 ? Number(ctx.speed) : 1;
  for (const el of motions) {
    if (isSequence(el)) continue;
    const len = motionCssLength(el, svg);
    if (!(len > 0)) continue;
    const loopMs = Math.max(40, travelMs(len) / speed);
    const phase = mod1(Number(el.getAttribute('data-phase')) || 0);
    el.setAttribute('dur', `${(loopMs / 1000).toFixed(3)}s`);
    el.setAttribute('begin', `${(-(phase * loopMs) / 1000).toFixed(3)}s`);
    if (!el.getAttribute('repeatCount')) el.setAttribute('repeatCount', 'indefinite');
  }
}

function applySeek(root: Element, svg: SVGSVGElement, ctx: MotionContext) {
  if (!ctx.animate) return;
  const stepS = (Number(ctx.durMs) || 0) / 1000;
  const progress = clamp(Number(ctx.progress) || 0, 0, 1);
  const requested = Number(ctx.timeS);
  const timeS = Number.isFinite(requested) ? Math.max(0, requested) : progress * stepS;
  try {
    if (ctx.frozen) svg.pauseAnimations?.();
    else svg.unpauseAnimations?.();
  } catch {
    /* SMIL controls unavailable */
  }
  try {
    svg.setCurrentTime?.(timeS);
  } catch {
    /* SMIL controls unavailable */
  }
  if (ctx.frozen) return;
  try {
    const anims =
      typeof root.getAnimations === 'function' ? root.getAnimations({ subtree: true }) : [];
    for (const anim of anims) {
      if (!('animationName' in anim)) continue;
      try {
        anim.currentTime = timeS * 1000;
      } catch {
        /* animation not seekable */
      }
    }
  } catch {
    /* Web Animations API unavailable */
  }
}

/**
 * Measure animated paths at rendered scale (SVG CTM), rewrite SMIL travel
 * timings, seek to options.progress, and keep timings in sync on resize.
 */
export function syncMotion(container: Element, ctx: MotionContext) {
  if (!container || typeof container.querySelector !== 'function') return () => {};
  const root = container.firstElementChild;
  const svg =
    (root &&
      (root.tagName?.toLowerCase() === 'svg'
        ? (root as SVGSVGElement)
        : root.querySelector?.('svg'))) ||
    container.querySelector('svg');
  if (!svg) return () => {};
  const scope = root || container;
  applyTiming(svg, ctx);
  applySeek(scope, svg, ctx);

  let observer: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined' && ctx.animate) {
    let lastW = svg.clientWidth;
    let lastH = svg.clientHeight;
    observer = new ResizeObserver(() => {
      if (!observer) return;
      if (svg.isConnected === false) {
        observer.disconnect();
        observer = null;
        return;
      }
      const w = svg.clientWidth;
      const h = svg.clientHeight;
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      let timeS;
      try {
        if (typeof svg.getCurrentTime === 'function') timeS = svg.getCurrentTime();
      } catch {
        /* seek by progress instead */
      }
      const next = Number.isFinite(timeS) ? { ...ctx, timeS } : ctx;
      applyTiming(svg, next);
      applySeek(scope, svg, next);
    });
    observer.observe(svg);
  }
  return () => {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  };
}
