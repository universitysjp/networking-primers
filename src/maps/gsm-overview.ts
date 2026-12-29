import type { DiagramOptions } from '@/types';
import { esc } from '@/util';
import { device } from './devices';
import type { Point, Scene, Station } from './scene';
import { travelMs } from '@/lessons/networking/utils/motion.js';
import './gsm-overview.css';

type NodeId =
  | 'ms'
  | 'bts'
  | 'bsc'
  | 'msc'
  | 'pstn'
  | 'hlr'
  | 'auc'
  | 'eir'
  | 'sgsn'
  | 'ggsn'
  | 'net';

type Branch = 'voice' | 'data';
type HopKey = 'ms-bts' | 'bts-bsc' | 'bsc-msc' | 'msc-pstn' | 'bsc-sgsn' | 'sgsn-ggsn' | 'ggsn-net';

type HopDef = {
  key: HopKey;
  from: NodeId;
  to: NodeId;
  fallback: string;
  branch: Branch;
  beat: number;
};

// Five cues from gsmOverview: access, then the voice and GPRS branches fork.
const HOPS: readonly HopDef[] = [
  { key: 'ms-bts', from: 'ms', to: 'bts', fallback: 'Um', branch: 'voice', beat: 0 },
  { key: 'bts-bsc', from: 'bts', to: 'bsc', fallback: 'Abis', branch: 'voice', beat: 1 },
  { key: 'bsc-msc', from: 'bsc', to: 'msc', fallback: 'A', branch: 'voice', beat: 2 },
  { key: 'msc-pstn', from: 'msc', to: 'pstn', fallback: 'Voice', branch: 'voice', beat: 3 },
  { key: 'bsc-sgsn', from: 'bsc', to: 'sgsn', fallback: 'Gb', branch: 'data', beat: 2 },
  { key: 'sgsn-ggsn', from: 'sgsn', to: 'ggsn', fallback: 'Gn / GTP', branch: 'data', beat: 3 },
  { key: 'ggsn-net', from: 'ggsn', to: 'net', fallback: 'IP', branch: 'data', beat: 4 },
];
const BEAT_COUNT = 5;
const DATA_NODES = new Set<string>(['sgsn', 'ggsn', 'net']);
const REGISTER_NODES = new Set<string>(['hlr', 'auc', 'eir']);
const DEFAULT_SPEED = 1;

type LabelSlot = { anchor: 'middle' | 'start'; x: number; nameY: number; noteY: number };
type NodeSlot = { x: number; y: number; label: LabelSlot };
type EdgeSlot = { trimFrom: number; trimTo: number; label: Point };
type LayoutMode = 'wide' | 'narrow';
type Layout = {
  mode: LayoutMode;
  width: number;
  height: number;
  deviceScale: number;
  signalSize: number;
  nodes: Record<NodeId, NodeSlot>;
  edges: Record<HopKey, EdgeSlot>;
};

const WIDE_ABOVE: LabelSlot = { anchor: 'middle', x: 0, nameY: -90, noteY: -71 };
const WIDE_BELOW: LabelSlot = { anchor: 'middle', x: 0, nameY: 76, noteY: 95 };
const NARROW_ABOVE: LabelSlot = { anchor: 'middle', x: 0, nameY: -49, noteY: -34 };
const NARROW_BELOW: LabelSlot = { anchor: 'middle', x: 0, nameY: 59, noteY: 77 };
const NARROW_RIGHT: LabelSlot = { anchor: 'start', x: 46, nameY: 6, noteY: 24 };

const WIDE: Layout = {
  mode: 'wide',
  width: 1200,
  height: 700,
  deviceScale: 1,
  signalSize: 12,
  nodes: {
    ms: { x: 100, y: 360, label: WIDE_BELOW },
    bts: { x: 280, y: 360, label: WIDE_BELOW },
    bsc: { x: 465, y: 360, label: WIDE_BELOW },
    msc: { x: 680, y: 360, label: WIDE_BELOW },
    pstn: { x: 1035, y: 360, label: WIDE_BELOW },
    hlr: { x: 510, y: 130, label: WIDE_ABOVE },
    auc: { x: 680, y: 130, label: WIDE_ABOVE },
    eir: { x: 850, y: 130, label: WIDE_ABOVE },
    sgsn: { x: 680, y: 545, label: WIDE_BELOW },
    ggsn: { x: 860, y: 545, label: WIDE_BELOW },
    net: { x: 1035, y: 545, label: WIDE_BELOW },
  },
  edges: {
    'ms-bts': { trimFrom: 52, trimTo: 56, label: { x: 188, y: 334 } },
    'bts-bsc': { trimFrom: 56, trimTo: 56, label: { x: 372.5, y: 334 } },
    'bsc-msc': { trimFrom: 56, trimTo: 56, label: { x: 572.5, y: 334 } },
    'msc-pstn': { trimFrom: 56, trimTo: 52, label: { x: 859.5, y: 334 } },
    'bsc-sgsn': { trimFrom: 58, trimTo: 52, label: { x: 595.6, y: 430.2 } },
    'sgsn-ggsn': { trimFrom: 52, trimTo: 52, label: { x: 770, y: 519 } },
    'ggsn-net': { trimFrom: 52, trimTo: 44, label: { x: 951.5, y: 519 } },
  },
};

