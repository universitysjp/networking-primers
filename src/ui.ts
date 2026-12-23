import { icon } from './icons';
import type { Lesson, TrackId } from './types';
import {
  computeStepDuration,
  DEFAULT_BASE_DURATION,
  esc,
  factsFor,
  formatSeconds,
  formatSpeed,
  formatStepLabel,
  pad2,
  SPEED_OPTIONS,
} from './util';

export const BRAND_MARK = `
<svg width="38" height="38" viewBox="0 0 38 38" fill="none" aria-hidden="true" focusable="false">
  <path d="M19 2.6 33.2 10.8v16.4L19 35.4 4.8 27.2V10.8Z" stroke="var(--accent)" stroke-width="1.5"/>
  <path d="M19 8.2 28.5 13.7v10.6L19 29.8 9.5 24.3V13.7Z" fill="color-mix(in srgb, var(--accent) 11%, transparent)" stroke="var(--accent)" stroke-width="1.1"/>
  <path d="M19 25.2V15.6" stroke="var(--accent)" stroke-width="1.7" stroke-linecap="round"/>
  <circle cx="19" cy="14.4" r="1.9" fill="var(--warn)"/>
  <path d="M14.3 13.2a6.6 6.6 0 0 1 9.4 0M11.5 10.5a10.5 10.5 0 0 1 15 0" stroke="var(--warn)" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M9.5 27.2 19 22l9.5 5.2M6 9.5h4M28 28.5h4M6 28.5h3M29 9.5h3" stroke="var(--accent)" stroke-width="1" opacity=".55"/>
</svg>`;

