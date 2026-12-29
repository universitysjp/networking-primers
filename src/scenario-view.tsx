import { Button } from '@ui-sdk/solid/button';
import { For, Show } from 'solid-js';
import type { ScenarioConfiguration } from '@/scenario-types';
import type { LessonStep } from '@/types';

export interface ScenarioViewProps {
  steps: readonly LessonStep[];
  step: number;
  start: number;
  config: ScenarioConfiguration | undefined;
  values: readonly string[];
  onSelect: (index: number, value: string) => void;
  onRun: (step: number) => void;
  onRunGroup: () => void;
}

/** Generic action controls; the lesson supplies all choice labels and cases. */
export function ScenarioView(props: ScenarioViewProps) {
  const grouped = (index: number) =>
    props.config?.cases.some((item) => props.start + item.stepOffset === index) ?? false;
  const firstGrouped = () =>
    props.steps.findIndex((step, index) => Boolean(step.action) && grouped(index));
  const inGroup = () => grouped(props.step);

  return (
    <For each={props.steps}>
      {(item, index) => (
        <Show when={item.action}>
          <Show
            when={grouped(index())}
            fallback={
              <Button
                type="button"
                data-scenario={index()}
                aria-pressed={props.step === index() ? 'true' : 'false'}
                onClick={() => props.onRun(index())}
              >
                {item.action}
              </Button>
            }
          >
            <Show when={firstGrouped() === index()}>
              <div class="flex items-center gap-[9px] text-[11px] text-muted max-[700px]:order-first max-[700px]:w-full max-[700px]:justify-center">
                <Button
                  type="button"
                  data-scenario="choice-group"
                  aria-pressed={inGroup() ? 'true' : 'false'}
                  onClick={() => props.onRunGroup()}
                >
                  {props.config?.label}
                </Button>
                <For each={props.config?.fields ?? []}>
                  {(field, fieldIndex) => (
                    <label class="inline-flex items-center gap-1.5 text-[11px] text-muted">
                      {field.label}
                      <select
                        aria-label={field.accessibleLabel}
                        value={props.values[fieldIndex()] ?? ''}
                        onChange={(event) =>
                          props.onSelect(fieldIndex(), event.currentTarget.value)
                        }
                      >
                        <For each={field.options}>
                          {(option) => <option value={option}>{option}</option>}
                        </For>
                      </select>
                    </label>
                  )}
                </For>
              </div>
            </Show>
          </Show>
        </Show>
      )}
    </For>
  );
}
