export const content = {
  id: 'hsrp',
  title: 'First-hop redundancy (HSRP)',
  subtitle: 'Two routers share one default gateway',
  category: 'First-hop redundancy',
  summary:
    'Follow a host’s traffic as Hot Standby Router Protocol (HSRP) moves forwarding from R1 to R2.',
  facts: [
    { label: 'HSRP', value: 'Version 2 · Group 1' },
    { label: 'Virtual IPv4', value: '172.16.10.1' },
    { label: 'Virtual MAC', value: '0000.0c9f.f001' },
  ],
  sources: ['IIN3502_04_Link_Aggregation_FHRP.pdf · PDF pp. 26–27, 29, 31–32, 35'],
  steps: [
    {
      title: 'R1 forwards traffic while R2 listens',
      description:
        'The host uses 172.16.10.1 as its default gateway. R1 wins the active role with priority 150 over R2’s 100. Both routers send HSRP hellos every 3 seconds.',
      ref: 'L04 · PDF pp. 29, 31–32, 35',
      action: 'Use R1',
    },
    {
      title: 'R1 stops sending hellos',
      description:
        'R1 goes offline. R2 is still on standby. It measures the time since the last hello from R1 against the 10-second hold timer.',
      ref: 'L04 · PDF pp. 26–27, 32',
      action: 'Fail R1',
    },
    {
      title: 'R2 takes over the virtual router',
      description:
        'After 10 seconds without a hello from R1, R2 becomes active. It takes over both the virtual IPv4 address 172.16.10.1 and the virtual MAC address 0000.0c9f.f001.',
      ref: 'L04 · PDF pp. 26, 32, 35',
      action: 'Expire timer',
    },
    {
      title: 'The host keeps its gateway',
      description:
        'Send another packet to a remote network. The host still uses 172.16.10.1 as its gateway, and R2 now forwards the packet. The host needs no configuration change.',
      ref: 'L04 · PDF pp. 26–27, 29, 35',
      action: 'Send again',
    },
  ],
};

// Station and signal descriptions live in src/maps/dn-copy.ts.