export function mountShell(root: HTMLElement): void {
  root.innerHTML = `
<div class="shell" id="shell" data-track="amt" data-view="map" data-gen="EVO" data-playing="false" data-reduced="false">
  <header class="topbar" id="topbar">
    <a class="brand" href="#/" id="brand-link" aria-label="Networking Primers — reset to the first AMT lesson">
      <span class="brand-mark">${BRAND_MARK}</span>
      <span class="brand-title">NETWORKING PRIMERS</span>
    </a>
    <span class="topbar-divider" aria-hidden="true"></span>

    <nav class="track-switch" aria-label="Course track" role="tablist">
      <button class="track-tab" type="button" role="tab" data-track-tab="amt" aria-selected="true" aria-controls="workspace" title="Advanced Mobile Technologies">AMT</button>
      <button class="track-tab" type="button" role="tab" data-track-tab="dn" aria-selected="false" aria-controls="workspace" title="Distributed Networks">DN</button>
    </nav>

    <div class="topbar-tools">
      <button class="search-trigger" id="search-open" type="button" aria-label="Search lessons and steps" aria-haspopup="dialog">
        ${icon('search', 15)}
        <span class="search-label">Search lessons &amp; steps</span>
        <kbd class="kbd" aria-hidden="true">⌘K</kbd>
      </button>
      <button class="icon-btn" id="library-toggle" type="button" aria-label="Toggle lesson library" aria-pressed="false" title="Lesson library (L)">
        ${icon('panelLeft', 16)}
      </button>
      <button class="icon-btn hidden sm:inline-flex" id="shortcuts-open" type="button" aria-label="Keyboard shortcuts" aria-haspopup="dialog" title="Keyboard shortcuts (?)">
        ${icon('keyboard', 16)}
      </button>
      <button class="icon-btn" id="theme-toggle" type="button" aria-label="Switch colour theme" title="Light or dark theme (T)">
        ${icon('moon', 16)}
      </button>
    </div>
  </header>

  <main class="workspace" id="workspace">
    <button class="drawer-backdrop" id="drawer-backdrop" type="button" aria-label="Close lesson library" tabindex="-1"></button>
    <aside class="panel sidebar" id="sidebar" aria-label="Lesson library"></aside>

    <section class="panel stage-panel" id="stage-panel" aria-label="Interactive stage">
      <div class="stage-head">
        <div class="view-tabs" id="view-tabs" role="tablist" aria-label="Stage view">
          <button class="view-tab" type="button" role="tab" data-view="map" aria-selected="true">${icon('layers', 13)}<span>MAP</span></button>
          <button class="view-tab" type="button" role="tab" data-view="diagram" aria-selected="false">${icon('network', 13)}<span>DIAGRAM</span></button>
          <button class="view-tab" type="button" role="tab" data-view="sequence" aria-selected="false">${icon('list', 13)}<span>SEQUENCE</span></button>
        </div>
        <div class="stage-meta">
          <span class="stage-fig" id="stage-fig">FIG. —</span>
          <span class="stage-meta-divider" aria-hidden="true"></span>
          <span class="stage-step-label" id="stage-step-label">STEP 00 OF 00</span>
          <button class="icon-btn sm" id="stage-focus-btn" type="button" aria-label="Diagram only" aria-pressed="false" title="Diagram only (D)">
            ${icon('maximize', 13)}
          </button>
          <button class="icon-btn sm" id="stage-fullscreen-btn" type="button" aria-label="Fullscreen" title="Fullscreen (F)">
            ${icon('fullscreen', 13)}
          </button>
        </div>
      </div>
      <div class="stage-body" id="stage-body">
        <div class="blueprint-grid" aria-hidden="true"></div>
        <div class="stage-hud">
          <div class="hud-left">
            <span class="hud-dot" aria-hidden="true"></span>
            <span class="hud-cat" id="hud-category">AMT</span>
            <span class="hud-sep" aria-hidden="true">/</span>
            <span class="hud-name" id="hud-lesson">LESSON LIBRARY</span>
          </div>
          <div class="hud-right">
            <span class="stage-overlay-status" id="stage-status-pill"></span>
            <span id="hud-step">00 / 00</span>
          </div>
        </div>
        <div class="diagram-host" id="diagram-host"></div>
        <div id="figure-tools" hidden></div>
        <div class="sequence-view" id="sequence-view" hidden></div>
        <div class="stage-empty" id="stage-empty" hidden></div>

        <div class="stage-controls" id="stage-controls" role="group" aria-label="Stage playback controls">
          <button class="transport-btn icon-only" type="button" data-player-action="prev" aria-label="Previous step">${icon('prev', 13)}</button>
          <button class="transport-btn primary" type="button" data-player-action="toggle-play" aria-label="Play or pause">
            <span class="js-play-icon">${icon('play', 12)}</span><span class="js-play-label">PLAY</span>
          </button>
          <button class="transport-btn icon-only" type="button" data-player-action="next" aria-label="Next step">${icon('next', 13)}</button>
          <button class="transport-btn icon-only" type="button" data-player-action="reset" aria-label="Reset to first step">${icon('reset', 13)}</button>
          <button class="focus-speed" type="button" data-player-action="cycle-speed" id="stage-speed-chip" aria-label="Cycle playback speed" title="Cycle speed ([ / ])">1×</button>
          <button class="transport-btn" type="button" data-player-action="exit-focus" aria-label="Exit diagram only mode">${icon('x', 12)}<span>EXIT</span></button>
        </div>
      </div>
      <div id="scenarios" role="group" aria-label="Run a scenario" hidden></div>
    </section>

    <aside class="panel overview-panel" id="overview-panel" aria-label="Lesson brief">
      <div class="overview-head">
        <h2 class="panel-heading">LESSON BRIEF</h2>
      </div>
      <div class="overview-body" id="overview-body"></div>
    </aside>

    <section class="panel timeline-panel" id="timeline-panel" aria-label="Step timeline and playback controls">
      <div class="timeline-head">
        <div class="timeline-title-wrap">
          <h2 class="panel-heading timeline-title"><button id="flow-toggle" type="button" aria-controls="timeline-table-wrap" aria-expanded="false">STEP FLOW ${icon('chevronDown', 14)}</button></h2>
          <div class="timeline-legend" aria-hidden="true">
            <span><span class="legend-dot" style="background: var(--accent)"></span>Active</span>
            <span><span class="legend-dot" style="background: var(--good)"></span>Done</span>
            <span><span class="legend-dot" style="background: var(--border-strong)"></span>Up next</span>
            <span class="time-readout" id="time-readout">0.0 / 0.0s</span>
          </div>
        </div>
        <div class="transport" role="group" aria-label="Playback controls">
          <div class="speed-wrap">
            <button class="transport-btn" id="speed-btn" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="speed-menu" title="Playback speed ([ / ])">
              <span id="speed-label">1×</span>${icon('chevronDown', 11)}
            </button>
            <div class="speed-menu" id="speed-menu" role="menu" aria-label="Playback speed" hidden></div>
          </div>
          <button class="transport-btn icon-only" type="button" data-player-action="prev" aria-label="Previous step" title="Previous step (←)">${icon('prev', 13)}</button>
          <button class="transport-btn primary" id="play-btn" type="button" data-player-action="toggle-play" aria-label="Play or pause" title="Play or pause (Space)">
            <span class="js-play-icon">${icon('play', 12)}</span><span class="js-play-label">PLAY</span>
          </button>
          <button class="transport-btn" type="button" data-player-action="next" aria-label="Next step" title="Next step (→ or S)">STEP ${icon('next', 12)}</button>
          <button class="transport-btn" id="reset-btn" type="button" data-player-action="reset" aria-label="Reset to first step" title="Reset (R)">${icon('reset', 12)}<span>RESET</span></button>
        </div>
      </div>
      <div class="timeline-progress" id="timeline-progress" role="progressbar" aria-label="Step progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div class="timeline-progress-fill" id="progress-fill"></div>
      </div>
      <div class="timeline-table-wrap" id="timeline-table-wrap" hidden>
        <table class="timeline-table">
          <thead>
            <tr>
              <th class="col-num" scope="col">#</th>
              <th class="col-stage" scope="col">Stage</th>
              <th scope="col">What happens</th>
              <th class="col-ref" scope="col">Source ref</th>
              <th class="col-time" scope="col">Time</th>
            </tr>
          </thead>
          <tbody id="timeline-body"></tbody>
        </table>
      </div>
    </section>
  </main>

  <div class="sr-only" id="live-region" aria-live="polite" aria-atomic="true"></div>

  <dialog class="atlas-dialog" id="search-dialog" aria-labelledby="search-title">
    <div class="dialog-card">
      <div class="dialog-head">
        <span class="search-field">
          ${icon('search', 17)}
          <input id="search-input" type="search" placeholder="Search lessons, steps, sources…" aria-label="Search lessons and steps" autocomplete="off" spellcheck="false" />
        </span>
        <span id="search-title" class="sr-only">Search Networking Primers</span>
        <button class="icon-btn sm dialog-close" id="search-close" type="button" aria-label="Close search">${icon('x', 14)}</button>
      </div>
      <div class="search-results" id="search-results" role="listbox" aria-label="Search results"></div>
      <div class="dialog-foot">
        <span><kbd class="kbd">↑</kbd><kbd class="kbd">↓</kbd> navigate <kbd class="kbd">↵</kbd> open</span>
        <span id="search-count"></span>
      </div>
    </div>
  </dialog>

  <dialog class="atlas-dialog" id="shortcuts-dialog" aria-labelledby="shortcuts-title">
    <div class="dialog-card narrow">
      <div class="dialog-head">
        <div>
          <h2 class="dialog-title" id="shortcuts-title">KEYBOARD SHORTCUTS</h2>
          <p class="dialog-sub">Drive Networking Primers without leaving the keyboard</p>
        </div>
        <button class="icon-btn sm dialog-close" id="shortcuts-close" type="button" aria-label="Close keyboard shortcuts">${icon('x', 14)}</button>
      </div>
      <div class="shortcuts-body">${shortcutsMarkup()}</div>
    </div>
  </dialog>
</div>`;
}