const NARROW: Layout = {
  mode: 'narrow',
  width: 560,
  height: 540,
  deviceScale: 0.72,
  signalSize: 16,
  nodes: {
    ms: { x: 62, y: 78, label: NARROW_ABOVE },
    bts: { x: 230, y: 78, label: NARROW_ABOVE },
    bsc: { x: 390, y: 78, label: NARROW_ABOVE },
    hlr: { x: 50, y: 214, label: NARROW_BELOW },
    auc: { x: 140, y: 214, label: NARROW_BELOW },
    eir: { x: 230, y: 214, label: NARROW_BELOW },
    msc: { x: 390, y: 214, label: NARROW_RIGHT },
    sgsn: { x: 260, y: 343, label: NARROW_BELOW },
    pstn: { x: 440, y: 343, label: NARROW_BELOW },
    ggsn: { x: 185, y: 464, label: NARROW_BELOW },
    net: { x: 55, y: 464, label: NARROW_BELOW },
  },
  edges: {
    'ms-bts': { trimFrom: 38, trimTo: 42, label: { x: 144, y: 53 } },
    'bts-bsc': { trimFrom: 42, trimTo: 38, label: { x: 310, y: 53 } },
    'bsc-msc': { trimFrom: 40, trimTo: 40, label: { x: 421, y: 146 } },
    'msc-pstn': { trimFrom: 42, trimTo: 40, label: { x: 463, y: 279 } },
    'bsc-sgsn': { trimFrom: 44, trimTo: 42, label: { x: 296, y: 190 } },
    'sgsn-ggsn': { trimFrom: 40, trimTo: 39, label: { x: 149, y: 390 } },
    'ggsn-net': { trimFrom: 42, trimTo: 36, label: { x: 115, y: 438 } },
  },
};

type HopTiming = { start: number; duration: number };
type EdgeGeom = {
  def: HopDef;
  label: string;
  d: string;
  arrow: string;
  labelPoint: Point;
  length: number;
  at: (t: number) => Point;
  timing: HopTiming;
};

const round = (value: number) => Math.round(value * 100) / 100;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function layoutFor(mode: LayoutMode): Layout {
  return mode === 'wide' ? WIDE : NARROW;
}

function detectMode(container: HTMLElement): LayoutMode {
  const fallback = typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : 1000;
  const width = container.clientWidth || fallback;
  return width >= 700 ? 'wide' : 'narrow';
}

function measureScale(container: HTMLElement, layout: Layout): number {
  const width = container.clientWidth || 0;
  const height = container.clientHeight || 0;
  const byWidth = width > 0 ? width / layout.width : 0;
  const byHeight = height > 0 ? height / layout.height : 0;
  if (byWidth > 0 && byHeight > 0) return Math.min(byWidth, byHeight);
  if (byWidth > 0) return byWidth;
  if (byHeight > 0) return byHeight;
  return 1;
}

function collectLabels(scene: Scene): Map<string, string> {
  const labels = new Map<string, string>();
  for (const beat of scene?.beats ?? []) {
    for (const hop of beat) {
      if (typeof hop?.from !== 'string' || typeof hop?.to !== 'string') continue;
      const label = typeof hop.label === 'string' ? hop.label.trim() : '';
      if (!label) continue;
      const key = `${hop.from}>${hop.to}`;
      if (!labels.has(key)) labels.set(key, label);
    }
  }
  return labels;
}

