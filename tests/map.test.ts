import { describe, expect, it } from 'vite-plus/test';
import { maps } from '../src/maps/registry';
import { mountMap } from '../src/maps/map';
import { edgeKey, wire } from '../src/maps/scene';
import { describeRoute, describeSignal, linkDescriptions } from '../src/maps/descriptions';

describe('Network map', () => {
  it('covers every authored lesson step', () => {
    const lessons = import.meta.glob<{ lesson: { id: string; steps: unknown[] } }>(
      [
        '../src/lessons/networking/amt/[2-5]g.{js,ts}',
        '../src/lessons/networking/dn/{stp,stp-variants,vtp,vtp-variants,wan}.{js,ts}',
        '../src/lessons/networking/dn/{vlans,etherchannel,hsrp,routing,acl,qos,lan,evolution}.ts',
      ],
      { eager: true },
    );
    expect(Object.keys(lessons)).toHaveLength(17);
    for (const { lesson } of Object.values(lessons)) {
      expect(maps[lesson.id], lesson.id).toHaveLength(lesson.steps.length);
    }
  });

  it('keeps the canvas clear of decoration while retaining map content', () => {
    const host = document.createElement('div');
    const map = mountMap(host, maps['2g']![0]!, false);
    try {
      expect(host.querySelector('pattern#map-grid')).toBeNull();
      expect(host.querySelector('.map-station')).toBeTruthy();
      expect(host.querySelector('.map-wire')).toBeTruthy();
    } finally {
      map.destroy();
    }
  });

  it('uses valid stations and never sends a packet along a blocked link', () => {
    for (const scene of Object.values(maps).flat()) {
      for (const layout of [scene.nodes, scene.portrait].filter((nodes) => nodes !== undefined)) {
        const nodes = new Map(layout.map((n) => [n.id, n]));
        expect(nodes.size).toBe(layout.length);
        const blocked = scene.blocked.map((edge) => edge.split(' ').sort().join(' '));
        for (const pair of [...scene.links, ...scene.blocked]) {
          expect(pair.split(' ').every((id) => nodes.has(id))).toBe(true);
        }
        for (const member of scene.inactiveLanes ?? []) {
          expect(nodes.has(member.from) && nodes.has(member.to)).toBe(true);
          for (const hop of scene.beats.flat()) {
            if (edgeKey(hop.from, hop.to) !== edgeKey(member.from, member.to)) continue;
            expect(hop.lane).not.toBe(hop.from === member.from ? member.lane : -member.lane);
          }
        }
        for (const hop of scene.beats.flat()) {
          expect(hop.label).toBeTruthy();
          expect(blocked).not.toContain(edgeKey(hop.from, hop.to));
          const path = wire(nodes.get(hop.from)!, nodes.get(hop.to)!, hop.lane);
          expect(path.length).toBeGreaterThan(0);
          expect(path.at(0)).toEqual(path.points[0]);
          expect(path.at(1).x).toBeCloseTo(path.points.at(-1)!.x);
          expect(path.at(1).y).toBeCloseTo(path.points.at(-1)!.y);
        }
      }
    }
  });

  it('returns the LACP reply over the same member without drawing a third link', () => {
    const host = document.createElement('div');
    const map = mountMap(host, maps.etherchannel![1]!, false);
    try {
      expect(host.querySelectorAll('.map-wire')).toHaveLength(2);
      expect(host.querySelector('.route [marker-start]')).toBeTruthy();
      map.paint(0.25);
      const position = () =>
        host
          .querySelector('.map-packet')!
          .getAttribute('transform')!
          .slice(10, -1)
          .split(' ')
          .map(Number);
      const request = position();
      map.paint(0.75);
      expect(position()).toEqual(request.map((coordinate) => expect.closeTo(coordinate)));
      expect(host.querySelector('.map-tag')?.textContent).toBe('LACP reply');
    } finally {
      map.destroy();
    }
  });

  it('draws the failed EtherChannel member separately from the surviving route', () => {
    const host = document.createElement('div');
    const map = mountMap(host, maps.etherchannel!.at(-1)!, false);
    try {
      const failed = host.querySelector('.map-wire.blocked .map-wire-path');
      const active = host.querySelector('.map-wire.route .map-wire-path');
      expect(failed).toBeTruthy();
      expect(active).toBeTruthy();
      expect(failed?.getAttribute('d')).not.toBe(active?.getAttribute('d'));
      map.paint(0.25);
      expect(host.querySelector('.map-trail')?.getAttribute('d')).toBe(active?.getAttribute('d'));
    } finally {
      map.destroy();
    }
  });

  it('turns at the projected corner, and separates two-way traffic', () => {
    const a = { x: 0, y: 0 },
      b = { x: 400, y: 0 };
    const link = wire(a, b);
    expect(link.at(0.5).x).toBeCloseTo(200);
    expect(link.at(0.5).y).toBeCloseTo(112);
    expect(wire(b, a).at(0.5)).toEqual(link.at(0.5));
    expect(wire(a, b, 10).at(0.5).y).toBeGreaterThan(link.at(0.5).y);
    expect(wire(b, a, 10).at(0.5).y).toBeLessThan(link.at(0.5).y);
  });

  it('composes inspectable stations, directional lanes and live packet labels', () => {
    const host = document.createElement('div');
    const map = mountMap(host, maps['4g']![3]!, false);
    try {
      expect(host.querySelector('[data-device="ue"]')?.getAttribute('data-slot')).toBe(
        'network-phone',
      );
      const arrows = host.querySelectorAll('[data-slot="network-arrow"]');
      expect(arrows).toHaveLength(2);
      for (const arrow of arrows) {
        expect(arrow.querySelector('.map-wire-path')?.getAttribute('marker-end')).toBe(
          'url(#map-arrow)',
        );
        // A fixed screen-space hit area would cover the opposite lane on phones.
        expect(arrow.querySelector('.map-wire-hit')?.hasAttribute('vector-effect')).toBe(false);
      }
      const route = describeRoute(['Preamble', 'Identity + data']);
      expect(route).not.toBe(describeSignal('Preamble'));
      expect(arrows[0]?.getAttribute('aria-description')).toBe(route);
      const packet = host.querySelector('[data-slot="network-packet"]')!;
      for (const [time, label] of [
        [0.125, 'Preamble'],
        [0.375, 'Timing advance'],
      ] as const) {
        map.paint(time);
        expect(packet.querySelector('.map-tag')?.textContent).toBe(label);
        expect(packet.getAttribute('aria-description')).toBe(describeSignal(label));
      }
    } finally {
      map.destroy();
    }

    const tree = mountMap(host, maps['dn-stp']![5]!, true);
    try {
      const blocked = host.querySelector('.blocked[data-slot="network-link"]')!;
      expect(blocked.getAttribute('aria-description')).toBe(linkDescriptions.blocked);
      expect(blocked.querySelector('[marker-end="url(#map-arrow)"]')).toBeNull();
    } finally {
      tree.destroy();
    }
  });

  it('drives camera and travellers from one clock and freezes both with reduced motion', () => {
    const host = document.createElement('div');
    Object.defineProperty(host, 'clientWidth', { value: 800 });
    const example = maps['2g']![0]!;
    const map = mountMap(host, example, false);
    const traveller = host.querySelector('.map-packet')!;
    const camera = host.querySelector('.map-camera')!;
    const start = camera.getAttribute('transform');
    map.paint(0.125);
    const position = traveller.getAttribute('transform');
    expect(position!.slice(10, -1).split(' ').map(Number)).toEqual([
      expect.closeTo(100),
      expect.closeTo(168),
    ]);
    expect(camera.getAttribute('transform')).not.toBe(start);
    map.paint(0.375);
    expect(traveller.getAttribute('transform')).not.toBe(position);
    map.paint(0.125);
    expect(traveller.getAttribute('transform')).toBe(position);
    map.destroy();
    const still = mountMap(host, example, true);
    const markup = host.innerHTML;
    still.paint(0.375);
    expect(host.innerHTML).toBe(markup);
    still.destroy();
  });
});
