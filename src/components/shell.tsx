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
                  class="size-8 p-0"
                  type="button"
                  data-player-action="prev"
                  aria-label="Previous step"
                >
                  <Icon name="prev" size={13} />
                </Button>
                <Button
                  class="h-8 gap-2 px-3"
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
                  class="size-8 p-0"
                  type="button"
                  data-player-action="next"
                  aria-label="Next step"
                >
                  <Icon name="next" size={13} />
                </Button>
                <Button
                  class="size-8 p-0"
                  type="button"
                  data-player-action="reset"
                  aria-label="Reset to first step"
                >
                  <Icon name="reset" size={13} />
                </Button>
                <Button
                  class="focus-speed h-8 px-2 text-sm"
                  type="button"
                  data-player-action="cycle-speed"
                  id="stage-speed-chip"
                  aria-label="Cycle playback speed"
                  title="Cycle speed ([ / ])"
                >
                  1×
                </Button>
                <Button
                  class="h-8 gap-2 px-3"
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
            <div class="flex h-12 flex-none items-center justify-between gap-3 border-b border-line px-4">
              <h2 class="m-0 text-base font-semibold">LESSON BRIEF</h2>
            </div>
            <div
              class="overview-body min-h-0 flex-1 overscroll-contain overflow-y-auto p-4"
              id="overview-body"
            ></div>
          </aside>

          <section
            class="panel timeline-panel min-w-0"
            id="timeline-panel"
            aria-label="Step timeline and playback controls"
          >
            <div class="timeline-head flex min-h-12 flex-none flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-2">
              <div class="flex min-w-0 items-center gap-4">
                <h2 class="m-0">
                  <Button
                    class="group h-auto gap-2 border-0 bg-transparent px-2 py-1 text-sm font-semibold hover:bg-panel2"
                    id="flow-toggle"
                    type="button"
                    aria-controls="timeline-table-wrap"
                    aria-expanded="false"
                  >
                    STEP FLOW
                    <Icon
                      class="transition-transform group-aria-expanded:rotate-180"
                      name="chevronDown"
                      size={14}
                    />
                  </Button>
                </h2>
                <div
                  class="timeline-legend hidden items-center gap-3 border-l border-line pl-3 text-xs text-muted min-[640px]:flex"
                  aria-hidden="true"
                >
                  <span class="inline-flex items-center gap-2">
                    <span class="size-2 rounded-full bg-accent"></span>Active
                  </span>
                  <span class="inline-flex items-center gap-2">
                    <span class="size-2 rounded-full bg-good"></span>Done
                  </span>
                  <span class="inline-flex items-center gap-2">
                    <span class="size-2 rounded-full bg-strong"></span>
                    Up next
                  </span>
                  <span
                    class="time-readout border-l border-line pl-3 tabular-nums"
                    id="time-readout"
                  >
                    0.0 / 0.0s
                  </span>
                </div>
              </div>
              <div
                class="transport ml-auto flex flex-wrap items-center gap-1 max-[639px]:ml-0 max-[639px]:w-full max-[639px]:justify-end"
                role="group"
                aria-label="Playback controls"
              >
                <div class="speed-wrap relative max-[639px]:mr-auto">
                  <Button
                    class="h-8 gap-2 px-3 text-sm"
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
                    class="speed-menu fixed top-0 left-0 z-[90] max-h-[min(300px,70dvh)] min-w-[132px] overflow-y-auto border border-line bg-panel p-1 shadow-lg"
                    id="speed-menu"
                    role="menu"
                    aria-label="Playback speed"
                    hidden
                  ></div>
                </div>
                <Button
                  class="size-8 p-0"
                  type="button"
                  data-player-action="prev"
                  aria-label="Previous step"
                  title="Previous step (←)"
                >
                  <Icon name="prev" size={13} />
                </Button>
                <Button
                  class="h-8 gap-2 px-3 max-[639px]:flex-1"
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
                  class="h-8 gap-2 px-3"
                  type="button"
                  data-player-action="next"
                  aria-label="Next step"
                  title="Next step (→ or S)"
                >
                  STEP <Icon name="next" size={12} />
                </Button>
                <Button
                  class="h-8 gap-2 px-3"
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
              class="timeline-progress relative h-1 flex-none overflow-hidden bg-accent/10"
              id="timeline-progress"
              role="progressbar"
              aria-label="Step progress"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow="0"
            >
              <div
                class="timeline-progress-fill absolute inset-0 origin-left bg-accent will-change-transform"
                id="progress-fill"
              ></div>
            </div>
            <div
              class="timeline-table-wrap min-h-0 flex-1 overscroll-contain overflow-auto"
              id="timeline-table-wrap"
              hidden
            >
              <table class="timeline-table w-full table-fixed border-collapse text-sm text-muted">
                <thead>
                  <tr>
                    <th
                      class="col-num sticky top-0 z-10 w-12 border-b border-line bg-panel px-3 py-2 text-left text-xs font-medium text-muted uppercase max-[639px]:w-9 max-[639px]:pl-2"
                      scope="col"
                    >
                      #
                    </th>
                    <th
                      class="col-stage sticky top-0 z-10 w-48 border-b border-line bg-panel px-3 py-2 text-left text-xs font-medium text-muted uppercase max-[639px]:w-[132px] max-[639px]:px-2"
                      scope="col"
                    >
                      Stage
                    </th>
                    <th
                      class="sticky top-0 z-10 border-b border-line bg-panel px-3 py-2 text-left text-xs font-medium text-muted uppercase max-[639px]:px-2"
                      scope="col"
                    >
                      What happens
                    </th>
                    <th
                      class="col-ref sticky top-0 z-10 w-40 border-b border-line bg-panel px-3 py-2 text-left text-xs font-medium text-muted uppercase max-[639px]:hidden"
                      scope="col"
                    >
                      Source ref
                    </th>
                    <th
                      class="col-time sticky top-0 z-10 w-20 border-b border-line bg-panel px-3 py-2 text-right text-xs font-medium text-muted uppercase max-[639px]:hidden"
                      scope="col"
                    >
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
          <div class="flex min-h-14 flex-none items-center gap-3 border-b border-line px-4 py-3">
            <div class="flex min-w-0 flex-1 items-center gap-3 text-muted">
              <Icon name="search" size={20} />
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
                class="min-w-0 flex-1 border-0 bg-transparent px-0 py-2 text-base text-ink outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-accent"
                spellcheck={false}
              />
            </div>
            <span id="search-title" class="sr-only">
              Search Networking Primers
            </span>
            <DialogClose
              class="ml-auto size-8 p-0"
              id="search-close"
              type="button"
              aria-label="Close search"
            >
              <Icon name="x" size={14} />
            </DialogClose>
          </div>
          <div
            class="search-results min-h-20 flex-1 overscroll-contain overflow-y-auto p-2"
            id="search-results"
            role="listbox"
            aria-label="Search results"
          ></div>
          <div class="flex flex-none flex-wrap items-center justify-between gap-3 border-t border-line bg-panel2 px-4 py-3 text-sm text-muted">
            <span class="inline-flex items-center gap-2">
              <kbd class="kbd inline-flex h-6 min-w-6 items-center justify-center border border-line bg-panel px-2 text-xs font-medium text-muted">
                ↑
              </kbd>
              <kbd class="kbd inline-flex h-6 min-w-6 items-center justify-center border border-line bg-panel px-2 text-xs font-medium text-muted">
                ↓
              </kbd>{' '}
              navigate{' '}
              <kbd class="kbd inline-flex h-6 min-w-6 items-center justify-center border border-line bg-panel px-2 text-xs font-medium text-muted">
                ↵
              </kbd>{' '}
              open
            </span>
            <span class="text-sm text-muted" id="search-count"></span>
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
          <div class="flex min-h-14 flex-none items-center gap-3 border-b border-line px-4 py-3">
            <div>
              <h2 class="m-0 text-lg font-semibold" id="shortcuts-title">
                KEYBOARD SHORTCUTS
              </h2>
              <p class="mt-1 text-sm text-muted">
                Drive Networking Primers without leaving the keyboard
              </p>
            </div>
            <DialogClose
              class="ml-auto size-8 p-0"
              id="shortcuts-close"
              type="button"
              aria-label="Close keyboard shortcuts"
            >
              <Icon name="x" size={14} />
            </DialogClose>
          </div>
          <div class="shortcuts-body min-h-0 flex-1 overflow-y-auto p-4">
            <div class="shortcut-groups mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <For each={shortcutGroups}>
                {(group) => (
                  <section>
                    <h3 class="shortcut-group-title mb-2 border-b border-line pb-2 text-xs font-semibold text-accent uppercase">
                      {group.title}
                    </h3>
                    <For each={group.rows}>
                      {([label, keys]) => (
                        <div class="shortcut-row flex items-center justify-between gap-3 border-b border-line py-2 text-sm leading-6 text-muted">
                          <span>{label}</span>
                          <span class="shortcut-keys inline-flex flex-none items-center gap-1">
                            <For each={keys}>
                              {(key) =>
                                key === '–' || key === '/' ? (
                                  <span aria-hidden="true">{key}</span>
                                ) : (
                                  <kbd class="kbd inline-flex h-6 min-w-6 items-center justify-center border border-line bg-panel px-2 text-xs font-medium text-muted">
                                    {key}
                                  </kbd>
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
            <p class="shortcuts-tip mt-4 text-sm leading-6 text-muted">
              Shortcuts pause while you type in a field or a dialog is open. Reduced motion is also
              detected from your system preference on first visit. Press{' '}
              <kbd class="kbd inline-flex h-6 min-w-6 items-center justify-center border border-line bg-panel px-2 text-xs font-medium text-muted">
                ?
              </kbd>{' '}
              any time to reopen this sheet.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
