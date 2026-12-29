import { Button } from '@ui-sdk/solid/button';
import { For, Show, Switch, Match } from 'solid-js';
import { Icon } from './icon';
import type { ModuleStatus, SidebarOptions } from '@/components/types';
import { pad2 } from '@/util';

export function PendingModules(props: { statuses?: Record<string, ModuleStatus> }) {
  const pending = Object.values(props.statuses ?? {}).filter((entry) => entry.status !== 'ready');
  return (
    <Show when={pending.length}>
      <ul class="mt-4 flex list-none flex-col gap-2 p-0" aria-label="Pending AMT modules">
        <For each={pending}>
          {(entry) => (
            <li class="flex items-start gap-3 border border-line bg-panel px-3 py-2 text-sm leading-5 text-muted">
              <span class="min-w-16 flex-none text-xs font-semibold text-warn uppercase">
                {entry.status}
              </span>
              <span>
                <strong>{entry.label}</strong> ·{' '}
                <code class="text-xs text-ink">amt/{entry.file}</code>
                <br />
                {entry.reason ?? 'Waiting for this module to land.'}
              </span>
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}

export function Sidebar(props: SidebarOptions) {
  const isDn = () => props.track === 'dn';
  const pending = () =>
    Object.values(props.moduleStatuses ?? {}).filter((entry) => entry.status !== 'ready');
  return (
    <>
      <div class="flex-none border-b border-line px-3">
        <div class="flex min-h-12 items-center justify-between gap-3">
          <h2 class="m-0 whitespace-nowrap text-base font-semibold">
            {isDn() ? 'DISTRIBUTED NETWORKS' : 'LESSON LIBRARY'}
          </h2>
          <div class="flex items-center gap-1.5">
            <span
              class="inline-flex min-w-8 items-center justify-center border border-strong bg-panel2 px-2 py-1 text-xs font-medium tabular-nums text-muted"
              title="Lessons in this track"
            >
              {pad2(props.lessons.length)}
            </span>
            <Button
              class="size-8 p-0 min-[1240px]:hidden"
              id="sidebar-close"
              type="button"
              aria-label="Close lesson library"
            >
              <Icon name="x" size={13} />
            </Button>
          </div>
        </div>
      </div>
      <div
        class="lesson-list min-h-0 flex-1 overscroll-contain overflow-y-auto px-2 py-2"
        id="lesson-list"
        role="list"
        aria-label={
          isDn() ? 'Distributed Networks lessons' : 'Advanced Mobile Technologies lessons'
        }
      >
        <Switch
          fallback={
            <div class="px-2 py-4">
              <p class="text-sm font-medium text-muted">No lessons available</p>
            </div>
          }
        >
          <Match when={props.lessons.length}>
            <For each={props.lessons}>
              {(lesson, index) => {
                const active = () => lesson.id === props.activeLessonId;
                const expanded = () => active() && !props.collapsed;
                return (
                  <article
                    class={`lesson-item mb-1 border-b border-line ${active() ? 'is-active' : ''}`}
                    data-lesson-item={lesson.id}
                    role="listitem"
                  >
                    <Button
                      class="lesson-row group h-auto w-full justify-start gap-3 border border-transparent px-2 py-2.5 text-left aria-current:border-accent aria-current:bg-panel2"
                      type="button"
                      data-lesson-id={lesson.id}
                      aria-expanded={expanded() ? 'true' : 'false'}
                      aria-controls={expanded() ? `steps-${lesson.id}` : undefined}
                      aria-current={active() ? 'true' : undefined}
                    >
                      <span
                        class={`w-6 flex-none text-xs tabular-nums ${active() ? 'text-accent' : 'text-muted'}`}
                        aria-hidden="true"
                      >
                        {pad2(index() + 1)}
                      </span>
                      <span class="flex min-w-0 flex-1 flex-col gap-1">
                        <span
                          class={`text-sm font-semibold ${active() ? 'text-accent' : 'text-ink'}`}
                        >
                          {lesson.title}
                        </span>
                        <span class="text-xs whitespace-nowrap text-muted">
                          {lesson.steps.length} steps
                        </span>
                      </span>
                      <Icon
                        class="ml-auto size-4 flex-none text-muted transition-transform duration-150 group-aria-expanded:rotate-180"
                        hidden
                        name="chevronDown"
                        size={13}
                      />
                    </Button>
                    <Show when={expanded()}>
                      <ol
                        class="ml-8 mb-2 flex list-none flex-col gap-1 border-l border-line py-1 pl-3"
                        id={`steps-${lesson.id}`}
                      >
                        <For each={lesson.steps}>
                          {(step, i) => (
                            <li>
                              <Show
                                when={
                                  step.section && step.section !== lesson.steps[i() - 1]?.section
                                }
                              >
                                <div class="mb-1 mt-3 text-xs font-semibold text-accent">
                                  {step.section}
                                </div>
                              </Show>
                              <Button
                                class={`step-link group relative -ml-4 flex h-auto w-[calc(100%+1rem)] items-start gap-3 border border-transparent px-2 py-2 text-left hover:bg-panel2 ${i() === props.stepIndex ? 'border-accent bg-panel2' : ''}`}
                                type="button"
                                data-step={i()}
                                data-lesson-id={lesson.id}
                                aria-current={i() === props.stepIndex ? 'step' : undefined}
                              >
                                <span
                                  class={`grid size-6 flex-none place-items-center border text-xs font-semibold tabular-nums ${i() === props.stepIndex ? 'border-accent bg-accent text-accentink' : i() < props.stepIndex ? 'border-good bg-panel text-good' : 'border-strong bg-panel text-muted'}`}
                                  aria-hidden="true"
                                >
                                  {i() + 1}
                                </span>
                                <span class="flex min-w-0 flex-col gap-0.5">
                                  <span
                                    class={`text-sm leading-5 ${i() === props.stepIndex ? 'font-semibold text-accent' : 'text-ink'}`}
                                  >
                                    {step.title}
                                  </span>
                                </span>
                              </Button>
                            </li>
                          )}
                        </For>
                      </ol>
                    </Show>
                  </article>
                );
              }}
            </For>
          </Match>
          <Match when={isDn() && (props.dnStatus === 'loading' || props.dnStatus === 'idle')}>
            <div class="px-2 py-3" aria-label="Loading DN lessons">
              <p class="text-sm font-medium text-muted">Loading DN module…</p>
              <div class="skeleton-stack" aria-hidden="true">
                <div class="skeleton-line w-11/12" />
                <div class="skeleton-line w-8/12" />
                <div class="skeleton-line w-10/12" />
                <div class="skeleton-line w-7/12" />
              </div>
            </div>
          </Match>
          <Match when={isDn()}>
            <div class="px-2 py-4">
              <p class="text-sm font-medium text-muted">DN track is waiting</p>
              <p class="mt-1.5 text-sm leading-6 text-muted">
                <Switch fallback="The module loaded but exported no lessons.">
                  <Match when={props.dnStatus === 'missing'}>
                    The lazy module <code>dn/index.js</code> was not found in this workspace.
                  </Match>
                  <Match when={props.dnStatus === 'invalid'}>
                    The module loaded, but none of its lessons matched the shared contract.
                  </Match>
                </Switch>
              </p>
            </div>
          </Match>
          <Match when={pending().length}>
            <div class="px-2 py-4">
              <p class="text-sm font-medium text-muted">AMT modules are landing</p>
              <p class="mt-1.5 text-sm leading-6 text-muted">
                Each generation arrives as its own module under <code>amt/</code>. Pending modules
                are listed below; ready lessons will appear here automatically.
              </p>
              <PendingModules statuses={props.moduleStatuses} />
            </div>
          </Match>
        </Switch>
      </div>
      <Show when={!isDn() && props.lessons.length && pending().length}>
        <div class="pending-strip flex flex-none items-center gap-2 border-t border-line px-3 py-2 text-sm text-muted">
          <strong class="whitespace-nowrap font-semibold text-warn">Pending</strong>
          <span>
            {pending()
              .map((entry) => entry.label)
              .join(' · ')}{' '}
            module
            {pending().length === 1 ? '' : 's'}
          </span>
        </div>
      </Show>
      <div class="flex flex-none items-center border-t border-line bg-panel2 px-3 py-2">
        <Button
          class="group ml-auto h-auto gap-2 px-3 py-2 text-xs aria-pressed:border-warn aria-pressed:text-warn"
          id="motion-toggle"
          type="button"
          aria-pressed="false"
          title="Toggle reduced motion (M)"
        >
          <span class="size-2 rounded-full bg-good group-aria-pressed:bg-warn" aria-hidden="true" />
          <span class="js-motion-label">MOTION ON</span>
        </Button>
      </div>
    </>
  );
}
