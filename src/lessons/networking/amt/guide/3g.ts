import type { Guide } from '../../../../guide-types';

export const guide = {
  overview: {
    base: 0,
    title: 'Where voice and data split in 3G',
    description:
      'In UMTS, voice and data share a radio network called UTRAN. Follow both from the phone to the radio network controller (RNC). From there, calls head to the telephone network and packets head to the Internet.',
    ref: 'Lecture 08 (2G/3G), PDF pp. 19–20',
  },
  build: [
    {
      base: 0,
      path: 'ue b',
      labels: ['Uu'],
      title: 'The phone reaches Node B',
      description:
        'The phone is the user equipment (UE). It uses WCDMA to communicate with the base station, called Node B. The radio link is labelled Uu.',
      ref: 'Lecture 08 (2G/3G), PDF pp. 19–20',
    },
    {
      base: 0,
      path: 'ue b r',
      labels: ['Uu', 'Iub'],
      title: 'Node B connects to its controller',
      description:
        'The Iub link connects Node B to the RNC. One RNC manages radio resources for a group of base stations.',
      ref: 'Lecture 08 (2G/3G), PDF p. 20; Cellular systems, PDF pp. 36–38',
    },
    {
      base: 0,
      path: 'ue b r msc',
      labels: ['Uu', 'Iub', 'Iu-CS'],
      title: 'Voice enters the circuit-switched core',
      description:
        'For a voice call, follow Iu-CS from the RNC to the MSC/VLR. The MSC routes the call to the telephone network (PSTN).',
      ref: 'Lecture 08 (2G/3G), PDF p. 20; Cellular systems, PDF pp. 40–41',
    },
    {
      base: 0,
      path: 'ue b r s',
      labels: ['Uu', 'Iub', 'Iu-PS'],
      title: 'Data enters the packet-switched core',
      description:
        'Return to the RNC and follow Iu-PS to the SGSN. It handles mobility and passes packets to the Internet gateway, the GGSN.',
      ref: 'Lecture 08 (2G/3G), PDF pp. 18, 20; Cellular systems, PDF pp. 40–41',
    },
  ],
  explore: [1, 2, 3, 4, 5, 6, 7],
} satisfies Guide;