export function shortcutsMarkup(): string {
  const groups: Array<{ title: string; rows: Array<[string, string[]]> }> = [
    {
      title: 'Playback',
      rows: [
        ['Play or pause', ['Space']],
        ['Next / previous step', ['→', '←']],
        ['Step forward', ['S']],
        ['Jump to step 1–9', ['1', '–', '9']],
        ['Slower / faster', ['[', ']']],
        ['Reset to step 1', ['R']],
        ['Reduced motion', ['M']],
      ],
    },
    {
      title: 'View',
      rows: [
        ['Map / diagram / sequence view', ['V']],
        ['Diagram only', ['D']],
        ['Show / hide library', ['L']],
        ['Fullscreen', ['F']],
        ['Light / dark theme', ['T']],
        ['Exit focus or close menus', ['Esc']],
      ],
    },
    {
      title: 'Find',
      rows: [
        ['Search lessons & steps', ['⌘', 'K']],
        ['Search (alternate)', ['/']],
        ['Next / previous lesson', ['N', 'P']],
        ['This shortcut sheet', ['?']],
      ],
    },
  ];
  return `
    <div class="shortcut-groups">
      ${groups
        .map(
          (group) => `
        <section>
          <h3 class="shortcut-group-title">${esc(group.title)}</h3>
          ${group.rows
            .map(
              ([label, keys]) => `
            <div class="shortcut-row">
              <span>${esc(label)}</span>
              <span class="shortcut-keys">${keys
                .map((key) =>
                  key === '–' || key === '/'
                    ? `<span aria-hidden="true">${esc(key)}</span>`
                    : `<kbd class="kbd">${esc(key)}</kbd>`,
                )
                .join('')}</span>
            </div>`,
            )
            .join('')}
        </section>`,
        )
        .join('')}
    </div>
    <p class="shortcuts-tip">Shortcuts pause while you type in a field or a dialog is open. Reduced motion is also detected from your system preference on first visit. Press <kbd class="kbd">?</kbd> any time to reopen this sheet.</p>`;
}

