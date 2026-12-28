export const guide = {
  overview: {
    base: 6,
    title: 'Which switches change their VLAN lists?',
    description:
      'S1 advertises three VLANs. The message crosses S3 to reach S2. Each switch’s VTP mode determines what it does with the change.',
    ref: 'Lecture 2 · pp. 11–14, 21–22',
  },
  build: [
    {
      base: 6,
      path: 's1 s3',
      labels: ['10 · 20 · 30'],
      title: 'S3 receives the list and keeps its own',
      description:
        'Server S1 announces VLANs 10, 20 and 30. S3 runs in transparent mode, so receiving the advertisement leaves its local VLAN configuration unchanged.',
      ref: 'Lecture 2 · pp. 13–14, 21',
    },
    {
      base: 6,
      path: 's1 s3 s2',
      labels: ['10 · 20 · 30', '10 · 20 · 30'],
      title: 'S2 applies the list that S3 forwards',
      description:
        'S3 passes the advertisement to client S2. S2 learns all three VLANs from S1. Look for VLAN 2000: it stays on S3 and never joins the forwarded list.',
      ref: 'Lecture 2 · pp. 13–14, 21–22, 24, 28, 50',
    },
  ],
  explore: [0, 1, 2, 3, 4, 5, 6, 7],
};
