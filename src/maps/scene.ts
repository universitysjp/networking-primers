import type { Device } from './devices';

export type Point = { x: number; y: number };
export type Station = Point & {
  id: string;
  kind: Device;
  name: string;
  note: string;
  above: boolean;
  description?: string;
};
export type Hop = { from: string; to: string; label: string; lane?: number };
export type Scene = {
  nodes: Station[];
  beats: Hop[][];
  links: string[];
  blocked: string[];
  readout?: string;
  closeup?: boolean;
  /** Offset from the centreline, measured in the direction from → to. */
  inactiveLanes?: { from: string; to: string; lane: number; blocked: boolean }[];
  portrait?: Station[];
};

// One lattice step is five grid diamonds. Diagonal neighbours lie on
// perpendicular ground axes in the isometric projection.
export function node(
  id: string,
  x: number,
  y: number,
  kind: Device,
  name: string,
  note = '',
  above = false,
): Station {
  return { id, x: x * 200, y: y * 112, kind, name, note, above };
}

export function route(ids: string, ...labels: string[]): Hop[][] {
  const stops = ids.split(' ');
  return stops.slice(1).map((to, i) => [{ from: stops[i]!, to, label: labels[i] ?? labels[0]! }]);
}

export function fork(...routes: Hop[][][]): Hop[][] {
  const count = Math.max(...routes.map((path) => path.length));
  return Array.from({ length: count }, (_, i) => routes.flatMap((path) => path[i] ?? []));
}

export function scene(
  nodes: Station[],
  beats: Hop[][],
  links: string[] = [],
  blocked: string[] = [],
): Scene {
  const widest = Math.max(...nodes.map((n) => n.x)) - Math.min(...nodes.map((n) => n.x));
  // Spread a single exchange out to make room for its message, e.g. an LTE
  // timing advance, without moving the ports off their grid axes.
  if (nodes.length === 2 && widest === 200) {
    const [a, b] = nodes as [Station, Station];
    nodes = [a, { ...b, x: a.x + (b.x - a.x) * 1.6, y: a.y + (b.y - a.y) * 1.6 }];
  }
  return { nodes, beats, links, blocked };
}

export function portrait(
  source: Scene,
  positions: Record<string, [number, number, boolean?]>,
): Scene {
  return {
    ...source,
    portrait: source.nodes.map((n) => {
      const [x, y, above] = positions[n.id]!;
      return { ...n, x: x * 200, y: y * 112, above: above ?? false };
    }),
  };
}

// Fold longer chains back along a second row so end-to-end routes fit the stage.
export function chain(items: [Device, string, string?][], ...labels: string[]) {
  const positions: [number, number][] =
    items.length <= 4
      ? [
          [0, 1],
          [1, 0],
          [2, 1],
          [3, 0],
        ]
      : [
          [0, 1],
          [1, 0],
          [2, 1],
          [3, 2],
          [2, 3],
          [1, 4],
          [0, 3],
        ];
  const nodes = items.map(([kind, name, note], i) => {
    const [x, y] = positions[i]!;
    return node(String(i), x, y, kind, name, note, y === 0 || (items.length > 4 && i === 2));
  });
  const path = scene(nodes, route(nodes.map((n) => n.id).join(' '), ...labels));
  if (nodes.length < 4) return path;
  const narrow: [number, number, boolean?][] = [
    [0, 0, true],
    [1, 1, true],
    [2, 2, true],
    [1, 3],
    [0, 4],
    [1, 5],
    [2, 6],
  ];
  return portrait(path, Object.fromEntries(nodes.map((n, i) => [n.id, narrow[i]!])));
}

export function edgeKey(a: string, b: string) {
  return a < b ? `${a} ${b}` : `${b} ${a}`;
}

// Both the visible stroke and the traveller use this exact polyline. Clip to
// the two hardware ports; don't fly through the centre of the artwork.
export function wire(a: Point, b: Point, lane = 0) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const corner = dx !== 0 && Math.abs(Math.abs(dx) * 0.56 - Math.abs(dy)) > 0.01;
  const mid = {
    x: (a.x + b.x) / 2 + (Math.sign(dx) * dy) / 1.12,
    y: (a.y + b.y) / 2 + Math.abs(dx) * 0.28,
  };
  const port = (p: Point, q: Point) => {
    const t = Math.min(0.48, 62 / Math.hypot(q.x - p.x, q.y - p.y));
    return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
  };
  const start = port(a, corner ? mid : b);
  const end = port(b, corner ? mid : a);
  // Parallel lanes keep requests and replies distinct, even at a bend.
  if (lane) {
    const offset = (p: Point, q: Point) => {
      const scale = lane / Math.hypot(q.x - p.x, q.y - p.y);
      return { x: (p.y - q.y) * scale, y: (q.x - p.x) * scale };
    };
    const u = offset(a, corner ? mid : b);
    const v = offset(corner ? mid : a, b);
    start.x += u.x;
    start.y += u.y;
    end.x += v.x;
    end.y += v.y;
    if (corner) {
      const factor = 1 + (u.x * v.x + u.y * v.y) / (lane * lane);
      mid.x += (u.x + v.x) / factor;
      mid.y += (u.y + v.y) / factor;
    }
  }
  const points = corner ? [start, mid, end] : [start, end];
  const d = points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  const first = Math.hypot(points[1]!.x - start.x, points[1]!.y - start.y);
  const length = first + (corner ? Math.hypot(end.x - mid.x, end.y - mid.y) : 0);
  function at(fraction: number) {
    const distance = length * fraction;
    const second = corner && distance > first;
    const p = second ? mid : start;
    const q = second ? end : points[1]!;
    const t = second ? (distance - first) / (length - first) : distance / first;
    return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
  }
  return { d, at, length, points, lane };
}
