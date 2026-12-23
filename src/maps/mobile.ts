import { chain, fork, node, route, scene, portrait, type Scene } from './scene';

// Map order follows the LMS-cited steps in amt/{3g,4g,5g}.js. Labels name
// the interface or traffic being illustrated; playback isn't network timing.
const ue = node('ue', 0, 2, 'phone', 'UE', 'USIM + ME');
const radio = node('b', 1, 1, 'tower', 'Node B', 'WCDMA', true);
const rnc = node('r', 2, 2, 'controller', 'RNC', 'Radio control');
const utran = [ue, radio, rnc];
const voice = [
  node('msc', 3, 1, 'switch', 'MSC / VLR', 'Circuit'),
  node('pstn', 4, 0, 'cloud', 'PSTN', 'Voice', true),
];
const packet = [
  node('s', 3, 3, 'gateway', 'SGSN', 'Mobility'),
  node('g', 2, 4, 'gateway', 'GGSN', 'IP gateway'),
  node('net', 1, 3, 'cloud', 'Internet'),
];
const serving = node('r', 2, 2, 'controller', 'Serving RNC', 'Combines', true);
const drift = node('d', 2, 4, 'controller', 'Drift RNC', 'Forwards');
const cell = node('peer', 1, 3, 'tower', 'Node B', 'Second cell');
const up = route('ue b r', 'Uu', 'Iub');
const cs = route('r msc pstn', 'Iu-CS', 'Voice');
const ps = route('r s g net', 'Iu-PS', 'Packets', 'IP');
export const umts: Scene[] = [
  scene([...utran, ...voice, ...packet], [...up, ...fork(cs, ps)]),
  scene([ue, radio], route('ue b ue', 'WCDMA', '5 MHz')),
  scene([ue, radio, serving, cell, drift], [...up, ...route('r d', 'Iur')], ['peer r']),
  scene([...utran, ...voice], [...up, ...cs]),
  scene([...utran, ...packet], [...up, ...ps]),
  scene(
    [ue, radio, cell, serving, drift, ...voice],
    [
      ...fork(route('ue b r', 'Uu', 'Iub'), route('ue peer d r', 'Uu', 'Iub', 'Iur')),
      ...route('r msc', 'Voice'),
    ],
    ['msc pstn'],
  ),
  scene(
    [ue, node('b', 1, 1, 'tower', 'Node B', 'Scheduling', true)],
    route('b ue b', 'HSDPA', 'HSUPA'),
  ),
  scene(
    [
      node('ms', 0, 1, 'phone', 'MS', 'GSM'),
      node('bts', 1, 0, 'tower', 'BTS', '2G', true),
      node('bsc', 2, 1, 'controller', 'BSC', 'GSM'),
      node('ue', 0, 3, 'phone', 'UE', 'UMTS'),
      node('b', 1, 2, 'tower', 'Node B', '3G', true),
      node('r', 2, 3, 'controller', 'RNC', 'UTRAN'),
    ],
    [...route('ms bts bsc', 'Um', 'Abis'), ...up],
  ),
];

for (const i of [0, 3, 4])
  umts[i] = portrait(umts[i]!, {
    ue: [1, 0, true],
    b: [0, 1, true],
    r: [1, 2],
    msc: [2, 1],
    pstn: [2, -1, true],
    s: [2, 3],
    g: [1, 4],
    net: [0, 3],
  });
umts[5] = portrait(umts[5]!, {
  ue: [1, 0, true],
  b: [0, 1, true],
  peer: [2, 1, true],
  r: [1, 2, true],
  d: [2, 3],
  msc: [0, 3, true],
  pstn: [0, 5],
});

const handset = node('ue', 0, 2, 'phone', 'UE', 'Handset');
const enb = node('e', 1, 1, 'tower', 'eNodeB', 'E-UTRAN', true);
const mme = node('m', 2, 0, 'server', 'MME', 'Control', true);
const sgw = node('s', 2, 2, 'gateway', 'S-GW', 'User plane');
const core = [
  mme,
  sgw,
  node('h', 3, -1, 'database', 'HSS', 'Subscriber', true),
  node('p', 3, 1, 'gateway', 'PDN-GW', 'IP gateway'),
  node('net', 4, 2, 'cloud', 'PDN', 'IP data'),
];
const eps = [handset, enb, ...core];
const user = route('ue e s p net', 'Uplink', 'User data', 'IP', 'IP');
const control = route('e m', 'Control');
const air = [handset, enb];
export const lte: Scene[] = [
  scene(eps, user, ['e m', 'm h', 'm s']),
  scene([...air, mme], [...route('ue e', 'Radio'), ...control]),
  scene(air, route('e ue e', 'OFDMA', 'SC-FDMA')),
  scene(
    air,
    route('ue e ue e ue', 'Preamble', 'Timing advance', 'Identity + data', 'Identity echo'),
  ),
  scene(air, route('ue e ue e ue', 'SR', 'Resource', 'Buffer status', 'Grant')),
  scene(eps, [...route('m e', 'Paging'), ...user], ['m h', 'm s']),
  scene(
    [handset, enb, node('next', 1, 3, 'tower', 'eNodeB', 'Neighbour'), sgw],
    [...route('ue e next', 'Radio', 'X2'), ...route('ue next s', 'Access', 'User data')],
    ['e s'],
  ),
];
for (const i of [0, 5])
  lte[i] = portrait(lte[i]!, {
    ue: [0, 1, true],
    e: [1, 2, true],
    m: [2, 1, true],
    h: [1, 0, true],
    s: [2, 3],
    p: [1, 4],
    net: [0, 5],
  });

