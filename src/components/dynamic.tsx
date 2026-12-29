import { Button } from '@ui-sdk/solid/button';
import { For, Show } from 'solid-js';
import { Icon } from './icon';
import type { SearchResult } from '@/components/types';
import type { Lesson } from '@/types';
import {
  computeStepDuration,
  DEFAULT_BASE_DURATION,
  formatSeconds,
  formatStepLabel,
  pad2,
} from '@/util';

export function TimelineRows(props: { lesson: Lesson | null; stepIndex: number; speed: number }) {
  return (
    <Show
      when={props.lesson}
      fallback={
        <tr>
          <td class="timeline-empty p-6 text-center text-sm text-muted" colspan="5">
            No steps to show
          </td>
        </tr>
      }
    >
      {(lesson) => (
        <For each={lesson().steps}>
          {(step, index) => {
            const ref = () => step.ref ?? (lesson().sources.length ? 'See brief sources' : '—');
            const state = () =>
              index() === props.stepIndex
                ? 'is-current'
                : index() < props.stepIndex
                  ? 'is-past'
                  : '';
            const duration = () =>
              formatSeconds(
                computeStepDuration(
                  step.baseDuration ?? lesson().baseDuration ?? DEFAULT_BASE_DURATION,
                  props.speed,
                ),
              );
            return (
              <tr
                class={`timeline-row ${state()} cursor-pointer border-b border-line hover:bg-panel2 ${index() === props.stepIndex ? 'bg-panel2' : ''}`}
                data-step={index()}
              >
                <td class="col-num w-12 overflow-hidden px-3 py-2 align-middle whitespace-nowrap max-[639px]:w-9 max-[639px]:pl-2">
                  <Button
                    class={`row-jump grid size-7 place-items-center border border-strong bg-panel text-xs font-medium tabular-nums text-muted hover:border-accent hover:text-accent aria-current:border-accent aria-current:bg-accent aria-current:text-accentink ${index() < props.stepIndex ? 'border-good text-good' : ''}`}
                    type="button"
                    data-step={index()}
                    aria-current={index() === props.stepIndex ? 'step' : undefined}
                    aria-label={`Go to step ${index() + 1}: ${step.title}`}
                  >
                    {index() + 1}
                  </Button>
                </td>
                <td class="col-stage w-48 overflow-hidden px-3 py-2 align-middle whitespace-nowrap max-[639px]:w-[132px] max-[639px]:px-2">
                  <div
                    class={`row-title truncate text-sm font-medium ${index() < props.stepIndex ? 'text-muted' : 'text-ink'}`}
                    title={step.title}
                  >
                    {step.title}
                  </div>
                </td>
                <td class="overflow-hidden px-3 py-2 align-middle whitespace-nowrap">
                  <div class="row-desc truncate text-sm text-muted" title={step.description}>
                    {step.description}
                  </div>
                </td>
                <td class="col-ref w-40 overflow-hidden px-3 py-2 align-middle whitespace-nowrap max-[639px]:hidden">
                  <div class="row-ref truncate text-xs text-muted" title={ref()}>
                    {ref()}
                  </div>
                </td>
                <td class="col-time w-20 overflow-hidden px-3 py-2 text-right align-middle whitespace-nowrap max-[639px]:hidden">
                  <span class="row-time text-xs tabular-nums text-muted">{duration()}</span>
                </td>
              </tr>
            );
          }}
        </For>
      )}
    </Show>
  );
}

