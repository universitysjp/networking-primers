import type { Guide } from '../../../../guide-types';

export const guide = {
  overview: {
    base: 0,
    title: 'Follow a handset through the LTE network',
    description:
      'Start at the handset (UE). Its radio link ends at the eNodeB, where the route splits. One path carries control messages. The other carries user data through the packet core.',
    ref: 'LTE.pdf pp. 3–4',
  },
  build: [
    {
      base: 0,
      path: 'ue e',
      labels: ['Uplink'],
      title: 'The handset sends to the eNodeB',
      description:
        'The eNodeB is the LTE base station. The radio direction from the handset to the base station is called the uplink.',
      ref: 'LTE.pdf pp. 3–6',
    },
    {
      base: 1,
      path: 'ue e m',
      labels: ['Radio', 'Control'],
      title: 'The eNodeB selects the MME',
      description:
        'Follow the control link into the core. The MME manages security and tracks the handset’s movement while it is idle.',
      ref: 'LTE.pdf pp. 3–4',
    },
    {
      base: 0,
      path: 'ue e s',
      labels: ['Uplink', 'User data'],
      title: 'User data goes to the S-GW',
      description:
        'Return to the eNodeB and follow the handset’s data. It goes to the S-GW, which can switch the data path when the handset changes base stations.',
      ref: 'LTE.pdf pp. 3–4',
    },
    {
      base: 0,
      path: 'ue e s p',
      labels: ['Uplink', 'User data', 'IP'],
      title: 'The S-GW forwards IP packets',
      description:
        'The next stop is the Packet Data Network Gateway (PDN-GW). It connects the LTE core to a packet data network.',
      ref: 'LTE.pdf pp. 3–4',
    },
    {
      base: 0,
      path: 'ue e s p net',
      labels: ['Uplink', 'User data', 'IP', 'IP'],
      title: 'Packets reach the data network',
      description:
        'The PDN-GW passes the packets into the packet data network (PDN). Trace the full route back to the handset: both gateways carry user data, while the MME handles control.',
      ref: 'LTE.pdf pp. 3–4',
    },
  ],
  explore: [1, 2, 3, 4, 5, 6],
} satisfies Guide;
