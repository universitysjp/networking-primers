import { Button } from '@ui-sdk/solid/button';
import { For, Match, Show, Switch } from 'solid-js';
import { Icon } from './icon';
import type { OverviewOptions } from '@/components/types';
import { factsFor, formatStepLabel } from '@/util';
import { PendingModules } from './sidebar';

export function Overview(props: OverviewOptions) {
  const pending = () =>
    Object.values(props.moduleStatuses ?? {}).some((entry) => entry.status !== 'ready');
  return (
    <Show
      when={props.lesson}
      fallback={
        <Switch
          fallback={
            <>
              <h3 class="mt-4 text-base font-semibold text-ink [overflow-wrap:anywhere]">
                NO LESSON LOADED
              </h3>
              <p class="mt-2 text-sm leading-6 text-muted">
                Choose a lesson from the library to see its brief, sources and step notes.
              </p>
            </>
          }
        >
          <Match
            when={
              props.track === 'dn' && (props.dnStatus === 'loading' || props.dnStatus === 'idle')
            }
          >
            <h3 class="mt-4 text-base font-semibold text-ink [overflow-wrap:anywhere]">
              PREPARING DISTRIBUTED NETWORKS
            </h3>
            <div class="skeleton-stack" aria-hidden="true">
              <div class="skeleton-line w-10/12" />
              <div class="skeleton-line w-7/12" />
              <div class="skeleton-line w-11/12" />
              <div class="skeleton-line w-8/12" />
            </div>
          </Match>
          <Match when={props.track === 'dn'}>
            <h3 class="mt-4 text-base font-semibold text-ink [overflow-wrap:anywhere]">
              DN MODULE NOT AVAILABLE YET
            </h3>
            <p class="mt-2 text-sm leading-6 text-muted">
              The shared shell is ready for the Distributed Networks lessons. It expects{' '}
              <code>dn/index.js</code> to export a named <code>lessons</code> array that follows the
              same contract as AMT: id, title, subtitle, sources, steps and a render function.
            </p>
            <div class="mt-4 border border-dashed border-warn/50 bg-warn/5 p-3">
              <div class="mb-1 flex items-center gap-2 text-xs font-semibold text-warn">
                <Icon name="info" size={14} /> INTEGRATION STATUS
              </div>
              <p class="m-0 text-sm leading-6 text-muted">
                {props.dnStatus === 'invalid' && (props.dnSkipped ?? 0) > 0
                  ? `${props.dnSkipped} DN module ${props.dnSkipped === 1 ? 'entry was' : 'entries were'} skipped because they did not match the shared lesson contract.`
                  : props.dnStatus === 'empty'
                    ? 'dn/index.js resolved but exported an empty lessons array.'
                    : props.dnStatus === 'missing'
                      ? 'dn/index.js could not be loaded from this workspace. No DN content has been fabricated in its place.'
                      : 'The DN track has not been requested yet.'}
              </p>
            </div>
            <p class="mt-4 text-xs font-semibold text-muted">SHARED CONTRACT</p>
            <ul class="mt-2 flex list-none flex-col gap-3 p-0">
              <li class="flex items-start gap-2">
                <Icon class="mt-1 size-4 flex-none text-muted" name="file" size={14} />
                <span class="text-sm leading-6 text-muted">
                  <strong>dn/index.js</strong> exports <code>lessons</code> as an array.
                </span>
              </li>
              <li class="flex items-start gap-2">
                <Icon class="mt-1 size-4 flex-none text-muted" name="file" size={14} />
                <span class="text-sm leading-6 text-muted">
                  Each lesson provides id, title, subtitle, sources, steps and render(container,
                  stepIndex, options).
                </span>
              </li>
              <li class="flex items-start gap-2">
                <Icon class="mt-1 size-4 flex-none text-muted" name="file" size={14} />
                <span class="text-sm leading-6 text-muted">
                  Diagram containers receive the shared CSS variables --bg, --panel, --text,
                  --muted, --border and --accent.
                </span>
              </li>
            </ul>
          </Match>
          <Match when={props.track === 'amt' && pending()}>
            <h3 class="mt-4 text-base font-semibold text-ink [overflow-wrap:anywhere]">
              AMT LESSONS ARE LANDING
            </h3>
            <p class="mt-2 text-sm leading-6 text-muted">
              Generation modules are authored independently under <code>amt/</code> and aggregated
              by <code>amt/index.js</code>. Missing, pending or invalid modules are skipped
              gracefully — ready lessons appear in the library as soon as they resolve.
            </p>
            <PendingModules statuses={props.moduleStatuses} />
            <div class="mt-4 border border-dashed border-warn/50 bg-warn/5 p-3">
              <div class="mb-1 flex items-center gap-2 text-xs font-semibold text-warn">
                <Icon name="info" size={14} /> SHARED CONTRACT
              </div>
              <p class="m-0 text-sm leading-6 text-muted">
                Each module exports <code>lesson</code> (or <code>null</code>) with id, title,
                subtitle, sources, steps and render(container, stepIndex, options). Diagram
                containers receive the shared <code>--bg</code>, <code>--panel</code>,{' '}
                <code>--text</code>, <code>--muted</code>, <code>--border</code> and{' '}
                <code>--accent</code> variables.
              </p>
            </div>
          </Match>
        </Switch>
      }
    >
      {(lesson) => <ActiveOverview props={props} lesson={lesson} />}
    </Show>
  );
}

