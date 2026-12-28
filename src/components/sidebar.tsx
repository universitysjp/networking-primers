import { Button } from '@ui-sdk/solid/button';
import { For, Show, Switch, Match } from 'solid-js';
import { icon } from '../icons';
import type { ModuleStatus, SidebarOptions } from '../ui';
import { pad2 } from '../util';

export function PendingModules(props: { statuses?: Record<string, ModuleStatus> }) {
  const pending = Object.values(props.statuses ?? {}).filter((entry) => entry.status !== 'ready');
  return (
    <Show when={pending.length}>
      <ul class="pending-list" aria-label="Pending AMT modules">
        <For each={pending}>
          {(entry) => (
            <li>
              <span class="pending-state">{entry.status}</span>
              <span>
                <strong>{entry.label}</strong> · <code>amt/{entry.file}</code>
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
  const isDn = props.track === 'dn';
  const pending = Object.values(props.moduleStatuses ?? {}).filter(
    (entry) => entry.status !== 'ready',
  );
  return (
    <>
      <div class="sidebar-head flex-none border-b border-line px-[13px]">
        <div class="sidebar-topline flex min-h-[39px] items-center justify-between gap-2">
          <h2 class="panel-heading sidebar-title">
            {isDn ? 'DISTRIBUTED NETWORKS' : 'LESSON LIBRARY'}
          </h2>
          <div class="flex items-center gap-1.5">
            <span
              class="sidebar-count inline-flex min-w-[26px] items-center justify-center rounded-[2px] border border-line bg-panel2 px-[7px] py-[3px] text-[9px] font-bold tracking-[0.04em] text-muted"
              title="Lessons in this track"
            >
              {pad2(props.lessons.length)}
            </span>
            <Button
              class="icon-btn sm sidebar-close"
              id="sidebar-close"
              type="button"
              aria-label="Close lesson library"
            >
              <span class="inline-flex" innerHTML={icon('x', 13)} />
            </Button>
          </div>
        </div>
      </div>
      <div
        class="lesson-list min-h-0 flex-1 overscroll-contain overflow-y-auto px-[9px] pt-[3px] pb-[10px]"
        id="lesson-list"
        role="list"
        aria-label={isDn ? 'Distributed Networks lessons' : 'Advanced Mobile Technologies lessons'}
      >
        <Switch
          fallback={
            <div class="px-2 py-4">
              <p class="eyebrow">No lessons available</p>
            </div>
          }
        >
          <Match when={props.lessons.length}>
            <For each={props.lessons}>
              {(lesson, index) => {
                const active = lesson.id === props.activeLessonId;
                const expanded = active && !props.collapsed;
                return (
                  <article
                    class={`lesson-item ${active ? 'is-active' : ''}`}
                    data-lesson-item={lesson.id}
                    role="listitem"
                  >
                    <Button
                      class="lesson-row"
                      type="button"
                      data-lesson-id={lesson.id}
                      aria-expanded={expanded ? 'true' : 'false'}
                      aria-controls={expanded ? `steps-${lesson.id}` : undefined}
                      aria-current={active ? 'true' : undefined}
                    >
                      <span class="lesson-index" aria-hidden="true">
                        {pad2(index() + 1)}
                      </span>
                      <span class="lesson-main">
                        <span class="lesson-title">{lesson.title}</span>
                        <span class="lesson-count">{lesson.steps.length} steps</span>
                      </span>
                      <span
                        class="lesson-chev"
                        aria-hidden="true"
                        innerHTML={icon('chevronDown', 13)}
                      />
                    </Button>
                    <Show when={expanded}>
                      <ol class="step-list" id={`steps-${lesson.id}`}>
                        <For each={lesson.steps}>
                          {(step, i) => (
                            <li>
                              <Show
                                when={
                                  step.section && step.section !== lesson.steps[i() - 1]?.section
                                }
                              >
                                <div class="step-section">{step.section}</div>
                              </Show>
                              <Button
                                class={`step-link ${i() === props.stepIndex ? 'is-current' : i() < props.stepIndex ? 'is-past' : ''}`}
                                type="button"
                                data-step={i()}
                                data-lesson-id={lesson.id}
                                aria-current={i() === props.stepIndex ? 'step' : undefined}
                              >
                                <span class="step-num" aria-hidden="true">
                                  {i() + 1}
                                </span>
                                <span class="step-text">
                                  <span class="step-name">{step.title}</span>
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
          <Match when={isDn && (props.dnStatus === 'loading' || props.dnStatus === 'idle')}>
            <div class="px-2 py-3" aria-label="Loading DN lessons">
              <p class="eyebrow">Loading DN module…</p>
              <div class="skeleton-stack" aria-hidden="true">
                <div class="skeleton-line w-11/12" />
                <div class="skeleton-line w-8/12" />
                <div class="skeleton-line w-10/12" />
                <div class="skeleton-line w-7/12" />
              </div>
            </div>
          </Match>
          <Match when={isDn}>
            <div class="px-2 py-4">
              <p class="eyebrow">DN track is waiting</p>
              <p class="mt-1.5 text-[9.5px] leading-relaxed text-muted">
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
          <Match when={pending.length}>
            <div class="px-2 py-4">
              <p class="eyebrow">AMT modules are landing</p>
              <p class="mt-1.5 text-[9.5px] leading-relaxed text-muted">
                Each generation arrives as its own module under <code>amt/</code>. Pending modules
                are listed below; ready lessons will appear here automatically.
              </p>
              <PendingModules statuses={props.moduleStatuses} />
            </div>
          </Match>
        </Switch>
      </div>
      <Show when={!isDn && props.lessons.length && pending.length}>
        <div class="pending-strip">
          <strong>Pending</strong>
          <span>
            {pending.map((entry) => entry.label).join(' · ')} module
            {pending.length === 1 ? '' : 's'}
          </span>
        </div>
      </Show>
      <div class="sidebar-foot">
        <Button
          class="motion-toggle"
          id="motion-toggle"
          type="button"
          aria-pressed="false"
          title="Toggle reduced motion (M)"
        >
          <span class="motion-dot" aria-hidden="true" />
          <span class="js-motion-label">MOTION ON</span>
        </Button>
      </div>
    </>
  );
}
