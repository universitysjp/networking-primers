export const guide = {
  overview: {
    base: 0,
    title: 'How does a branch reach headquarters?',
    description:
      'Each office has its own local area network (LAN). A wide area network (WAN) carries data, voice and video between them. Follow the branch’s data into the provider’s network.',
    ref: 'Lecture 6 — WAN Concepts, PDF pp. 2–3',
  },
  build: [
    {
      base: 2,
      path: '0 1',
      labels: ['Data'],
      title: 'The router sends data to the modem',
      description:
        'The branch router passes data to the modem. Here the router is the data terminal equipment (DTE), and the modem is the data communications equipment (DCE).',
      ref: 'Lecture 6 — WAN Concepts, PDF pp. 12–14',
    },
    {
      base: 2,
      path: '0 1 2',
      labels: ['Data', 'Local loop'],
      title: 'The modem sends data to the central office',
      description:
        'The modem puts the data on the local loop. This copper or fibre cable runs from the branch to the provider’s central office (CO).',
      ref: 'Lecture 6 — WAN Concepts, PDF pp. 12–13',
    },
    {
      base: 2,
      path: '0 1 2 3',
      labels: ['Data', 'Local loop', 'Toll network'],
      title: 'Data enters the WAN backbone',
      description:
        'The central office connects the branch to the provider’s network. Inside it, digital fibre-optic links carry data over long distances. These links and their equipment form the toll network.',
      ref: 'Lecture 6 — WAN Concepts, PDF p. 13',
    },
  ],
  explore: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
};
