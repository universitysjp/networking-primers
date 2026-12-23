export const guide = {
  overview: {
    base: 5,
    title: 'Three links, one active path between each pair',
    description:
      'The switches form a triangle. Spanning Tree Protocol (STP) blocks one port so frames cannot circle the triangle. The spare link is still there if another link fails.',
    ref: 'IIN3502_03_STP.pdf · pp. 2, 7–8',
  },
  build: [
    {
      base: 4,
      path: 'pc1 s2',
      labels: ['Unicast'],
      title: 'PC1 sends one frame for PC4',
      description:
        'Before STP blocks a path, follow a unicast frame: it has one intended recipient, PC4. S2 receives it and looks up PC4’s MAC address.',
      ref: 'IIN3502_03_STP.pdf · p. 6',
    },
    {
      base: 4,
      path: 'pc1 s2 s1',
      labels: ['Unicast', 'Frame'],
      title: 'S2 sends the frame toward S1',
      description:
        'PC4’s address is missing from S2’s table. S2 floods the frame, sending it out every port except the one it arrived on. Follow the branch to S1.',
      ref: 'IIN3502_03_STP.pdf · p. 6',
    },
    {
      base: 4,
      path: 'pc1 s2 s1 pc4',
      labels: ['Unicast', 'Frame', 'Frame'],
      title: 'PC4 receives the first copy',
      description: 'S1 delivers the frame to PC4. Now trace the other branch of the same flood.',
      ref: 'IIN3502_03_STP.pdf · p. 6',
    },
    {
      base: 4,
      path: 'pc1 s2 s3 s1 pc4',
      labels: ['Unicast', 'Copy', 'Copy', 'Copy'],
      title: 'The branch through S3 delivers a duplicate',
      description:
        'S3 also received a copy from S2 and passed it to S1. S1 delivers it to PC4 again. Blocking the S2 port toward S3 cuts off this second path.',
      ref: 'IIN3502_03_STP.pdf · pp. 6–7',
    },
  ],
  explore: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
};
