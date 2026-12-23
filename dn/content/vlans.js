export const content = {
  id: 'vlans',
  title: 'VLANs',
  subtitle: 'Access ports, trunk negotiation and inter-VLAN routing',
  category: 'Switching',
  summary:
    'Choose the port mode at each end of a link. Then trace a frame within one VLAN and a packet that needs a router to reach another VLAN.',
  facts: [
    { label: 'Access port', value: 'One data VLAN per PC port' },
    { label: 'Trunk', value: 'Several VLANs can share one link' },
    { label: 'Between VLANs', value: 'Routing required' },
  ],
  sources: [
    'IIN3502_02_Scaling_VLANs.pdf, pp. 2–7, 26 (VLAN membership and trunks)',
    'IIN3502_02_Scaling_VLANs.pdf, pp. 30, 32 (DTP modes)',
    'IIN3502_02_Scaling_VLANs.pdf, pp. 38, 40–41 (router-on-a-stick)',
  ],
  steps: [
    {
      title: 'Access ports separate broadcasts',
      description:
        'A virtual LAN (VLAN) defines a broadcast domain. The switch assigns each PC’s access port to a VLAN. A broadcast from PC A in VLAN 2 stays in VLAN 2, so PC C in VLAN 1 never sees it.',
      ref: 'L02 pp. 2–5, 26',
      action: 'Send broadcast',
    },
    {
      title: 'A: Auto · B: Auto',
      description:
        'Cisco’s Dynamic Trunking Protocol (DTP) negotiates whether the link becomes a trunk. With both ports set to Auto, each waits for the other to propose trunking. The link stays in access mode.',
      ref: 'L02 pp. 30, 32',
      action: 'Both Auto',
    },
    {
      title: 'A: Desirable · B: Auto',
      description:
        'Switch A now proposes a trunk. Switch B can accept that proposal in Auto mode. The two switches can now carry several VLANs over the same link.',
      ref: 'L02 pp. 7, 30, 32',
      action: 'A proposes',
    },
    {
      title: 'A: Auto · B: Desirable',
      description:
        'Switch B now proposes the trunk and Switch A accepts. Swapping the modes changes which switch starts negotiation. The result is still a trunk.',
      ref: 'L02 pp. 30, 32',
      action: 'B proposes',
    },
    {
      title: 'A: Desirable · B: Desirable',
      description:
        'Both switches propose trunking. A Desirable port can form a trunk with another Desirable port, so neither end needs to be in Auto mode.',
      ref: 'L02 pp. 30, 32',
      action: 'Both propose',
    },
    {
      title: 'Follow the VLAN 2 tag',
      description:
        'PC A sends a frame to PC B on the other switch. The tag identifies VLAN 2 on the shared trunk. Switch B forwards the frame to PC B’s VLAN 2 access port without involving a router.',
      ref: 'L02 pp. 3–4, 7, 26',
      action: 'Reach PC B',
    },
    {
      title: 'Route from VLAN 2 to VLAN 1',
      description:
        'PC C is on a different subnet. With router-on-a-stick, the packet travels up a trunk to the router’s VLAN 2 subinterface. The router sends it back over the same physical link through its VLAN 1 subinterface for delivery to PC C.',
      ref: 'L02 pp. 3–4, 38, 40–41',
      action: 'Reach PC C',
    },
  ],
};

// Station and signal descriptions live in src/maps/dn-copy.ts.