function ActiveOverview({
  props,
  lesson,
}: {
  props: OverviewOptions;
  lesson: () => NonNullable<OverviewOptions['lesson']>;
}) {
  const step = () => lesson().steps[props.stepIndex] ?? lesson().steps[0];
  return (
    <>
      <section
        class="step-card border border-accent/30 border-l-4 border-l-accent bg-panel2 p-4"
        aria-label="Active step"
      >
        <div class="text-xs font-semibold tracking-wide text-accent uppercase">
          {step()?.section ? `${step()?.section} · ` : ''}
          {formatStepLabel(props.stepIndex, lesson().steps.length)}
        </div>
        <h3 class="mt-2 text-lg leading-6 font-semibold text-pretty text-ink">
          {step()?.title ?? ''}
        </h3>
        <p class="mt-3 text-base leading-7 text-ink [overflow-wrap:anywhere]">
          {step()?.description ?? ''}
        </p>
        <Show when={step()?.ref}>
          <span class="mt-3 inline-flex items-center border border-line bg-panel px-2 py-1 text-xs text-muted">
            {step()?.ref}
          </span>
        </Show>
      </section>
      <Show when={lesson().steps[props.stepIndex + 1]}>
        {(next) => (
          <Button
            type="button"
            class="mt-3 flex h-auto w-full flex-col items-start gap-2 p-3 text-left"
            data-player-action="next"
          >
            <span class="flex items-center gap-2 text-xs font-semibold text-accent">
              Next <Icon name="next" size={14} />
            </span>
            <span class="text-sm font-medium text-ink">{next().title}</span>
          </Button>
        )}
      </Show>
      <details class="lesson-notes mt-4 border-t border-line pt-3">
        <summary class="cursor-pointer py-1 text-sm font-semibold text-muted hover:text-accent">
          Lesson notes
        </summary>
        <h3 class="mt-4 text-base font-semibold text-ink [overflow-wrap:anywhere]">
          {lesson().title}
        </h3>
        <Show when={lesson().subtitle}>
          <p class="mt-1 text-sm font-medium text-ink">{lesson().subtitle}</p>
        </Show>
        <Show when={lesson().summary}>
          <p class="ov-summary mt-2 text-sm leading-6 text-muted">{lesson().summary}</p>
        </Show>
        <dl class="mt-3 border-t border-line">
          <For each={factsFor(lesson(), props.track)}>
            {(fact) => (
              <div class="grid grid-cols-[minmax(5rem,0.4fr)_minmax(0,1fr)] gap-3 border-b border-line py-2">
                <dt class="m-0 text-xs font-medium text-muted">{fact.label}</dt>
                <dd class="m-0 text-sm leading-6 text-ink [overflow-wrap:anywhere]">
                  {fact.value}
                </dd>
              </div>
            )}
          </For>
        </dl>
      </details>
      <details class="lesson-notes mt-4 border-t border-line pt-3">
        <summary class="cursor-pointer py-1 text-sm font-semibold text-muted hover:text-accent">
          SOURCES · {lesson().sources.length}
        </summary>
        <Show
          when={lesson().sources.length}
          fallback={
            <p class="mt-2 text-sm leading-6 text-muted">
              No citation strings were supplied with this module.
            </p>
          }
        >
          <ul class="mt-2 flex list-none flex-col gap-3 p-0">
            <For each={lesson().sources}>
              {(source) => (
                <li class="flex items-start gap-2 text-sm leading-6 text-muted">
                  <Icon class="mt-1 size-4 flex-none" name="file" size={14} />
                  <span>{source}</span>
                </li>
              )}
            </For>
          </ul>
        </Show>
        <Show when={lesson().gaps?.length}>
          <section
            class="mt-4 border border-dashed border-warn/50 bg-warn/5 p-3"
            aria-label="Evidence boundary"
          >
            <div class="mb-1 flex items-center gap-2 text-xs font-semibold text-warn">
              <Icon name="info" size={14} /> EVIDENCE BOUNDARY
            </div>
            <For each={lesson().gaps}>
              {(gap) => <p class="m-0 text-sm leading-6 text-muted">{gap}</p>}
            </For>
          </section>
        </Show>
      </details>
    </>
  );
}
