import { bindDrag } from '@ui-sdk/core';
import { travelMs } from '../../shared/motion.js';
import { esc } from '../util';
import { ArrowMarker } from './components/arrow';
import { mountInspection } from './components/element';
import { NetworkLink } from './components/link';
import { Packet, Trail, updatePacket } from './components/packet';
import { StationNode } from './components/station';
import { mountZoomControls, zoomControls } from './components/zoom';
import { edgeKey, wire, type Hop, type Point, type Scene, type Station } from './scene';
import { gsm } from './gsm';
import { fiveG, lte, umts } from './mobile';
import { stp, stpVariants, vtp, vtpModes, wan } from './networks';
import { describeNetwork } from './descriptions';
import { vlans, etherchannel } from './switching';
import { hsrp, routing } from './routing';
import { acl, qos } from './policy';
import { lan, evolution } from './design';

export const maps: Record<string, Scene[]> = {
  '2g': gsm,
  '3g': umts,
  '4g': lte,
  '5g': fiveG,
  'dn-stp': stp,
  'stp-variants': stpVariants,
  vtp,
  'vtp-variants': vtpModes,
  wan,
  vlans: describeNetwork('vlans', vlans),
  etherchannel: describeNetwork('etherchannel', etherchannel),
  hsrp: describeNetwork('hsrp', hsrp),
  routing: describeNetwork('routing', routing),
  acl: describeNetwork('acl', acl),
  qos: describeNetwork('qos', qos),
  lan: describeNetwork('lan', lan),
  evolution: describeNetwork('evolution', evolution),
};

export { zoomControls };

const smooth = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const move = ({ x, y }: Point) => `translate(${x} ${y})`;

function frame(points: Point[], width: number, height: number) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const w = Math.max(...xs) - x;
  const h = Math.max(...ys) - y;
  return { x: x + w / 2, y: y + h / 2, scale: Math.min(width / (w + 226), height / (h + 242)) };
}

export function mountMap(
  host: HTMLElement,
  scene: Scene,
  reduced: boolean,
  onDuration?: (ms: number) => void,
) {
  const layout = () => (host.clientWidth < 540 && scene.portrait ? scene.portrait : scene.nodes);
  let nodes = layout();
  let drawing = draw(host, scene, nodes, reduced, onDuration);
  let progress = 0;
  const observer = new ResizeObserver(() => {
    if (layout() !== nodes) {
      nodes = layout();
      drawing.destroy();
      drawing = draw(host, scene, nodes, reduced, onDuration);
    }
    drawing.resize();
    drawing.paint(progress);
  });
  observer.observe(host);
  drawing.resize();
  drawing.paint(0);
  return {
    paint(t: number) {
      progress = t;
      drawing.paint(t);
    },
    destroy: () => {
      observer.disconnect();
      drawing.destroy();
    },
  };
}

function laneKey({ from, to, lane }: Pick<Hop, 'from' | 'to' | 'lane'>) {
  return lane === undefined ? `${from} ${to}` : `${from} ${to} ${lane}`;
}

