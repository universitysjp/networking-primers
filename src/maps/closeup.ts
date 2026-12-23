import { travelMs } from '../../shared/motion.js';
import type { DiagramOptions } from '../types';
import { esc } from '../util';
import { ArrowMarker } from './components/arrow';
import { device } from './devices';
import type { Hop, Point, Scene, Station } from './scene';

type Mode = 'horizontal' | 'vertical';

type TextBlock = {
  lines: string[];
  w: number;
  h: number;
  fontSize: number;
  lineHeight: number;
  padY: number;
};

type PlacedStation = {
  node: Station;
  x: number;
  y: number;
  note: string;
};

type PlacedLink = {
  from: Station;
  to: Station;
  label: string;
  start: Point;
  end: Point;
  length: number;
  last: boolean;
};

type PlacedPill = TextBlock & {
  label: string;
  cx: number;
  cy: number;
};

type Layout = {
  mode: Mode;
  vbW: number;
  vbH: number;
  tx: number;
  ty: number;
  scale: number;
  stations: PlacedStation[];
  links: PlacedLink[];
  pill?: PlacedPill;
  travel: number;
  packetR: number;
  packetCoreStroke: number;
  packetDotR: number;
};

type PacketState = {
  u: number;
  opacity: number;
  trailOpacity: number;
  pulseR: number;
  pulseOpacity: number;
};

const H = {
  minDist: 198,
  arrowStart: 72,
  arrowEnd: 74,
  labelGap: 26,
  nameFs: 21,
  noteFs: 17,
  nameY: 92,
  noteY: 116,
  padX: 30,
  padY: 24,
  devHalf: 68,
  devTop: 64,
  devBottom: 62,
  pillFs: 18,
  pillPadX: 14,
  pillPadY: 8,
  pillLineH: 22,
  pillMaxChars: 14,
  pillGap: 14,
  packetR: 8.5,
  packetCoreStroke: 2.4,
  packetDotR: 3,
  maxScale: 1.2,
} as const;

const V = {
  pitch: 158,
  arrowStart: 60,
  arrowEnd: 60,
  labelX: 88,
  nameFs: 36,
  noteFs: 28,
  nameY: -11,
  noteY: 27,
  nameOnlyY: 12,
  labelTop: 39,
  labelBottom: 34,
  pillGap: 16,
  padX: 26,
  padY: 18,
  devHalf: 68,
  devTop: 64,
  devBottom: 62,
  pillFs: 29,
  pillPadX: 14,
  pillPadY: 9,
  pillLineH: 34,
  pillMaxChars: 22,
  packetR: 13,
  packetCoreStroke: 3.5,
  packetDotR: 4.4,
  maxScale: 0.98,
} as const;

const BREAKPOINT = 640;
const MIN_BASE_MS = 5500;
const PILL_CLEARANCE = 14;
const PACKET_PAUSE_MS = 500;
const REST_U = 0.56;
const TRAIL_OPACITY = 0.32;

const STYLE = `
.clx-root.clx-root{position:relative;display:block;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;box-sizing:border-box;background:var(--diagram-bg,var(--map-surface,#f6f9ff));color:var(--diagram-text,var(--map-ink,#0a2a6b));font-family:'IBM Plex Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;line-height:1;-webkit-font-smoothing:antialiased}
.clx-root .clx-svg{display:block;width:100%;height:100%;overflow:hidden}
.clx-root .clx-station{color:var(--map-ink,#315dc5)}
.clx-root .clx-station[data-open]{color:var(--map-flow,#007a62)}
.clx-root .clx-name{font-weight:700;fill:var(--diagram-text,var(--text,#08265f))}
.clx-root .clx-note{font-weight:500;fill:var(--diagram-muted,var(--muted,#526c9b))}
.clx-root .clx-link-g.is-earlier{opacity:.56}
.clx-root .clx-link-g.is-last{opacity:1}
.clx-root .clx-link{fill:none;stroke:var(--map-flow,#007a62);stroke-linecap:round;stroke-linejoin:round}
.clx-root.clx-h .clx-link-g.is-earlier .clx-link{stroke-width:2.4}
.clx-root.clx-h .clx-link-g.is-last .clx-link{stroke-width:3.2}
.clx-root.clx-v .clx-link-g.is-earlier .clx-link{stroke-width:3.8}
.clx-root.clx-v .clx-link-g.is-last .clx-link{stroke-width:5}
.clx-root .clx-trail{fill:none;stroke:var(--map-flow,#007a62);stroke-linecap:round;pointer-events:none}
.clx-root.clx-h .clx-trail{stroke-width:7}
.clx-root.clx-v .clx-trail{stroke-width:11}
.clx-root .clx-packet{pointer-events:none}
.clx-root .clx-pulse{fill:none;stroke:var(--map-flow,#007a62);stroke-width:2}
.clx-root.clx-v .clx-pulse{stroke-width:3}
.clx-root .clx-halo{fill:var(--map-flow,#007a62);opacity:.16}
.clx-root .clx-core{fill:var(--map-flow,#007a62);stroke:var(--diagram-bg,var(--map-surface,#f6f9ff))}
.clx-root .clx-dot{fill:var(--diagram-bg,var(--map-surface,#f6f9ff))}
.clx-root .clx-signal-rect{fill:var(--diagram-panel,var(--panel,#fff));stroke:var(--map-flow,#007a62)}
.clx-root.clx-h .clx-signal-rect{stroke-width:1.6}
.clx-root.clx-v .clx-signal-rect{stroke-width:2.6}
.clx-root .clx-signal-text{fill:var(--map-flow,#007a62);font-weight:700;letter-spacing:.01em}
`;

