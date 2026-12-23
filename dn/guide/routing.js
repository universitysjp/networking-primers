export const guide = {
  overview: {
    base: 0,
    title: 'How do routers learn about distant networks?',
    description:
      'Each router starts with two directly connected networks. By sharing routes with their neighbours, all three routers learn how to reach all four networks.',
    ref: 'L05 · PDF pp. 12–15',
  },
  build: [
    {
      base: 0,
      path: 'r1 n2',
      labels: ['10.2.0.0'],
      title: 'Start with a direct route',
      description:
        'R1 connects directly to network 10.2.0.0. It can reach that network without going through another router, so its routing table shows zero hops.',
      ref: 'L05 · PDF p. 12',
    },
    {
      base: 1,
      path: 'r1 n2 r2',
      labels: ['Route update', '10.1.0.0'],
      title: 'R2 learns a route from its neighbour',
      description:
        'Across their shared network, R1 tells R2 about 10.1.0.0. R2 must go through R1 to reach it, so R2 records one hop.',
      ref: 'L05 · PDF pp. 12–13',
    },
    {
      base: 1,
      path: 'r1 n2 r2 n3',
      labels: ['Route update', '10.1.0.0', '10.1.0.0'],
      title: 'R2 passes the route along',
      description:
        'R2 sends news of 10.1.0.0 across its other network, 10.3.0.0. The update is still on its way to R3.',
      ref: 'L05 · PDF p. 13',
    },
  ],
  explore: [0, 1, 2, 3],
};