export interface ModuleStatus {
  status: string;
  label: string;
  file: string;
  reason?: string;
}

export interface SidebarOptions {
  track: TrackId;
  lessons: Lesson[];
  collapsed: boolean;
  activeLessonId: string | null;
  stepIndex: number;
  dnStatus: 'idle' | 'loading' | 'ready' | 'missing' | 'empty' | 'invalid';
  dnSkipped: number;
  moduleStatuses?: Record<string, ModuleStatus>;
}

function pendingModulesMarkup(statuses?: Record<string, ModuleStatus>): string {
  if (!statuses) return '';
  const pending = Object.values(statuses).filter((entry) => entry.status !== 'ready');
  if (pending.length === 0) return '';
  return `<ul class="pending-list" aria-label="Pending AMT modules">
    ${pending
      .map(
        (entry) => `<li>
          <span class="pending-state">${esc(entry.status)}</span>
          <span><strong>${esc(entry.label)}</strong> · <code>amt/${esc(entry.file)}</code><br />${esc(entry.reason ?? 'Waiting for this module to land.')}</span>
        </li>`,
      )
      .join('')}
  </ul>`;
}

export function sidebarMarkup(opts: SidebarOptions): string {
  const { track, lessons, collapsed, activeLessonId, stepIndex, dnStatus } = opts;
  const isDn = track === 'dn';
  const pendingAmt = !isDn ? pendingModulesMarkup(opts.moduleStatuses) : '';
  const title = isDn ? 'DISTRIBUTED NETWORKS' : 'LESSON LIBRARY';

  let listMarkup = '';
  if (lessons.length) {
    listMarkup = lessons
      .map((lesson, index) => {
        const active = lesson.id === activeLessonId;
        const expanded = active && !collapsed;
        const safeId = esc(lesson.id);
        const stepsMarkup = expanded
          ? `<ol class="step-list" id="steps-${safeId}">
              ${lesson.steps
                .map((step, i) => {
                  const state = i === stepIndex ? 'is-current' : i < stepIndex ? 'is-past' : '';
                  return `<li>
                    ${step.section && step.section !== lesson.steps[i - 1]?.section ? `<div class="step-section">${esc(step.section)}</div>` : ''}
                    <button class="step-link ${state}" type="button" data-step="${i}" data-lesson-id="${safeId}" ${i === stepIndex ? 'aria-current="step"' : ''}>
                      <span class="step-num" aria-hidden="true">${i + 1}</span>
                      <span class="step-text">
                        <span class="step-name">${esc(step.title)}</span>
                      </span>
                    </button>
                  </li>`;
                })
                .join('')}
            </ol>`
          : '';
        return `<article class="lesson-item ${active ? 'is-active' : ''}" data-lesson-item="${safeId}" role="listitem">
          <button class="lesson-row" type="button" data-lesson-id="${safeId}" aria-expanded="${expanded}"${expanded ? ` aria-controls="steps-${safeId}"` : ''}${active ? ' aria-current="true"' : ''}>
            <span class="lesson-index" aria-hidden="true">${pad2(index + 1)}</span>
            <span class="lesson-main">
              <span class="lesson-title">${esc(lesson.title)}</span>
              <span class="lesson-count">${lesson.steps.length} steps</span>
            </span>
            <span class="lesson-chev" aria-hidden="true">${icon('chevronDown', 13)}</span>
          </button>
          ${stepsMarkup}
        </article>`;
      })
      .join('');
  } else if (isDn && (dnStatus === 'loading' || dnStatus === 'idle')) {
    listMarkup = `
      <div class="px-2 py-3" aria-label="Loading DN lessons">
        <p class="eyebrow">Loading DN module…</p>
        <div class="skeleton-stack" aria-hidden="true">
          <div class="skeleton-line w-11/12"></div>
          <div class="skeleton-line w-8/12"></div>
          <div class="skeleton-line w-10/12"></div>
          <div class="skeleton-line w-7/12"></div>
        </div>
      </div>`;
  } else if (isDn) {
    listMarkup = `
      <div class="px-2 py-4">
        <p class="eyebrow">DN track is waiting</p>
        <p class="mt-1.5 text-[9.5px] leading-relaxed text-muted">
          ${
            dnStatus === 'missing'
              ? 'The lazy module <code>dn/index.js</code> was not found in this workspace.'
              : dnStatus === 'invalid'
                ? 'The module loaded, but none of its lessons matched the shared contract.'
                : 'The module loaded but exported no lessons.'
          }
        </p>
      </div>`;
  } else if (!isDn && pendingAmt) {
    listMarkup = `
      <div class="px-2 py-4">
        <p class="eyebrow">AMT modules are landing</p>
        <p class="mt-1.5 text-[9.5px] leading-relaxed text-muted">
          Each generation arrives as its own module under <code>amt/</code>. Pending modules are listed below; ready lessons will appear here automatically.
        </p>
        ${pendingAmt}
      </div>`;
  } else {
    listMarkup = `<div class="px-2 py-4"><p class="eyebrow">No lessons available</p></div>`;
  }

  const pendingStrip =
    !isDn && lessons.length > 0 && pendingAmt
      ? `<div class="pending-strip"><strong>Pending</strong><span>${Object.values(
          opts.moduleStatuses ?? {},
        )
          .filter((entry) => entry.status !== 'ready')
          .map((entry) => esc(entry.label))
          .join(
            ' · ',
          )} module${Object.values(opts.moduleStatuses ?? {}).filter((entry) => entry.status !== 'ready').length === 1 ? '' : 's'}</span></div>`
      : '';

  return `
    <div class="sidebar-head">
      <div class="sidebar-topline">
        <h2 class="panel-heading sidebar-title">${esc(title)}</h2>
        <div class="flex items-center gap-1.5">
          <span class="sidebar-count" title="Lessons in this track">${pad2(lessons.length)}</span>
          <button class="icon-btn sm sidebar-close" id="sidebar-close" type="button" aria-label="Close lesson library">${icon('x', 13)}</button>
        </div>
      </div>
    </div>
    <div class="lesson-list" id="lesson-list" role="list" aria-label="${isDn ? 'Distributed Networks lessons' : 'Advanced Mobile Technologies lessons'}">
      ${listMarkup}
    </div>
    ${pendingStrip}
    <div class="sidebar-foot">
      <button class="motion-toggle" id="motion-toggle" type="button" aria-pressed="false" title="Toggle reduced motion (M)">
        <span class="motion-dot" aria-hidden="true"></span><span class="js-motion-label">MOTION ON</span>
      </button>
    </div>`;
}

