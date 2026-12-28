import { Button } from '@ui-sdk/solid/button';
import { For, Match, Show, Switch } from 'solid-js';
import { icon } from '../icons';
import type { OverviewOptions } from '../ui';
import { factsFor, formatStepLabel } from '../util';
import { PendingModules } from './sidebar';

function Icon(props: { name: string; size: number }) {
  return <span class="inline-flex shrink-0" innerHTML={icon(props.name, props.size)} />;
}

export function Overview(props: OverviewOptions) {
  const pending = Object.values(props.moduleStatuses ?? {}).some(
    (entry) => entry.status !== 'ready',
  );
  const lesson = props.lesson;
  if (!lesson)
    return (
      <Switch
        fallback={
          <>
            <h3 class="ov-title">NO LESSON LOADED</h3>
            <p class="ov-summary">
              Choose a lesson from the library to see its brief, sources and step notes.
            </p>
          </>
        }
      >
        <Match
          when={props.track === 'dn' && (props.dnStatus === 'loading' || props.dnStatus === 'idle')}
        >
          <h3 class="ov-title">PREPARING DISTRIBUTED NETWORKS</h3>
          <div class="skeleton-stack" aria-hidden="true">
            <div class="skeleton-line w-10/12" />
            <div class="skeleton-line w-7/12" />
            <div class="skeleton-line w-11/12" />
            <div class="skeleton-line w-8/12" />
          </div>
        </Match>
        <Match when={props.track === 'dn'}>
          <h3 class="ov-title">DN MODULE NOT AVAILABLE YET</h3>
          <p class="ov-summary">
            The shared shell is ready for the Distributed Networks lessons. It expects{' '}
            <code>dn/index.js</code> to export a named <code>lessons</code> array that follows the
            same contract as AMT: id, title, subtitle, sources, steps and a render function.
          </p>
          <div class="gap-note">
            <div class="gap-title">
              <Icon name="info" size={11} /> INTEGRATION STATUS
            </div>
            <p>
              {props.dnStatus === 'invalid' && (props.dnSkipped ?? 0) > 0
                ? `${props.dnSkipped} DN module ${props.dnSkipped === 1 ? 'entry was' : 'entries were'} skipped because they did not match the shared lesson contract.`
                : props.dnStatus === 'empty'
                  ? 'dn/index.js resolved but exported an empty lessons array.'
                  : props.dnStatus === 'missing'
                    ? 'dn/index.js could not be loaded from this workspace. No DN content has been fabricated in its place.'
                    : 'The DN track has not been requested yet.'}
            </p>
          </div>
          <p class="side-label">SHARED CONTRACT</p>
          <ul class="source-list">
            <li>
              <Icon name="file" size={12} />
              <span>
                <strong>dn/index.js</strong> exports <code>lessons</code> as an array.
              </span>
            </li>
            <li>
              <Icon name="file" size={12} />
              <span>
                Each lesson provides id, title, subtitle, sources, steps and render(container,
                stepIndex, options).
              </span>
            </li>
            <li>
              <Icon name="file" size={12} />
              <span>
                Diagram containers receive the shared CSS variables --bg, --panel, --text, --muted,
                --border and --accent.
              </span>
            </li>
          </ul>
        </Match>
        <Match when={props.track === 'amt' && pending}>
          <h3 class="ov-title">AMT LESSONS ARE LANDING</h3>
          <p class="ov-summary">
            Generation modules are authored independently under <code>amt/</code> and aggregated by{' '}
            <code>amt/index.js</code>. Missing, pending or invalid modules are skipped gracefully —
            ready lessons appear in the library as soon as they resolve.
          </p>
          <PendingModules statuses={props.moduleStatuses} />
          <div class="gap-note">
            <div class="gap-title">
              <Icon name="info" size={11} /> SHARED CONTRACT
            </div>
            <p>
              Each module exports <code>lesson</code> (or <code>null</code>) with id, title,
              subtitle, sources, steps and render(container, stepIndex, options). Diagram containers
              receive the shared <code>--bg</code>, <code>--panel</code>, <code>--text</code>,{' '}
              <code>--muted</code>, <code>--border</code> and <code>--accent</code> variables.
            </p>
          </div>
        </Match>
      </Switch>
    );
  const step = lesson.steps[props.stepIndex] ?? lesson.steps[0];
  return (
    <>
      <section
        class="step-card rounded-[2px] border border-[color-mix(in_srgb,var(--accent)_36%,var(--border))] border-l-[3px] border-l-accent bg-[color-mix(in_srgb,var(--accent)_6%,var(--panel))] px-[13px] pt-3 pb-[14px]"
        aria-label="Active step"
      >
        <div class="step-card-meta text-[10px] leading-[1.3] font-bold tracking-[0.085em] text-accent uppercase">
          {step?.section ? `${step.section} · ` : ''}
          {formatStepLabel(props.stepIndex, lesson.steps.length)}
        </div>
        <h3 class="step-card-title mt-2 text-[17px] leading-[1.3] font-bold text-pretty text-ink">
          {step?.title ?? ''}
        </h3>
        <p class="step-card-text mt-[9px] [overflow-wrap:anywhere] font-[system-ui,sans-serif] text-[16px] leading-[1.6] font-normal text-ink">
          {step?.description ?? ''}
        </p>
        <Show when={step?.ref}>
          <span class="ref-chip">{step?.ref}</span>
        </Show>
      </section>
      <Show when={lesson.steps[props.stepIndex + 1]}>
        {(next) => (
          <Button type="button" class="next-topic" data-player-action="next">
            <span>
              Next <Icon name="next" size={11} />
            </span>
            {next().title}
          </Button>
        )}
      </Show>
      <details class="lesson-notes">
        <summary>Lesson notes</summary>
        <h3 class="ov-title">{lesson.title}</h3>
        <Show when={lesson.subtitle}>
          <p class="ov-sub">{lesson.subtitle}</p>
        </Show>
        <Show when={lesson.summary}>
          <p class="ov-summary">{lesson.summary}</p>
        </Show>
        <dl class="facts">
          <For each={factsFor(lesson, props.track)}>
            {(fact) => (
              <div class="fact-row">
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            )}
          </For>
        </dl>
      </details>
      <details class="lesson-notes">
        <summary>SOURCES · {lesson.sources.length}</summary>
        <Show
          when={lesson.sources.length}
          fallback={<p class="source-empty">No citation strings were supplied with this module.</p>}
        >
          <ul class="source-list">
            <For each={lesson.sources}>
              {(source) => (
                <li>
                  <Icon name="file" size={12} />
                  <span>{source}</span>
                </li>
              )}
            </For>
          </ul>
        </Show>
        <Show when={lesson.gaps?.length}>
          <section class="gap-note" aria-label="Evidence boundary">
            <div class="gap-title">
              <Icon name="info" size={11} /> EVIDENCE BOUNDARY
            </div>
            <For each={lesson.gaps}>{(gap) => <p>{gap}</p>}</For>
          </section>
        </Show>
      </details>
    </>
  );
}
