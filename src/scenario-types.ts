/** A selectable scenario whose cases point to steps relative to the first action. */
export interface ScenarioConfiguration {
  kind: 'choice-group';
  label: string;
  fields: readonly {
    label: string;
    accessibleLabel: string;
    options: readonly string[];
  }[];
  cases: readonly {
    values: readonly string[];
    stepOffset: number;
  }[];
}