export interface OverviewOptions {
  track: TrackId;
  lesson: Lesson | null;
  stepIndex: number;
  dnStatus: 'idle' | 'loading' | 'ready' | 'missing' | 'empty' | 'invalid';
  dnSkipped?: number;
  moduleStatuses?: Record<string, ModuleStatus>;
}

export function overviewMarkup(opts: OverviewOptions): string {
  const { track, lesson, stepIndex, dnStatus, dnSkipped = 0 } = opts;
  if (!lesson) {
    if (track === 'dn' && (dnStatus === 'loading' || dnStatus === 'idle')) {
      return `
        <h3 class="ov-title">PREPARING DISTRIBUTED NETWORKS</h3>
        <div class="skeleton-stack" aria-hidden="true">
          <div class="skeleton-line w-10/12"></div>
          <div class="skeleton-line w-7/12"></div>
          <div class="skeleton-line w-11/12"></div>
          <div class="skeleton-line w-8/12"></div>
        </div>`;
    }
    if (track === 'dn') {
      return `
        <h3 class="ov-title">DN MODULE NOT AVAILABLE YET</h3>
        <p class="ov-summary">The shared shell is ready for the Distributed Networks lessons. It expects <code>dn/index.js</code> to export a named <code>lessons</code> array that follows the same contract as AMT: id, title, subtitle, sources, steps and a render function.</p>
        <div class="gap-note">
          <div class="gap-title">${icon('info', 11)} INTEGRATION STATUS</div>
          <p>${esc(
            dnStatus === 'invalid' && dnSkipped > 0
              ? `${dnSkipped} DN module ${dnSkipped === 1 ? 'entry was' : 'entries were'} skipped because they did not match the shared lesson contract.`
              : dnStatus === 'empty'
                ? 'dn/index.js resolved but exported an empty lessons array.'
                : dnStatus === 'missing'
                  ? 'dn/index.js could not be loaded from this workspace. No DN content has been fabricated in its place.'
                  : 'The DN track has not been requested yet.',
          )}</p>
        </div>
        <p class="side-label">SHARED CONTRACT</p>
        <ul class="source-list">
          <li>${icon('file', 12)}<span><strong>dn/index.js</strong> exports <code>lessons</code> as an array.</span></li>
          <li>${icon('file', 12)}<span>Each lesson provides id, title, subtitle, sources, steps and render(container, stepIndex, options).</span></li>
          <li>${icon('file', 12)}<span>Diagram containers receive the shared CSS variables --bg, --panel, --text, --muted, --border and --accent.</span></li>
        </ul>`;
    }
    if (track === 'amt') {
      const pending = pendingModulesMarkup(opts.moduleStatuses);
      if (pending) {
        return `
          <h3 class="ov-title">AMT LESSONS ARE LANDING</h3>
          <p class="ov-summary">Generation modules are authored independently under <code>amt/</code> and aggregated by <code>amt/index.js</code>. Missing, pending or invalid modules are skipped gracefully — ready lessons appear in the library as soon as they resolve.</p>
          ${pending}
          <div class="gap-note">
            <div class="gap-title">${icon('info', 11)} SHARED CONTRACT</div>
            <p>Each module exports <code>lesson</code> (or <code>null</code>) with id, title, subtitle, sources, steps and render(container, stepIndex, options). Diagram containers receive the shared <code>--bg</code>, <code>--panel</code>, <code>--text</code>, <code>--muted</code>, <code>--border</code> and <code>--accent</code> variables.</p>
          </div>`;
      }
    }
    return `
      <h3 class="ov-title">NO LESSON LOADED</h3>
      <p class="ov-summary">Choose a lesson from the library to see its brief, sources and step notes.</p>`;
  }

  const step = lesson.steps[stepIndex] ?? lesson.steps[0];
  const facts = factsFor(lesson, track);
  const sourcesMarkup = lesson.sources.length
    ? `<ul class="source-list">${lesson.sources
        .map((source) => `<li>${icon('file', 12)}<span>${esc(source)}</span></li>`)
        .join('')}</ul>`
    : `<p class="source-empty">No citation strings were supplied with this module.</p>`;

  return `
    <section class="step-card" aria-label="Active step">
      <div class="step-card-meta">${step?.section ? `${esc(step.section)} · ` : ''}${formatStepLabel(stepIndex, lesson.steps.length)}</div>
      <h3 class="step-card-title">${esc(step?.title ?? '')}</h3>
      <p class="step-card-text">${esc(step?.description ?? '')}</p>
      ${step?.ref ? `<span class="ref-chip">${esc(step.ref)}</span>` : ''}
    </section>

    ${
      lesson.steps[stepIndex + 1]
        ? `<button type="button" class="next-topic" data-player-action="next">
      <span>Next ${icon('next', 11)}</span>${esc(lesson.steps[stepIndex + 1]!.title)}</button>`
        : ''
    }
    <details class="lesson-notes">
    <summary>Lesson notes</summary>
    <h3 class="ov-title">${esc(lesson.title)}</h3>
    ${lesson.subtitle ? `<p class="ov-sub">${esc(lesson.subtitle)}</p>` : ''}
    ${lesson.summary ? `<p class="ov-summary">${esc(lesson.summary)}</p>` : ''}

    <dl class="facts">
      ${facts
        .map(
          (fact) =>
            `<div class="fact-row"><dt>${esc(fact.label)}</dt><dd>${esc(fact.value)}</dd></div>`,
        )
        .join('')}
    </dl>

    </details>
    <details class="lesson-notes">
    <summary>SOURCES · ${lesson.sources.length}</summary>
    ${sourcesMarkup}

    ${
      lesson.gaps && lesson.gaps.length
        ? `<section class="gap-note" aria-label="Evidence boundary">
            <div class="gap-title">${icon('info', 11)} EVIDENCE BOUNDARY</div>
            ${lesson.gaps.map((gap) => `<p>${esc(gap)}</p>`).join('')}
          </section>`
        : ''
    }</details>`;
}

