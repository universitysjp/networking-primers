export const content = {
  id: 'routing',
  title: 'Dynamic routing',
  subtitle: 'Distance-vector updates from cold start to convergence',
  category: 'Routing',
  summary:
    'Trace how three routers learn about four networks by exchanging routing tables with their neighbours.',
  facts: [
    { label: 'Topology', value: 'R1 — R2 — R3' },
    { label: 'Distance', value: 'Hop count' },
    { label: 'Direct route', value: '0 hops' },
  ],
  sources: ['IIN3502_05_Dynamic_Routing.pdf · PDF pp. 12–15'],
  steps: [
    {
      title: 'Each router starts with two direct routes',
      description:
        'At startup, R1 knows 10.1.0.0 and 10.2.0.0. R2 knows 10.2.0.0 and 10.3.0.0. R3 knows 10.3.0.0 and 10.4.0.0. Each directly connected network is zero hops away.',
      ref: 'L05 · PDF p. 12',
      action: 'Cold start',
    },
    {
      title: 'Round 1: neighbours share routes',
      description:
        'R1 learns 10.3.0.0 from R2. R2 learns 10.1.0.0 from R1 and 10.4.0.0 from R3. Each new route costs one hop. The update to R3 is still in transit.',
      ref: 'L05 · PDF p. 13',
      action: 'Start round 1',
    },
    {
      title: 'Round 2: the far networks come into reach',
      description:
        'R3 now knows 10.2.0.0 at one hop. R2 passes each end network to the opposite neighbour: R1 learns 10.4.0.0 and R3 learns 10.1.0.0 at two hops. Split horizon keeps R2 from sending a learned route back out the interface it arrived on.',
      ref: 'L05 · PDF p. 14',
      action: 'Run round 2',
    },
    {
      title: 'All three tables have converged',
      description:
        'Compare the tables with round 2. No entries change. Each router has accurate routes to all four networks, but distances differ: 10.4.0.0 is two hops from R1, one from R2 and directly connected to R3.',
      ref: 'L05 · PDF pp. 14–15',
      action: 'Compare tables',
    },
  ],
};

// Station and signal descriptions live in src/maps/dn-copy.ts.