const active = new WeakMap<HTMLElement, () => void>();

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const f = (value: number) => {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 100) / 100;
  return String(Object.is(rounded, -0) ? 0 : rounded);
};
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const textWidth = (text: string, fontSize: number) => text.length * fontSize * 0.62;
const normalizeLabel = (value: string) => value.replace(/\s+/g, ' ').trim();

function wrapLabel(label: string, maxChars: number): string[] {
  const words = normalizeLabel(label).split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';
  const pushCurrent = () => {
    if (current) {
      lines.push(current);
      current = '';
    }
  };
  for (let word of words) {
    while (word.length > maxChars) {
      pushCurrent();
      lines.push(word.slice(0, maxChars));
      word = word.slice(maxChars);
    }
    if (!word) continue;
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) current = candidate;
    else {
      pushCurrent();
      current = word;
    }
  }
  pushCurrent();
  return lines;
}

function makePill(label: string, mode: Mode): (TextBlock & { label: string }) | undefined {
  const cfg = mode === 'vertical' ? V : H;
  const lines = wrapLabel(label, cfg.pillMaxChars);
  if (lines.length === 0) return undefined;
  const widest = Math.max(...lines.map((line) => textWidth(line, cfg.pillFs)));
  return {
    label,
    lines,
    w: Math.ceil(widest + cfg.pillPadX * 2),
    h: Math.ceil(lines.length * cfg.pillLineH + cfg.pillPadY * 2),
    fontSize: cfg.pillFs,
    lineHeight: cfg.pillLineH,
    padY: cfg.pillPadY,
  };
}

function stationLabelWidth(node: Station, cfg: typeof H | typeof V) {
  const name = textWidth(node.name, cfg.nameFs);
  const note = node.note.trim() ? textWidth(node.note.trim(), cfg.noteFs) : 0;
  return Math.max(name, note);
}