export function timelineRowsMarkup(
  lesson: Lesson | null,
  stepIndex: number,
  speed: number,
): string {
  if (!lesson) {
    return `<tr><td class="timeline-empty" colspan="5">No steps to show</td></tr>`;
  }
  const base = lesson.baseDuration ?? DEFAULT_BASE_DURATION;
  return lesson.steps
    .map((step, i) => {
      const duration = formatSeconds(computeStepDuration(step.baseDuration ?? base, speed));
      const cls = i === stepIndex ? 'is-current' : i < stepIndex ? 'is-past' : '';
      const ref = step.ref ?? (lesson.sources.length > 0 ? 'See brief sources' : '—');
      return `<tr class="timeline-row ${cls}" data-step="${i}">
        <td class="col-num"><button class="row-jump" type="button" data-step="${i}" ${i === stepIndex ? 'aria-current="step"' : ''} aria-label="Go to step ${i + 1}: ${esc(step.title)}">${i + 1}</button></td>
        <td class="col-stage"><div class="row-title" title="${esc(step.title)}">${esc(step.title)}</div></td>
        <td><div class="row-desc" title="${esc(step.description)}">${esc(step.description)}</div></td>
        <td class="col-ref"><div class="row-ref" title="${esc(ref)}">${esc(ref)}</div></td>
        <td class="col-time"><span class="row-time">${duration}</span></td>
      </tr>`;
    })
    .join('');
}

