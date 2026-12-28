import { Dialog, DialogBackdrop, DialogClose, DialogContent } from '@ui-sdk/solid/dialog';
import { Tabs, TabsList, TabsTab } from '@ui-sdk/solid/tabs';
import type { TrackId, ViewMode } from '../types';
import { Button } from '@ui-sdk/solid/button';
import { For } from 'solid-js';
import { Header } from './header';
import { Icon } from './icon';

const viewTabClass =
  'inline-flex h-7 items-center gap-1.5 px-[9px] text-[8.5px] leading-none font-bold tracking-[0.085em] whitespace-nowrap data-[selected]:border-accent data-[selected]:text-accent max-[639px]:px-2 max-[639px]:text-[8px]';

const shortcutGroups: Array<{ title: string; rows: Array<[string, string[]]> }> = [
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

export function Shell(props: {
  brandMark: string;
  selectedTrack: () => TrackId;
  selectedView: () => ViewMode;
  onTrackChange?: (track: TrackId) => void;
  onViewChange?: (view: ViewMode) => void;
  searchOpen: () => boolean;
  setSearchOpen: (open: boolean) => void;
  shortcutsOpen: () => boolean;
  setShortcutsOpen: (open: boolean) => void;
}) {
  return (
    <div
      class="shell flex min-h-dvh flex-col bg-canvas"
      id="shell"
      data-track="amt"
      data-view="map"
      data-gen="EVO"
      data-playing="false"
      data-reduced="false"
    >
      <Header
        brandMark={props.brandMark}
        selectedTrack={props.selectedTrack}
        onTrackChange={props.onTrackChange}
      />

      <main class="contents">
        <div
          role="tabpanel"
          aria-labelledby={`track-tab-${props.selectedTrack()}`}
          class="workspace relative flex w-full flex-1 flex-col gap-3 px-3 pb-[14px]"
          id="workspace"
        >
          <Button
            class="drawer-backdrop"
            id="drawer-backdrop"
            type="button"
            aria-label="Close lesson library"
            tabindex={-1}
          ></Button>
          <aside
            class="sidebar relative flex min-h-0 flex-col overflow-hidden border border-line bg-panel"
            id="sidebar"
            aria-label="Lesson library"
          ></aside>

          <section
            class="panel stage-panel"
            id="stage-panel"
            role="tabpanel"
            aria-labelledby={`view-tab-${props.selectedView()}`}
          >
            <div class="stage-head flex h-10 flex-none items-center justify-between gap-2 border-b border-line bg-[linear-gradient(180deg,color-mix(in_srgb,var(--panel-2)_65%,transparent),transparent)] pr-[9px] pl-[11px]">
              <Tabs
                class="contents"
                value={props.selectedView()}
                onValueChange={(value) => {
                  if (value === 'map' || value === 'diagram' || value === 'sequence')
                    props.onViewChange?.(value);
                }}
              >
                <TabsList
                  class="view-tabs flex min-w-0 items-center gap-[5px]"
                  id="view-tabs"
                  aria-label="Stage view"
                >
                  <TabsTab
                    class={viewTabClass}
                    type="button"
                    id="view-tab-map"
                    aria-controls="stage-panel"
                    value="map"
                    data-view="map"
                  >
                    <Icon name="layers" size={13} />
                    <span>MAP</span>
                  </TabsTab>
                  <TabsTab
                    class={viewTabClass}
                    type="button"
                    id="view-tab-diagram"
                    aria-controls="stage-panel"
                    value="diagram"
                    data-view="diagram"
                  >
                    <Icon name="network" size={13} />
                    <span>DIAGRAM</span>
                  </TabsTab>
                  <TabsTab
                    class={viewTabClass}
                    type="button"
                    id="view-tab-sequence"
                    aria-controls="stage-panel"
                    value="sequence"
                    data-view="sequence"
                  >
                    <Icon name="list" size={13} />
                    <span>SEQUENCE</span>
                  </TabsTab>
                </TabsList>
              </Tabs>
              <div class="stage-meta flex min-w-0 items-center gap-[7px] text-[8px] leading-[1.2] font-semibold tracking-[0.08em] whitespace-nowrap text-muted uppercase">
                <span
                  class="stage-fig max-w-[112px] overflow-hidden text-ellipsis font-bold text-[var(--gen)]"
                  id="stage-fig"
                >
                  FIG. —
                </span>
                <span class="stage-meta-divider h-[14px] w-px bg-line" aria-hidden="true"></span>
                <span class="stage-step-label text-muted" id="stage-step-label">
                  STEP 00 OF 00
                </span>
                <Button
                  class="icon-btn sm"
                  id="stage-focus-btn"
                  type="button"
                  aria-label="Diagram only"
                  aria-pressed="false"
                  title="Diagram only (D)"
                >
                  <Icon name="maximize" size={13} />
                </Button>
                <Button
                  class="icon-btn sm"
                  id="stage-fullscreen-btn"
                  type="button"
                  aria-label="Fullscreen"
                  title="Fullscreen (F)"
                >
                  <Icon name="fullscreen" size={13} />
                </Button>
              </div>
            </div>
            <div class="stage-body" id="stage-body">
              <div class="blueprint-grid" aria-hidden="true"></div>
              <div class="stage-hud pointer-events-none absolute inset-x-0 top-0 z-[6] flex h-8 items-center justify-between gap-[10px] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--diagram-bg)_94%,transparent),transparent)] px-3 text-[8px] leading-[1.2] font-semibold tracking-[0.11em] text-[var(--diagram-muted)] uppercase">
                <div class="hud-left flex min-w-0 items-center gap-[7px]">
                  <span class="hud-dot" aria-hidden="true"></span>
                  <span class="hud-cat font-bold text-[var(--gen)]" id="hud-category">
                    AMT
                  </span>
                  <span class="hud-sep text-strong" aria-hidden="true">
                    /
                  </span>
                  <span
                    class="hud-name overflow-hidden text-ellipsis whitespace-nowrap"
                    id="hud-lesson"
                  >
                    LESSON LIBRARY
                  </span>
                </div>
                <div class="hud-right flex-none tabular-nums text-[var(--diagram-muted)]">
                  <span
                    class="stage-overlay-status hidden flex-none items-center gap-[5px] rounded-[2px] border border-[color-mix(in_srgb,var(--warn)_44%,var(--diagram-border))] bg-[color-mix(in_srgb,var(--diagram-bg)_80%,transparent)] px-1.5 py-[3px] text-[7.5px] tracking-[0.08em] text-warn"
                    id="stage-status-pill"
                  ></span>
                  <span id="hud-step">00 / 00</span>
                </div>
              </div>
              <div class="diagram-host" id="diagram-host"></div>
              <div id="figure-tools" hidden></div>
              <div class="sequence-view" id="sequence-view" hidden></div>
              <div class="stage-empty" id="stage-empty" hidden></div>

              <div
                class="stage-controls"
                id="stage-controls"
                role="group"
                aria-label="Stage playback controls"
              >
                <Button
                  class="transport-btn icon-only"
                  type="button"
                  data-player-action="prev"
                  aria-label="Previous step"
                >
                  <Icon name="prev" size={13} />
                </Button>
                <Button
                  class="transport-btn primary"
                  type="button"
                  data-player-action="toggle-play"
                  aria-label="Play or pause"
                >
                  <span class="js-play-icon">
                    <Icon name="play" size={12} />
                  </span>
                  <span class="js-play-label">PLAY</span>
                </Button>
                <Button
                  class="transport-btn icon-only"
                  type="button"
                  data-player-action="next"
                  aria-label="Next step"
                >
                  <Icon name="next" size={13} />
                </Button>
                <Button
                  class="transport-btn icon-only"
                  type="button"
                  data-player-action="reset"
                  aria-label="Reset to first step"
                >
                  <Icon name="reset" size={13} />
                </Button>
                <Button
                  class="focus-speed inline-flex h-7 items-center px-[7px] text-[8.5px] font-bold tracking-[0.06em] text-muted"
                  type="button"
                  data-player-action="cycle-speed"
                  id="stage-speed-chip"
                  aria-label="Cycle playback speed"
                  title="Cycle speed ([ / ])"
                >
                  1×
                </Button>
                <Button
                  class="transport-btn"
                  type="button"
                  data-player-action="exit-focus"
                  aria-label="Exit diagram only mode"
                >
                  <Icon name="x" size={12} />
                  <span>EXIT</span>
                </Button>
              </div>
            </div>
            <div id="scenarios" role="group" aria-label="Run a scenario" hidden></div>
          </section>

          <aside class="panel overview-panel" id="overview-panel" aria-label="Lesson brief">
            <div class="overview-head flex h-10 flex-none items-center justify-between gap-2 border-b border-line px-[13px]">
              <h2 class="panel-heading">LESSON BRIEF</h2>
            </div>
            <div
              class="overview-body min-h-0 flex-1 overscroll-contain overflow-y-auto px-[13px] pt-[13px] pb-[18px]"
              id="overview-body"
            ></div>
          </aside>

          <section
            class="panel timeline-panel"
            id="timeline-panel"
            aria-label="Step timeline and playback controls"
          >
            <div class="timeline-head flex min-h-[42px] flex-none flex-wrap items-center justify-between gap-x-[10px] gap-y-1.5 border-b border-line py-1.5 pr-[9px] pl-[13px]">
              <div class="timeline-title-wrap flex min-w-0 items-center gap-[11px]">
                <h2 class="panel-heading timeline-title">
                  <Button
                    id="flow-toggle"
                    type="button"
                    aria-controls="timeline-table-wrap"
                    aria-expanded="false"
                  >
                    STEP FLOW <Icon name="chevronDown" size={14} />
                  </Button>
                </h2>
                <div class="timeline-legend" aria-hidden="true">
                  <span>
                    <span class="legend-dot" style={{ background: 'var(--accent)' }}></span>Active
                  </span>
                  <span>
                    <span class="legend-dot" style={{ background: 'var(--good)' }}></span>Done
                  </span>
                  <span>
                    <span class="legend-dot" style={{ background: 'var(--border-strong)' }}></span>
                    Up next
                  </span>
                  <span class="time-readout" id="time-readout">
                    0.0 / 0.0s
                  </span>
                </div>
              </div>
              <div
                class="transport ml-auto flex items-center gap-1"
                role="group"
                aria-label="Playback controls"
              >
                <div class="speed-wrap relative">
                  <Button
                    class="transport-btn"
                    id="speed-btn"
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded="false"
                    aria-controls="speed-menu"
                    title="Playback speed ([ / ])"
                  >
                    <span id="speed-label">1×</span>
                    <Icon name="chevronDown" size={11} />
                  </Button>
                  <div
                    class="speed-menu fixed top-0 left-0 z-[90] max-h-[min(300px,70dvh)] min-w-[132px] overflow-y-auto rounded-[3px] border border-strong bg-panel p-1 shadow-[0_16px_34px_-18px_rgba(var(--shadow),0.55)]"
                    id="speed-menu"
                    role="menu"
                    aria-label="Playback speed"
                    hidden
                  ></div>
                </div>
                <Button
                  class="transport-btn icon-only"
                  type="button"
                  data-player-action="prev"
                  aria-label="Previous step"
                  title="Previous step (←)"
                >
                  <Icon name="prev" size={13} />
                </Button>
                <Button
                  class="transport-btn primary"
                  id="play-btn"
                  type="button"
                  data-player-action="toggle-play"
                  aria-label="Play or pause"
                  title="Play or pause (Space)"
                >
                  <span class="js-play-icon">
                    <Icon name="play" size={12} />
                  </span>
                  <span class="js-play-label">PLAY</span>
                </Button>
                <Button
                  class="transport-btn"
                  type="button"
                  data-player-action="next"
                  aria-label="Next step"
                  title="Next step (→ or S)"
                >
                  STEP <Icon name="next" size={12} />
                </Button>
                <Button
                  class="transport-btn"
                  id="reset-btn"
                  type="button"
                  data-player-action="reset"
                  aria-label="Reset to first step"
                  title="Reset (R)"
                >
                  <Icon name="reset" size={12} />
                  <span>RESET</span>
                </Button>
              </div>
            </div>
            <div
              class="timeline-progress"
              id="timeline-progress"
              role="progressbar"
              aria-label="Step progress"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow="0"
            >
              <div class="timeline-progress-fill" id="progress-fill"></div>
            </div>
            <div
              class="timeline-table-wrap min-h-0 flex-1 overscroll-contain overflow-auto"
              id="timeline-table-wrap"
              hidden
            >
              <table class="timeline-table w-full table-fixed border-collapse text-[9.5px] text-muted">
                <thead>
                  <tr>
                    <th class="col-num" scope="col">
                      #
                    </th>
                    <th class="col-stage" scope="col">
                      Stage
                    </th>
                    <th scope="col">What happens</th>
                    <th class="col-ref" scope="col">
                      Source ref
                    </th>
                    <th class="col-time" scope="col">
                      Time
                    </th>
                  </tr>
                </thead>
                <tbody id="timeline-body"></tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      <div class="sr-only" id="live-region" aria-live="polite" aria-atomic="true"></div>

      <Dialog open={props.searchOpen()} onOpenChange={(open) => props.setSearchOpen(open)}>
        <DialogBackdrop />
        <DialogContent
          keepMounted
          class="w-[min(690px,calc(100vw-28px))] max-h-[86dvh] gap-0 overflow-hidden p-0 sm:max-h-[82dvh]"
          id="search-dialog"
          aria-labelledby="search-title"
          initialFocus="#search-input"
          finalFocus="#search-open"
        >
          <div class="dialog-head">
            <span class="search-field">
              <Icon name="search" size={17} />
              <input
                id="search-input"
                role="combobox"
                aria-autocomplete="list"
                aria-controls="search-results"
                aria-expanded={props.searchOpen() ? 'true' : 'false'}
                type="search"
                placeholder="Search lessons, steps, sources…"
                aria-label="Search lessons and steps"
                autocomplete="off"
                spellcheck={false}
              />
            </span>
            <span id="search-title" class="sr-only">
              Search Networking Primers
            </span>
            <DialogClose
              class="icon-btn sm dialog-close"
              id="search-close"
              type="button"
              aria-label="Close search"
            >
              <Icon name="x" size={14} />
            </DialogClose>
          </div>
          <div
            class="search-results min-h-20 flex-1 overscroll-contain overflow-y-auto p-[7px]"
            id="search-results"
            role="listbox"
            aria-label="Search results"
          ></div>
          <div class="dialog-foot">
            <span>
              <kbd class="kbd">↑</kbd>
              <kbd class="kbd">↓</kbd> navigate <kbd class="kbd">↵</kbd> open
            </span>
            <span id="search-count"></span>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={props.shortcutsOpen()} onOpenChange={(open) => props.setShortcutsOpen(open)}>
        <DialogBackdrop />
        <DialogContent
          keepMounted
          class="w-[min(680px,calc(100vw-28px))] max-h-[86dvh] gap-0 overflow-hidden p-0 sm:max-h-[82dvh]"
          id="shortcuts-dialog"
          aria-labelledby="shortcuts-title"
          initialFocus="content"
          finalFocus="#shortcuts-open"
        >
          <div class="dialog-head">
            <div>
              <h2 class="dialog-title" id="shortcuts-title">
                KEYBOARD SHORTCUTS
              </h2>
              <p class="dialog-sub">Drive Networking Primers without leaving the keyboard</p>
            </div>
            <DialogClose
              class="icon-btn sm dialog-close"
              id="shortcuts-close"
              type="button"
              aria-label="Close keyboard shortcuts"
            >
              <Icon name="x" size={14} />
            </DialogClose>
          </div>
          <div class="shortcuts-body min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-4">
            <div class="shortcut-groups mt-3 grid grid-cols-1 gap-x-[26px] gap-y-4">
              <For each={shortcutGroups}>
                {(group) => (
                  <section>
                    <h3 class="shortcut-group-title mb-[6px] border-b border-line pb-[5px] text-[8.5px] leading-[1.3] font-bold tracking-[0.1em] text-accent uppercase">
                      {group.title}
                    </h3>
                    <For each={group.rows}>
                      {([label, keys]) => (
                        <div class="shortcut-row flex items-center justify-between gap-3 border-b border-dotted border-b-[color-mix(in_srgb,var(--border)_64%,transparent)] py-[5px] text-[9.5px] leading-[1.45] text-muted">
                          <span>{label}</span>
                          <span class="shortcut-keys inline-flex flex-none items-center gap-1">
                            <For each={keys}>
                              {(key) =>
                                key === '–' || key === '/' ? (
                                  <span aria-hidden="true">{key}</span>
                                ) : (
                                  <kbd class="kbd">{key}</kbd>
                                )
                              }
                            </For>
                          </span>
                        </div>
                      )}
                    </For>
                  </section>
                )}
              </For>
            </div>
            <p class="shortcuts-tip mt-[13px] text-[8.5px] leading-[1.6] text-faint">
              Shortcuts pause while you type in a field or a dialog is open. Reduced motion is also
              detected from your system preference on first visit. Press <kbd class="kbd">?</kbd>{' '}
              any time to reopen this sheet.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
