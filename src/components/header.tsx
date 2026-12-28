import { Tabs, TabsList, TabsTab } from '@ui-sdk/solid/tabs';
import type { TrackId } from '../types';
import { Button } from '@ui-sdk/solid/button';
import { Icon } from './icon';

const iconButton =
  'inline-flex size-9 shrink-0 items-center justify-center border border-line bg-panel text-ink transition-colors hover:bg-panel2 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const trackButton =
  'min-w-[68px] px-3 py-2 text-xs font-medium text-muted hover:bg-panel2 hover:text-ink aria-selected:bg-accent aria-selected:text-accentink';

export function Header(props: {
  brandMark: string;
  selectedTrack: () => TrackId;
  onTrackChange?: (track: TrackId) => void;
}) {
  return (
    <header
      id="topbar"
      class="sticky top-0 z-30 flex min-h-16 flex-wrap items-center gap-x-3.5 gap-y-2 border-b border-line bg-canvas px-[18px] py-2"
    >
      <a
        id="brand-link"
        href="#/"
        aria-label="Networking Primers — reset to the first AMT lesson"
        class="inline-flex shrink-0 items-center gap-3 text-ink no-underline"
      >
        <span class="grid size-[38px] place-items-center" innerHTML={props.brandMark} />
        <span class="whitespace-nowrap text-lg font-medium tracking-tight">Networking Primers</span>
      </a>
      <span class="h-8 w-px shrink-0 bg-line" aria-hidden="true" />
      <Tabs
        class="contents"
        value={props.selectedTrack()}
        onValueChange={(value) => {
          if (value === 'amt' || value === 'dn') props.onTrackChange?.(value);
        }}
      >
        <TabsList
          class="flex shrink-0 items-center border border-line bg-panel p-0.5"
          aria-label="Course track"
        >
          <TabsTab
            class={trackButton}
            type="button"
            id="track-tab-amt"
            value="amt"
            data-track-tab="amt"
            aria-controls="workspace"
            title="Advanced Mobile Technologies"
          >
            AMT
          </TabsTab>
          <TabsTab
            class={trackButton}
            type="button"
            id="track-tab-dn"
            value="dn"
            data-track-tab="dn"
            aria-controls="workspace"
            title="Distributed Networks"
          >
            DN
          </TabsTab>
        </TabsList>
      </Tabs>
      <div class="ml-auto flex items-center gap-1.5">
        <Button
          id="search-open"
          class={`${iconButton} w-auto gap-2 px-2 text-muted`}
          type="button"
          aria-label="Search lessons and steps"
          aria-haspopup="dialog"
        >
          <Icon name="search" size={15} />
          <span class="hidden whitespace-nowrap md:inline">Search lessons &amp; steps</span>
          <kbd class="hidden font-mono text-xs sm:inline">⌘K</kbd>
        </Button>
        <Button
          id="library-toggle"
          class={iconButton}
          type="button"
          aria-label="Toggle lesson library"
          aria-pressed="false"
          title="Lesson library (L)"
        >
          <Icon name="panelLeft" />
        </Button>
        <Button
          id="shortcuts-open"
          class={`${iconButton} hidden sm:inline-flex`}
          type="button"
          aria-label="Keyboard shortcuts"
          aria-haspopup="dialog"
          title="Keyboard shortcuts (?)"
        >
          <Icon name="keyboard" />
        </Button>
        <Button
          id="theme-toggle"
          class={iconButton}
          type="button"
          aria-label="Switch colour theme"
          title="Light or dark theme (T)"
        >
          <Icon name="moon" />
        </Button>
      </div>
    </header>
  );
}