// The course uses the 5G service vision (5G.pdf p.9); retain its terminology.
const small = node('small', 1, 1, 'antenna', 'Small cell', 'RRU', true);
const device = node('ue', 0, 2, 'phone', 'Device', 'Wireless');
const macro = node('macro', 1, 3, 'tower', 'Macrocell', 'RRU');
const ran = ['server', 'Cloud-RAN', 'Processing'] as const;
const agg = ['switch', 'Aggregation', 'Backhaul'] as const;
const central = ['building', 'Central site', 'OAM'] as const;
const internet = ['cloud', 'Internet', 'Servers'] as const;
const overview5g = portrait(
  scene(
    [
      node('ue', 2, 3, 'phone', 'Device', 'Wireless access'),
      node('small', 3, 2, 'antenna', 'Small cell', 'RRU', true),
      node('macro', 1, 2, 'tower', 'Macrocell', 'RRU'),
      node('ran', 2, 1, 'server', 'Cloud-RAN', 'Processing'),
      node('agg', 3, 0, 'switch', 'Aggregation', 'Backhaul', true),
      node('oam', 4, 1, 'building', 'Central site', 'OAM', true),
      node('net', 4, 3, 'cloud', 'Internet', 'Servers'),
      node('ctrl', 2, -1, 'controller', 'NFV + SDN', 'Unified control', true),
    ],
    route('ue small ran agg oam net', 'Access', 'Fronthaul', 'Backhaul', 'Backhaul', 'IP'),
    ['ue macro', 'macro ran', 'ctrl ran', 'ctrl agg'],
  ),
  {
    ue: [1, 0, true],
    small: [2, 1, true],
    macro: [0, 1, true],
    ran: [1, 2, true],
    agg: [0, 3, true],
    oam: [0, 5],
    net: [1, 6],
    ctrl: [1, 4],
  },
);
export const fiveG: Scene[] = [
  overview5g,
  scene(
    [
      node('u', 0, 2, 'phone', 'Video', 'Throughput'),
      node('r', 1, 1, 'tower', 'Radio node', '5G', true),
      node('sensor', 2, 2, 'modem', 'Sensor', 'Low energy'),
      node('critical', 2, 0, 'laptop', 'Critical use', 'Low latency', true),
    ],
    [
      ...route('r u', 'Video'),
      ...route('sensor r', 'Sensor'),
      ...route('r critical', 'Low latency'),
    ],
  ),
  scene(
    [
      device,
      small,
      macro,
      node('peer', 1, -1, 'phone', 'Peer', 'Device', true),
      node('other', 0, 0, 'phone', 'Device', 'D2D', true),
    ],
    [...route('ue small', 'Access'), ...route('other peer', 'D2D'), ...route('ue macro', 'Access')],
  ),
  chain(
    [
      ['antenna', 'Small cell', 'RRU'],
      ['antenna', 'Small cell', 'RRU'],
      ['tower', 'Relay', 'RRU'],
      [...ran],
    ],
    'Wireless',
    'Wireless',
    'Wired',
  ),
  chain([[...ran], [...agg], [...central], [...internet]], 'Backhaul', 'Aggregation', 'IP'),
  scene(
    [device, small, macro],
    [...route('macro ue', 'Coverage'), ...route('small ue', 'Capacity')],
  ),
  scene(
    [
      node('ctrl', 1, 0, 'controller', 'SDN', 'Control', true),
      node('nfv', 0, 1, 'server', 'NFV', 'Virtualisation'),
      node('svc', 2, 1, 'server', 'Services', 'Multi-tenant'),
    ],
    fork(route('ctrl nfv', 'Control'), route('ctrl svc', 'Control')),
  ),
  chain(
    [
      ['phone', 'Device'],
      ['antenna', 'Small cell', 'RRU'],
      ['tower', 'Relay', 'RRU'],
      [...ran],
      [...agg],
      [...central],
      [...internet],
    ],
    'Access',
    'Wireless',
    'Wired',
    'Backhaul',
    'Aggregation',
    'IP',
  ),
];
