export const guide = {
  overview: {
    base: 0,
    title: 'How can two routers act as one gateway?',
    description:
      'The host uses one gateway address. Hot Standby Router Protocol (HSRP) lets R2 take over if R1 fails, so the host can keep using that address.',
    ref: 'L04 · PDF pp. 26–27, 29, 35',
  },
  build: [
    {
      base: 0,
      path: 'host sw',
      labels: ['172.16.10.1'],
      title: 'The host sends a packet beyond the LAN',
      description:
        'To reach a remote network, the host sends the packet through the LAN switch toward its default gateway, 172.16.10.1.',
      ref: 'L04 · PDF pp. 26, 35',
    },
    {
      base: 0,
      path: 'host sw vr',
      labels: ['172.16.10.1', '172.16.10.1'],
      title: 'The gateway address belongs to a virtual router',
      description:
        'The two physical routers appear to the host as one virtual router. They share its IP address and its MAC address.',
      ref: 'L04 · PDF pp. 26–27, 35',
    },
    {
      base: 0,
      path: 'host sw vr r1',
      labels: ['172.16.10.1', '172.16.10.1', 'Virtual MAC'],
      title: 'R1 handles traffic for the virtual router',
      description:
        'R1 is the active router. It accepts traffic sent to the virtual MAC address and forwards the packet toward the remote network.',
      ref: 'L04 · PDF pp. 26–27, 29, 35',
    },
    {
      base: 0,
      path: 'host sw vr r1 r2',
      labels: ['172.16.10.1', '172.16.10.1', 'Virtual MAC', 'HSRP hello'],
      title: 'R2 listens for signs that R1 is still active',
      description:
        'R1 sends a hello every 3 seconds. If R2 hears nothing from R1 for 10 seconds, it takes over as the active router.',
      ref: 'L04 · PDF pp. 27, 32',
    },
  ],
  explore: [0, 1, 2, 3],
};
