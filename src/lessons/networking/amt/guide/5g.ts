import type { Guide } from '../../../../guide-types';

export const guide = {
  overview: {
    base: 0,
    title: 'Follow a device’s connection through 5G',
    description:
      'Start at the device. It can connect to a small cell or a macrocell. Follow the small cell route through Cloud-RAN and the aggregation network to see how traffic reaches the internet.',
    ref: '5G.pdf pp. 8–9, 12',
  },
  build: [
    {
      base: 0,
      path: 'ue small',
      labels: ['Access'],
      title: 'The device connects to a small cell',
      description:
        'Access is the wireless link between the device and the small cell. In this design, the small cell houses a remote radio unit (RRU).',
      ref: '5G.pdf p. 9',
    },
    {
      base: 0,
      path: 'ue small ran',
      labels: ['Access', 'Fronthaul'],
      title: 'Cloud-RAN processes the radio signals',
      description:
        'The small cell links to Cloud-RAN over wired fronthaul. This lets Cloud-RAN process radio signals from multiple cells in one place.',
      ref: '5G.pdf pp. 8–9, 12',
    },
    {
      base: 0,
      path: 'ue small ran agg',
      labels: ['Access', 'Fronthaul', 'Backhaul'],
      title: 'The aggregation network combines traffic',
      description:
        'Wired backhaul carries traffic from Cloud-RAN to the aggregation network. This network brings traffic together at local, regional and national levels.',
      ref: '5G.pdf p. 9',
    },
    {
      base: 0,
      path: 'ue small ran agg oam',
      labels: ['Access', 'Fronthaul', 'Backhaul', 'Backhaul'],
      title: 'Backhaul reaches the central site',
      description:
        'The aggregation network also connects to a central site for network functions and OAM. OAM stands for operation, administration and management.',
      ref: '5G.pdf pp. 9–10',
    },
  ],
  explore: [1, 2, 3, 4, 5, 6, 7],
} satisfies Guide;
