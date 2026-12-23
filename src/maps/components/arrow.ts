import { esc } from '../../util';
import { describeRoute } from '../descriptions';
import type { Station, wire } from '../scene';
import { defineElement } from './element';

const networkArrow = defineElement('network-arrow');

export function ArrowMarker(): string {
  return `<marker id="map-arrow" orient="auto-start-reverse" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" viewBox="0 0 10 10">
    <path d="M0 0 10 5 0 10Z" fill="var(--map-flow)"/>
  </marker>`;
}

export function hitArea({ d, lane }: ReturnType<typeof wire>): string {
  // Opposite lanes meet at their centreline, even when the camera zooms out.
  const stroke = lane
    ? `stroke-width="${2 * Math.abs(lane)}"`
    : 'stroke-width="28" vector-effect="non-scaling-stroke"';
  return `<path class="map-wire-hit" d="${esc(d)}" fill="none" stroke="transparent" ${stroke} stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="none" pointer-events="stroke" aria-hidden="true"/>`;
}

export function Arrow(
  key: string,
  path: ReturnType<typeof wire>,
  from: Station,
  to: Station,
  labels: string[],
  bidirectional = false,
): string {
  const instance = networkArrow({
    id: `arrow-${key.replaceAll(' ', '-')}`,
    title: `${from.name} ${bidirectional ? '↔' : '→'} ${to.name} · ${labels.join(', ')}`,
    description: describeRoute(labels),
  });

  return instance.wrap(
    `${hitArea(path)}
    <path class="map-wire-path" d="${esc(path.d)}" fill="none" ${bidirectional ? 'marker-start="url(#map-arrow)"' : ''} marker-end="url(#map-arrow)"/>`,
    { class: 'map-wire route', 'data-edge': key },
  );
}
