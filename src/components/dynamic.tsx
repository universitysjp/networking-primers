import { Button } from '@ui-sdk/solid/button';
import { For, Show } from 'solid-js';
import { Icon } from './icon';
import type { Lesson } from '../types';
import type { SearchResult } from '../ui';
import {
  computeStepDuration,
  DEFAULT_BASE_DURATION,
  formatSeconds,
  formatStepLabel,
  pad2,
} from '../util';

export function TimelineRows(props: { lesson: Lesson | null; stepIndex: number; speed: number }) {
  const lesson = props.lesson;
  if (!lesson)
    return (
      <tr>
        <td class="timeline-empty p-6 text-center text-sm text-muted" colspan="5">
          No steps to show
        </td>
      </tr>
    );
  return (
    <>
      {lesson.steps.map((step, i) => {
        const ref = step.ref ?? (lesson.sources.length ? 'See brief sources' : '—');
        const state = i === props.stepIndex ? 'is-current' : i < props.stepIndex ? 'is-past' : '';
        const duration = formatSeconds(
          computeStepDuration(
            step.baseDuration ?? lesson.baseDuration ?? DEFAULT_BASE_DURATION,
            props.speed,
          ),
        );
        return (
          <tr
            class={`timeline-row ${state} cursor-pointer border-b border-line hover:bg-panel2 ${i === props.stepIndex ? 'bg-panel2' : ''}`}
            data-step={i}
          >
            <td class="col-num w-12 overflow-hidden px-3 py-2 align-middle whitespace-nowrap max-[639px]:w-9 max-[639px]:pl-2">
              <Button
                class={`row-jump grid size-7 place-items-center border border-strong bg-panel text-xs font-medium tabular-nums text-muted hover:border-accent hover:text-accent aria-current:border-accent aria-current:bg-accent aria-current:text-accentink ${i < props.stepIndex ? 'border-good text-good' : ''}`}
                type="button"
                data-step={i}
                aria-current={i === props.stepIndex ? 'step' : undefined}
                aria-label={`Go to step ${i + 1}: ${step.title}`}
              >
                {i + 1}
              </Button>
            </td>
            <td class="col-stage w-48 overflow-hidden px-3 py-2 align-middle whitespace-nowrap max-[639px]:w-[132px] max-[639px]:px-2">
              <div
                class={`row-title truncate text-sm font-medium ${i < props.stepIndex ? 'text-muted' : 'text-ink'}`}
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
              <div class="row-ref truncate text-xs text-muted" title={ref}>
                {ref}
              </div>
            </td>
            <td class="col-time w-20 overflow-hidden px-3 py-2 text-right align-middle whitespace-nowrap max-[639px]:hidden">
              <span class="row-time text-xs tabular-nums text-muted">{duration}</span>
            </td>
          </tr>
        );
      })}
    </>
  );
}