function buildLayout(scene: Scene, nodes: Station[], width: number, height: number): Layout {
  const mode: Mode = width < BREAKPOINT ? 'vertical' : 'horizontal';
  const cfg = mode === 'vertical' ? V : H;
  const lastBeat = scene.beats[scene.beats.length - 1];
  const lastHop: Hop | undefined = lastBeat?.[0] ?? scene.beats.flat().at(-1);
  const label = normalizeLabel(lastHop?.label ?? '');
  const pillBase = label ? makePill(label, mode) : undefined;

  const stations: PlacedStation[] = [];
  const links: PlacedLink[] = [];
  let pill: PlacedPill | undefined;

  if (nodes.length === 0) {
    return {
      mode,
      vbW: Math.max(1, width),
      vbH: Math.max(1, height),
      tx: Math.max(1, width) / 2,
      ty: Math.max(1, height) / 2,
      scale: 1,
      stations: [],
      links: [],
      travel: 1,
      packetR: cfg.packetR,
      packetCoreStroke: cfg.packetCoreStroke,
      packetDotR: cfg.packetDotR,
    };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  if (mode === 'horizontal') {
    const labelWidths = nodes.map((node) => stationLabelWidth(node, H));
    const xs: number[] = [0];
    for (let i = 1; i < nodes.length; i += 1) {
      const last = i === nodes.length - 1;
      const labelNeed = (labelWidths[i - 1]! + labelWidths[i]!) / 2 + H.labelGap;
      const pillNeed =
        last && pillBase
          ? pillBase.w + 2 * (H.devHalf + PILL_CLEARANCE) + Math.abs(H.arrowStart - H.arrowEnd)
          : 0;
      const dist = Math.max(H.minDist, labelNeed, pillNeed);
      xs.push(xs[i - 1]! + dist);
    }
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i]!;
      const x = xs[i]!;
      const note = node.note.trim();
      stations.push({ node, x, y: 0, note });
      const half = Math.max(H.devHalf, labelWidths[i]! / 2);
      minX = Math.min(minX, x - half);
      maxX = Math.max(maxX, x + half);
      minY = Math.min(minY, -H.devTop);
      maxY = Math.max(maxY, note ? H.noteY + H.noteFs * 0.3 : H.nameY + H.nameFs * 0.3);
    }
    for (let i = 0; i < nodes.length - 1; i += 1) {
      const from = nodes[i]!;
      const to = nodes[i + 1]!;
      const start = { x: xs[i]! + H.arrowStart, y: 0 };
      const end = { x: xs[i + 1]! - H.arrowEnd, y: 0 };
      const last = i === nodes.length - 2;
      links.push({
        from,
        to,
        label: last ? label : '',
        start,
        end,
        length: Math.hypot(end.x - start.x, end.y - start.y),
        last,
      });
    }
    if (pillBase && links.length > 0) {
      const lastLink = links[links.length - 1]!;
      const cx = (lastLink.start.x + lastLink.end.x) / 2;
      const cy = -(H.pillGap + pillBase.h / 2);
      pill = { ...pillBase, cx, cy };
      minX = Math.min(minX, cx - pillBase.w / 2);
      maxX = Math.max(maxX, cx + pillBase.w / 2);
      minY = Math.min(minY, cy - pillBase.h / 2);
      maxY = Math.max(maxY, cy + pillBase.h / 2);
    }
  } else {
    const labelWidths = nodes.map((node) => stationLabelWidth(node, V));
    const lastDist =
      pillBase && nodes.length > 1
        ? Math.max(V.pitch, pillBase.h + V.labelTop + V.labelBottom + V.pillGap)
        : V.pitch;
    const ys: number[] = [0];
    for (let i = 1; i < nodes.length; i += 1) {
      const step = i === nodes.length - 1 ? lastDist : V.pitch;
      ys.push(ys[i - 1]! + step);
    }
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i]!;
      const y = ys[i]!;
      const note = node.note.trim();
      stations.push({ node, x: 0, y, note });
      minX = Math.min(minX, -V.devHalf);
      maxX = Math.max(maxX, V.labelX + labelWidths[i]!);
      minY = Math.min(minY, y - V.devTop);
      maxY = Math.max(maxY, y + V.devBottom);
    }
    maxX = Math.max(maxX, V.labelX);
    for (let i = 0; i < nodes.length - 1; i += 1) {
      const from = nodes[i]!;
      const to = nodes[i + 1]!;
      const start = { x: 0, y: ys[i]! + V.arrowStart };
      const end = { x: 0, y: ys[i + 1]! - V.arrowEnd };
      const last = i === nodes.length - 2;
      links.push({
        from,
        to,
        label: last ? label : '',
        start,
        end,
        length: Math.hypot(end.x - start.x, end.y - start.y),
        last,
      });
    }
    if (pillBase && links.length > 0) {
      const lastLink = links[links.length - 1]!;
      const cx = V.labelX + pillBase.w / 2;
      const cy = (lastLink.start.y + lastLink.end.y) / 2;
      pill = { ...pillBase, cx, cy };
      minX = Math.min(minX, cx - pillBase.w / 2);
      maxX = Math.max(maxX, cx + pillBase.w / 2);
      minY = Math.min(minY, cy - pillBase.h / 2);
      maxY = Math.max(maxY, cy + pillBase.h / 2);
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) {
    minX = 0;
    maxX = 0;
    minY = 0;
    maxY = 0;
  }
  const contentW = Math.max(1, maxX - minX);
  const contentH = Math.max(1, maxY - minY);
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const rawScale = Math.min(safeW / (contentW + cfg.padX * 2), safeH / (contentH + cfg.padY * 2));
  const scale = Math.max(0.05, Math.min(rawScale, cfg.maxScale));
  const vbW = safeW / scale;
  const vbH = safeH / scale;
  const tx = vbW / 2 - (minX + maxX) / 2;
  const ty = vbH / 2 - (minY + maxY) / 2;
  const fitScale = Math.min(safeW / Math.max(1, vbW), safeH / Math.max(1, vbH));
  const lastLink = links[links.length - 1];
  const travel = lastLink ? Math.max(1, travelMs(lastLink.length * fitScale)) : 1;
  let packetR: number = cfg.packetR;
  let packetCoreStroke: number = cfg.packetCoreStroke;
  let packetDotR: number = cfg.packetDotR;
  if (mode === 'vertical' && lastLink) {
    const renderedLink = lastLink.length * fitScale;
    const cssR = Math.min(7, Math.max(4.2, renderedLink * 0.19));
    packetR = Math.min(13, Math.max(6.5, cssR / fitScale));
    packetCoreStroke = Math.max(2.2, Math.min(cfg.packetCoreStroke, packetR * 0.3));
    packetDotR = Math.max(2.2, packetR * 0.34);
  }
  return {
    mode,
    vbW,
    vbH,
    tx,
    ty,
    scale: fitScale,
    stations,
    links,
    pill,
    travel,
    packetR,
    packetCoreStroke,
    packetDotR,
  };
}

