import { fork, node, portrait, route, scene, type Scene } from './scene';

// ---------------------------------------------------------------------------
// HSRP — IIN3502 Lecture 4 (pp. 26–27, 29, 31–32, 35). One stable isometric
// topology: host → switch → virtual router → {R1, R2} → remote network, with
// a hello link between the two routers. R1 fails at step 2 and its links are
// blocked; R2 takes over the gateway in steps 3–4.
// ---------------------------------------------------------------------------

const hsrpNodes = (r1: 'Active' | 'Offline', r2: 'Standby' | 'Active') => [
  node('host', -2, 2, 'pc', 'LAN host'),
  node('sw', -1, 1, 'switch', 'LAN switch', '', true),
  node('vr', 0, 0, 'gateway', 'Virtual router', '', true),
  node('r1', 1, -1, 'router', 'R1', r1, true),
  node('r2', 1, 1, 'router', 'R2', r2),
  node('remote', 2, 0, 'cloud', 'Remote network', '', true),
];

const hsrpLinks = ['host sw', 'sw vr', 'vr r1', 'vr r2', 'r1 remote', 'r2 remote', 'r1 r2'];
const r1Down = ['vr r1', 'r1 r2', 'r1 remote'];

// Compact portrait lattice for phone MAP view: same ground-axis links, a
// single 400×336 unit footprint, and labels placed above/below so every
// station name stays clear of icons and wires on a 390 px screen.
const hsrpPortrait: Record<string, [number, number, boolean?]> = {
  host: [2, 3],
  sw: [2, 1, true],
  vr: [1, 0, true],
  r1: [0, 1, true],
  r2: [1, 2],
  remote: [0, 3],
};

const hsrpScene = (
  r1: 'Active' | 'Offline',
  r2: 'Standby' | 'Active',
  beats: Scene['beats'],
  blocked: string[] = [],
) => portrait(scene(hsrpNodes(r1, r2), beats, hsrpLinks, blocked), hsrpPortrait);

// Host → switch → virtual gateway, addressed to 172.16.10.1 in every step.
const gateway = () => route('host sw vr', '172.16.10.1');

export const hsrp: Scene[] = [
  // Step 0 — R1 active (priority 150), R2 standby (priority 100); both hello.
  hsrpScene('Active', 'Standby', [
    ...gateway(),
    ...route('vr r1 remote', 'Virtual MAC', 'Via R1'),
    ...fork(route('r1 r2', 'HSRP hello'), route('r2 r1', 'HSRP hello')),
  ]),
  // Step 1 — R1 stops sending hellos and goes offline; R2 still standby.
  hsrpScene('Offline', 'Standby', gateway(), r1Down),
  // Step 2 — after the 10 s hold timer, R2 takes over the virtual IP and MAC.
  hsrpScene(
    'Offline',
    'Active',
    [...route('vr r2', 'Virtual MAC'), ...route('vr r2', '172.16.10.1')],
    r1Down,
  ),
  // Step 3 — the host sends again with the same gateway; R2 forwards via R2.
  hsrpScene('Offline', 'Active', [...gateway(), ...route('vr r2 remote', 'Via R2')], r1Down),
];

// ---------------------------------------------------------------------------
// Dynamic routing — IIN3502 Lecture 5 (pp. 12–15). Fixed folded chain:
// 10.1.0.0 — R1 — 10.2.0.0 — R2 — 10.3.0.0 — R3 — 10.4.0.0. Every link runs
// along an isometric ground axis. Route counts by round: 2/2/2 → 3/4/2 →
// 4/4/4 → 4/4/4.
// ---------------------------------------------------------------------------

const routingNodes = () => [
  node('n1', -2, 0, 'cloud', '10.1.0.0'),
  node('r1', -1, 1, 'router', 'R1'),
  node('n2', 0, 0, 'cloud', '10.2.0.0'),
  node('r2', 1, 1, 'router', 'R2'),
  node('n3', 2, 0, 'cloud', '10.3.0.0'),
  node('r3', 1, -1, 'router', 'R3'),
  node('n4', 0, -2, 'cloud', '10.4.0.0'),
];

const routingLinks = ['n1 r1', 'r1 n2', 'n2 r2', 'r2 n3', 'n3 r3', 'r3 n4'];

export const routing: Scene[] = [
  // Step 0 — cold start: each router discovers its two directly connected
  // networks (zero hops): R1 2, R2 2, R3 2.
  scene(
    routingNodes(),
    [
      ...fork(route('r1 n1', '10.1.0.0'), route('r1 n2', '10.2.0.0')),
      ...fork(route('r2 n2', '10.2.0.0'), route('r2 n3', '10.3.0.0')),
      ...fork(route('r3 n3', '10.3.0.0'), route('r3 n4', '10.4.0.0')),
    ],
    routingLinks,
  ),
  // Step 1 — round 1: R1 learns 10.3.0.0 (3 routes); R2 learns 10.1.0.0 and
  // 10.4.0.0 (4 routes); R3 stays at 2 because R2's update is still in transit
  // on the 10.3.0.0 link (it leaves R2 but is not delivered to R3 yet).
  scene(
    routingNodes(),
    [
      ...fork(route('r1 n2', 'Route update'), route('r3 n3', 'Route update')),
      ...fork(route('n2 r2', '10.1.0.0'), route('n3 r2', '10.4.0.0')),
      ...fork(route('r2 n2', '10.3.0.0'), route('r2 n3', '10.1.0.0')),
      ...fork(route('n2 r1', '10.3.0.0')),
    ],
    routingLinks,
  ),
  // Step 2 — round 2: R1 learns 10.4.0.0 at two hops; R2 passes each end
  // network to the opposite neighbour (split horizon), so R3 learns 10.1.0.0
  // at two hops and 10.2.0.0 at one hop. All tables reach 4 routes.
  scene(
    routingNodes(),
    [
      ...fork(route('r2 n2', '10.4.0.0'), route('r2 n3', '10.1.0.0')),
      ...fork(route('n2 r1', '10.4.0.0'), route('n3 r3', '10.1.0.0')),
      ...fork(route('r2 n3', '10.2.0.0')),
      ...fork(route('n3 r3', '10.2.0.0')),
    ],
    routingLinks,
  ),
  // Step 3 — converged: 4/4/4. Neighbours still exchange updates, but no
  // table entry changes.
  scene(
    routingNodes(),
    [
      ...fork(route('r1 n2', 'Route update'), route('r3 n3', 'Route update')),
      ...fork(route('n2 r2', 'Route update'), route('n3 r2', 'Route update')),
      ...fork(route('r2 n2', 'Route update'), route('r2 n3', 'Route update')),
      ...fork(route('n2 r1', 'Route update'), route('n3 r3', 'Route update')),
    ],
    routingLinks,
  ),
];