function buildGeometry(
  layout: Layout,
  stations: Map<string, Station>,
  labels: Map<string, string>,
): EdgeGeom[] {
  const result: EdgeGeom[] = [];
  for (const def of HOPS) {
    if (!stations.has(def.from) || !stations.has(def.to)) continue;
    const a = layout.nodes[def.from];
    const b = layout.nodes[def.to];
    const slot = layout.edges[def.key];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const start = { x: a.x + ux * slot.trimFrom, y: a.y + uy * slot.trimFrom };
    const end = { x: b.x - ux * slot.trimTo, y: b.y - uy * slot.trimTo };
    const vx = end.x - start.x;
    const vy = end.y - start.y;
    const length = Math.hypot(vx, vy);
    const dirX = vx / (length || 1);
    const dirY = vy / (length || 1);
    const d = `M${round(start.x)} ${round(start.y)} L${round(end.x)} ${round(end.y)}`;
    const arrowLength = 10;
    const arrowHalf = 4.6;
    const baseX = end.x - dirX * arrowLength;
    const baseY = end.y - dirY * arrowLength;
    const normalX = -dirY;
    const normalY = dirX;
    const arrow =
      `M${round(end.x)} ${round(end.y)} ` +
      `L${round(baseX + normalX * arrowHalf)} ${round(baseY + normalY * arrowHalf)} ` +
      `L${round(baseX - normalX * arrowHalf)} ${round(baseY - normalY * arrowHalf)} Z`;
    const at = (t: number): Point => {
      const u = clamp01(t);
      return { x: start.x + vx * u, y: start.y + vy * u };
    };
    const label =
      labels.get(`${def.from}>${def.to}`) ?? labels.get(`${def.to}>${def.from}`) ?? def.fallback;
    result.push({
      def,
      label,
      d,
      arrow,
      labelPoint: slot.label,
      length,
      at,
      timing: { start: 0, duration: 0 },
    });
  }
  return result;
}

// Equal-speed travel: each hop keeps its own length-based duration and a cue
// starts only after the previous cue has finished. Nothing is stretched to fill
// the step, so leftover step time stays idle after all packets arrive.
function applySchedule(
  geoms: EdgeGeom[],
  renderedScale: number,
  speedInput: number,
): { finish: number; base: number } {
  const speed = Number.isFinite(speedInput) && speedInput > 0 ? speedInput : DEFAULT_SPEED;
  const beatDurations = Array.from({ length: BEAT_COUNT }, () => 0);
  for (const geom of geoms) {
    const duration = travelMs(Math.max(0, geom.length * renderedScale));
    geom.timing.duration = duration;
    const beat = geom.def.beat;
    if (beat >= 0 && beat < BEAT_COUNT) {
      beatDurations[beat] = Math.max(beatDurations[beat] ?? 0, duration);
    }
  }
  const starts = Array.from({ length: BEAT_COUNT }, () => 0);
  let cursor = 0;
  for (let beat = 0; beat < BEAT_COUNT; beat += 1) {
    starts[beat] = cursor;
    cursor += beatDurations[beat] ?? 0;
  }
  for (const geom of geoms) {
    geom.timing.start = (starts[geom.def.beat] ?? 0) / speed;
    geom.timing.duration = geom.timing.duration / speed;
  }
  return { finish: cursor / speed, base: cursor };
}

function coreBusMarkup(layout: Layout, stations: Map<string, Station>): string {
  if (!['msc', 'hlr', 'auc', 'eir'].every((id) => stations.has(id))) return '';
  const { hlr, auc, eir, msc } = layout.nodes;
  const d =
    layout.mode === 'wide'
      ? `M${hlr.x} ${hlr.y} H${eir.x} M${auc.x} ${auc.y} V${msc.y}`
      : `M${hlr.x} ${hlr.y} H${msc.x}`;
  return `<path class="gsm-core-link" d="${d}"/>`;
}

function stationMarkup(station: Station, slot: NodeSlot, layout: Layout): string {
  const classes = ['gsm-station'];
  if (DATA_NODES.has(station.id)) classes.push('is-data');
  if (REGISTER_NODES.has(station.id)) classes.push('is-register');
  const label = slot.label;
  const name = `<text class="gsm-name" x="${round(label.x)}" y="${round(label.nameY)}" text-anchor="${label.anchor}">${esc(station.name)}</text>`;
  const note =
    station.note && layout.mode === 'wide'
      ? `<text class="gsm-note" x="${round(label.x)}" y="${round(label.noteY)}" text-anchor="${label.anchor}">${esc(station.note)}</text>`
      : '';
  return `<g class="${classes.join(' ')}" data-station="${esc(station.id)}" transform="translate(${round(slot.x)} ${round(slot.y)})">
    <g class="gsm-device" transform="scale(${layout.deviceScale})">${device(station.kind)}</g>
    <g class="gsm-label">${name}${note}</g>
  </g>`;
}

function signalWidth(label: string, fontSize: number): number {
  return Math.max(28, Math.ceil(label.length * fontSize * 0.6 + 14));
}