export function Sequence(props: {
  lesson: Lesson;
  stepIndex: number;
  category: string;
  durationMs: number;
}) {
  const step = () => props.lesson.steps[props.stepIndex] ?? props.lesson.steps[0];
  if (!step()) return null;
  const duration = () => Math.max(1.2, props.durationMs / 1000).toFixed(2);
  return (
    <div class="seq-wrap mx-auto flex min-h-full w-full max-w-4xl flex-col gap-6 px-4 py-6">
      <div
        class="seq-rail flex w-full items-center overflow-x-auto pb-2 [scrollbar-width:none]"
        role="list"
        aria-label="Step sequence"
      >
        <For each={props.lesson.steps}>
          {(item, i) => (
            <>
              <Show when={i() > 0}>
                <span
                  class={`h-px min-w-6 flex-1 ${i() <= props.stepIndex ? 'bg-good' : 'bg-line'}`}
                  aria-hidden="true"
                />
              </Show>
              <Button
                class={`seq-node flex h-auto w-28 flex-none flex-col items-center gap-2 border-0 bg-transparent p-2 text-center text-sm hover:bg-panel2 ${i() === props.stepIndex ? 'is-current text-accent' : i() < props.stepIndex ? 'is-past text-good' : 'text-muted'}`}
                type="button"
                data-step={i()}
                title={item.title}
                aria-current={i() === props.stepIndex ? 'step' : undefined}
              >
                <span
                  class={`seq-node-dot grid size-8 place-items-center border text-sm font-medium ${i() === props.stepIndex ? 'border-accent bg-accent text-accentink' : i() < props.stepIndex ? 'border-good bg-panel text-good' : 'border-strong bg-panel text-muted'}`}
                  aria-hidden="true"
                >
                  <Show when={i() < props.stepIndex} fallback={pad2(i() + 1)}>
                    <Icon name="check" size={14} />
                  </Show>
                </span>
                <span class="seq-node-name line-clamp-2 max-w-28 leading-5">{item.title}</span>
              </Button>
            </>
          )}
        </For>
      </div>
      <div
        class="seq-wire relative mx-2 -mt-3 -mb-3 h-6 flex-none overflow-hidden border-t border-dashed border-accent/50"
        style={{ '--seq-dur': `${duration()}s` }}
        aria-hidden="true"
      >
        <For each={[0, 1, 2]}>
          {(i) => (
            <span
              class="seq-packet absolute top-0 left-0 size-2 -translate-y-1/2 rounded-full bg-accent opacity-0"
              style={{ 'animation-delay': `-${((i * Number(duration())) / 3).toFixed(2)}s` }}
            />
          )}
        </For>
      </div>
      <article
        class="seq-card border border-line bg-panel p-4 sm:p-6"
        aria-label="Active step detail"
      >
        <div class="seq-kicker flex flex-wrap items-center gap-2 text-xs font-semibold text-accent uppercase">
          <span>SEQUENCE TRACE</span>
          <span aria-hidden="true">·</span>
          <span>{props.category}</span>
          <span aria-hidden="true">·</span>
          <span>{formatStepLabel(props.stepIndex, props.lesson.steps.length)}</span>
          <Show when={step()?.ref}>
            <span class="border border-line bg-panel2 px-2 py-1 text-xs font-normal text-muted normal-case">
              {step()?.ref}
            </span>
          </Show>
        </div>
        <h3 class="seq-title mt-3 text-xl leading-7 font-semibold text-ink">{step()?.title}</h3>
        <p class="seq-desc mt-3 max-w-3xl text-base leading-7 text-ink">{step()?.description}</p>
        <div class="seq-foot mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-sm text-muted">
          <span>
            <strong class="font-semibold text-ink">{props.lesson.sources.length}</strong> source
            citation{props.lesson.sources.length === 1 ? '' : 's'} ·{' '}
            <strong class="font-semibold text-ink">{props.lesson.title}</strong>
          </span>
          <span class="seq-hint inline-flex items-center gap-2 whitespace-nowrap">
            <Icon name="play" size={14} /> {pad2(props.stepIndex + 1)} /{' '}
            {pad2(props.lesson.steps.length)} · {formatSeconds(props.durationMs)}
          </span>
        </div>
      </article>
    </div>
  );
}

export function SearchResults(props: {
  results: SearchResult[];
  activeIndex: number;
  query: string;
  loadingDn: boolean;
  counts: { amt: number; dn: number };
}) {
  return (
    <Show
      when={props.results.length}
      fallback={
        <div class="search-empty px-4 py-8 text-center text-sm leading-6 text-muted">
          {props.query
            ? `No lessons or steps match “${props.query}”.`
            : 'Start typing to search every loaded lesson and step.'}
          <Show when={props.loadingDn}>
            <br />
            DN is still loading and will join the index when ready.
          </Show>
        </div>
      }
    >
      <For each={props.results}>
        {(result, i) => (
          <>
            <Show when={i() === 0 || props.results[i() - 1]?.track !== result.track}>
              <div class="search-group-label flex items-center justify-between gap-3 px-2 py-2 text-xs font-semibold text-muted uppercase">
                <span>
                  {result.track === 'amt'
                    ? 'AMT · ADVANCED MOBILE TECHNOLOGIES'
                    : 'DN · DISTRIBUTED NETWORKS'}
                </span>
                <span>{props.counts[result.track]} lessons</span>
              </div>
            </Show>
            <Button
              class={`search-item group flex h-auto w-full items-start gap-3 border border-transparent p-3 text-left hover:bg-panel2 aria-selected:border-accent aria-selected:bg-panel2 ${i() === props.activeIndex ? 'is-active' : ''}`}
              type="button"
              role="option"
              aria-selected={i() === props.activeIndex ? 'true' : 'false'}
              id={`search-result-${i()}`}
              data-result-index={i()}
            >
              <span class="search-item-index grid size-8 flex-none place-items-center border border-line bg-panel2 text-sm font-medium text-muted group-aria-selected:border-accent group-aria-selected:text-accent">
                <Show when={result.kind === 'step'} fallback={<Icon name="layers" size={12} />}>
                  {pad2((result.stepIndex ?? 0) + 1)}
                </Show>
              </span>
              <span class="search-item-body flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="search-item-top flex flex-wrap items-center gap-2">
                  <span
                    class="cat-badge inline-flex min-w-8 items-center justify-center border border-line bg-panel2 px-2 py-1 text-xs font-medium tracking-wide whitespace-nowrap text-[var(--cat)] uppercase"
                    data-cat={result.category}
                  >
                    {result.category}
                  </span>
                  <span class="search-item-kind text-xs whitespace-nowrap text-muted">
                    {result.kind === 'step'
                      ? `Step ${(result.stepIndex ?? 0) + 1} · ${result.lessonTitle}`
                      : 'Lesson'}
                  </span>
                </span>
                <span class="search-item-title text-base leading-6 font-semibold text-ink">
                  {result.title}
                </span>
                <span class="search-item-sub line-clamp-2 text-sm leading-5 text-muted">
                  {result.subtitle}
                </span>
              </span>
              <Icon
                class="mt-1 size-4 flex-none text-muted group-aria-selected:text-accent"
                name="arrowRight"
                size={16}
              />
            </Button>
          </>
        )}
      </For>
      <Show when={props.loadingDn}>
        <div class="search-group-label flex items-center justify-between gap-3 px-2 py-2 text-xs font-semibold text-muted uppercase">
          <span>DN · DISTRIBUTED NETWORKS</span>
          <span>loading…</span>
        </div>
      </Show>
    </Show>
  );
}
