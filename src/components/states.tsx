import { Button } from '@ui-sdk/solid/button';
import { For, Show } from 'solid-js';
import { Icon } from './icon';
import type { SidebarOptions } from '@/components/types';
import { computeStepDuration, formatSpeed, SPEED_OPTIONS } from '@/util';
import { PendingModules } from './sidebar';

export function SpeedMenu(props: { currentSpeed: number; baseMs: number }) {
  return (
    <For each={SPEED_OPTIONS}>
      {(speed) => (
        <Button
          class="speed-option flex h-auto w-full items-center justify-between gap-4 px-3 py-2 text-left text-sm font-medium aria-checked:border-accent aria-checked:bg-panel2"
          type="button"
          role="menuitemradio"
          aria-checked={speed === props.currentSpeed ? 'true' : 'false'}
          data-speed={speed}
        >
          <span>{formatSpeed(speed)}</span>
          <small class="text-xs text-muted">
            {(computeStepDuration(props.baseMs, speed) / 1000).toFixed(1)}s this step
          </small>
        </Button>
      )}
    </For>
  );
}

export function MapUnavailable(props: { lessonTitle: string }) {
  return (
    <div class="empty-card mx-auto mt-12 max-w-lg border border-line bg-panel p-6 text-center">
      <div class="grid size-10 place-items-center border border-line bg-panel2 text-accent">
        <Icon name="info" size={20} />
      </div>
      <p class="mt-4 text-xs font-semibold text-muted uppercase">MAP VIEW</p>
      <h3 class="mt-2 text-xl font-semibold text-ink">No map for this lesson</h3>
      <p class="mt-2 text-sm leading-6 text-muted">
        “{props.lessonTitle}” has no map scenes. Choose Diagram or Sequence to view its steps.
      </p>
    </div>
  );
}

export function StageEmpty(
  props: Pick<SidebarOptions, 'track' | 'dnStatus' | 'dnSkipped' | 'moduleStatuses'>,
) {
  return (
    <Show when={props.track === 'amt'} fallback={<DnStageEmpty props={props} />}>
      <AmtStageEmpty props={props} />
    </Show>
  );
}

type StageEmptyProps = Pick<SidebarOptions, 'track' | 'dnStatus' | 'dnSkipped' | 'moduleStatuses'>;

function AmtStageEmpty(props: { props: StageEmptyProps }) {
  const pending = () =>
    Object.values(props.props.moduleStatuses ?? {}).some((entry) => entry.status !== 'ready');
  return (
    <Show
      when={pending()}
      fallback={
        <div class="empty-card w-full max-w-lg border border-line bg-panel p-6 sm:p-8">
          <div class="grid size-10 place-items-center border border-line bg-panel2 text-accent">
            <Icon name="info" size={20} />
          </div>
          <p class="mt-4 text-xs font-semibold text-muted uppercase">AMT TRACK</p>
          <h3 class="mt-2 text-xl font-semibold text-ink">No lesson selected</h3>
          <p class="mt-2 text-base leading-7 text-muted">
            Pick a lesson from the library to begin.
          </p>
        </div>
      }
    >
      <div class="empty-card w-full max-w-lg border border-line bg-panel p-6 sm:p-8" role="status">
        <div class="grid size-10 place-items-center border border-line bg-panel2 text-accent">
          <Icon name="layers" size={20} />
        </div>
        <p class="mt-4 text-xs font-semibold text-muted uppercase">ADVANCED MOBILE TECHNOLOGIES</p>
        <h3 class="mt-2 text-xl font-semibold text-ink">AMT modules are landing</h3>
        <p class="mt-2 text-base leading-7 text-muted">
          The aggregator <code>amt/index.js</code> is ready. Modules that have not landed yet are
          listed below; nothing is fabricated in their place.
        </p>
        <PendingModules statuses={props.props.moduleStatuses} />
        <div class="mt-4 flex flex-wrap gap-3">
          <Button
            class="action-btn h-auto gap-2 px-3 py-2"
            type="button"
            data-empty-action="retry-amt"
          >
            <Icon name="reset" size={12} /> Reload modules
          </Button>
          <Button class="action-btn h-auto gap-2 px-3 py-2" type="button" data-empty-action="go-dn">
            <Icon name="arrowRight" size={13} /> Check DN track
          </Button>
        </div>
      </div>
    </Show>
  );
}

function DnStageEmpty(props: { props: StageEmptyProps }) {
  const loading = () => props.props.dnStatus === 'loading' || props.props.dnStatus === 'idle';
  const detail = () =>
    props.props.dnStatus === 'invalid'
      ? `${props.props.dnSkipped || 'The'} module ${props.props.dnSkipped === 1 ? 'entry was' : 'entries were'} skipped because the shared lesson contract was not met.`
      : props.props.dnStatus === 'empty'
        ? 'The module resolved, but its lessons array is empty.'
        : 'The shell looked for dn/index.js and could not load it. AMT is unaffected, and no DN content has been invented in its place.';
  return (
    <Show
      when={loading()}
      fallback={
        <div
          class="empty-card w-full max-w-lg border border-line bg-panel p-6 sm:p-8"
          role="status"
        >
          <div class="grid size-10 place-items-center border border-line bg-panel2 text-accent">
            <Icon name="layers" size={20} />
          </div>
          <p class="mt-4 text-xs font-semibold text-muted uppercase">DISTRIBUTED NETWORKS</p>
          <h3 class="mt-2 text-xl font-semibold text-ink">DN module not integrated yet</h3>
          <p class="mt-2 text-base leading-7 text-muted">{detail()}</p>
          <div class="empty-code mt-4 overflow-x-auto border border-line bg-panel2 p-3 font-mono text-sm text-ink whitespace-nowrap">
            {
              'dn/index.js → export const lessons = [ { id, title, subtitle, sources, steps, render } ]'
            }
          </div>
          <div class="mt-4 flex flex-wrap gap-3">
            <Button
              class="action-btn h-auto gap-2 border-accent bg-accent px-3 py-2 text-accentink"
              type="button"
              data-empty-action="go-amt"
            >
              <Icon name="arrowRight" size={13} /> Explore AMT
            </Button>
            <Button
              class="action-btn h-auto gap-2 px-3 py-2"
              type="button"
              data-empty-action="retry-dn"
            >
              <Icon name="reset" size={12} /> Retry DN load
            </Button>
          </div>
        </div>
      }
    >
      <div class="empty-card w-full max-w-lg border border-line bg-panel p-6 sm:p-8" role="status">
        <div class="grid size-10 place-items-center border border-line bg-panel2 text-accent">
          <Icon name="layers" size={20} />
        </div>
        <p class="mt-4 text-xs font-semibold text-muted uppercase">DISTRIBUTED NETWORKS</p>
        <h3 class="mt-2 text-xl font-semibold text-ink">Loading DN module…</h3>
        <p class="mt-2 text-base leading-7 text-muted">
          The shell is importing <code>dn/index.js</code> on demand. AMT content stays available
          while this resolves.
        </p>
        <div class="skeleton-stack" aria-hidden="true">
          <div class="skeleton-line w-11/12" />
          <div class="skeleton-line w-8/12" />
          <div class="skeleton-line w-10/12" />
        </div>
      </div>
    </Show>
  );
}
