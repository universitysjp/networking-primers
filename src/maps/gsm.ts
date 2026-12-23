import { node, route, scene, fork, portrait, type Scene } from './scene';

// 2G & 3G slides: the same eight stages and interface names as amt/2g.js.
const ms = node('ms', 0, 2, 'phone', 'MS', 'ME + SIM');
const bts = node('bts', 1, 1, 'tower', 'BTS', 'Transceiver', true);
const bsc = node('bsc', 2, 2, 'controller', 'BSC', 'Radio control');
const msc = node('msc', 3, 1, 'switch', 'MSC / VLR', 'Switching');
const pstn = node('pstn', 4, 2, 'cloud', 'PSTN', 'Voice');
const access = [ms, bts, bsc];
const voice = [...access, msc, pstn];
const registers = [
  node('hlr', 2, 0, 'database', 'HLR', 'Profile', true),
  node('auc', 3, -1, 'server', 'AuC', 'Authentication', true),
  node('eir', 4, 0, 'database', 'EIR', 'Equipment', true),
];
const registerLinks = ['msc hlr', 'msc auc', 'msc eir'];
const call = route('ms bts bsc msc pstn', 'Um', 'Abis', 'A', 'Voice');
const data = [
  node('sgsn', 3, 3, 'gateway', 'SGSN', 'Mobility'),
  node('ggsn', 2, 4, 'gateway', 'GGSN', 'Gateway'),
  node('net', 1, 3, 'cloud', 'Internet', 'IP'),
];

export const gsmOverview = portrait(
  scene(
    [
      ...voice.map((n) => (n.id === 'bsc' ? { ...n, name: 'BSC / PCU' } : n)),
      ...registers,
      ...data,
    ],
    [
      ...route('ms bts bsc', 'Um', 'Abis'),
      ...fork(
        route('bsc msc pstn', 'A', 'Voice'),
        route('bsc sgsn ggsn net', 'Gb', 'Gn / GTP', 'IP'),
      ),
    ],
    registerLinks,
  ),
  {
    ms: [0, 5],
    bts: [1, 4, true],
    bsc: [2, 3],
    msc: [1, 2],
    pstn: [0, 3],
    hlr: [0, 1, true],
    auc: [1, 0, true],
    eir: [2, 1, true],
    sgsn: [3, 4],
    ggsn: [2, 5],
    net: [3, 6],
  },
);

export const gsm: Scene[] = [
  scene([...voice, ...registers], call, registerLinks),
  scene(
    [
      node('ms', 0, 1, 'phone', 'MS', 'Uplink'),
      node('bts', 1, 0, 'tower', 'BTS', 'Downlink', true),
    ],
    route('ms bts ms', '890–915 MHz', '935–960 MHz'),
  ),
  scene(
    [...access, msc, node('peer', 1, 3, 'tower', 'BTS', 'Neighbour')],
    [
      ...route('ms bts bsc', 'Um', 'Abis'),
      ...fork(route('bsc peer', 'Abis'), route('bsc msc', 'A')),
    ],
  ),
  scene([bsc, msc, pstn], route('bsc msc pstn', 'A', 'Voice')),
  scene(
    [ms, bts, bsc, msc, ...registers],
    route('msc bsc bts ms bts bsc msc', 'RAND', 'RAND', 'RAND', 'SRES', 'SRES', 'SRES'),
    registerLinks,
  ),
  scene(
    [ms, bts, bsc, msc, node('peer', 1, 3, 'tower', 'BTS', 'New cell')],
    [...route('ms bts bsc', 'Report', 'Abis'), ...route('ms peer bsc', 'Handover', 'Abis')],
    ['bsc msc'],
  ),
  scene(
    [ms, bts, node('bsc', 2, 2, 'controller', 'BSC / PCU', 'Timeslots'), ...data],
    route('ms bts bsc sgsn ggsn net', 'Um', 'Abis', 'Gb', 'Gn / GTP', 'IP'),
  ),
  scene(
    [ms, bts, node('bsc', 2, 2, 'controller', 'BSC / PCU', 'Radio control'), msc, pstn, ...data],
    [
      ...route('ms bts bsc', 'Um', 'Abis'),
      ...fork(route('bsc msc pstn', 'A', 'Voice'), route('bsc sgsn ggsn net', 'Gb', 'Gn', 'IP')),
    ],
  ),
];

const narrowGsm = {
  ms: [0, 5],
  bts: [1, 4],
  bsc: [0, 3, true],
  msc: [1, 2],
  pstn: [2, 3],
  hlr: [0, 1, true],
  auc: [1, 0, true],
  eir: [2, 1, true],
} satisfies Parameters<typeof portrait>[1];
for (const i of [0, 4]) gsm[i] = portrait(gsm[i]!, narrowGsm);
const narrowData = {
  ms: [1, 0, true],
  bts: [0, 1, true],
  bsc: [1, 2],
  msc: [2, 1],
  pstn: [2, -1, true],
  sgsn: [2, 3],
  ggsn: [1, 4],
  net: [0, 3],
} satisfies Parameters<typeof portrait>[1];
for (const i of [6, 7]) gsm[i] = portrait(gsm[i]!, narrowData);
