export const guide = {
  overview: {
    base: 0,
    title: 'How long does voice have to wait?',
    description:
      'Two data packets arrive before a voice packet while the outgoing link is busy. Voice is sensitive to delay. One way to manage quality of service (QoS) is to choose which waiting packet goes next.',
    ref: 'IIN3502_11_QoS.pdf · PDF pp. 4, 9, 12–13',
  },
  build: [
    {
      base: 0,
      path: 'ingress fifo',
      labels: ['Voice packet'],
      title: 'Voice joins the queue',
      description:
        'The voice packet comes in through the ingress interface. It joins the same waiting line as the two data packets, taking third place.',
      ref: 'IIN3502_11_QoS.pdf · PDF pp. 12–13',
    },
    {
      base: 1,
      path: 'ingress fifo egress',
      labels: ['Voice packet', 'Voice packet'],
      title: 'First in, first out (FIFO)',
      description:
        'The egress interface sends packets out in arrival order. Voice can leave only after both data packets have gone.',
      ref: 'IIN3502_11_QoS.pdf · PDF p. 13',
    },
    {
      base: 2,
      path: 'ingress priority',
      labels: ['Voice packet'],
      title: 'Try a separate line for voice',
      description:
        'Replay the same arrivals with low latency queuing (LLQ). Voice still arrives third, but now it enters a priority queue of its own.',
      ref: 'IIN3502_11_QoS.pdf · PDF pp. 15–16',
    },
    {
      base: 3,
      path: 'ingress priority egress',
      labels: ['Voice packet', 'Voice packet'],
      title: 'Voice leaves first',
      description:
        'All three packets are waiting when the link becomes free. It serves the priority queue first, so voice leaves ahead of both data packets.',
      ref: 'IIN3502_11_QoS.pdf · PDF pp. 15–16',
    },
  ],
  explore: [0, 1, 2, 3],
};
