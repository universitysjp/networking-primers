import { Button } from '@ui-sdk/solid/button';
import { For, Show } from 'solid-js';
import { icon } from '../icons';
import type { SidebarOptions } from '../ui';
import { computeStepDuration, formatSpeed, SPEED_OPTIONS } from '../util';
import { PendingModules } from './sidebar';

function Icon(props: { name: string; size: number }) {
  return <span class="inline-flex shrink-0" innerHTML={icon(props.name, props.size)} />;
}
export function SpeedMenu(props: { currentSpeed: number; baseMs: number }) {
  return (
    <For each={SPEED_OPTIONS}>
      {(speed) => (
        <Button
          class="speed-option flex w-full items-center justify-between gap-3 rounded-[2px] px-[7px] py-[6px] text-left text-[9px] leading-[1.2] font-semibold text-ink hover:bg-panel2 aria-checked:bg-accent aria-checked:text-accentink"
          type="button"
          role="menuitemradio"
          aria-checked={speed === props.currentSpeed ? 'true' : 'false'}
          data-speed={speed}
        >
          <span>{formatSpeed(speed)}</span>
          <small class="text-[7.5px] opacity-[0.72]">
            {(computeStepDuration(props.baseMs, speed) / 1000).toFixed(1)}s this step
          </small>
        </Button>
      )}
    </For>
  );
}
export function StageEmpty(
  props: Pick<SidebarOptions, 'track' | 'dnStatus' | 'dnSkipped' | 'moduleStatuses'>,
) {
  const pending = Object.values(props.moduleStatuses ?? {}).some(
    (entry) => entry.status !== 'ready',
  );
  if (props.track === 'amt')
    return (
      <Show
        when={pending}
        fallback={
          <div class="empty-card">
            <div class="empty-mark">
              <Icon name="info" size={18} />
            </div>
            <p class="empty-kicker">AMT TRACK</p>
            <h3 class="empty-title">No lesson selected</h3>
            <p class="empty-text">Pick a lesson from the library to begin.</p>
          </div>
        }
      >
        <div class="empty-card" role="status">
          <div class="empty-mark">
            <Icon name="layers" size={18} />
          </div>
          <p class="empty-kicker">ADVANCED MOBILE TECHNOLOGIES</p>
          <h3 class="empty-title">AMT modules are landing</h3>
          <p class="empty-text">
            The aggregator <code>amt/index.js</code> is ready. Modules that have not landed yet are
            listed below; nothing is fabricated in their place.
          </p>
          <PendingModules statuses={props.moduleStatuses} />
          <div class="empty-actions">
            <Button class="action-btn" type="button" data-empty-action="retry-amt">
              <Icon name="reset" size={12} /> Reload modules
            </Button>
            <Button class="action-btn" type="button" data-empty-action="go-dn">
              <Icon name="arrowRight" size={13} /> Check DN track
            </Button>
          </div>
        </div>
      </Show>
    );
  if (props.dnStatus === 'loading' || props.dnStatus === 'idle')
    return (
      <div class="empty-card" role="status">
        <div class="empty-mark">
          <Icon name="layers" size={18} />
        </div>
        <p class="empty-kicker">DISTRIBUTED NETWORKS</p>
        <h3 class="empty-title">Loading DN module…</h3>
        <p class="empty-text">
          The shell is importing <code>dn/index.js</code> on demand. AMT content stays available
          while this resolves.
        </p>
        <div class="skeleton-stack" aria-hidden="true">
          <div class="skeleton-line w-11/12" />
          <div class="skeleton-line w-8/12" />
          <div class="skeleton-line w-10/12" />
        </div>
      </div>
    );
  const detail =
    props.dnStatus === 'invalid'
      ? `${props.dnSkipped || 'The'} module ${props.dnSkipped === 1 ? 'entry was' : 'entries were'} skipped because the shared lesson contract was not met.`
      : props.dnStatus === 'empty'
        ? 'The module resolved, but its lessons array is empty.'
        : 'The shell looked for dn/index.js and could not load it. AMT is unaffected, and no DN content has been invented in its place.';
  return (
    <div class="empty-card" role="status">
      <div class="empty-mark">
        <Icon name="layers" size={18} />
      </div>
      <p class="empty-kicker">DISTRIBUTED NETWORKS</p>
      <h3 class="empty-title">DN module not integrated yet</h3>
      <p class="empty-text">{detail}</p>
      <div class="empty-code">
        {'dn/index.js → export const lessons = [ { id, title, subtitle, sources, steps, render } ]'}
      </div>
      <div class="empty-actions">
        <Button class="action-btn primary" type="button" data-empty-action="go-amt">
          <Icon name="arrowRight" size={13} /> Explore AMT
        </Button>
        <Button class="action-btn" type="button" data-empty-action="retry-dn">
          <Icon name="reset" size={12} /> Retry DN load
        </Button>
      </div>
    </div>
  );
}