function draw(
  host: HTMLElement,
  scene: Scene,
  nodes: Scene['nodes'],
  reduced: boolean,
  onDuration?: (ms: number) => void,
) {
  const { beats } = scene;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = new Map<string, ReturnType<typeof wire>>();
  const endpoints = new Map<string, { from: Station; to: Station }>();
  const blocked = new Set(scene.blocked.map((pair) => pair.split(' ').sort().join(' ')));
  const directions = new Set(beats.flat().map((h) => `${h.from} ${h.to}`));
  const directionLabels = new Map<string, string[]>();
  const bidirectional = new Set<string>();
  const allPaths = beats.map((beat) =>
    beat.map((hop) => {
      const from = byId.get(hop.from)!;
      const to = byId.get(hop.to)!;
      // A reply on an explicit physical member retraces the request. Keep one
      // inspectable link and use its reverse geometry for the returning packet.
      const reverse =
        hop.lane === undefined
          ? undefined
          : laneKey({ from: hop.to, to: hop.from, lane: -hop.lane });
      const back = reverse !== undefined && edges.has(reverse);
      const key = back ? reverse : laneKey(hop);
      const labels = directionLabels.get(key) ?? [];
      if (!labels.includes(hop.label)) labels.push(hop.label);
      directionLabels.set(key, labels);
      if (back) {
        bidirectional.add(key);
        return { from, to, key, path: wire(from, to, hop.lane), label: hop.label };
      }
      const offset = hop.lane ?? (directions.has(`${to.id} ${from.id}`) ? 10 : 0);
      const path = edges.get(key) ?? wire(from, to, offset);
      edges.set(key, path);
      endpoints.set(key, { from, to });
      return { from, to, key, path, label: hop.label };
    }),
  );
  const paths = scene.closeup ? allPaths.slice(-1) : allPaths;
  for (const member of scene.inactiveLanes ?? []) {
    const key = laneKey(member);
    const from = byId.get(member.from)!;
    const to = byId.get(member.to)!;
    edges.set(key, wire(from, to, member.lane));
    endpoints.set(key, { from, to });
    if (member.blocked) blocked.add(key);
  }
  for (const pair of [...scene.links, ...scene.blocked]) {
    const [a, b] = pair.split(' ') as [string, string];
    const key = edgeKey(a, b);
    if (!edges.has(`${b} ${a}`) && !edges.has(`${a} ${b}`)) {
      const from = byId.get(a)!;
      const to = byId.get(b)!;
      edges.set(key, wire(from, to));
      endpoints.set(key, { from, to });
    }
  }
  const lines = Array.from(edges, ([key, path]) => {
    const { from, to } = endpoints.get(key)!;
    return NetworkLink(
      key,
      path,
      from,
      to,
      directionLabels.get(key) ?? [],
      blocked.has(key) || blocked.has(edgeKey(from.id, to.id)),
      bidirectional.has(key),
    );
  }).join('');
  const stations = nodes.map((n) => StationNode(n)).join('');
  const focus = scene.closeup ? paths[0]?.[0] : undefined;
  const midpoint = focus?.path.at(0.5);
  if (focus && midpoint) {
    const lower = focus.from.y > focus.to.y ? focus.from : focus.to;
    const gap = Math.abs(lower.x - midpoint.x) - 58;
    // Leave room for the device at the high end of the diagonal.
    midpoint.x += Math.sign(lower.x - midpoint.x) * Math.max(0, 5.5 * focus.label.length - gap);
  }
  const caption =
    focus && midpoint
      ? `<text class="map-interface" x="${midpoint.x}" y="${midpoint.y - 27}" pointer-events="none">${esc(focus.label)}</text>`
      : '';
  const count = Math.max(...beats.map((beat) => beat.length));
  host.innerHTML = `<div class="map relative min-w-0 overflow-hidden">
    <svg class="map-canvas block h-full w-full" role="group" aria-label="${paths.map((beat) => beat.map((h) => `${h.from.name} to ${h.to.name}: ${h.label}`).join(', ')).join('; ')}">
      <defs>
        <pattern id="map-grid" patternUnits="userSpaceOnUse" width="80" height="44.8">
          <path d="M0 0 80 44.8M80 0 0 44.8" stroke="var(--map-grid)" stroke-width="1" vector-effect="non-scaling-stroke"/>
        </pattern>
        ${ArrowMarker()}
      </defs>
      <g class="map-camera">
        <rect x="-3000" y="-3000" width="6000" height="6000" fill="url(#map-grid)"/>
        ${lines}
        ${Array.from({ length: count }, () => Trail()).join('')}
        ${stations}
        ${caption}
        ${Array.from({ length: count }, () => Packet()).join('')}
      </g>
    </svg>
    ${zoomControls('map')}
    <div class="map-readout absolute inset-x-0 bottom-0 flex items-center justify-center gap-2" aria-hidden="true"></div>
  </div>`;
  const inspection = mountInspection(host);
  const mapRoot = host.querySelector<HTMLElement>('.map')!;
  const canvas = host.querySelector('svg')!;
  const camera = canvas.querySelector('.map-camera')!;
  const status = host.querySelector<HTMLElement>('.map-readout')!;
  const devices = Array.from(canvas.querySelectorAll<SVGGElement>('.map-station'));
  const lanes = Array.from(canvas.querySelectorAll<SVGGElement>('.map-wire.route'));
  const packets = Array.from(canvas.querySelectorAll<SVGGElement>('.map-packet'), (g, i) => ({
    g,
    tag: g.querySelector('.map-tag')!,
    wave: g.querySelector('.map-wave')!,
    trail: canvas.querySelectorAll<SVGPathElement>('.map-trail')[i]!,
  }));
  let width = 1,
    height = 1;
  let fit = frame(nodes, width, height);
  let current = fit;
  let manual: typeof fit | null = null;
  let previous = -2;
  let progress = 0;
  const views = () =>
    paths.map((beat) =>
      frame(
        beat.flatMap((h) => [h.from, h.to, ...h.path.points]),
        width,
        height,
      ),
    );
  let closeups = views();
  const settle = 340;
  const timing = paths.map(() => ({ start: 0, end: 0, travel: [] as number[] }));
  let runMs = 0;
  let stepMs = 0;
  const zoom = (scale: number) => Math.min(scale, fit.scale * 2.4);

  function project(view: typeof fit) {
    if (current.x === view.x && current.y === view.y && current.scale === view.scale) return;
    current = view;
    camera.setAttribute(
      'transform',
      `translate(${width / 2} ${height / 2 + 42}) scale(${view.scale}) translate(${-view.x} ${-view.y})`,
    );
  }

  function paint(t: number) {
    progress = t;
    if (reduced) t = 0;
    // Repeat short exchanges only when a whole second pass fits. Keep the
    // remaining reading time still instead of stretching the packet motion.
    const elapsed = t * stepMs;
    const cycle = runMs + 450;
    const lap = scene.closeup
      ? Math.min(Math.floor(elapsed / cycle), Math.floor((stepMs - runMs) / cycle))
      : 0;
    const time = Math.min(runMs, elapsed - lap * cycle);
    const moving = t > 0 && t < 1 && time < runMs;
    const index = timing.findIndex((slot) => time <= slot.end);
    const slot = timing[index]!;
    const local = time - slot.start;
    const phase = local / (slot.end - slot.start);
    const beat = paths[index]!;
    const here = closeups[index]!;
    // Blend between neighbouring camera positions while the packet is inside
    // a station. The first and last beat bookend the tour with the whole map.
    const adjacent = phase < 0.5 ? closeups[index - 1] : closeups[index + 1];
    const other = adjacent ?? fit;
    const distance = Math.min(local, slot.end - time) / settle;
    const blend = adjacent ? smooth(0.5 + distance / 2) : smooth(distance);
    if (!manual)
      project({
        x: mix(other.x, here.x, blend),
        y: mix(other.y, here.y, blend),
        scale: mix(zoom(other.scale), zoom(here.scale), blend),
      });
    const state = moving ? index : -1;
    if (state !== previous) {
      previous = state;
      canvas.classList.toggle('tracking', moving);
      const members = new Set(beat.flatMap((h) => [h.from.id, h.to.id]));
      devices.forEach((g) =>
        g.classList.toggle('is-dim', moving && !members.has(g.dataset.device!)),
      );
      lanes.forEach((g) =>
        g.classList.toggle(
          'is-dim',
          (moving || !!scene.closeup) && !beat.some((h) => h.key === g.dataset.edge),
        ),
      );
      status.innerHTML = moving
        ? beat
            .map((h) => `<span>${h.from.name} → ${h.to.name} <strong>${h.label}</strong></span>`)
            .join('')
        : `<span>${esc(scene.readout ?? [...new Set(paths.flat().map((h) => h.label))].join(' · '))}</span>`;
      packets.forEach(({ g, trail }, i) => {
        const h = beat[i];
        g.style.display = trail.style.display = moving && h ? '' : 'none';
        if (!h) return;
        trail.setAttribute('d', h.path.d);
        updatePacket(g, h.label, h.from, h.to);
      });
      inspection.refresh();
    }
    if (!moving) return;
    beat.forEach((h, i) => {
      const { g, tag, trail, wave } = packets[i]!;
      const duration = slot.travel[i]!;
      const u = Math.min(1, Math.max(0, (local - settle) / duration));
      const opacity = Math.min(
        smooth(local / settle),
        smooth((duration + 2 * settle - local) / settle),
      );
      const point = h.path.at(u);
      g.setAttribute('transform', move(point));
      g.style.opacity = trail.style.opacity = String(opacity);
      trail.setAttribute('stroke-dasharray', `${u} 1`);
      const pulse = phase < 0.5 ? smooth(phase / 0.29) : smooth((phase - 0.76) / 0.24);
      wave.setAttribute('r', String(7 + pulse * 22));
      wave.setAttribute('opacity', String(1 - pulse));
      // Offset towards the open side of the lane. Constrain wider tags to
      // the gap between devices and put opposing broadcasts on opposite sides.
      const dy = h.to.y - h.from.y;
      const dx = h.to.x - h.from.x;
      const lower = dy > 0 ? h.to : h.from;
      const upper = dy > 0 ? h.from : h.to;
      const opposing = beat.some((other) => other.from === h.to && other.to === h.from);
      const side = opposing
        ? Math.sign(dx)
        : dy === 0 || (lower.above && (upper.above || lower.name.length > upper.name.length))
          ? 1
          : -1;
      const offset =
        dx === 0
          ? (opposing ? -Math.sign(dy) : beat.some((other) => other.to.x > h.from.x) ? -1 : 1) *
            Math.max(65, h.label.length * 4.3 + 22)
          : Math.sign(dx * dy) * -side * 24;
      const gap = dx === 0 ? 0 : Math.max(0, Math.abs(dx) / 2 - 68 - h.label.length * 4.3);
      const center = (h.from.x + h.to.x) / 2;
      const x =
        dx === 0
          ? offset
          : h.path.points.length === 3 && dy !== 0
            ? Math.sign(dx * dy) * 48
            : Math.max(center - gap, Math.min(center + gap, point.x + offset)) - point.x;
      const midpointY = (h.from.y + h.to.y) / 2 - point.y;
      const wideLabel = Math.max(h.from.name.length, h.to.name.length) > 10;
      const y =
        dx === 0
          ? midpointY
          : wideLabel && Math.abs(dx) === 200 && !opposing && !h.path.lane
            ? midpointY + side * 49
            : wideLabel && dy === 0 && !h.from.above && h.to.above
              ? -34
              : side * 34;
      tag.setAttribute('transform', `translate(${x} ${y})`);
    });
  }

  function resize() {
    width = Math.max(1, canvas.clientWidth || host.clientWidth);
    height = Math.max(1, (canvas.clientHeight || host.clientHeight) - 78);
    fit = frame([...nodes, ...Array.from(edges.values()).flatMap((p) => p.points)], width, height);
    closeups = views();
    runMs = 0;
    paths.forEach((beat, i) => {
      const travel = beat.map((hop) => travelMs(hop.path.length * zoom(closeups[i]!.scale)));
      const start = runMs;
      runMs += 2 * settle + Math.max(...travel);
      timing[i] = { start, end: runMs, travel };
    });
    stepMs = onDuration ? Math.max(5500, Math.ceil(runMs)) : runMs;
    onDuration?.(stepMs);
    const compact = fit.scale < 0.65;
    canvas.classList.toggle('compact', compact);
    const scale = Math.min(1.55, Math.max(1, 11.5 / (fit.scale * 18)));
    canvas.style.setProperty('--label-scale', String(scale));
    manual = null;
    current = { ...fit, scale: 0 };
  }

  const controls = mountZoomControls(mapRoot, 'map', (action) => {
    inspection.dismiss();
    if (action === 'fit') {
      manual = null;
      paint(progress);
    } else {
      const scale = Math.max(
        fit.scale * 0.75,
        Math.min(fit.scale * 4, current.scale * (action === 'in' ? 1.3 : 1 / 1.3)),
      );
      manual = { ...current, scale };
      project(manual);
    }
  });
  let drag: Point | undefined;
  let resumeHover = 0;
  let stopDrag: (() => void) | undefined;
  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    if (event.isPrimary === false && event.pointerType && event.pointerType !== 'mouse') return;
    const target = event.target;
    if (!(target instanceof Element) || !target.closest('.map-canvas')) return;
    stopDrag?.();
    drag = { x: event.clientX, y: event.clientY };
    stopDrag = bindDrag(mapRoot, event, {
      threshold: 5,
      onStart: () => {
        cancelAnimationFrame(resumeHover);
        inspection.setPanning(true);
      },
      onMove: ({ x, y }) => {
        if (!drag) return;
        const limit = (v: number, center: number, range: number) =>
          Math.min(center + range, Math.max(center - range, v));
        manual = {
          x: limit(current.x - (x - drag.x) / current.scale, fit.x, width / fit.scale / 2),
          y: limit(current.y - (y - drag.y) / current.scale, fit.y, height / fit.scale / 2),
          scale: current.scale,
        };
        project(manual);
        drag = { x, y };
      },
      onEnd: () => {
        drag = undefined;
        stopDrag = undefined;
        // Releasing pointer capture fires pointerenter under a stationary mouse.
        resumeHover = requestAnimationFrame(() => inspection.setPanning(false));
      },
    });
  };
  mapRoot.addEventListener('pointerdown', onPointerDown);
  return {
    paint,
    resize,
    destroy() {
      stopDrag?.();
      cancelAnimationFrame(resumeHover);
      stopDrag = undefined;
      drag = undefined;
      mapRoot.removeEventListener('pointerdown', onPointerDown);
      controls.destroy();
      inspection.destroy();
    },
  };
}