export function Sequence(props: {
  lesson: Lesson;
  stepIndex: number;
  category: string;
  durationMs: number;
}) {
  const step = props.lesson.steps[props.stepIndex] ?? props.lesson.steps[0];
  if (!step) return null;
  const duration = Math.max(1.2, props.durationMs / 1000).toFixed(2);
  return (
    <div class="seq-wrap mx-auto flex min-h-full w-full max-w-[840px] flex-col gap-[13px] px-1 pt-4 pb-[6px]">
      <div
        class="seq-rail flex w-full items-start gap-0 overflow-x-auto px-0.5 pt-px pb-0.5 [scrollbar-width:none]"
        role="list"
        aria-label="Step sequence"
      >
        <For each={props.lesson.steps}>
          {(item, i) => (
            <>
              <Show when={i() > 0}>
                <span
                  class={`seq-link ${i() <= props.stepIndex ? 'is-past' : ''}`}
                  aria-hidden="true"
                />
              </Show>
              <Button
                class={`seq-node flex w-[86px] flex-none flex-col items-center gap-[5px] text-center text-[7.5px] leading-[1.35] font-semibold tracking-[0.05em] text-faint uppercase ${i() === props.stepIndex ? 'is-current' : i() < props.stepIndex ? 'is-past' : ''}`}
                type="button"
                data-step={i()}
                title={item.title}
                aria-current={i() === props.stepIndex ? 'step' : undefined}
              >
                <span
                  class="seq-node-dot grid size-[26px] place-items-center rounded-full border border-[var(--diagram-border)] bg-[var(--diagram-panel)] text-[8.5px] font-bold text-[var(--diagram-muted)] transition-[transform,background-color,border-color] duration-200"
                  aria-hidden="true"
                >
                  <Show when={i() < props.stepIndex} fallback={pad2(i() + 1)}>
                    <Icon name="check" size={11} />
                  </Show>
                </span>
                <span class="seq-node-name line-clamp-2 max-w-[82px]">{item.title}</span>
              </Button>
            </>
          )}
        </For>
      </div>
      <div
        class="seq-wire relative -mt-0.5 -mb-1 h-6 overflow-hidden mx-2"
        style={{ '--seq-dur': `${duration}s` }}
        aria-hidden="true"
      >
        <For each={[0, 1, 2]}>
          {(i) => (
            <span
              class="seq-packet"
              style={{ 'animation-delay': `-${((i * Number(duration)) / 3).toFixed(2)}s` }}
            />
          )}
        </For>
      </div>
      <article
        class="seq-card relative overflow-hidden rounded-[3px] border border-[var(--diagram-border)] bg-[color-mix(in_srgb,var(--diagram-panel)_92%,transparent)] px-[19px] pt-[17px] pb-[15px] shadow-[0_18px_42px_-32px_rgba(var(--shadow),0.45)]"
        aria-label="Active step detail"
      >
        <div
          class="seq-watermark pointer-events-none absolute -top-[14px] right-[6px] text-[clamp(92px,13vw,150px)] leading-none font-bold tracking-[-0.08em] text-[var(--diagram-accent)] opacity-[0.075] select-none"
          aria-hidden="true"
        >
          {pad2(props.stepIndex + 1)}
        </div>
        <div class="seq-kicker flex flex-wrap items-center gap-1.5 text-[8px] leading-[1.4] font-bold tracking-[0.1em] text-[var(--diagram-accent)] uppercase">
          <span>SEQUENCE TRACE</span>
          <span aria-hidden="true">·</span>
          <span>{props.category}</span>
          <span aria-hidden="true">·</span>
          <span>{formatStepLabel(props.stepIndex, props.lesson.steps.length)}</span>
          <Show when={step.ref}>
            <span class="ref-chip mt-3 inline-flex items-center rounded-[2px] border border-[color-mix(in_srgb,var(--accent)_26%,var(--border))] bg-[color-mix(in_srgb,var(--panel)_82%,transparent)] px-[5px] py-0.5 text-[9px] leading-[1.35] font-medium tracking-[0.02em] whitespace-normal text-muted normal-case">
              {step.ref}
            </span>
          </Show>
        </div>
        <h3 class="seq-title relative mt-2 text-[clamp(18px,2.2vw,25px)] leading-[1.18] font-bold tracking-[0.025em] text-[var(--diagram-text)] uppercase">
          {step.title}
        </h3>
        <p class="seq-desc relative mt-[10px] max-w-[66ch] text-[11px] leading-[1.8] text-[var(--diagram-text)]">
          {step.description}
        </p>
        <div class="seq-foot relative mt-[14px] flex flex-wrap items-center justify-between gap-x-3 gap-y-[7px] border-t border-dashed border-[var(--diagram-border)] pt-[10px] text-[8px] leading-[1.45] tracking-[0.03em] text-[var(--diagram-muted)]">
          <span>
            <strong>{props.lesson.sources.length}</strong> source citation
            {props.lesson.sources.length === 1 ? '' : 's'} · <strong>{props.lesson.title}</strong>
          </span>
          <span class="seq-hint inline-flex items-center gap-[5px] whitespace-nowrap text-[var(--diagram-muted)]">
            <Icon name="play" size={10} /> {pad2(props.stepIndex + 1)} /{' '}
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
        <div class="search-empty px-[14px] py-7 text-center text-[10px] leading-[1.7] text-muted">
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
              <div class="search-group-label flex items-center justify-between gap-2 px-[7px] pt-2 pb-1 text-[7.5px] leading-[1.3] font-bold tracking-[0.1em] text-faint uppercase">
                <span>
                  {result.track === 'amt'
                    ? 'AMT · ADVANCED MOBILE TECHNOLOGIES'
                    : 'DN · DISTRIBUTED NETWORKS'}
                </span>
                <span>{props.counts[result.track]} lessons</span>
              </div>
            </Show>
            <Button
              class={`search-item flex h-auto w-full items-start gap-[9px] rounded-[2px] border border-transparent p-2 text-left ${i() === props.activeIndex ? 'is-active' : ''}`}
              type="button"
              role="option"
              aria-selected={i() === props.activeIndex ? 'true' : 'false'}
              id={`search-result-${i()}`}
              data-result-index={i()}
            >
              <span class="search-item-index grid size-6 flex-none place-items-center rounded-[2px] border border-line bg-panel2 text-[8px] font-semibold text-faint">
                <Show when={result.kind === 'step'} fallback={<Icon name="layers" size={12} />}>
                  {pad2((result.stepIndex ?? 0) + 1)}
                </Show>
              </span>
              <span class="search-item-body flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="search-item-top flex flex-wrap items-center gap-[5px]">
                  <span class="cat-badge" data-cat={result.category}>
                    {result.category}
                  </span>
                  <span class="search-item-kind text-[7.5px] leading-[1.3] tracking-[0.06em] whitespace-nowrap text-faint uppercase">
                    {result.kind === 'step'
                      ? `Step ${(result.stepIndex ?? 0) + 1} · ${result.lessonTitle}`
                      : 'Lesson'}
                  </span>
                </span>
                <span class="search-item-title text-[10px] leading-[1.4] font-bold tracking-[0.035em] text-ink">
                  {result.title}
                </span>
                <span class="search-item-sub line-clamp-1 text-[9px] leading-[1.45] text-muted">
                  {result.subtitle}
                </span>
              </span>
              <Icon name="arrowRight" size={13} />
            </Button>
          </>
        )}
      </For>
      <Show when={props.loadingDn}>
        <div class="search-group-label flex items-center justify-between gap-2 px-[7px] pt-2 pb-1 text-[7.5px] leading-[1.3] font-bold tracking-[0.1em] text-faint uppercase">
          <span>DN · DISTRIBUTED NETWORKS</span>
          <span>loading…</span>
        </div>
      </Show>
    </Show>
  );
}
