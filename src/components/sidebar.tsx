import { Button } from '@ui-sdk/solid/button';
import { For, Show, Switch, Match } from 'solid-js';
import { Icon } from './icon';
import type { ModuleStatus, SidebarOptions } from '../ui';
import { pad2 } from '../util';

export function PendingModules(props: { statuses?: Record<string, ModuleStatus> }) {
  const pending = Object.values(props.statuses ?? {}).filter((entry) => entry.status !== 'ready');
  return (
    <Show when={pending.length}>
      <ul
        class="pending-list mt-[10px] flex list-none flex-col gap-[5px] p-0"
        aria-label="Pending AMT modules"
      >
        <For each={pending}>
          {(entry) => (
            <li class="flex items-start gap-[7px] rounded-[2px] border border-[color-mix(in_srgb,var(--border)_80%,transparent)] bg-[color-mix(in_srgb,var(--panel-2)_78%,transparent)] px-2 py-1.5 text-[8.5px] leading-[1.5] text-muted">
              <span class="pending-state min-w-12 flex-none text-[7.5px] font-bold tracking-[0.07em] text-warn uppercase">
                {entry.status}
              </span>
              <span>
                <strong>{entry.label}</strong> ·{' '}
                <code class="text-[8.5px] text-ink">amt/{entry.file}</code>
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
              <Icon name="x" size={13} />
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
                    class={`lesson-item mt-1 rounded-[2px] border border-transparent border-b-[color-mix(in_srgb,var(--border)_58%,transparent)] transition-colors duration-[160ms] ${active ? 'is-active' : ''}`}
                    data-lesson-item={lesson.id}
                    role="listitem"
                  >
                    <Button
                      class="lesson-row flex w-full items-center gap-[9px] rounded-[2px] px-2 py-[9px] text-left"
                      type="button"
                      data-lesson-id={lesson.id}
                      aria-expanded={expanded ? 'true' : 'false'}
                      aria-controls={expanded ? `steps-${lesson.id}` : undefined}
                      aria-current={active ? 'true' : undefined}
                    >
                      <span
                        class="lesson-index w-[17px] flex-none pt-0.5 text-[9px] leading-[1.3] font-semibold tracking-[0.03em] text-faint"
                        aria-hidden="true"
                      >
                        {pad2(index() + 1)}
                      </span>
                      <span class="lesson-main flex min-w-0 flex-1 flex-col gap-[3px]">
                        <span class="lesson-title text-[12px] leading-[1.35] font-bold tracking-[0.055em] text-ink uppercase transition-colors">
                          {lesson.title}
                        </span>
                        <span class="lesson-count text-[9px] leading-[1.2] font-semibold tracking-[0.08em] whitespace-nowrap text-muted uppercase">
                          {lesson.steps.length} steps
                        </span>
                      </span>
                      <Icon
                        class="lesson-chev flex-none text-muted transition-[transform,color] duration-[180ms]"
                        hidden
                        name="chevronDown"
                        size={13}
                      />
                    </Button>
                    <Show when={expanded}>
                      <ol
                        class="step-list mt-0 mr-2 mb-2 ml-[33px] flex list-none flex-col gap-px border-l border-l-[color-mix(in_srgb,var(--accent)_30%,var(--border))] py-0.5"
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
                                <div class="step-section mt-[9px] mb-1 ml-[17px] text-[10px] font-bold tracking-[0.09em] text-accent uppercase">
                                  {step.section}
                                </div>
                              </Show>
                              <Button
                                class={`step-link relative -ml-px flex w-[calc(100%+1px)] items-start gap-2 rounded-[2px] pt-[5px] pr-[5px] pb-[6px] text-left ${i() === props.stepIndex ? 'is-current' : i() < props.stepIndex ? 'is-past' : ''}`}
                                type="button"
                                data-step={i()}
                                data-lesson-id={lesson.id}
                                aria-current={i() === props.stepIndex ? 'step' : undefined}
                              >
                                <span
                                  class="step-num -ml-[9px] grid size-[17px] flex-none place-items-center rounded-full border border-strong bg-panel text-[8px] leading-none font-bold text-muted"
                                  aria-hidden="true"
                                >
                                  {i() + 1}
                                </span>
                                <span class="step-text flex min-w-0 flex-col gap-0.5 pl-px">
                                  <span class="step-name font-[system-ui,sans-serif] text-[13px] leading-[1.35] font-medium text-muted">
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
        <div class="pending-strip flex flex-none items-center gap-[7px] border-t border-dashed border-t-[color-mix(in_srgb,var(--warn)_40%,var(--border))] bg-[color-mix(in_srgb,var(--warn)_5%,transparent)] px-3 py-[7px] text-[8px] leading-[1.45] tracking-[0.03em] text-muted">
          <strong class="font-bold tracking-[0.07em] whitespace-nowrap text-warn uppercase">
            Pending
          </strong>
          <span>
            {pending.map((entry) => entry.label).join(' · ')} module
            {pending.length === 1 ? '' : 's'}
          </span>
        </div>
      </Show>
      <div class="sidebar-foot flex flex-none items-center border-t border-line bg-[color-mix(in_srgb,var(--panel-2)_75%,transparent)] px-[10px] py-[7px]">
        <Button
          class="motion-toggle ml-auto inline-flex items-center gap-1 rounded-[2px] border border-line bg-panel px-[5px] py-[3px] text-[9px] leading-[1.2] font-semibold tracking-[0.05em] whitespace-nowrap text-muted uppercase"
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
