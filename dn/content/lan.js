export const content = {
  id: 'lan',
  title: 'LAN design',
  subtitle: 'Build a campus LAN and test an uplink failure',
  category: 'DN',
  summary:
    'Trace traffic through three campus layers. Cut the same uplink twice to see what a second path protects.',
  facts: [
    { label: 'Access', value: 'Connects users' },
    { label: 'Distribution', value: 'Combines traffic' },
    { label: 'Core', value: 'Forwards packets quickly' },
  ],
  sources: [
    'IIN3502_01_LAN_Design.pdf · PDF pp. 5–9, 19',
    'IIN3502_01_LAN_Design.pdf · PDF pp. 12, 14–18',
  ],
  steps: [
    {
      title: 'Connect users at the edge',
      description:
        'A user sends traffic to an access switch. This is where the campus LAN controls access and takes in traffic from end devices.',
      ref: 'LAN Design · PDF pp. 5–7',
      action: 'Build access',
    },
    {
      title: 'Bring access traffic together',
      description:
        'Connect the access switches to the distribution layer. It combines their traffic so fewer links need to run to the core.',
      ref: 'LAN Design · PDF pp. 8, 19',
      action: 'Add distribution',
    },
    {
      title: 'Follow the uplink to the core',
      description:
        'Traffic now reaches the core through a single distribution uplink. The core focuses on fast packet forwarding by keeping policy checks out of this layer.',
      ref: 'LAN Design · PDF pp. 8–9',
      action: 'Add core',
    },
    {
      title: 'Lose the only path to the core',
      description:
        'Cut the link from distribution to the core. Users can still reach their access switches, but everyone who depends on that uplink loses the path to the core. The affected area is the failure domain.',
      ref: 'LAN Design · PDF pp. 15–17',
      action: 'Cut uplink',
    },
    {
      title: 'Give traffic a second path',
      description:
        'Restore the uplink and add a separate physical path from distribution to the core. In switched Ethernet, Spanning Tree Protocol (STP) prevents redundant paths from forming Layer 2 loops.',
      ref: 'LAN Design · PDF pp. 12, 14–15',
      action: 'Add redundancy',
    },
    {
      title: 'Cut the original uplink again',
      description:
        'The original link is down again. This time, follow traffic from the same users through distribution and along the remaining path to the core.',
      ref: 'LAN Design · PDF pp. 15–18',
      action: 'Replay failure',
    },
  ],
};

// Station and signal descriptions live in src/maps/dn-copy.ts.