function stationMarkup(station: PlacedStation, mode: Mode): string {
  const { node, x, y, note } = station;
  let labels = '';
  if (mode === 'horizontal') {
    labels = `<text class="clx-name" x="0" y="${H.nameY}" text-anchor="middle" font-size="${H.nameFs}">${esc(node.name)}</text>`;
    if (note) {
      labels += `<text class="clx-note" x="0" y="${H.noteY}" text-anchor="middle" font-size="${H.noteFs}">${esc(note)}</text>`;
    }
  } else {
    labels = `<text class="clx-name" x="${V.labelX}" y="${note ? V.nameY : V.nameOnlyY}" text-anchor="start" font-size="${V.nameFs}">${esc(node.name)}</text>`;
    if (note) {
      labels += `<text class="clx-note" x="${V.labelX}" y="${V.noteY}" text-anchor="start" font-size="${V.noteFs}">${esc(note)}</text>`;
    }
  }
  return `<g class="clx-station" data-station="${esc(node.id)}" transform="translate(${f(x)} ${f(y)})">${device(node.kind)}${labels}</g>`;
}

function pillMarkup(pill: PlacedPill): string {
  const x0 = -pill.w / 2;
  const y0 = -pill.h / 2;
  const rx = Math.min(10, pill.h / 2);
  const lines = pill.lines
    .map((line, index) => {
      const baseline = y0 + pill.padY + pill.lineHeight * (index + 0.5) + pill.fontSize * 0.35;
      return `<text class="clx-signal-text" x="0" y="${f(baseline)}" text-anchor="middle" font-size="${pill.fontSize}">${esc(line)}</text>`;
    })
    .join('\n');
  return `<g class="clx-signal" data-signal="${esc(pill.label)}" transform="translate(${f(pill.cx)} ${f(pill.cy)})"><rect class="clx-signal-rect" x="${f(x0)}" y="${f(y0)}" width="${f(pill.w)}" height="${f(pill.h)}" rx="${f(rx)}"/>${lines}</g>`;
}

