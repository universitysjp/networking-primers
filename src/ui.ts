import { render } from '@solidjs/web';
import { createSignal } from 'solid-js';
import { Shell } from './components/shell';
import type { Lesson, TrackId, ViewMode } from './types';

export const BRAND_MARK = `
<svg width="38" height="38" viewBox="0 0 38 38" fill="none" aria-hidden="true" focusable="false">
  <path d="M19 2.6 33.2 10.8v16.4L19 35.4 4.8 27.2V10.8Z" stroke="var(--accent)" stroke-width="1.5"/>
  <path d="M19 8.2 28.5 13.7v10.6L19 29.8 9.5 24.3V13.7Z" fill="color-mix(in srgb, var(--accent) 11%, transparent)" stroke="var(--accent)" stroke-width="1.1"/>
  <path d="M19 25.2V15.6" stroke="var(--accent)" stroke-width="1.7" stroke-linecap="round"/>
  <circle cx="19" cy="14.4" r="1.9" fill="var(--warn)"/>
  <path d="M14.3 13.2a6.6 6.6 0 0 1 9.4 0M11.5 10.5a10.5 10.5 0 0 1 15 0" stroke="var(--warn)" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M9.5 27.2 19 22l9.5 5.2M6 9.5h4M28 28.5h4M6 28.5h3M29 9.5h3" stroke="var(--accent)" stroke-width="1" opacity=".55"/>
</svg>`;

const [selectedTrack, setSelectedTrack] = createSignal<TrackId>('amt');
const [selectedView, setSelectedView] = createSignal<ViewMode>('map');
const [searchOpen, setSearchOpen] = createSignal(false);
const [shortcutsOpen, setShortcutsOpen] = createSignal(false);
export {
  setSelectedTrack,
  setSelectedView,
  searchOpen,
  setSearchOpen,
  shortcutsOpen,
  setShortcutsOpen,
};

export function mountShell(
  root: HTMLElement,
  callbacks: {
    onTrackChange?: (track: TrackId) => void;
    onViewChange?: (view: ViewMode) => void;
  } = {},
): void {
  render(
    () =>
      Shell({
        brandMark: BRAND_MARK,
        selectedTrack,
        selectedView,
        searchOpen,
        setSearchOpen,
        shortcutsOpen,
        setShortcutsOpen,
        ...callbacks,
      }),
    root,
  );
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

export interface OverviewOptions {
  track: TrackId;
  lesson: Lesson | null;
  stepIndex: number;
  dnStatus: 'idle' | 'loading' | 'ready' | 'missing' | 'empty' | 'invalid';
  dnSkipped?: number;
  moduleStatuses?: Record<string, ModuleStatus>;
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
