import type { Lesson } from '@/types';
import type { ScenarioConfiguration } from '@/scenario-types';
import { networkScenarioConfigurations } from '@/networking/scenario-config';
import { esc } from '@/util';

type ScenarioLookup = (lesson: Lesson) => ScenarioConfiguration | undefined;

/** Mount controls for lesson actions; optional choice groups are course data. */
export function scenarioControls(
  root: HTMLElement,
  run: (index: number) => void,
  lookup: ScenarioLookup = (lesson) => networkScenarioConfigurations[lesson.id],
) {
  let current: Lesson | null = null;
  let config: ScenarioConfiguration | undefined;
  let selectors: HTMLSelectElement[] = [];
  let start = 0;

  const selectedStep = (): number | undefined => {
    const match = config?.cases.find(
      (item) =>
        item.values.length === selectors.length &&
        item.values.every((value, index) => selectors[index]?.value === value),
    );
    return match === undefined ? undefined : start + match.stepOffset;
  };
  const runSelected = () => {
    const step = selectedStep();
    if (step !== undefined) run(step);
  };

  root.addEventListener('change', (event) => {
    if (event.target instanceof HTMLSelectElement && selectors.includes(event.target))
      runSelected();
  });
  root.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('[data-scenario]');
    if (!button || !root.contains(button)) return;
    if (button.dataset.scenario === 'choice-group') runSelected();
    else {
      const step = Number(button.dataset.scenario);
      if (Number.isInteger(step)) run(step);
    }
  });

  return (lesson: Lesson | null, step: number) => {
    root.hidden = !lesson?.steps[step]?.action;
    if (root.hidden || !lesson) {
      if (current) root.replaceChildren();
      selectors = [];
      current = null;
      config = undefined;
      return;
    }
    if (current !== lesson) {
      current = lesson;
      config = lookup(lesson);
      start = lesson.steps.findIndex(({ action }) => action);
      const grouped = new Set(config?.cases.map((item) => start + item.stepOffset) ?? []);
      let groupRendered = false;
      root.innerHTML = lesson.steps
        .map(({ action }, index) => {
          if (!action) return '';
          if (config && grouped.has(index)) {
            if (groupRendered) return '';
            groupRendered = true;
            const fields = config.fields
              .map(
                (field) => `<label>${esc(field.label)}
                  <select aria-label="${esc(field.accessibleLabel)}">${field.options
                    .map((option) => `<option>${esc(option)}</option>`)
                    .join('')}</select>
                </label>`,
              )
              .join('');
            return `<div class="port-settings"><button type="button" data-scenario="choice-group">${esc(config.label)}</button>${fields}</div>`;
          }
          return `<button type="button" data-scenario="${index}">${esc(action)}</button>`;
        })
        .join('');
      selectors = Array.from(root.querySelectorAll('select'));
    }
    const activeCase = config?.cases.find((item) => start + item.stepOffset === step);
    if (activeCase) {
      selectors.forEach((selector, index) => {
        selector.value = activeCase.values[index] ?? '';
      });
    }
    const active = activeCase ? 'choice-group' : String(step);
    root.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.scenario === active));
    });
  };
}
