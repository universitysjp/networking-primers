import { describe, expect, it } from 'vite-plus/test';
import { scheduleFlows } from '@/lessons/networking/dn/lib/animation.js';
import { measureBaseMs, syncMotion } from '@/lessons/networking/amt/motion.js';
import { travelMs } from '@/lessons/networking/utils/motion.js';
import { mountMap } from '../src/maps/map';
import { fork, node, route, scene } from '../src/maps/scene';

describe('Packet speed', () => {
  it('uses the fitted SVG scale and keeps each pause before its intended 5G hop', () => {
    const host = document.createElement('div');
    host.innerHTML = `<div><svg>
      <path id="link" d="M0 0 L220 0"/>
      <g><animateMotion data-motion="free"><mpath href="#link"/></animateMotion></g>
      <g><animateMotion data-motion="sequence" data-t0="0.1" data-t1="0.2"><mpath href="#link"/></animateMotion></g>
      <g><animateMotion data-motion="sequence" data-t0="0.5" data-t1="0.8"><mpath href="#link"/></animateMotion></g>
    </svg></div>`;
    Object.assign(host.querySelector('path')!, {
      getCTM: () => ({ a: 0.5, b: 0 }),
      getTotalLength: () => 220,
    });
    const ctx = { speed: 2, defaultBaseMs: 10000, durMs: 4000, animate: false };
    // 1 s lead + 1 s trip + 3 s pause + 1 s trip + 2 s tail.
    expect(measureBaseMs(host, ctx)).toBe(8000);
    const cleanup = syncMotion(host, ctx);
    try {
      const [free, first, second] = host.querySelectorAll('animateMotion');
      expect(parseFloat(free!.getAttribute('dur')!)).toBe(0.5);
      expect(first!.getAttribute('keyTimes')?.split(';').map(Number)).toEqual([0, 0.125, 0.25, 1]);
      expect(second!.getAttribute('keyTimes')?.split(';').map(Number)).toEqual([0, 0.625, 0.75, 1]);
    } finally {
      cleanup();
    }
  });

  it('uses the same speed for simultaneous paths and waits for the longer one', () => {
    const { slots, duration } = scheduleFlows(
      [{ start: 0 }, { start: 0 }, { start: 0.4 }],
      [110, 330, 220],
    );
    expect(slots.map((s) => s.duration)).toEqual([1000, 3000, 2000]);
    expect(slots[0]!.start).toBe(slots[1]!.start);
    expect(slots[2]!.start).toBeGreaterThanOrEqual(slots[1]!.start + 3000);
    expect(duration).toBeGreaterThanOrEqual(slots[2]!.start + 2000);
  });

  it('lets the shorter map branch finish while the longer branch keeps moving', () => {
    const host = document.createElement('div');
    Object.defineProperties(host, { clientWidth: { value: 826 }, clientHeight: { value: 720 } });
    const topology = scene(
      [
        node('a', 0, 0, 'switch', 'S1'),
        node('b', -1, 1, 'switch', 'S2'),
        node('c', 2, 2, 'switch', 'S3'),
      ],
      fork(route('a b', 'Frame'), route('a c', 'Frame')),
    );
    let duration = 0;
    const map = mountMap(host, topology, false, (ms) => {
      duration = ms;
    });
    try {
      const packets = Array.from(host.querySelectorAll<SVGGElement>('.map-packet'));
      const positions = (ms: number) => {
        map.paint(ms / duration);
        return packets.map((p) =>
          p.getAttribute('transform')!.slice(10, -1).split(' ').map(Number),
        );
      };
      const start = positions(400);
      const end = positions(900);
      for (const [i, [x, y]] of end.entries()) {
        expect(Math.hypot(x! - start[i]![0]!, y! - start[i]![1]!)).toBeCloseTo(55);
      }
      map.paint(2000 / duration);
      expect(packets.map((p) => Number(p.style.opacity))).toEqual([0, 1]);
    } finally {
      map.destroy();
    }
  });

  it('moves 110 fitted pixels per second at 1× across different lengths and hop counts', () => {
    expect(travelMs(110)).toBe(1000);
    for (const [length, hops] of [
      [1, 1],
      [1, 4],
      [2, 3],
    ] as const) {
      const host = document.createElement('div');
      const nodes = Array.from({ length: hops + 1 }, (_, i) =>
        node(String(i), i * length, (i % 2) * length, 'switch', 'S1'),
      );
      let duration = 0;
      Object.defineProperties(host, { clientWidth: { value: 1040 }, clientHeight: { value: 720 } });
      const drawing = mountMap(
        host,
        scene(nodes, route(nodes.map((n) => n.id).join(' '), 'Frame')),
        false,
        (ms) => {
          duration = ms;
        },
      );
      try {
        const position = (ms: number) => {
          drawing.paint(ms / duration);
          const [x, y] = host
            .querySelector('.map-packet')!
            .getAttribute('transform')!
            .slice(10, -1)
            .split(' ')
            .map(Number);
          const scale = Number(
            host
              .querySelector('.map-camera')!
              .getAttribute('transform')!
              .match(/scale\(([^)]+)\)/)![1],
          );
          return [x! * scale, y! * scale] as const;
        };
        const [x, y] = position(400);
        const [a, b] = position(900);
        expect(Math.hypot(a - x, b - y)).toBeCloseTo(55);
      } finally {
        drawing.destroy();
      }
    }
  });
});
