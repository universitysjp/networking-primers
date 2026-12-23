import { esc } from '../../util';
import { linkDescriptions } from '../descriptions';
import type { Station, wire } from '../scene';
import { Arrow, hitArea } from './arrow';
import { defineElement } from './element';

const networkLink = defineElement('network-link');

export function NetworkLink(
  key: string,
  path: ReturnType<typeof wire>,
  from: Station,
  to: Station,
  labels: string[],
  blocked: boolean,
  bidirectional = false,
): string {
  if (!blocked && labels.length > 0) return Arrow(key, path, from, to, labels, bidirectional);

  const instance = networkLink({
    id: `link-${key.replaceAll(' ', '-')}`,
    title: `${from.name} — ${to.name}`,
    description: blocked ? linkDescriptions.blocked : linkDescriptions.idle,
  });
  const { x, y } = path.at(0.5);
  const marker = blocked
    ? `<g transform="translate(${x} ${y})" aria-hidden="true"><circle r="13" fill="var(--bg)"/><path d="M-5-5 5 5M5-5-5 5"/></g>`
    : '';

  return instance.wrap(
    `${hitArea(path)}
    <path class="map-wire-path" d="${esc(path.d)}" fill="none" marker-end="none"/>
    ${marker}`,
    {
      class: `map-wire${blocked ? ' blocked' : ''}`,
      'data-edge': key,
    },
  );
}
