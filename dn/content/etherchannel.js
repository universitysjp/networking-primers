export const content = {
  id: 'etherchannel',
  title: 'EtherChannel',
  subtitle: 'Link aggregation, load sharing and recovery',
  category: 'Switching',
  summary:
    'Combine parallel Ethernet links into one logical connection. Follow two conversations, then disconnect one link to see where its traffic goes.',
  facts: [
    { label: 'Logical interface', value: 'One port channel' },
    { label: 'Negotiation', value: 'LACP Active and Passive' },
    { label: 'Frame order', value: 'One link per conversation at a time' },
  ],
  sources: [
    'IIN3502_04_Link_Aggregation_FHRP.pdf, pp. 2–4, 6–7 (aggregation and recovery)',
    'IIN3502_04_Link_Aggregation_FHRP.pdf, pp. 11–12, 14–15, 18 (LACP and EtherChannel)',
  ],
  steps: [
    {
      title: 'Start with two separate links',
      description:
        'Two Ethernet links connect the same switches. While the links operate independently, Spanning Tree Protocol (STP) blocks the redundant path to prevent a loop. Only one link carries user traffic.',
      ref: 'L04 p. 2',
      action: 'Separate links',
    },
    {
      title: 'Negotiate with LACP',
      description:
        'The ports match in speed, duplex and VLAN settings. Using Link Aggregation Control Protocol (LACP), the Active switch asks its neighbour to join the group. The Passive switch responds.',
      ref: 'L04 pp. 11–12, 14, 18',
      action: 'Start LACP',
    },
    {
      title: 'Share the load across both links',
      description:
        'The switches now treat both links as one logical port channel. Conversation A uses link 1 and conversation B uses link 2. Keeping each conversation on one member at a time preserves frame order.',
      ref: 'L04 pp. 6–7, 14–15',
      action: 'Share traffic',
    },
    {
      title: 'Move traffic to the surviving link',
      description:
        'When link 1 fails, conversation A moves to link 2 alongside conversation B. The port channel keeps forwarding traffic, but the two conversations now share the capacity of one link.',
      ref: 'L04 pp. 3–4, 7, 14',
      action: 'Cut link 1',
    },
  ],
};

// Station and signal descriptions live in src/maps/dn-copy.ts.
