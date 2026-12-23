import { node, route, scene, type Scene } from './scene';

// IIN3502_09_ACL.pdf pp. 19, 26–27, 29. Every test packet enters R1 G0/0,
// walks SURFING from the first rule down, stops at the first match, and only
// a permit reaches the route lookup. Node positions stay fixed on the grid.
const lan = node('lan', 0, 1, 'building', 'Source LAN');
const r1 = node('r1', 1, 0, 'router', 'R1', 'G0/0', true);
const surfing = node('surfing', 2, 1, 'database', 'SURFING', '', true);
const rule80 = node('r80', 3, 2, 'server', 'Permit TCP 80', '', true);
const rule443 = node('r443', 2, 3, 'server', 'Permit TCP 443');
const deny = node('deny', 1, 2, 'server', 'Implicit deny');
const lookup = node('route', 4, 3, 'gateway', 'Route lookup', '', true);
const aclNodes = [lan, r1, surfing, rule80, rule443, deny, lookup];
const aclLinks = ['r1 surfing', 'surfing r80', 'r80 r443', 'r443 deny', 'r80 route', 'r443 route'];

const http = 'HTTP to 80';
const https = 'HTTPS to 443';
const other = 'Other TCP port';

export const acl: Scene[] = [
  // Preview the first test; the following scenarios show the outcomes.
  scene(aclNodes, route('lan r1 surfing r80', http), aclLinks),
  // HTTP matches the first rule and stops; the second rule is never checked.
  scene(aclNodes, route('lan r1 surfing r80 route', http), aclLinks, ['r80 r443', 'r443 route']),
  // HTTPS misses port 80, continues to the second rule, matches, and is routed.
  scene(aclNodes, route('lan r1 surfing r80 r443 route', https), aclLinks),
  // An unmatched port misses both permits and hits the implicit deny; nothing
  // is forwarded to the route lookup.
  scene(aclNodes, route('lan r1 surfing r80 r443 deny', other), aclLinks, [
    'r80 route',
    'r443 route',
  ]),
];

// IIN3502_11_QoS.pdf pp. 4, 9, 13, 15–16. The same burst (Data 1, Data 2,
// Voice packet) enters both runs. FIFO keeps one queue in arrival order; LLQ
// puts data in one class queue and voice in the strict priority queue.
const ingress = node('ingress', 0, 1, 'gateway', 'Ingress interface');
const fifo = node('fifo', 1, 0, 'database', 'FIFO queue', '', true);
const data = node('data', 1, 2, 'database', 'Data queue');
const priority = node('priority', 1, 0, 'database', 'Priority queue', '', true);
const egress = node('egress', 2, 1, 'gateway', 'Egress interface');

const d1 = 'Data 1';
const d2 = 'Data 2';
const voice = 'Voice packet';
const send = (from: string, to: string, ...labels: string[]) =>
  labels.flatMap((label) => route(`${from} ${to}`, label));

const fifoArrivals = send('ingress', 'fifo', d1, d2, voice);
const llqArrivals = [...send('ingress', 'data', d1, d2), ...send('ingress', 'priority', voice)];
const fifoService = send('fifo', 'egress', d1, d2, voice);
const llqService = [...send('priority', 'egress', voice), ...send('data', 'egress', d1, d2)];

export const qos: Scene[] = [
  // Queue the burst: two data packets arrive, then voice; all three wait.
  scene([ingress, fifo, egress], fifoArrivals, ['fifo egress']),
  // FIFO serves the single queue in arrival order: Data 1, Data 2, Voice.
  {
    ...scene([ingress, fifo, egress], [...fifoArrivals, ...fifoService]),
    readout: fifoService
      .flat()
      .map((h) => h.label)
      .join(' → '),
  },
  // LLQ queue assignment: data shares one class queue, voice gets the
  // strict priority queue; all three are waiting again.
  scene([ingress, data, priority, egress], llqArrivals, ['data egress', 'priority egress']),
  // LLQ service: voice leaves first, then Data 1 and Data 2.
  {
    ...scene([ingress, data, priority, egress], [...llqArrivals, ...llqService]),
    readout: llqService
      .flat()
      .map((h) => h.label)
      .join(' → '),
  },
];