export function sequenceMarkup(
  lesson: Lesson,
  stepIndex: number,
  category: string,
  durationMs: number,
): string {
  const step = lesson.steps[stepIndex] ?? lesson.steps[0];
  if (!step) return '';
  const durSec = Math.max(1.2, durationMs / 1000).toFixed(2);
  const rail = lesson.steps
    .map((item, i) => {
      const cls = i === stepIndex ? 'is-current' : i < stepIndex ? 'is-past' : '';
      const link =
        i === 0
          ? ''
          : `<span class="seq-link ${i <= stepIndex ? 'is-past' : ''}" aria-hidden="true"></span>`;
      const dotContent = i < stepIndex ? icon('check', 11) : String(i + 1).padStart(2, '0');
      return `${link}<button class="seq-node ${cls}" type="button" data-step="${i}" title="${esc(item.title)}" ${i === stepIndex ? 'aria-current="step"' : ''}>
        <span class="seq-node-dot" aria-hidden="true">${dotContent}</span>
        <span class="seq-node-name">${esc(item.title)}</span>
      </button>`;
    })
    .join('');
  const packets = [0, 1, 2]
    .map(
      (i) =>
        `<span class="seq-packet" style="animation-delay:-${((i * Number(durSec)) / 3).toFixed(2)}s"></span>`,
    )
    .join('');
  return `
    <div class="seq-wrap">
      <div class="seq-rail" role="list" aria-label="Step sequence">${rail}</div>
      <div class="seq-wire" style="--seq-dur:${durSec}s" aria-hidden="true">${packets}</div>
      <article class="seq-card" aria-label="Active step detail">
        <div class="seq-watermark" aria-hidden="true">${pad2(stepIndex + 1)}</div>
        <div class="seq-kicker">
          <span>SEQUENCE TRACE</span><span aria-hidden="true">·</span><span>${esc(category)}</span><span aria-hidden="true">·</span><span>${formatStepLabel(stepIndex, lesson.steps.length)}</span>
          ${step.ref ? `<span class="ref-chip">${esc(step.ref)}</span>` : ''}
        </div>
        <h3 class="seq-title">${esc(step.title)}</h3>
        <p class="seq-desc">${esc(step.description)}</p>
        <div class="seq-foot">
          <span><strong>${lesson.sources.length}</strong> source citation${lesson.sources.length === 1 ? '' : 's'} · <strong>${esc(lesson.title)}</strong></span>
          <span class="seq-hint">${icon('play', 10)} ${pad2(stepIndex + 1)} / ${pad2(lesson.steps.length)} · ${formatSeconds(durationMs)}</span>
        </div>
      </article>
    </div>`;
}

export function speedMenuMarkupForBase(currentSpeed: number, baseMs: number): string {
  return SPEED_OPTIONS.map((speed) => {
    const secs = (computeStepDuration(baseMs, speed) / 1000).toFixed(1);
    return `<button class="speed-option" type="button" role="menuitemradio" aria-checked="${speed === currentSpeed}" data-speed="${speed}">
      <span>${formatSpeed(speed)}</span><small>${secs}s this step</small>
    </button>`;
  }).join('');
}

