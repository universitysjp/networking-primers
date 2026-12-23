import { describeSignal } from '../descriptions';
import type { Station } from '../scene';
import { defineElement, updateElement } from './element';

const networkPacket = defineElement('network-packet');

export function Packet(): string {
  const instance = networkPacket({
    id: 'packet',
    title: '',
    description: '',
  });

  return instance.wrap(
    `<circle class="map-wave" fill="none" stroke="var(--map-flow)" stroke-width="1.6"/>
    <circle r="14" opacity=".2"/>
    <circle r="7" stroke="var(--bg)" stroke-width="2"/>
    <circle r="2.5" fill="var(--bg)"/>
    <g class="map-tag"><rect height="25" y="-12.5" rx="3"/><text y="5"/></g>`,
    {
      class: 'map-packet',
      style: 'display:none',
    },
  );
}

export function Trail(): string {
  return '<path class="map-trail" pathLength="1"/>';
}

export function updatePacket(g: SVGGElement, label: string, from: Station, to: Station): void {
  g.querySelector('text')!.textContent = label;
  const w = label.length * 8.6 + 16;
  const rect = g.querySelector('rect')!;
  rect.setAttribute('width', String(w));
  rect.setAttribute('x', String(-w / 2));
  const available = Math.abs(to.x - from.x) - 124;
  g.style.setProperty('--tag-scale', String(available > 0 ? Math.min(1, available / w) : 1));
  const title = `${from.name} to ${to.name}: ${label}`;
  updateElement(g, title, describeSignal(label));
}
