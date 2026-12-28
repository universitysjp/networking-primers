export const guide = {
  overview: {
    base: 0,
    title: 'Which packets can pass through R1?',
    description:
      'An access control list (ACL) is an ordered set of rules. R1 uses a list called SURFING to decide whether to let an incoming packet through or drop it.',
    ref: 'IIN3502_09_ACL.pdf · PDF pp. 19, 26–27',
  },
  build: [
    {
      base: 0,
      path: 'lan r1',
      labels: ['HTTP to 80'],
      title: 'Follow one packet into R1',
      description:
        'An HTTP packet arrives from the local network at R1’s G0/0 interface. Keep track of its TCP destination port: 80.',
      ref: 'IIN3502_09_ACL.pdf · PDF p. 19',
    },
    {
      base: 0,
      path: 'lan r1 surfing',
      labels: ['HTTP to 80', 'HTTP to 80'],
      title: 'Find the rules for this entrance',
      description:
        'SURFING applies to packets entering G0/0. R1 checks this list before it looks up a route.',
      ref: 'IIN3502_09_ACL.pdf · PDF pp. 19, 26–27',
    },
    {
      base: 0,
      path: 'lan r1 surfing r80',
      labels: ['HTTP to 80', 'HTTP to 80', 'HTTP to 80'],
      title: 'Compare the port with the first rule',
      description:
        'The first rule permits TCP traffic from this network to port 80. Our packet matches, so R1 stops checking rules.',
      ref: 'IIN3502_09_ACL.pdf · PDF pp. 19, 26',
    },
    {
      base: 1,
      path: 'lan r1 surfing r80 route',
      labels: ['HTTP to 80', 'HTTP to 80', 'HTTP to 80', 'HTTP to 80'],
      title: 'Look up the route',
      description:
        'The packet has permission to pass. R1 now looks up where to send it. What would happen if the destination port were 443?',
      ref: 'IIN3502_09_ACL.pdf · PDF pp. 19, 26–27',
    },
  ],
  explore: [0, 1, 2, 3],
};