function edgeMarkup(geom: EdgeGeom, layout: Layout): string {
  const isData = geom.def.branch === 'data';
  const width = signalWidth(geom.label, layout.signalSize);
  const x = round(geom.labelPoint.x);
  const y = round(geom.labelPoint.y);
  return `<g class="gsm-link${isData ? ' is-data' : ''}" data-signal="${esc(geom.label)}" data-from="${esc(geom.def.from)}" data-to="${esc(geom.def.to)}">
    <path class="gsm-link-hit" d="${geom.d}" aria-hidden="true"/>
    <path class="gsm-link-line" d="${geom.d}" aria-hidden="true"/>
    <path class="gsm-link-arrow" d="${geom.arrow}" aria-hidden="true"/>
    <g class="gsm-signal" transform="translate(${x} ${y})">
      <rect x="${-width / 2}" y="-11" width="${width}" height="22" rx="11" aria-hidden="true"/>
      <text y="4" text-anchor="middle">${esc(geom.label)}</text>
    </g>
  </g>`;
}

function packetMarkup(geom: EdgeGeom): string {
  const isData = geom.def.branch === 'data';
  const start = geom.at(0.5);
  return `<g class="gsm-packet${isData ? ' is-data' : ''}" data-packet="${esc(geom.def.key)}" transform="translate(${round(start.x)} ${round(start.y)})" opacity="0" aria-hidden="true">
    <circle class="gsm-packet-halo" r="9.5"/>
    <circle class="gsm-packet-core" r="5.2"/>
    <circle class="gsm-packet-dot" r="1.8"/>
  </g>`;
}

function buildMarkup(layout: Layout, geoms: EdgeGeom[], stations: Map<string, Station>): string {
  const stationMarkupList: string[] = [];
  for (const station of stations.values()) {
    const slot = layout.nodes[station.id as NodeId];
    if (slot) stationMarkupList.push(stationMarkup(station, slot, layout));
  }
  const links = geoms.map((geom) => edgeMarkup(geom, layout)).join('');
  const packets = geoms.map(packetMarkup).join('');
  const bus = coreBusMarkup(layout, stations);
  const names = Array.from(stations.values(), (station) => station.name);
  const labels = geoms.map((geom) => geom.label);
  const aria = `${names.join(', ')}. ${labels.join(', ')}.`;
  return `<div class="gsm-overview" data-mode="${layout.mode}">
    <svg class="gsm-svg" viewBox="0 0 ${layout.width} ${layout.height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(aria)}" xmlns="http://www.w3.org/2000/svg">
      <g class="gsm-core" aria-hidden="true">${bus}</g>
      <g class="gsm-links">${links}</g>
      <g class="gsm-stations">${stationMarkupList.join('')}</g>
      <g class="gsm-packets">${packets}</g>
    </svg>
  </div>`;
}

export function renderGsmOverview(
  container: HTMLElement,
  scene: Scene,
  options: DiagramOptions,
): () => void {
  // The shell remounts on resize, speed changes and pause with the same progress.
  const stations = new Map(scene.nodes.map((station) => [station.id, station]));
  const layout = layoutFor(detectMode(container));
  const geoms = buildGeometry(layout, stations, collectLabels(scene));
  const schedule = applySchedule(geoms, measureScale(container, layout), options.speed);
  const duration = options.setBaseDuration?.(Math.max(5500, schedule.base)) ?? options.duration;
  const elapsed = clamp01(options.progress ?? 0) * duration;
  container.innerHTML = buildMarkup(layout, geoms, stations);
  const packets = container.querySelectorAll<SVGGElement>('.gsm-packet');
  if (options.reducedMotion || (!options.playing && elapsed === 0)) {
    packets.forEach((packet) => packet.setAttribute('opacity', '1'));
    return () => {};
  }

  let frame = 0;
  const start = performance.now() - elapsed;
  function paint(ms: number) {
    geoms.forEach((geom, i) => {
      const packet = packets[i]!;
      const t = (ms - geom.timing.start) / geom.timing.duration;
      const visible = t >= 0 && t < 1 && ms < duration;
      packet.setAttribute('opacity', visible ? '1' : '0');
      if (!visible) return;
      const point = geom.at(t);
      packet.setAttribute('transform', `translate(${round(point.x)} ${round(point.y)})`);
    });
    if (options.playing && ms < Math.min(schedule.finish, duration))
      frame = requestAnimationFrame(() => paint(performance.now() - start));
  }
  paint(elapsed);
  return () => cancelAnimationFrame(frame);
}
