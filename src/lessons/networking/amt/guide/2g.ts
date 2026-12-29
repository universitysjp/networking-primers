import type { Guide } from '../../../../guide-types';

export const guide = {
  overview: {
    base: 0,
    title: 'One radio network, two routes',
    description:
      'Follow the phone to the base station and its controller. From there, GSM calls go to a switch, while GPRS data goes to the Internet. The registers help the network locate subscribers and check identities and equipment.',
    ref: 'Lecture 08 · pp. 9–11, 18, 28',
  },
  build: [
    {
      base: 0,
      path: 'ms bts',
      labels: ['Um'],
      title: 'The phone talks to a base station',
      description:
        'Your handset and SIM form the mobile station (MS). It talks by radio to the base transceiver station (BTS). GSM calls this radio link Um.',
      ref: 'Lecture 08 · pp. 9–11',
    },
    {
      base: 0,
      path: 'ms bts bsc',
      labels: ['Um', 'Abis'],
      title: 'Abis connects the station to its controller',
      description:
        'The BTS connects to a base station controller (BSC) over Abis. One controller assigns radio channels across many base stations.',
      ref: 'Lecture 08 · pp. 9–11',
    },
    {
      base: 0,
      path: 'ms bts bsc msc',
      labels: ['Um', 'Abis', 'A'],
      title: 'The call reaches the switch',
      description:
        'The controller passes the call over the A interface to the mobile switching centre (MSC). The MSC sets up the call and chooses where to send it.',
      ref: 'Lecture 08 · pp. 9–11',
    },
    {
      base: 0,
      path: 'ms bts bsc msc pstn',
      labels: ['Um', 'Abis', 'A', 'Voice'],
      title: 'The switch connects the call to the telephone network',
      description:
        'For a call to a landline, the MSC routes your voice to the public switched telephone network (PSTN). Trace the call back to your phone.',
      ref: 'Lecture 08 · pp. 9–10',
    },
    {
      base: 6,
      path: 'bsc sgsn',
      labels: ['Gb'],
      title: 'Data takes a different route at the controller',
      description:
        'Back at the BSC, the packet control unit (PCU) sends GPRS data over Gb to the SGSN. This node manages your data session as you move.',
      ref: 'Lecture 08 · pp. 11, 18',
    },
    {
      base: 6,
      path: 'bsc sgsn ggsn',
      labels: ['Gb', 'Gn / GTP'],
      title: 'Packets reach the gateway',
      description:
        'The SGSN forwards packets to the Internet gateway (GGSN). Gn is the link between them, and GTP is the protocol they use on it.',
      ref: 'Lecture 08 · pp. 11, 18',
    },
    {
      base: 6,
      path: 'bsc sgsn ggsn net',
      labels: ['Gb', 'Gn / GTP', 'IP'],
      title: 'The gateway connects to the Internet',
      description:
        'The GGSN sends IP packets on to the Internet. This is where the data route leads, just as the voice route led to the telephone network.',
      ref: 'Lecture 08 · pp. 9, 11, 18',
    },
  ],
  explore: [1, 2, 3, 4, 5, 6, 7],
} satisfies Guide;
