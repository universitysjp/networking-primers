import { fork, node, route, scene, type Scene } from './scene';

// IIN3502_01_LAN_Design.pdf (pp. 5–9, 12, 14–19): the same campus layers
// stay on the same lattice points while uplinks are cut, added and replayed.
const users = node('users', 0, 2, 'pc', 'Campus users');
const access = node('access', 1, 1, 'switch', 'Access layer', '', true);
const distribution = node('distribution', 2, 2, 'switch', 'Distribution');
const core = node('core', 3, 1, 'switch', 'Core layer', '', true);
const campus = [users, access, distribution, core];

function lane(beats: Scene['beats'], from: string, to: string, value: number): Scene['beats'] {
  return beats.map((beat) =>
    beat.map((hop) => (hop.from === from && hop.to === to ? { ...hop, lane: value } : hop)),
  );
}

function inactive(base: Scene, inactiveLanes: NonNullable<Scene['inactiveLanes']>): Scene {
  return { ...base, inactiveLanes };
}

export const lan: Scene[] = [
  scene(campus, route('users access', 'User traffic'), [
    'access distribution',
    'distribution core',
  ]),
  scene(campus, route('users access distribution', 'User traffic', 'Access traffic'), [
    'distribution core',
  ]),
  scene(
    campus,
    route('users access distribution core', 'User traffic', 'Access traffic', 'Core uplink'),
  ),
  scene(
    campus,
    route('users access distribution', 'User traffic', 'Access traffic'),
    [],
    ['distribution core'],
  ),
  inactive(
    scene(
      campus,
      lane(
        route('users access distribution core', 'User traffic', 'Access traffic', 'Core uplink'),
        'distribution',
        'core',
        -18,
      ),
    ),
    [{ from: 'distribution', to: 'core', lane: 18, blocked: false }],
  ),
  inactive(
    scene(
      campus,
      lane(
        route('users access distribution core', 'User traffic', 'Access traffic', 'Backup traffic'),
        'distribution',
        'core',
        18,
      ),
    ),
    [{ from: 'distribution', to: 'core', lane: -18, blocked: true }],
  ),
];

// IIN3502_12_Network_Evolution.pdf (pp. 24–25, 27–28): each traditional
// switch keeps its own planes; SDN moves control to one shared controller.
const source = node('source', 0, 3, 'pc', 'Traffic source');
const cpA = node('cpA', 0, 1, 'server', 'Control plane', '', true);
const cpB = node('cpB', 1, 0, 'server', 'Control plane');
const controller = node('controller', 1, 0, 'controller', 'SDN controller', '', true);
const switchA = node('a', 1, 2, 'switch', 'Switch A');
const switchB = node('b', 2, 1, 'switch', 'Switch B', '', true);
const dpA = node('dpA', 2, 3, 'gateway', 'Data plane');
const dpB = node('dpB', 3, 2, 'gateway', 'Data plane');
const sink = node('sink', 3, 0, 'server', 'Traffic sink', '', true);

const traditional = [source, cpA, switchA, dpA, cpB, switchB, dpB, sink];
const sdn = [source, controller, switchA, dpA, switchB, dpB, sink];
const planes = ['a dpA', 'b dpB'];
const accessLinks = ['source a', 'dpA dpB', 'b sink'];
const packet = route('source a dpA dpB b sink', 'User packet');

export const evolution: Scene[] = [
  scene(traditional, fork(route('cpA a', 'Local decision'), route('cpB b', 'Local decision')), [
    ...accessLinks,
    ...planes,
  ]),
  scene(traditional, packet, ['cpA a', 'cpB b']),
  scene(
    sdn,
    fork(route('controller a', 'Southbound API'), route('controller b', 'Southbound API')),
    [...accessLinks, ...planes],
  ),
  scene(
    sdn,
    fork(route('controller a', 'Forwarding rule'), route('controller b', 'Forwarding rule')),
    [...accessLinks, ...planes],
  ),
  scene(sdn, packet, ['controller a', 'controller b']),
];
