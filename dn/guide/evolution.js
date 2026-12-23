export const guide = {
  overview: {
    base: 1,
    title: 'Who decides where a packet goes?',
    description:
      'Follow a packet through two switches. Each switch makes its own forwarding decisions here. In software-defined networking (SDN), a shared controller can make those decisions for both switches.',
    ref: 'Network Evolution · PDF pp. 24–25, 27',
  },
  build: [
    {
      base: 1,
      path: 'source a',
      labels: ['User packet'],
      title: 'Watch a packet arrive',
      description:
        'The traffic source sends a packet to Switch A. The connection where it arrives is the incoming port. Which port should the packet leave through?',
      ref: 'Network Evolution · PDF pp. 24, 27',
    },
    {
      base: 0,
      path: 'cpA a',
      labels: ['Local decision'],
      title: 'Find the decision inside Switch A',
      description:
        'The control plane is the part of Switch A that decides how to forward traffic. The arrow shows a decision. The user packet takes a different path.',
      ref: 'Network Evolution · PDF pp. 24, 27',
    },
    {
      base: 1,
      path: 'source a dpA',
      labels: ['User packet', 'User packet'],
      title: 'See what moves the packet',
      description:
        'Back on the packet’s path, the data plane is another part of Switch A. It uses the switch’s forwarding information to move the packet from the incoming port to the outgoing port.',
      ref: 'Network Evolution · PDF p. 24',
    },
  ],
  explore: [0, 1, 2, 3, 4],
};
