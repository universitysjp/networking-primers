export const guide = {
  overview: {
    base: 1,
    title: 'Can two VLANs use different uplinks?',
    description:
      'A common spanning tree sends both VLANs through the same uplink. With a separate tree per VLAN, S2 can send VLAN 10 toward S1 and VLAN 20 toward S3.',
    ref: 'IIN3502_03_STP.pdf · pp. 19, 21, 33',
  },
  build: [
    {
      base: 4,
      path: 'pc1 s2',
      labels: ['Edge'],
      title: 'Start where PC1 connects',
      description:
        'Rapid Spanning Tree Protocol (RSTP) lets S2’s edge port forward immediately. PC1 is an end device. Only use an edge port for that kind of connection.',
      ref: 'IIN3502_03_STP.pdf · pp. 28, 32',
    },
    {
      base: 4,
      path: 'pc1 s2 s1',
      labels: ['Edge', 'Forward'],
      title: 'Follow the frame toward the root',
      description:
        'S2 forwards the frame toward S1, the root bridge. This full-duplex link joins two switches, so it is a point-to-point link. The edge port stays on the PC side.',
      ref: 'IIN3502_03_STP.pdf · pp. 8, 26, 28–29',
    },
  ],
  explore: [0, 1, 2, 3, 4, 5, 6],
};
