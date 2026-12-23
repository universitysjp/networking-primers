export const guide = {
  overview: {
    base: 0,
    title: 'Who hears PC A’s broadcast?',
    description:
      'A virtual LAN (VLAN) groups devices that share broadcasts. PC B hears PC A’s broadcast across two switches because both PCs belong to VLAN 2. PC C is on VLAN 1 and misses it.',
    ref: 'L02 pp. 2–5, 7',
  },
  build: [
    {
      base: 5,
      path: 'pcA swA',
      labels: ['PC A frame'],
      title: 'Start at PC A’s switch port',
      description:
        'PC A sends a frame to Switch A. The port where it arrives belongs to VLAN 2, so Switch A treats the frame as VLAN 2 traffic.',
      ref: 'L02 pp. 4–5',
    },
    {
      base: 5,
      path: 'pcA swA swB',
      labels: ['PC A frame', 'Tag 2'],
      title: 'Carry VLAN 2 across the trunk',
      description:
        'A trunk is a link that several VLANs can share. Switch A tags the frame with the number 2 so Switch B knows which VLAN it belongs to.',
      ref: 'L02 pp. 7, 26',
    },
    {
      base: 5,
      path: 'pcA swA swB pcB',
      labels: ['PC A frame', 'Tag 2', 'To PC B'],
      title: 'Deliver the frame to PC B',
      description:
        'Switch B forwards the frame through PC B’s VLAN 2 access port. The frame crossed two switches but stayed in one VLAN, so it needed no router.',
      ref: 'L02 pp. 3–4, 7, 26',
    },
  ],
  explore: [0, 1, 2, 3, 4, 5, 6],
};
