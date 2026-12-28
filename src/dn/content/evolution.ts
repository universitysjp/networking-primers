export const content = {
  id: 'evolution',
  title: 'Network evolution',
  subtitle: 'Traditional networking and software-defined networking',
  category: 'DN',
  summary:
    'Follow a packet through two switches. Then move control to an SDN controller and trace the packet again.',
  facts: [
    { label: 'Control plane', value: 'Makes forwarding decisions' },
    { label: 'Data plane', value: 'Moves packets between ports' },
    { label: 'SDN', value: 'Software-defined networking' },
  ],
  sources: ['IIN3502_12_Network_Evolution.pdf · PDF pp. 24–25, 27–28'],
  steps: [
    {
      title: 'Find the decision inside each switch',
      description:
        'In a traditional network, each switch has its own control plane and data plane. The control plane decides how the switch should forward traffic.',
      ref: 'Network Evolution · PDF pp. 24, 27',
      action: 'Show decisions',
    },
    {
      title: 'Follow the packet through both switches',
      description:
        'At each switch, the data plane connects the incoming port to the outgoing port. It carries the packet onward using the forwarding information on that switch.',
      ref: 'Network Evolution · PDF pp. 24, 27',
      action: 'Trace packet',
    },
    {
      title: 'Move control to the SDN controller',
      description:
        'In this software-defined network, one controller takes over the control plane for both switches. Each switch keeps its own data plane.',
      ref: 'Network Evolution · PDF pp. 25, 27',
      action: 'Switch to SDN',
    },
    {
      title: 'Tell both switches how to forward',
      description:
        'Follow the instructions from the controller to each switch. The controller uses southbound interfaces (APIs) to specify how the switches should handle traffic.',
      ref: 'Network Evolution · PDF pp. 25, 28',
      action: 'Send rules',
    },
    {
      title: 'Trace the packet again',
      description:
        'The packet still travels through the data plane of each switch. The controller directs the flow, while the switches carry the packet to its destination.',
      ref: 'Network Evolution · PDF pp. 24–25, 27–28',
      action: 'Trace SDN packet',
    },
  ],
};

// Station and signal descriptions live in src/maps/dn-copy.ts.
