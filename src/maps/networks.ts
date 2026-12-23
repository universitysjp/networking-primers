import { chain, fork, node, route, scene, type Scene } from './scene';

// IIN3502 Lecture 3. Keep switch positions stable while ports change state.
const s1 = node('s1', 1, 0, 'switch', 'S1', 'Root', true);
const s2 = node('s2', 0, 1, 'switch', 'S2');
const s3 = node('s3', 2, 1, 'switch', 'S3');
const switches = [s1, s2, s3];
const triangle = [node('s1', 1, 0, 'switch', 'S1', '', true), s2, s3];
const trunks = ['s1 s2', 's1 s3', 's2 s3'];
const pc1 = node('pc1', -1, 2, 'pc', 'PC1', 'Source');
const pc4 = node('pc4', 2, -1, 'pc', 'PC4', 'Destination', true);
const loop = route('s2 s3 s1 s2', 'Frame');
const bpdu = fork(route('s1 s2', 'BPDU'), route('s1 s3', 'BPDU'));
const claims = fork(route('s2 s1', 'BPDU'), route('s2 s3', 'BPDU'));
const backup = route('s2 s3 s1', 'Backup');

export const stp: Scene[] = [
  scene(triangle, [...route('s2 s1', 'Trunk 1'), ...backup], trunks),
  scene(triangle, [...loop, ...loop], trunks),
  scene(
    [pc1, ...triangle],
    [...route('pc1 s2', 'Frame'), ...loop, ...route('s2 s1 s3', 'Copy')],
    trunks,
  ),
  scene(
    [pc1, ...triangle],
    [
      ...route('pc1 s2', 'Broadcast'),
      ...fork(route('s2 s3 s1 s2 s3', 'Flood'), route('s2 s1 s3 s2 s1', 'Flood')),
    ],
    trunks,
  ),
  scene(
    [pc1, ...triangle, pc4],
    [
      ...route('pc1 s2', 'Unicast'),
      ...fork(route('s2 s1 pc4', 'Frame'), route('s2 s3 s1 pc4', 'Copy')),
    ],
    trunks,
  ),
  scene(switches, route('s2 s1 s3', 'Forward'), trunks, ['s2 s3']),
  scene(switches, backup, trunks, ['s2 s1']),
  scene(
    [
      node('s1', 1, 0, 'switch', 'S1 · Root', '24577', true),
      node('s2', 0, 1, 'switch', 'S2', '32769'),
      node('s3', 2, 1, 'switch', 'S3', '32769'),
    ],
    [...claims, ...bpdu],
    trunks,
  ),
  scene(
    [
      s1,
      node('s2', 0, 1, 'switch', 'S2', 'Root port'),
      node('s3', 2, 1, 'switch', 'S3', 'Root port'),
    ],
    fork(route('s2 s1', 'To root'), route('s3 s1', 'To root')),
    trunks,
    ['s2 s3'],
  ),
  scene(
    switches,
    [...route('s2 s1', 'Cost 19'), ...route('s2 s3 s1', 'Cost 19', 'Total 38')],
    trunks,
  ),
  scene(switches, bpdu, trunks),
  scene(
    triangle,
    [...claims, ...fork(route('s3 s1', 'S2 root'), route('s3 s2', 'S2 root'))],
    trunks,
  ),
  scene(switches, bpdu, trunks),
  scene(switches, bpdu, trunks, ['s2 s3']),
];

const vlanPaths = fork(route('s2 s1', 'VLAN 10'), route('s2 s3', 'VLAN 20'));
const perVlan = [
  node('s1', 1, 0, 'switch', 'S1', 'VLAN 10 root', true),
  s2,
  node('s3', 2, 1, 'switch', 'S3', 'VLAN 20 root'),
];
export const stpVariants: Scene[] = [
  scene(switches, bpdu, trunks, ['s2 s3']),
  scene(perVlan, [...route('s2 s1', 'CST'), ...vlanPaths], trunks),
  scene(
    [
      node('s1', 1, 0, 'switch', 'VLAN 2', 'Priority 32770', true),
      node('s2', 0, 1, 'switch', 'VLAN 2', '32768 + 2'),
    ],
    route('s1 s2', 'BPDU'),
  ),
  scene(
    triangle,
    [...bpdu, ...claims, ...fork(route('s3 s1', 'BPDU'), route('s3 s2', 'BPDU'))],
    trunks,
  ),
  scene([pc1, ...switches], route('pc1 s2 s1', 'Edge', 'Forward'), trunks, ['s2 s3']),
  scene(perVlan, vlanPaths, trunks),
  scene(
    [
      node('s1', 1, 0, 'switch', '802.1D', 'STP', true),
      node('s2', 0, 1, 'switch', '802.1w', 'RSTP'),
    ],
    route('s1 s2', 'BPDU'),
  ),
];

