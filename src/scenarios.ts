import { render } from '@solidjs/web';
import { createComponent, createStore, flush } from 'solid-js';
import { ScenarioView, type ScenarioViewProps } from '@/scenario-view';
import type { Lesson } from '@/types';
import type { ScenarioConfiguration } from '@/scenario-types';

type ScenarioLookup = (lesson: Lesson) => ScenarioConfiguration | undefined;

/** Allows an application to mount the controls under its own Solid owner. */
export interface ScenarioViewHost {
  mount(props: ScenarioViewProps): void;
  clear(): void;
}

/** Mount controls for lesson actions; optional choice groups are course data. */
export function scenarioControls(
  root: HTMLElement,
  run: (index: number) => void,
  lookup: ScenarioLookup = () => undefined,
  host?: ScenarioViewHost,
) {
  let current: Lesson | null = null;
  let config: ScenarioConfiguration | undefined;
  let values: string[] = [];
  let start = 0;
  let disposeLocal: (() => void) | undefined;
  let updateLocal: ((props: ScenarioViewProps) => void) | undefined;

  const selectedStep = (): number | undefined => {
    const match = config?.cases.find(
      (item) =>
        item.values.length === values.length &&
        item.values.every((value, i) => values[i] === value),
    );
    return match === undefined ? undefined : start + match.stepOffset;
  };
  const runGroup = () => {
    const step = selectedStep();
    if (step !== undefined) run(step);
  };
  const select = (index: number, value: string) => {
    values[index] = value;
    runGroup();
  };

  const mount = (props: ScenarioViewProps) => {
    if (host) {
      host.mount(props);
      return;
    }
    if (updateLocal) {
      updateLocal(props);
      flush();
      return;
    }
    const [state, setState] = createStore(props);
    updateLocal = (next) =>
      setState((draft) => {
        Object.assign(draft, next);
      });
    disposeLocal = render(() => createComponent(ScenarioView, state), root);
  };
  const clear = () => {
    if (host) host.clear();
    disposeLocal?.();
    disposeLocal = undefined;
    updateLocal = undefined;
  };

  const paint = (lesson: Lesson | null, step: number) => {
    root.hidden = !lesson?.steps[step]?.action;
    if (root.hidden || !lesson) {
      if (current) clear();
      current = null;
      config = undefined;
      values = [];
      return;
    }
    if (current !== lesson) {
      current = lesson;
      config = lookup(lesson);
      start = lesson.steps.findIndex(({ action }) => action);
      values = config?.fields.map((field) => field.options[0] ?? '') ?? [];
    }
    const activeCase = config?.cases.find((item) => start + item.stepOffset === step);
    if (activeCase) values = [...activeCase.values];
    mount({
      steps: lesson.steps,
      step,
      start,
      config,
      values: [...values],
      onSelect: select,
      onRun: run,
      onRunGroup: runGroup,
    });
  };
  return Object.assign(paint, {
    dispose() {
      clear();
      root.hidden = true;
      current = null;
      config = undefined;
      values = [];
    },
  });
}
