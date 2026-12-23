export const content = {
  id: 'acl',
  title: 'Access control lists (ACLs)',
  subtitle: 'Trace a packet through the SURFING list on R1.',
  category: 'Distributed Networks',
  summary:
    'Keep the source network fixed and change the TCP destination port. Which rule decides whether the packet passes?',
  facts: [
    { label: 'Inbound ACL', value: 'SURFING on R1 G0/0' },
    { label: 'Source', value: '192.168.10.0/24' },
    { label: 'Rule order', value: 'Permit TCP 80, then TCP 443' },
  ],
  sources: [
    'IIN3502_09_ACL.pdf · PDF p. 19 · SURFING configuration and topology',
    'IIN3502_09_ACL.pdf · PDF pp. 26–27, 29 · Inbound processing and extended ACL tests',
  ],
  steps: [
    {
      title: 'Read the rules in order',
      description:
        'R1 checks packets entering G0/0 against SURFING. Both rules permit TCP from 192.168.10.0/24 to any destination address. The first checks destination port 80, the second port 443.',
      ref: 'IIN3502_09_ACL.pdf · PDF p. 19',
      action: 'Inspect SURFING',
    },
    {
      title: 'HTTP matches the first rule',
      description:
        'Send a TCP packet from the LAN to port 80. The first rule permits it. R1 stops checking the list and looks up the route, skipping the port 443 rule.',
      ref: 'IIN3502_09_ACL.pdf · PDF pp. 19, 26–27',
      action: 'Try HTTP',
    },
    {
      title: 'HTTPS reaches the second rule',
      description:
        'Change the destination port to 443. The port 80 test fails, so R1 continues down the list. The second rule matches and permits the packet.',
      ref: 'IIN3502_09_ACL.pdf · PDF pp. 19, 26, 29',
      action: 'Try HTTPS',
    },
    {
      title: 'An unmatched packet hits the implicit deny',
      description:
        'Choose a TCP destination port other than 80 or 443. Both tests fail. R1 drops the packet because an implicit deny applies at the end of the list, even though SURFING shows only two permits.',
      ref: 'IIN3502_09_ACL.pdf · PDF pp. 19, 26',
      action: 'Try unmatched',
    },
  ],
};

// Station and signal descriptions live in src/maps/dn-copy.ts.