// Lecture 2: the transparent switch relays advertisements. Its extended
// VLAN is local, so it never appears on a travelling packet.
const server = node('s1', 0, 1, 'switch', 'S1', 'Server');
const client = node('s2', 1, 0, 'switch', 'S2', 'Client', true);
const domain = [server, client, node('s3', 2, 1, 'switch', 'S3', 'Client')];
const pass = [server, node('s2', 1, 0, 'switch', 'S2', 'Transparent', true), domain[2]!];
const middle = [
  server,
  node('s3', 1, 0, 'switch', 'S3', 'Transparent', true),
  node('s2', 2, 1, 'switch', 'S2', 'Client'),
];
const pair = [server, client];
const tagging = scene(pair, [...route('s1 s2', 'VLAN tag'), ...route('s1 s2', 'VTP')]);
const adverts = scene(pair, route('s1 s2 s1 s2', 'Summary', 'Request', 'Subset'));
export const vtp: Scene[] = [
  tagging,
  scene(domain, route('s1 s2 s3', 'VLAN 30')),
  scene(pass, route('s1 s2 s3', 'Advert', 'Forward')),
  scene(
    [server, node('s2', 1, 0, 'switch', 'S2', 'Local · 2000', true), domain[2]!],
    route('s1 s2 s3', 'Advert', 'Forward'),
  ),
  adverts,
  scene(pair, route('s1 s2', 'Domain: CCNA')),
  scene(
    [server, node('s2', 1, 0, 'switch', 'S2', 'Revision 6', true)],
    route('s1 s2', '10 · 20 · 30'),
  ),
  scene(domain, route('s1 s2 s3', 'Delete 30')),
];
export const vtpModes: Scene[] = [
  scene([node('s1', 0, 1, 'switch', 'Server', 'Version 1'), client], route('s1 s2', 'Advert')),
  tagging,
  scene([node('s1', 0, 1, 'switch', 'Server', 'NVRAM'), client], route('s1 s2', 'Advert')),
  scene([server, node('s2', 1, 0, 'switch', 'Client', 'RAM', true)], route('s1 s2', 'Revision 6')),
  scene(middle, route('s1 s3 s2', 'Advert', 'Forward')),
  adverts,
  scene(
    [server, node('s3', 1, 0, 'switch', 'S3', 'Local · 2000', true), middle[2]!],
    route('s1 s3 s2', '10 · 20 · 30', '10 · 20 · 30'),
  ),
  scene(
    [
      node('s1', 0, 1, 'switch', 'Server', 'NVRAM'),
      node('s3', 1, 0, 'switch', 'Transparent', 'NVRAM', true),
      node('s2', 2, 1, 'switch', 'Client', 'RAM'),
    ],
    route('s1 s3 s2', 'Advert', 'Relearn'),
  ),
];

const branch = node('a', 0, 1, 'building', 'Branch', 'LAN');
const hub = node('h', 1, 0, 'router', 'Hub', 'Provider', true);
const office = node('b', 2, 1, 'building', 'HQ', 'LAN');
const ends = [
  node('a', 0, 1, 'router', 'Router', 'DTE'),
  node('b', 1, 0, 'router', 'Router', 'Peer', true),
];
export const wan: Scene[] = [
  scene(
    [branch, node('h', 1, 0, 'cloud', 'WAN', 'Provider', true), office],
    route('a h b', 'Data'),
  ),
  scene(
    [branch, hub, office, node('c', 2, -1, 'building', 'Branch', 'Spoke', true)],
    [...route('a h b', 'To hub', 'To HQ'), ...route('b h c', 'To hub', 'To branch')],
  ),
  chain(
    [
      ['router', 'DTE', 'Customer'],
      ['modem', 'DCE', 'Modem'],
      ['building', 'CO', 'Provider'],
      ['cloud', 'WAN', 'Backbone'],
    ],
    'Data',
    'Local loop',
    'Toll network',
  ),
  scene(
    [branch, node('h', 1, 0, 'cloud', 'WAN', 'Provider', true), office],
    [...route('a h b', 'Circuit'), ...route('a h b', 'Packet')],
  ),
  chain(
    [
      ['building', 'Branch', 'CPE'],
      ['cloud', 'Provider', 'Leased line'],
      ['building', 'HQ', 'CPE'],
    ],
    'T1 / E1',
  ),
  scene(
    [
      node('a', 0, 2, 'building', 'Site A', 'Branch'),
      node('fr', 1, 1, 'cloud', 'Frame Relay', 'PVC', true),
      node('mpls', 1, 3, 'router', 'MPLS', 'Provider'),
      node('sat', 1, -1, 'satellite', 'Satellite', 'VSAT', true),
      node('b', 2, 2, 'building', 'Site B', 'Remote'),
    ],
    [...route('a fr b', 'DLCI'), ...route('a mpls b', 'Label'), ...route('a sat b', 'VSAT')],
  ),
  chain(
    [
      ['modem', 'DSL modem', 'Customer'],
      ['switch', 'DSLAM', 'Central office'],
      ['cloud', 'ISP', 'Internet'],
    ],
    'DSL',
    'Uplink',
  ),
  chain(
    [
      ['building', 'Branch', 'LAN'],
      ['gateway', 'VPN gateway', 'Encrypt'],
      ['cloud', 'Internet', 'Public'],
      ['gateway', 'VPN gateway', 'Site'],
      ['building', 'HQ', 'LAN'],
    ],
    'TCP/IP',
    'Tunnel',
    'Tunnel',
    'TCP/IP',
  ),
  scene(ends, [...route('a b', 'HDLC'), ...route('a b', 'PPP')]),
  scene(ends, route('a b a b a', 'LCP', 'Configure-Ack', 'NCP', 'PPP')),
  scene(
    [branch, node('h', 1, 0, 'cloud', 'Internet', 'Public', true), office],
    route('a h b', 'VPN'),
  ),
];