export function stageEmptyMarkup(
  track: TrackId,
  dnStatus: 'idle' | 'loading' | 'ready' | 'missing' | 'empty' | 'invalid',
  dnSkipped: number,
  moduleStatuses?: Record<string, ModuleStatus>,
): string {
  if (track === 'amt') {
    const pending = pendingModulesMarkup(moduleStatuses);
    if (pending) {
      return `
        <div class="empty-card" role="status">
          <div class="empty-mark">${icon('layers', 18)}</div>
          <p class="empty-kicker">ADVANCED MOBILE TECHNOLOGIES</p>
          <h3 class="empty-title">AMT modules are landing</h3>
          <p class="empty-text">The aggregator <code>amt/index.js</code> is ready. Modules that have not landed yet are listed below; nothing is fabricated in their place.</p>
          ${pending}
          <div class="empty-actions">
            <button class="action-btn" type="button" data-empty-action="retry-amt">${icon('reset', 12)} Reload modules</button>
            <button class="action-btn" type="button" data-empty-action="go-dn">${icon('arrowRight', 13)} Check DN track</button>
          </div>
        </div>`;
    }
    return `
      <div class="empty-card">
        <div class="empty-mark">${icon('info', 18)}</div>
        <p class="empty-kicker">AMT TRACK</p>
        <h3 class="empty-title">No lesson selected</h3>
        <p class="empty-text">Pick a lesson from the library to begin.</p>
      </div>`;
  }
  if (dnStatus === 'loading' || dnStatus === 'idle') {
    return `
      <div class="empty-card" role="status">
        <div class="empty-mark">${icon('layers', 18)}</div>
        <p class="empty-kicker">DISTRIBUTED NETWORKS</p>
        <h3 class="empty-title">Loading DN module…</h3>
        <p class="empty-text">The shell is importing <code>dn/index.js</code> on demand. AMT content stays available while this resolves.</p>
        <div class="skeleton-stack" aria-hidden="true">
          <div class="skeleton-line w-11/12"></div>
          <div class="skeleton-line w-8/12"></div>
          <div class="skeleton-line w-10/12"></div>
        </div>
      </div>`;
  }
  const detail =
    dnStatus === 'invalid'
      ? `${dnSkipped || 'The'} module ${dnSkipped === 1 ? 'entry was' : 'entries were'} skipped because the shared lesson contract was not met.`
      : dnStatus === 'empty'
        ? 'The module resolved, but its lessons array is empty.'
        : 'The shell looked for dn/index.js and could not load it. AMT is unaffected, and no DN content has been invented in its place.';
  return `
    <div class="empty-card" role="status">
      <div class="empty-mark">${icon('layers', 18)}</div>
      <p class="empty-kicker">DISTRIBUTED NETWORKS</p>
      <h3 class="empty-title">DN module not integrated yet</h3>
      <p class="empty-text">${esc(detail)}</p>
      <div class="empty-code">dn/index.js → export const lessons = [ { id, title, subtitle, sources, steps, render } ]</div>
      <div class="empty-actions">
        <button class="action-btn primary" type="button" data-empty-action="go-amt">${icon('arrowRight', 13)} Explore AMT</button>
        <button class="action-btn" type="button" data-empty-action="retry-dn">${icon('reset', 12)} Retry DN load</button>
      </div>
    </div>`;
}

export interface SearchResult {
  track: TrackId;
  lessonId: string;
  stepIndex?: number;
  lessonTitle: string;
  title: string;
  subtitle: string;
  category: string;
  kind: 'lesson' | 'step';
  index: number;
}

export function searchResultsMarkup(
  results: SearchResult[],
  activeIndex: number,
  query: string,
  loadingDn: boolean,
  counts: { amt: number; dn: number },
): string {
  const total = results.length;
  if (total === 0) {
    return `<div class="search-empty">
      ${query ? `No lessons or steps match “${esc(query)}”.` : 'Start typing to search every loaded lesson and step.'}
      ${loadingDn ? '<br />DN is still loading and will join the index when ready.' : ''}
    </div>`;
  }
  let html = '';
  let lastGroup = '';
  results.forEach((result, i) => {
    const group =
      result.track === 'amt' ? 'AMT · ADVANCED MOBILE TECHNOLOGIES' : 'DN · DISTRIBUTED NETWORKS';
    if (group !== lastGroup) {
      lastGroup = group;
      html += `<div class="search-group-label"><span>${esc(group)}</span><span>${result.track === 'amt' ? counts.amt : counts.dn} lessons</span></div>`;
    }
    const active = i === activeIndex;
    html += `<button class="search-item ${active ? 'is-active' : ''}" type="button" role="option" aria-selected="${active}" data-result-index="${i}">
      <span class="search-item-index">${result.kind === 'step' ? `${pad2((result.stepIndex ?? 0) + 1)}` : icon('layers', 12)}</span>
      <span class="search-item-body">
        <span class="search-item-top">
          <span class="cat-badge" data-cat="${esc(result.category)}">${esc(result.category)}</span>
          <span class="search-item-kind">${result.kind === 'step' ? `Step ${(result.stepIndex ?? 0) + 1} · ${esc(result.lessonTitle)}` : 'Lesson'}</span>
        </span>
        <span class="search-item-title">${esc(result.title)}</span>
        <span class="search-item-sub">${esc(result.subtitle)}</span>
      </span>
      ${icon('arrowRight', 13)}
    </button>`;
  });
  if (loadingDn) {
    html += `<div class="search-group-label"><span>DN · DISTRIBUTED NETWORKS</span><span>loading…</span></div>`;
  }
  return html;
}
