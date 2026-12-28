export const guide = {
  overview: {
    base: 2,
    title: 'Trace a campus network from the user to the core',
    description:
      'A local area network (LAN) gives users access to network resources. This campus design divides the work among three layers: access, distribution and core.',
    ref: 'LAN Design · PDF pp. 5–9',
  },
  build: [
    {
      base: 0,
      path: 'users access',
      labels: ['User traffic'],
      title: 'Find the network edge',
      description:
        'Start with a user on one floor of a building. The first link connects their device to an access switch. This is where the network can control who connects.',
      ref: 'LAN Design · PDF pp. 5–7',
    },
    {
      base: 1,
      path: 'users access distribution',
      labels: ['User traffic', 'Access traffic'],
      title: 'What changes on the second link?',
      description:
        'The same user’s traffic now leaves the access switch. At the distribution layer it joins traffic from other access switches, reducing the number of connections needed at the core.',
      ref: 'LAN Design · PDF pp. 7–8, 19',
    },
  ],
  explore: [0, 1, 2, 3, 4, 5],
};
