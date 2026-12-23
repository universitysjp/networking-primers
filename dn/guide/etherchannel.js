export const guide = {
  overview: {
    base: 2,
    title: 'Two links, one connection',
    description:
      'EtherChannel lets the switches treat two physical links as one connection called a port channel. Follow conversations A and B to see how both links carry traffic.',
    ref: 'L04 pp. 6–7, 14–15',
  },
  build: [
    {
      base: 1,
      path: 's1 s2',
      labels: ['LACP request'],
      title: 'Switch 1 asks to group the links',
      description:
        'The switches use Link Aggregation Control Protocol (LACP) to agree on a group. Switch 1 is in Active mode, so it sends the first request.',
      ref: 'L04 pp. 11–12, 18',
    },
    {
      base: 1,
      path: 's2 s1',
      labels: ['LACP reply'],
      title: 'Switch 2 answers',
      description:
        'In Passive mode, Switch 2 waits for a request. Now it sends an LACP reply back to Switch 1.',
      ref: 'L04 pp. 11–12, 18',
    },
    {
      base: 2,
      path: 's1 s2',
      labels: ['Conversation A'],
      title: 'Follow one conversation',
      description:
        'Conversation A uses link 1. Keeping its frames on the same link preserves their order while link 2 can carry conversation B.',
      ref: 'L04 pp. 6–7, 14–15',
    },
  ],
  explore: [0, 1, 2, 3],
};
