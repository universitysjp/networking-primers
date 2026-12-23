import { esc } from '../../util';
import { describeStation } from '../descriptions';
import { device, type Device } from '../devices';
import type { Station } from '../scene';
import { defineElement } from './element';

const stationPrimitives = {
  satellite: defineElement('network-satellite'),
  phone: defineElement('network-phone'),
  tower: defineElement('network-tower'),
  antenna: defineElement('network-antenna'),
  switch: defineElement('network-switch'),
  router: defineElement('network-router'),
  controller: defineElement('network-controller'),
  gateway: defineElement('network-gateway'),
  server: defineElement('network-server'),
  database: defineElement('network-database'),
  cloud: defineElement('network-cloud'),
  building: defineElement('network-building'),
  pc: defineElement('network-pc'),
  laptop: defineElement('network-laptop'),
  modem: defineElement('network-modem'),
} satisfies Record<Device, unknown>;

export function StationNode(n: Station): string {
  const instance = stationPrimitives[n.kind]({
    id: `station-${n.id}`,
    title: n.note ? `${n.name}: ${n.note}` : n.name,
    description: describeStation(n),
  });
  const label = `<g class="map-label" transform="translate(0 ${n.above ? -70 : 72})">
    <text y="${n.above && n.note ? -19 : 0}">${esc(n.name)}</text>
    ${n.note ? `<text y="${n.above ? 0 : 19}" class="map-note">${esc(n.note)}</text>` : ''}
  </g>`;

  return instance.wrap(
    `<rect class="map-station-hit" x="-47" y="-52" width="94" height="104" fill="transparent" pointer-events="all"/>
    ${device(n.kind)}${label}`,
    {
      class: 'map-station',
      'data-device': n.id,
      transform: `translate(${n.x} ${n.y})`,
    },
  );
}