function sceneMarkup(layout: Layout, nodes: Station[]): string {
  const lastLink = layout.links[layout.links.length - 1];
  const links = layout.links
    .map((link) => {
      const cls = link.last ? 'clx-link-g is-last' : 'clx-link-g is-earlier';
      return `<g class="${cls}" aria-hidden="true"><path class="clx-link" d="M${f(link.start.x)} ${f(link.start.y)} L${f(link.end.x)} ${f(link.end.y)}" marker-end="url(#map-arrow)"/></g>`;
    })
    .join('');
  const trail = lastLink
    ? `<path class="clx-trail" d="M${f(lastLink.start.x)} ${f(lastLink.start.y)} L${f(lastLink.end.x)} ${f(lastLink.end.y)}" aria-hidden="true"/>`
    : '';
  const stations = layout.stations.map((station) => stationMarkup(station, layout.mode)).join('');
  const pill = layout.pill ? pillMarkup(layout.pill) : '';
  const packet = lastLink
    ? `<g class="clx-packet" aria-hidden="true" transform="translate(${f(lastLink.start.x)} ${f(lastLink.start.y)})" style="opacity:0"><circle class="clx-pulse" r="${f(layout.packetR + 3)}" opacity="0"/><circle class="clx-halo" r="${f(layout.packetR * 1.85)}"/><circle class="clx-core" r="${f(layout.packetR)}" stroke-width="${layout.packetCoreStroke}"/><circle class="clx-dot" r="${layout.packetDotR}"/></g>`
    : '';
  const aria = [nodes.map((node) => node.name).join(' → '), layout.pill?.label]
    .filter(Boolean)
    .join(': ');
  return `<div class="map clx-root clx-${layout.mode === 'vertical' ? 'v' : 'h'}">
  <style>${STYLE}</style>
  <svg class="clx-svg" viewBox="0 0 ${f(layout.vbW)} ${f(layout.vbH)}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="${esc(aria)}">
    <defs>${ArrowMarker()}</defs>
    <g class="clx-scene" transform="translate(${f(layout.tx)} ${f(layout.ty)})">
      ${links}
      ${trail}
      ${stations}
      ${pill}
      ${packet}
    </g>
  </svg>
</div>`;
}

function restState(layout: Layout): PacketState {
  return {
    u: REST_U,
    opacity: 1,
    trailOpacity: TRAIL_OPACITY,
    pulseR: layout.packetR + 3,
    pulseOpacity: 0,
  };
}

function motionState(elapsed: number, layout: Layout, total: number): PacketState {
  const travel = Math.max(0.001, layout.travel);
  const clamped = Math.max(0, Math.min(total, elapsed));
  const cycle = travel + PACKET_PAUSE_MS;
  const maxLap = Math.max(0, Math.floor((total - travel) / cycle));
  const lap = Math.min(Math.floor(clamped / cycle), maxLap);
  const local = clamped - lap * cycle;
  const basePulseR = layout.packetR + 3;
  if (local < travel) {
    const u = clamp01(local / travel);
    return {
      u,
      opacity: 1,
      trailOpacity: TRAIL_OPACITY,
      pulseR: basePulseR,
      pulseOpacity: 0,
    };
  }
  const sinceEnd = local - travel;
  if (sinceEnd < PACKET_PAUSE_MS) {
    const t = clamp01(sinceEnd / PACKET_PAUSE_MS);
    const pulseT = smooth(t);
    return {
      u: 1,
      opacity: 0,
      trailOpacity: 0,
      pulseR: basePulseR + pulseT * layout.packetR * 2.8,
      pulseOpacity: 0.55 * (1 - t) * clamp01(t / 0.08),
    };
  }
  return { u: 1, opacity: 0, trailOpacity: 0, pulseR: basePulseR, pulseOpacity: 0 };
}

type Refs = {
  packet: SVGGElement | null;
  trail: SVGPathElement | null;
  pulse: SVGCircleElement | null;
};

function readRefs(container: HTMLElement): Refs {
  return {
    packet: container.querySelector<SVGGElement>('.clx-packet'),
    trail: container.querySelector<SVGPathElement>('.clx-trail'),
    pulse: container.querySelector<SVGCircleElement>('.clx-pulse'),
  };
}

