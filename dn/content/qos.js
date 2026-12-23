export const content = {
  id: 'qos',
  title: 'Quality of service (QoS)',
  subtitle: 'Compare voice wait times under FIFO and low latency queuing.',
  category: 'Distributed Networks',
  summary:
    'Replay one burst through two queuing policies. Count how many data packets go ahead of voice each time.',
  facts: [
    { label: 'Arrival order', value: 'Data 1 → Data 2 → Voice' },
    { label: 'FIFO', value: 'One queue in arrival order' },
    { label: 'LLQ', value: 'Strict priority for voice' },
  ],
  sources: [
    'IIN3502_11_QoS.pdf · PDF pp. 4, 9 · Queuing and voice sensitivity to delay',
    'IIN3502_11_QoS.pdf · PDF pp. 12–13 · Queuing overview and FIFO',
    'IIN3502_11_QoS.pdf · PDF pp. 15–16 · Class queues and LLQ strict priority',
  ],
  steps: [
    {
      title: 'Queue a burst at a busy link',
      description:
        'In this example, two data packets arrive, then a voice packet. All three are waiting when the outgoing link can send again. Voice is sensitive to delay. Which packet goes next?',
      ref: 'IIN3502_11_QoS.pdf · PDF pp. 4, 9, 12',
      action: 'Queue burst',
    },
    {
      title: 'FIFO sends both data packets first',
      description:
        'First in, first out (FIFO) uses one queue. Data 1 leaves first, followed by Data 2. Voice arrived last, so it waits for both data packets.',
      ref: 'IIN3502_11_QoS.pdf · PDF p. 13',
      action: 'Run FIFO',
    },
    {
      title: 'Give voice its own priority queue',
      description:
        'Replay the same arrivals with low latency queuing (LLQ). Put both data packets in one class queue and the voice packet in the strict priority queue. All three are waiting again.',
      ref: 'IIN3502_11_QoS.pdf · PDF pp. 15–16',
      action: 'Queue with LLQ',
    },
    {
      title: 'LLQ sends voice next',
      description:
        'The link serves the priority queue first. Voice leaves before Data 1 and Data 2. In this burst, voice waits behind two data packets with FIFO and none with LLQ.',
      ref: 'IIN3502_11_QoS.pdf · PDF pp. 13, 15–16',
      action: 'Run LLQ',
    },
  ],
};

// Station and signal descriptions live in src/maps/dn-copy.ts.
