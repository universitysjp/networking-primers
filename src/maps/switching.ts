import { node, portrait, route, scene, type Hop, type Scene } from './scene';

// ---------------------------------------------------------------------------
// VLANs — IIN3502 Lecture 2. Same isometric topology in every step.
// ---------------------------------------------------------------------------

const pcA = node('pcA', 0, 0, 'pc', 'PC A', 'VLAN 2', true);
const router = node('router', 2, 0, 'router', 'Router', 'On a stick', true);
const pcB = node('pcB', 4, 0, 'pc', 'PC B', 'VLAN 2', true);
const swA = node('swA', 1, 1, 'switch', 'Switch A');
const swB = node('swB', 3, 1, 'switch', 'Switch B');
const pcC = node('pcC', 0, 2, 'pc', 'PC C', 'VLAN 1');

const vlanNodes = [pcA, router, pcB, swA, swB, pcC];
const vlanLinks = ['pcA swA', 'swA swB', 'swB pcB', 'swA router', 'swA pcC'];

const broadcast = route('pcA swA swB pcB', 'ARP request');

const dtpAutoAuto: Hop[][] = [[{ from: 'swA', to: 'swB', label: 'DTP Auto' }]];

const dtpDesirableAuto: Hop[][] = [
  [{ from: 'swA', to: 'swB', label: 'DTP proposal' }],
  [{ from: 'swB', to: 'swA', label: 'DTP reply' }],
];

const dtpAutoDesirable: Hop[][] = [
  [{ from: 'swB', to: 'swA', label: 'DTP proposal' }],
  [{ from: 'swA', to: 'swB', label: 'DTP reply' }],
];

const dtpDesirableDesirable: Hop[][] = [
  [{ from: 'swA', to: 'swB', label: 'DTP proposal' }],
  [{ from: 'swB', to: 'swA', label: 'DTP proposal' }],
];

const vlan2Frame: Hop[][] = [
  [{ from: 'pcA', to: 'swA', label: 'PC A frame' }],
  [{ from: 'swA', to: 'swB', label: 'Tag 2' }],
  [{ from: 'swB', to: 'pcB', label: 'To PC B' }],
];

const interVlan: Hop[][] = [
  [{ from: 'pcA', to: 'swA', label: 'To router' }],
  [{ from: 'swA', to: 'router', label: 'To router' }],
  [{ from: 'router', to: 'swA', label: 'Into VLAN 1' }],
  [{ from: 'swA', to: 'pcC', label: 'To PC C' }],
];

function vlanScene(beats: Hop[][], result = 'Trunk') {
  const nodes = vlanNodes.map((n) => (n.kind === 'switch' ? { ...n, note: result } : n));
  const layout = portrait(scene(nodes, beats, vlanLinks), {
    pcA: [0, 0, true],
    router: [2, 0, true],
    swA: [1, 1, true],
    pcC: [0, 2],
    swB: [2, 2],
    pcB: [1, 3],
  });
  if (beats[0]?.[0]?.label.startsWith('DTP')) layout.readout = `DTP · ${result}`;
  return layout;
}

export const vlans: Scene[] = [
  vlanScene(broadcast),
  vlanScene(dtpAutoAuto, 'Access'),
  vlanScene(dtpDesirableAuto),
  vlanScene(dtpAutoDesirable),
  vlanScene(dtpDesirableDesirable),
  vlanScene(vlan2Frame),
  vlanScene(interVlan),
];

// ---------------------------------------------------------------------------
// EtherChannel — IIN3502 Lecture 4. Two physical lanes between both switches.
// Link 1 is lane -18 and Link 2 is lane +18 in Switch 1 → Switch 2 direction.
// Reverse hops negate the lane to stay on the same physical member.
// ---------------------------------------------------------------------------

const s1 = node('s1', 0, 1, 'switch', 'Switch 1');
const s2 = node('s2', 1, 0, 'switch', 'Switch 2');
const lacpNodes = [
  node('s1', 0, 1, 'switch', 'Switch 1', 'Active'),
  node('s2', 1, 0, 'switch', 'Switch 2', 'Passive'),
];

const link1 = -18;
const link2 = 18;

const ecSeparate: Scene = {
  ...scene([s1, s2], [[{ from: 's1', to: 's2', label: 'Conversation A', lane: link1 }]]),
  inactiveLanes: [{ from: 's1', to: 's2', lane: link2, blocked: true }],
};

const ecLacp: Scene = {
  ...scene(lacpNodes, [
    [{ from: 's1', to: 's2', label: 'LACP request', lane: link1 }],
    [{ from: 's2', to: 's1', label: 'LACP reply', lane: -link1 }],
  ]),
  inactiveLanes: [{ from: 's1', to: 's2', lane: link2, blocked: false }],
};

const ecShare: Scene = scene(
  [s1, s2],
  [
    [{ from: 's1', to: 's2', label: 'Conversation A', lane: link1 }],
    [{ from: 's1', to: 's2', label: 'Conversation B', lane: link2 }],
  ],
);

const ecFailover: Scene = {
  ...scene(
    [s1, s2],
    [
      [{ from: 's1', to: 's2', label: 'Conversation A', lane: link2 }],
      [{ from: 's1', to: 's2', label: 'Conversation B', lane: link2 }],
    ],
  ),
  inactiveLanes: [{ from: 's1', to: 's2', lane: link1, blocked: true }],
};

export const etherchannel: Scene[] = [ecSeparate, ecLacp, ecShare, ecFailover];