function prefersReduced() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function renderCloseup(
  container: HTMLElement,
  scene: Scene,
  options: DiagramOptions,
): () => void {
  if (!container || typeof container !== 'object') return () => {};
  active.get(container)?.();

  const opts = options ?? ({} as DiagramOptions);
  const nodes = Array.isArray(scene?.nodes) ? scene.nodes : [];
  const beats = Array.isArray(scene?.beats) ? scene.beats : [];
  const safeScene: Scene =
    scene && Array.isArray(scene.nodes)
      ? scene
      : { ...scene, nodes, beats, links: [], blocked: [] };

  const playing = Boolean(opts.playing);
  const speed = Number.isFinite(opts.speed) && opts.speed > 0 ? opts.speed : 1;
  const reduced = opts.reducedMotion ?? prefersReduced();
  const progress0 = clamp01(Number(opts.progress) || 0);
  const animate = playing && !reduced;
  const restMode = reduced || (!playing && (progress0 <= 0 || progress0 >= 1));

  let disposed = false;
  let raf = 0;
  let observer: ResizeObserver | undefined;
  let layout: Layout;
  let refs: Refs;
  let duration = MIN_BASE_MS / speed;
  let total = MIN_BASE_MS;
  let startedAt = 0;
  let lastW = 0;
  let lastH = 0;
  let currentProgress = progress0;

  const now = () =>
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();

  const rafFn =
    typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame.bind(window)
      : typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame
        : null;
  const cafFn =
    typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function'
      ? window.cancelAnimationFrame.bind(window)
      : typeof cancelAnimationFrame === 'function'
        ? cancelAnimationFrame
        : null;

  function measure() {
    const w = container.clientWidth || 0;
    const h = container.clientHeight || 0;
    if (w > 0 && h > 0) return { w, h };
    if (w > 0) return { w, h: Math.max(320, Math.round(w * 0.62)) };
    if (h > 0) return { w: 780, h };
    return { w: 780, h: 500 };
  }

  function applyState(state: PacketState) {
    const link = layout.links[layout.links.length - 1];
    if (!link || !refs.packet || !refs.trail) return;
    const u = clamp01(state.u);
    const x = link.start.x + (link.end.x - link.start.x) * u;
    const y = link.start.y + (link.end.y - link.start.y) * u;
    refs.packet.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
    refs.packet.style.opacity = f(state.opacity);
    refs.trail.style.strokeDasharray = `${f(link.length * u)} ${f(link.length)}`;
    refs.trail.style.opacity = f(state.trailOpacity);
    if (refs.pulse) {
      refs.pulse.setAttribute('r', f(state.pulseR));
      refs.pulse.setAttribute('opacity', f(state.pulseOpacity));
    }
  }

  function stateAt(progress: number): PacketState {
    if (!layout.links.length) return restState(layout);
    if (restMode) return restState(layout);
    return motionState(progress * total, layout, total);
  }

  function resolveDuration(baseMs: number): number {
    let chosen =
      Number.isFinite(Number(opts.duration)) && Number(opts.duration) > 0
        ? Number(opts.duration)
        : baseMs / speed;
    if (typeof opts.setBaseDuration === 'function') {
      try {
        const scaled = opts.setBaseDuration(baseMs);
        if (typeof scaled === 'number' && Number.isFinite(scaled) && scaled > 0) chosen = scaled;
      } catch {
        /* keep the supplied duration when the host cannot retime */
      }
    }
    return chosen;
  }

  function advanceFrame() {
    const p = clamp01((now() - startedAt) / Math.max(1, duration));
    currentProgress = p;
    applyState(stateAt(p));
    if (p < 1 && rafFn) raf = rafFn(advanceFrame);
    else raf = 0;
  }

  function build(w: number, h: number) {
    lastW = w;
    lastH = h;
    layout = buildLayout(safeScene, nodes, w, h);
    const baseMs = Math.max(MIN_BASE_MS, Math.ceil(layout.travel + PACKET_PAUSE_MS));
    duration = Math.max(1, resolveDuration(baseMs));
    total = Math.max(1, duration * speed);
    layout.travel = Math.min(layout.travel, total);
    startedAt = now() - currentProgress * duration;
    container.innerHTML = sceneMarkup(layout, nodes);
    refs = readRefs(container);
    applyState(stateAt(currentProgress));
  }

  const initial = measure();
  build(initial.w, initial.h);

  if (animate && rafFn) raf = rafFn(advanceFrame);

  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => {
      if (disposed) return;
      const w = container.clientWidth || 0;
      const h = container.clientHeight || 0;
      if (w <= 0 || h <= 0) return;
      if (w === lastW && h === lastH) return;
      if (animate) currentProgress = clamp01((now() - startedAt) / Math.max(1, duration));
      build(w, h);
    });
    observer.observe(container);
  }

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    if (raf) {
      cafFn?.(raf);
      raf = 0;
    }
    observer?.disconnect();
    observer = undefined;
    if (active.get(container) === cleanup) active.delete(container);
  };
  active.set(container, cleanup);
  return cleanup;
}
