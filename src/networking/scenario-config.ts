import type { ScenarioConfiguration } from '@/scenario-types';

/** Optional course-specific controls, keyed by lesson ID. */
export const networkScenarioConfigurations: Readonly<Record<string, ScenarioConfiguration>> = {
  vlans: {
    kind: 'choice-group',
    label: 'DTP',
    fields: [
      { label: 'A', accessibleLabel: 'Switch A port mode', options: ['Auto', 'Desirable'] },
      { label: 'B', accessibleLabel: 'Switch B port mode', options: ['Auto', 'Desirable'] },
    ],
    cases: [
      { values: ['Auto', 'Auto'], stepOffset: 1 },
      { values: ['Desirable', 'Auto'], stepOffset: 2 },
      { values: ['Auto', 'Desirable'], stepOffset: 3 },
      { values: ['Desirable', 'Desirable'], stepOffset: 4 },
    ],
  },
};
