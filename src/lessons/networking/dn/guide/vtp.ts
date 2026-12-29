export const guide = {
  overview: {
    base: 1,
    title: 'How do three switches learn one new VLAN?',
    description:
      'Create VLAN 30 on S1. Cisco’s VLAN Trunking Protocol (VTP) carries the change over trunk links so both clients can learn it from a single configuration.',
    ref: 'Lecture 2 · pp. 11–12, 21–22',
  },
  build: [
    {
      base: 1,
      path: 's1 s2',
      labels: ['VLAN 30'],
      title: 'S2 learns the name ACCOUNTING',
      description:
        'S1 sends a VTP message called an advertisement. It tells client S2 that VLAN 30 exists and its name is ACCOUNTING. S2 updates its VLAN list.',
      ref: 'Lecture 2 · pp. 11–15, 21–22',
    },
    {
      base: 1,
      path: 's1 s2 s3',
      labels: ['VLAN 30', 'VLAN 30'],
      title: 'S2 passes the change to S3',
      description:
        'Follow VLAN 30 across the second trunk. S3 belongs to the same VTP domain, so it can learn ACCOUNTING without anyone entering the VLAN commands there.',
      ref: 'Lecture 2 · pp. 11–14, 21–22',
    },
  ],
  explore: [0, 1, 2, 3, 4, 5, 6, 7],
};
