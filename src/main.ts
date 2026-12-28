import { SpeedMenu, StageEmpty } from './components/states';
import { Overview } from './components/overview';
import { Sidebar } from './components/sidebar';
import { render } from '@solidjs/web';
import { SearchResults, Sequence, TimelineRows } from './components/dynamic';
import './styles.css';
import { loadAmtLessons } from '../amt/index.js';
import { guidedLesson, type Guide } from './guides';
import { icon } from './icons';
import { maps, mountMap } from './maps/map';
import { inspectDiagram } from './maps/components/diagram';
import { mountZoomControls, zoomControls, type ZoomAction } from './maps/components/zoom';
import { StepPlayer, type PlayerChangeReason } from './player';
import { scenarioControls } from './scenarios';
import type { Lesson, LessonCleanup, ThemeName, TrackId, ViewMode } from './types';
import * as UI from './ui';
import {
  buildHash,
  categoryOf,
  clamp,
  formatSeconds,
  formatSpeed,
  formatStepLabel,
  normalizeLessons,
  pad2,
  parseHash,
  readPersisted,
  SPEED_OPTIONS,
  writePersisted,
  type PersistedState,
} from './util';

type DnStatus = 'idle' | 'loading' | 'ready' | 'missing' | 'empty' | 'invalid';

const DIAGRAM_TOKENS: Record<ThemeName, Record<string, string>> = {
  light: {
    '--bg': '#f6f9ff',
    '--panel': '#ffffff',
    '--text': '#0a2a6b',
    '--muted': '#5a739f',
    '--border': '#b9cbea',
    '--accent': '#1847cf',
    '--good': '#087f55',
    '--warn': '#a86700',
    '--grid-major': 'rgba(24, 71, 207, 0.09)',
    '--grid-minor': 'rgba(24, 71, 207, 0.045)',
  },
  dark: {
    '--bg': '#081428',
    '--panel': '#0d1c39',
    '--text': '#e9f2ff',
    '--muted': '#9ab1d8',
    '--border': '#2b446f',
    '--accent': '#72adff',
    '--good': '#46d7a2',
    '--warn': '#ffc857',
    '--grid-major': 'rgba(114, 173, 255, 0.12)',
    '--grid-minor': 'rgba(114, 173, 255, 0.055)',
  },
};

const GEN_ACCENTS: Record<ThemeName, Record<string, string>> = {
  light: {
    EVO: '#315f93',
    '2G': '#a86200',
    '3G': '#067b74',
    '4G': '#1847cf',
    '5G': '#5f44cc',
    DN: '#1847cf',
  },
  dark: {
    EVO: '#9dbbe2',
    '2G': '#ffc35c',
    '3G': '#4bd8cb',
    '4G': '#79b0ff',
    '5G': '#b6a3ff',
    DN: '#72adff',
  },
};

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Networking Primers root element #app was not found');
const appRoot: HTMLElement = root;
UI.mountShell(appRoot);

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing shell element #${id}`);
  return element as T;
}

const mountedViews = new WeakMap<HTMLElement, () => void>();
function renderView(element: HTMLElement, view: () => import('@solidjs/web').JSX.Element): void {
  mountedViews.get(element)?.();
  element.replaceChildren();
  mountedViews.set(element, render(view, element));
}

const shell = byId('shell');
const sidebar = byId('sidebar');
const diagramHost = byId('diagram-host');
const figureTools = byId('figure-tools');
let figureZoom = 1;
let figureZoomControls: ReturnType<typeof mountZoomControls> | undefined;
function zoomFigure(action: ZoomAction): void {
  const next = action === 'fit' ? 1 : clamp(figureZoom * (action === 'in' ? 1.5 : 1 / 1.5), 1, 4);
  const ratio = next / figureZoom;
  const x =
    (diagramHost.scrollLeft + diagramHost.clientWidth / 2) * ratio - diagramHost.clientWidth / 2;
  const y =
    (diagramHost.scrollTop + diagramHost.clientHeight / 2) * ratio - diagramHost.clientHeight / 2;
  figureZoom = next;
  diagramHost.style.setProperty('--figure-zoom', String(next));
  diagramHost.scrollTo(x, y);
}
const sequenceView = byId('sequence-view');
const stageEmpty = byId('stage-empty');
const stagePanel = byId('stage-panel');
const overviewBody = byId('overview-body');
const timelineBody = byId('timeline-body');
const timelineWrap = byId('timeline-table-wrap');
const progressBar = byId('timeline-progress');
const progressFill = byId('progress-fill');
const speedBtn = byId('speed-btn');
const speedMenu = byId('speed-menu');
const speedLabel = byId('speed-label');
const stageSpeedChip = byId('stage-speed-chip');
const liveRegion = byId('live-region');
const searchDialog = byId<HTMLDialogElement>('search-dialog');
const searchInput = byId<HTMLInputElement>('search-input');
const searchResultsEl = byId('search-results');
const searchCountEl = byId('search-count');
const shortcutsDialog = byId<HTMLDialogElement>('shortcuts-dialog');
const themeToggle = byId('theme-toggle');
const libraryToggle = byId('library-toggle');
const timeReadout = byId('time-readout');

const persisted = readPersisted();
let theme: ThemeName =
  persisted.theme ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
let motionUserSet = typeof persisted.reducedMotion === 'boolean';
const initialReduced =
  persisted.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const initialSpeed = persisted.speed ?? 1;
const lastByTrack: NonNullable<PersistedState['last']> = { ...persisted.last };
// The earlier step numbers predate the introductory paths. Reopen those lessons
// at the overview once, keeping theme, speed, motion and track preferences.
if (!persisted.guided) {
  for (const position of Object.values(lastByTrack)) position.stepIndex = 0;
}

const lessonStore: Record<TrackId, Lesson[]> = { amt: [], dn: [] };
let amtStatuses: Record<string, UI.ModuleStatus> = {};
let track: TrackId = 'amt';
let collapsed = false;
let lastContentKey: string | null = null;
let lastLessonKey = '';
let view: ViewMode = 'map';
let networkMap: ReturnType<typeof mountMap> | undefined;
let mapScene: (typeof maps)[string][number] | undefined;
let mapReduced = false;
let focus = false;
let libraryHidden = false;
let libraryOpen = false;
let activeLessonId: string | null = null;
let dnStatus: DnStatus = 'idle';
let dnSkipped = 0;
let dnPromise: Promise<void> | null = null;
let pendingDn: { lessonId?: string; stepIndex?: number } | null = null;
let speedMenuOpen = false;

let currentCleanup: LessonCleanup | undefined;

function storeCurrent(): void {
  const lesson = player.lesson;
  if (!lesson) return;
  lastByTrack[track] = { lessonId: lesson.id, stepIndex: player.stepIndex };
}

function persist(): void {
  storeCurrent();
  const payload: PersistedState = {
    guided: true,
    theme,
    speed: player.speed,
    last: lastByTrack,
  };
  if (motionUserSet) payload.reducedMotion = player.reducedMotion;
  writePersisted(payload);
}

const player = new StepPlayer(
  {
    onChange: (reason) => syncAll(reason),
    onProgress: (progress, elapsed, duration) => paintProgress(progress, elapsed, duration),
  },
  {},
);
player.speed = initialSpeed;
player.reducedMotion = initialReduced;
const paintScenarios = scenarioControls(byId('scenarios'), (index) =>
  player.goToStep(index, { runOnce: true }),
);

/* ------------------------------------------------------------------ */
/* Theme + diagram tokens                                              */
/* ------------------------------------------------------------------ */

function applyTheme(): void {
  document.documentElement.dataset.theme = theme;
  shell.dataset.theme = theme;
  themeToggle.innerHTML = icon(theme === 'light' ? 'moon' : 'sun', 16);
  const next = theme === 'light' ? 'dark' : 'light';
  themeToggle.setAttribute('aria-label', `Switch to ${next} theme`);
  themeToggle.title = `Switch to ${next} theme (T)`;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'light' ? '#edf3fc' : '#060f1f';
}

function currentGen(lesson: Lesson | null): string {
  if (track === 'dn') return 'DN';
  if (!lesson) return 'EVO';
  const cat = categoryOf(lesson, 'amt');
  return ['2G', '3G', '4G', '5G'].includes(cat) ? cat : 'EVO';
}

function applyDiagramTokens(lesson: Lesson | null): void {
  const gen = currentGen(lesson);
  const base = DIAGRAM_TOKENS[theme];
  const fallbackAccent = base['--accent'] || '#1847cf';
  const customAccent =
    typeof lesson?.accent === 'string' && lesson.accent.trim() ? lesson.accent.trim() : '';
  const accent =
    track === 'dn'
      ? customAccent || fallbackAccent
      : customAccent || GEN_ACCENTS[theme][gen] || fallbackAccent;
  const tokens = {
    ...base,
    '--accent': accent,
    '--diagram-bg': base['--bg'] ?? '#f6f9ff',
    '--diagram-panel': base['--panel'] ?? '#ffffff',
    '--diagram-text': base['--text'] ?? '#0a2a6b',
    '--diagram-muted': base['--muted'] ?? '#5a739f',
    '--diagram-border': base['--border'] ?? '#b9cbea',
    '--diagram-accent': accent,
  };
  for (const [key, value] of Object.entries(tokens)) {
    diagramHost.style.setProperty(key, value);
  }
  for (const key of [
    '--diagram-bg',
    '--diagram-panel',
    '--diagram-text',
    '--diagram-muted',
    '--diagram-border',
    '--diagram-accent',
  ]) {
    stagePanel.style.setProperty(key, tokens[key as keyof typeof tokens] ?? '');
  }
}

function toggleTheme(): void {
  theme = theme === 'light' ? 'dark' : 'light';
  applyTheme();
  persist();
  syncAll('ui');
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

function cleanupCurrent(): void {
  networkMap?.destroy();
  networkMap = undefined;
  mapScene = undefined;
  if (currentCleanup) {
    try {
      currentCleanup();
    } catch (error) {
      console.warn('[atlas] diagram cleanup failed', error);
    }
    currentCleanup = undefined;
  }
  diagramHost.innerHTML = '';
  mountedViews.get(sequenceView)?.();
  mountedViews.delete(sequenceView);
  sequenceView.replaceChildren();
}

function setLive(message: string): void {
  liveRegion.textContent = '';
  window.setTimeout(() => {
    liveRegion.textContent = message;
  }, 30);
}

function paintProgress(progress: number, elapsed: number, duration: number): void {
  const safeProgress = clamp(progress, 0, 1);
  networkMap?.paint(safeProgress);
  progressFill.style.transform = `scaleX(${safeProgress.toFixed(4)})`;
  progressFill.classList.toggle('is-playing', player.playing);
  progressBar.setAttribute('aria-valuenow', String(Math.round(safeProgress * 100)));
  timeReadout.textContent = `${formatSeconds(elapsed)} / ${formatSeconds(duration)}`;
}

function paintPlayButtons(): void {
  const hasLesson = Boolean(player.lesson);
  const atEnd = hasLesson && player.stepIndex >= player.stepCount - 1 && player.progress >= 0.999;
  const label = player.playing ? 'PAUSE' : atEnd ? 'REPLAY' : 'PLAY';
  const iconMarkup = icon(player.playing ? 'pause' : 'play', 12);
  document.querySelectorAll<HTMLElement>('.js-play-icon').forEach((el) => {
    el.innerHTML = iconMarkup;
  });
  document.querySelectorAll<HTMLElement>('.js-play-label').forEach((el) => {
    el.textContent = label;
  });
  document
    .querySelectorAll<HTMLButtonElement>('[data-player-action="toggle-play"]')
    .forEach((btn) => {
      btn.setAttribute(
        'aria-label',
        `${label === 'PLAY' ? 'Play' : label === 'PAUSE' ? 'Pause' : 'Replay'} step`,
      );
      btn.disabled = !hasLesson;
    });
  const prevDisabled = !hasLesson || (player.stepIndex === 0 && player.elapsed <= 0);
  const nextDisabled = !hasLesson || player.stepIndex >= player.stepCount - 1;
  document.querySelectorAll<HTMLButtonElement>('[data-player-action="prev"]').forEach((btn) => {
    btn.disabled = prevDisabled;
  });
  document.querySelectorAll<HTMLButtonElement>('[data-player-action="next"]').forEach((btn) => {
    btn.disabled = nextDisabled;
  });
  document.querySelectorAll<HTMLButtonElement>('[data-player-action="reset"]').forEach((btn) => {
    btn.disabled = !hasLesson;
  });
  document
    .querySelectorAll<HTMLButtonElement>('[data-player-action="cycle-speed"]')
    .forEach((btn) => {
      btn.disabled = !hasLesson;
    });
}

interface SidebarRenderOptions {
  contentChanged?: boolean;
  preserveAnchor?: boolean;
}

function findLessonItem(list: HTMLElement, lessonId: string): HTMLElement | null {
  return list.querySelector<HTMLElement>(`[data-lesson-item="${CSS.escape(lessonId)}"]`);
}

function lessonRowOffsetInList(list: HTMLElement, lessonId: string): number | null {
  const row = findLessonItem(list, lessonId)?.querySelector<HTMLElement>('.lesson-row');
  if (!row) return null;
  return row.getBoundingClientRect().top - list.getBoundingClientRect().top;
}

function revealCurrentSidebarItem(list: HTMLElement): void {
  let target: HTMLElement | null = null;
  if (!collapsed) {
    target = list.querySelector<HTMLElement>('.step-link[aria-current="step"]');
  }
  target ??= list.querySelector<HTMLElement>('.lesson-row[aria-current="true"]');
  if (!target) return;
  const listRect = list.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const margin = 8;
  if (targetRect.top < listRect.top + margin) {
    list.scrollTop -= listRect.top + margin - targetRect.top;
  } else if (targetRect.bottom > listRect.bottom - margin) {
    list.scrollTop += targetRect.bottom - (listRect.bottom - margin);
  }
}

function paintMotionToggle(): void {
  const motionBtn = document.getElementById('motion-toggle');
  if (!motionBtn) return;
  motionBtn.setAttribute('aria-pressed', String(player.reducedMotion));
  motionBtn.title = player.reducedMotion
    ? 'Reduced motion is on — click or press M to allow animation'
    : 'Reduced motion is off — click or press M to reduce animation';
  const label = motionBtn.querySelector('.js-motion-label');
  if (label) label.textContent = player.reducedMotion ? 'MOTION REDUCED' : 'MOTION ON';
}

function renderSidebar(options: SidebarRenderOptions = {}): void {
  const lessons = lessonStore[track];
  const previousList = document.getElementById('lesson-list');
  const scrollTop = previousList?.scrollTop ?? 0;
  const anchorOffset =
    options.preserveAnchor && previousList && activeLessonId
      ? lessonRowOffsetInList(previousList, activeLessonId)
      : null;
  const focusState = captureSidebarFocus();

  renderView(sidebar, () =>
    Sidebar({
      track,
      lessons,
      collapsed,
      activeLessonId,
      stepIndex: player.stepIndex,
      dnStatus,
      dnSkipped,
      moduleStatuses: amtStatuses,
    }),
  );
  paintMotionToggle();
  const newList = document.getElementById('lesson-list');
  if (newList) {
    newList.scrollTop = scrollTop;
    if (anchorOffset !== null && activeLessonId) {
      const nextOffset = lessonRowOffsetInList(newList, activeLessonId);
      if (nextOffset !== null) newList.scrollTop += nextOffset - anchorOffset;
    } else if (options.contentChanged) {
      revealCurrentSidebarItem(newList);
    }
  }
  restoreSidebarFocus(focusState);
}

function toggleLessonCollapsed(): void {
  collapsed = !collapsed;
  renderSidebar({ preserveAnchor: true });
}

interface SidebarFocusState {
  kind: 'lesson' | 'step' | 'motion' | 'close';
  lessonId?: string;
  step?: string;
}

function captureSidebarFocus(): SidebarFocusState | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !sidebar.contains(active)) return null;
  if (active.id === 'motion-toggle') return { kind: 'motion' };
  if (active.id === 'sidebar-close') return { kind: 'close' };
  if (active.classList.contains('step-link')) {
    return {
      kind: 'step',
      lessonId: active.dataset.lessonId,
      step: active.dataset.step,
    };
  }
  if (active.classList.contains('lesson-row')) {
    return { kind: 'lesson', lessonId: active.dataset.lessonId };
  }
  return null;
}

function restoreSidebarFocus(state: SidebarFocusState | null): void {
  if (!state) return;
  let selector: string | null = null;
  if (state.kind === 'motion') selector = '#motion-toggle';
  else if (state.kind === 'close') selector = '#sidebar-close';
  else if (state.kind === 'step') {
    selector = `.step-link[data-lesson-id="${CSS.escape(state.lessonId ?? '')}"][data-step="${CSS.escape(state.step ?? '0')}"]`;
  } else if (state.kind === 'lesson') {
    selector = `.lesson-row[data-lesson-id="${CSS.escape(state.lessonId ?? '')}"]`;
  }
  if (!selector) return;
  sidebar.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
}

function paintStageAndOverview(
  lesson: Lesson | null,
  stepIndex: number,
  contentChanged: boolean,
): void {
  const cat = lesson ? categoryOf(lesson, track) : track === 'dn' ? 'DN' : 'AMT';
  const allIndex = lesson ? lessonStore[track].findIndex((item) => item.id === lesson.id) : -1;
  paintScenarios(lesson, stepIndex);

  byId('stage-fig').textContent = lesson
    ? (lesson.figure ??
      (track === 'dn' ? `DN-${pad2(allIndex + 1)}` : `FIG. ${cat}-${pad2(allIndex + 1)}`))
    : 'FIG. —';
  byId('stage-step-label').textContent = lesson
    ? formatStepLabel(stepIndex, lesson.steps.length)
    : 'NO LESSON';
  byId('hud-category').textContent = track === 'dn' ? 'DN' : cat;
  byId('hud-lesson').textContent = lesson
    ? view === 'map'
      ? (lesson.steps[stepIndex]?.title ?? lesson.title)
      : lesson.title
    : 'LESSON LIBRARY';
  byId('hud-step').textContent = lesson
    ? `${pad2(stepIndex + 1)} / ${pad2(lesson.steps.length)}`
    : '00 / 00';

  const statusPill = byId('stage-status-pill');
  const pillText = player.reducedMotion
    ? 'REDUCED MOTION'
    : view === 'sequence'
      ? 'SEQUENCE TRACE'
      : '';
  statusPill.textContent = pillText;
  statusPill.classList.toggle('is-visible', Boolean(pillText));

  // Keep the viewport and packet position when pausing, changing speed or theme.
  const figure = lesson ? (lesson.scenes ?? maps[lesson.id])?.[stepIndex] : undefined;
  const scene = view === 'map' ? figure : undefined;
  const showFigureTools = Boolean(lesson && view === 'diagram');
  if (figureTools.hidden === showFigureTools) {
    figureTools.hidden = !showFigureTools;
    figureZoomControls?.destroy();
    figureZoomControls = undefined;
    figureTools.innerHTML = showFigureTools ? zoomControls('diagram') : '';
    if (showFigureTools) {
      figureZoomControls = mountZoomControls(figureTools, 'diagram', zoomFigure);
    }
  }
  if (contentChanged || !scene || mapScene !== scene || mapReduced !== player.reducedMotion)
    cleanupCurrent();
  if (!lesson) {
    diagramHost.hidden = true;
    sequenceView.hidden = true;
    stageEmpty.hidden = false;
    renderView(stageEmpty, () =>
      StageEmpty({ track, dnStatus, dnSkipped, moduleStatuses: amtStatuses }),
    );
  } else {
    stageEmpty.hidden = true;
    mountedViews.get(stageEmpty)?.();
    mountedViews.delete(stageEmpty);
    stageEmpty.replaceChildren();
    if (view !== 'sequence') {
      diagramHost.hidden = false;
      sequenceView.hidden = true;
      try {
        if (scene) {
          networkMap ??= mountMap(diagramHost, scene, player.reducedMotion, (ms) => {
            if (player.baseDuration === ms) return;
            player.setBaseDuration(ms);
            const time = timelineBody.querySelector('.is-current .row-time');
            if (time) time.textContent = formatSeconds(player.duration);
            timeReadout.textContent = `${formatSeconds(player.elapsed)} / ${formatSeconds(player.duration)}`;
            renderView(speedMenu, () =>
              SpeedMenu({ currentSpeed: player.speed, baseMs: player.baseDuration }),
            );
          });
          mapScene = scene;
          mapReduced = player.reducedMotion;
        } else {
          const cleanup = lesson.render(diagramHost, stepIndex, {
            ...player.getOptions(),
            progress: player.progress,
            setBaseDuration: (ms) => player.setBaseDuration(ms),
          });
          const stopInspection = figure && inspectDiagram(diagramHost, figure);
          // Remount with the same playhead when the fitted SVG changes size.
          // CSS zoom is a transform, so manual zoom leaves timing alone.
          const { clientWidth, clientHeight } = diagramHost;
          const resize = new ResizeObserver(() => {
            if (
              diagramHost.clientWidth !== clientWidth ||
              diagramHost.clientHeight !== clientHeight
            )
              paintStageAndOverview(lesson, stepIndex, false);
          });
          resize.observe(diagramHost);
          currentCleanup = () => {
            resize.disconnect();
            stopInspection?.();
            if (typeof cleanup === 'function') cleanup();
          };
        }
      } catch (error) {
        console.error('[atlas] lesson render failed', error);
        diagramHost.innerHTML = `<div class="empty-card"><div class="empty-mark">${icon('info', 18)}</div><p class="empty-kicker">DIAGRAM ERROR</p><h3 class="empty-title">This step could not render</h3><p class="empty-text">The lesson renderer threw an error: ${escapeForDisplay(error instanceof Error ? error.message : String(error))}</p></div>`;
      }
    } else {
      diagramHost.hidden = true;
      sequenceView.hidden = false;
      renderView(sequenceView, () =>
        Sequence({ lesson, stepIndex, category: cat, durationMs: player.duration }),
      );
      const rail = sequenceView.querySelector<HTMLElement>('.seq-rail');
      const active = rail?.querySelector<HTMLElement>('.is-current');
      if (rail && active)
        rail.scrollLeft =
          active.offsetLeft - rail.offsetLeft - (rail.clientWidth - active.offsetWidth) / 2;
    }
  }

  // Overview
  const ovScroll = contentChanged ? 0 : overviewBody.scrollTop;
  const expanded = Array.from(overviewBody.querySelectorAll('details'), (el) => el.open);
  renderView(overviewBody, () =>
    Overview({
      track,
      lesson,
      stepIndex,
      dnStatus,
      dnSkipped,
      moduleStatuses: amtStatuses,
    }),
  );
  if (!contentChanged)
    overviewBody.querySelectorAll('details').forEach((el, i) => {
      el.open = !!expanded[i];
    });
  overviewBody.scrollTop = ovScroll;

  // Timeline table
  const previousTimelineScroll = timelineWrap.scrollTop;
  renderView(timelineBody, () => TimelineRows({ lesson, stepIndex, speed: player.speed }));
  timelineWrap.scrollTop = previousTimelineScroll;
  if (lesson) {
    // scroll active row into view inside the timeline body only
    const row = timelineBody.querySelector<HTMLElement>('tr.is-current');
    if (row) {
      const wrapRect = timelineWrap.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      const headerOffset = 26;
      if (rowRect.top < wrapRect.top + headerOffset) {
        timelineWrap.scrollTop -= wrapRect.top + headerOffset - rowRect.top;
      } else if (rowRect.bottom > wrapRect.bottom) {
        timelineWrap.scrollTop += rowRect.bottom - wrapRect.bottom + 2;
      }
    }
  }

  // Speed menu + labels
  speedLabel.textContent = formatSpeed(player.speed);
  stageSpeedChip.textContent = formatSpeed(player.speed);
  renderView(speedMenu, () =>
    SpeedMenu({ currentSpeed: player.speed, baseMs: player.baseDuration }),
  );
  paintPlayButtons();
  paintProgress(player.progress, player.elapsed, player.duration);
}

function escapeForDisplay(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[char] ?? char;
  });
}

function syncAll(reason: PlayerChangeReason | 'ui'): void {
  if (
    view !== 'diagram' ||
    reason === 'lesson' ||
    reason === 'step' ||
    reason === 'auto' ||
    reason === 'reset'
  ) {
    figureZoom = 1;
    diagramHost.style.removeProperty('--figure-zoom');
    diagramHost.scrollTo(0, 0);
  }
  if (reason === 'reset' && networkMap) cleanupCurrent();
  const lesson = player.lesson;
  if (lesson) activeLessonId = lesson.id;
  const lessonKey = `${track}:${lesson?.id ?? ''}`;
  if (lessonKey !== lastLessonKey) {
    collapsed = false;
    lastLessonKey = lessonKey;
  }
  const contentKey = `${lessonKey}:${player.stepIndex}`;
  const contentChanged = contentKey !== lastContentKey;
  lastContentKey = contentKey;
  const gen = currentGen(lesson);
  shell.dataset.track = track;
  shell.dataset.gen = gen;
  shell.dataset.view = view;
  shell.dataset.theme = theme;
  shell.dataset.playing = String(player.playing);
  shell.dataset.reduced = String(player.reducedMotion);

  applyDiagramTokens(lesson);

  // Topbar state
  document.querySelectorAll<HTMLButtonElement>('[data-track-tab]').forEach((tab) => {
    tab.setAttribute('aria-selected', String(tab.dataset.trackTab === track));
  });

  // Library toggle state
  const isDrawerViewport = window.matchMedia('(max-width: 1239px)').matches;
  libraryToggle.setAttribute(
    'aria-pressed',
    String(isDrawerViewport ? libraryOpen : libraryHidden),
  );

  // Sidebar
  renderSidebar({ contentChanged });

  // View tabs and focus buttons
  document.querySelectorAll<HTMLButtonElement>('#view-tabs [data-view]').forEach((tab) => {
    tab.setAttribute('aria-selected', String(tab.dataset.view === view));
  });
  const focusBtn = byId('stage-focus-btn');
  focusBtn.setAttribute('aria-pressed', String(focus));
  focusBtn.setAttribute('aria-label', focus ? 'Exit diagram only' : 'Diagram only');
  focusBtn.title = focus ? 'Exit diagram only (D / Esc)' : 'Diagram only (D)';

  paintStageAndOverview(lesson, player.stepIndex, contentChanged);
  if (reason === 'playing' || reason === 'motion') paintPlayButtons();
  paintProgress(player.progress, player.elapsed, player.duration);

  // Persist + URL
  if (lesson) {
    lastByTrack[track] = { lessonId: lesson.id, stepIndex: player.stepIndex };
    persist();
    const hash = buildHash(track, lesson.id, player.stepIndex);
    if (window.location.hash !== hash) {
      window.history.replaceState(null, '', hash);
    }
    const brandLink = byId<HTMLAnchorElement>('brand-link');
    const firstAmt = lessonStore.amt[0];
    if (firstAmt) brandLink.href = buildHash('amt', firstAmt.id, 0);
  } else {
    const targetHash = track === 'dn' ? '#/dn' : '';
    if (
      targetHash &&
      window.location.hash !== targetHash &&
      window.location.hash !== `${targetHash}/`
    ) {
      window.history.replaceState(null, '', targetHash);
    }
  }

  // Screen reader announcement on content navigation only
  if (
    reason === 'lesson' ||
    reason === 'step' ||
    reason === 'auto' ||
    reason === 'reset' ||
    reason === 'unload'
  ) {
    if (lesson) {
      const step = lesson.steps[player.stepIndex];
      setLive(
        `${track === 'amt' ? 'AMT track' : 'DN track'}. ${lesson.title}. ${formatStepLabel(player.stepIndex, lesson.steps.length)}. ${step?.title ?? ''}.`,
      );
    } else {
      setLive(track === 'dn' ? 'DN track. No lesson loaded yet.' : 'No lesson loaded.');
    }
  }
}

/* ------------------------------------------------------------------ */
/* Lesson + track navigation                                           */
/* ------------------------------------------------------------------ */

function selectLessonById(lessonId: string, stepIndex: number): boolean {
  const list = lessonStore[track];
  const lesson = list.find((item) => item.id === lessonId) ?? list[0];
  if (!lesson) return false;
  const step = clamp(Math.floor(stepIndex), 0, lesson.steps.length - 1);
  if (player.lesson === lesson) {
    if (player.stepIndex === step) {
      if (player.playing) player.pause();
      else syncAll('ui');
      return true;
    }
    player.goToStep(step);
    return true;
  }
  activeLessonId = lesson.id;
  lastByTrack[track] = { lessonId: lesson.id, stepIndex: step };
  collapsed = false;
  player.setLesson(lesson, step);
  return true;
}

function switchTrack(nextTrack: TrackId): void {
  if (nextTrack === track) return;
  storeCurrent();
  exitFocusMode(false);
  closeLibrary();
  closeSpeedMenu();
  track = nextTrack;
  cleanupCurrent();

  if (nextTrack === 'amt') {
    const saved = lastByTrack.amt;
    const list = lessonStore.amt;
    const target =
      saved && list.some((item) => item.id === saved.lessonId) ? saved.lessonId : list[0]?.id;
    if (target) selectLessonById(target, saved?.stepIndex ?? 0);
    else {
      player.unload();
      syncAll('ui');
    }
    return;
  }

  // DN track
  pendingDn = lastByTrack.dn ? { ...lastByTrack.dn } : null;
  if (dnStatus === 'ready' && lessonStore.dn.length > 0) {
    const saved = lastByTrack.dn;
    const list = lessonStore.dn;
    const target =
      saved && list.some((item) => item.id === saved.lessonId) ? saved.lessonId : list[0]?.id;
    if (target) {
      selectLessonById(target, saved?.stepIndex ?? 0);
      return;
    }
  }
  player.unload();
  if (
    dnStatus === 'idle' ||
    dnStatus === 'missing' ||
    dnStatus === 'empty' ||
    dnStatus === 'invalid'
  ) {
    dnStatus = 'idle';
    void ensureDnLoaded();
  } else {
    syncAll('ui');
  }
}

function navigateTo(targetTrack: TrackId, lessonId: string, stepIndex: number): void {
  if (targetTrack !== track) {
    storeCurrent();
    exitFocusMode(false);
    closeLibrary();
    closeSpeedMenu();
    track = targetTrack;
    if (targetTrack === 'dn' && !(dnStatus === 'ready' && lessonStore.dn.length > 0)) {
      pendingDn = { lessonId, stepIndex };
      player.unload();
      if (dnStatus !== 'loading') {
        dnStatus = 'idle';
        void ensureDnLoaded();
      } else syncAll('ui');
      return;
    }
    selectLessonById(lessonId, stepIndex);
    return;
  }
  if (targetTrack === 'dn' && !(dnStatus === 'ready' && lessonStore.dn.length > 0)) {
    pendingDn = { lessonId, stepIndex };
    if (dnStatus !== 'loading') {
      dnStatus = 'idle';
      void ensureDnLoaded();
    }
    return;
  }
  if (!selectLessonById(lessonId, stepIndex)) syncAll('ui');
}

function stepLesson(delta: number): void {
  storeCurrent();
  if (track === 'dn' && lessonStore.dn.length === 0) return;
  if (track === 'dn' && dnStatus !== 'ready') return;
  const lessons = lessonStore[track];
  if (lessons.length === 0) return;
  const currentIndex = lessons.findIndex((lesson) => lesson.id === activeLessonId);
  const nextIndex = (currentIndex + delta + lessons.length) % lessons.length;
  const next = lessons[nextIndex];
  if (next) selectLessonById(next.id, 0);
}

/* ------------------------------------------------------------------ */
/* DN lazy loading                                                     */
/* ------------------------------------------------------------------ */

async function ensureDnLoaded(): Promise<void> {
  if (dnPromise) return dnPromise;
  if (dnStatus === 'ready' && lessonStore.dn.length > 0) return;
  dnStatus = 'loading';
  dnSkipped = 0;
  if (track === 'dn' && !player.lesson) syncAll('ui');
  else if (searchDialog.open) refreshSearchResults();

  dnPromise = (async () => {
    let rawLessons: unknown;
    let guides: Record<string, Guide> = {};
    let hadExport = false;
    try {
      const base = import.meta.env.BASE_URL || '/';
      const moduleUrl = new URL('dn/index.js', new URL(base, window.location.href)).href;
      const mod: unknown = await import(/* @vite-ignore */ moduleUrl);
      if (mod && typeof mod === 'object' && 'lessons' in mod) {
        hadExport = true;
        rawLessons = (mod as { lessons?: unknown }).lessons;
        if ('guides' in mod) guides = mod.guides as Record<string, Guide>;
      }
    } catch (error) {
      console.warn('[atlas] Could not load dn/index.js lazily:', error);
    }

    if (!hadExport) {
      dnStatus = 'missing';
    } else {
      const { lessons, skipped } = normalizeLessons(rawLessons, 'dn');
      dnSkipped = skipped;
      if (lessons.length > 0) {
        lessonStore.dn = lessons.map((lesson) => guidedLesson(lesson, guides[lesson.id]));
        dnStatus = 'ready';
      } else if (Array.isArray(rawLessons) && rawLessons.length === 0) {
        dnStatus = 'empty';
      } else {
        dnStatus = 'invalid';
      }
    }
    dnPromise = null;

    if (track === 'dn' && !player.lesson) {
      if (dnStatus === 'ready' && lessonStore.dn.length > 0) {
        const target = pendingDn;
        pendingDn = null;
        const saved = lastByTrack.dn;
        const list = lessonStore.dn;
        let lessonId = list[0]?.id ?? '';
        let step = 0;
        if (target?.lessonId && list.some((item) => item.id === target.lessonId)) {
          lessonId = target.lessonId;
          step = target.stepIndex ?? 0;
        } else if (saved && list.some((item) => item.id === saved.lessonId)) {
          lessonId = saved.lessonId;
          step = saved.stepIndex;
        } else if (target?.stepIndex !== undefined) {
          step = target.stepIndex;
        }
        selectLessonById(lessonId, step);
      } else {
        syncAll('ui');
      }
    } else {
      syncAll('ui');
    }
    if (searchDialog.open) refreshSearchResults();
  })();

  return dnPromise;
}

function retryDn(): void {
  if (dnStatus === 'loading') return;
  dnStatus = 'idle';
  dnPromise = null;
  pendingDn = lastByTrack.dn ? { ...lastByTrack.dn } : null;
  void ensureDnLoaded();
}

/* ------------------------------------------------------------------ */
/* Focus, library, fullscreen, motion                                  */
/* ------------------------------------------------------------------ */

function applyFocusClass(): void {
  shell.classList.toggle('is-focus', focus);
  const focusBtn = byId('stage-focus-btn');
  focusBtn.setAttribute('aria-pressed', String(focus));
  focusBtn.setAttribute('aria-label', focus ? 'Exit diagram only' : 'Diagram only');
  focusBtn.title = focus ? 'Exit diagram only (D / Esc)' : 'Diagram only (D)';
}

function toggleFocus(): void {
  focus = !focus;
  if (focus) closeLibrary();
  closeSpeedMenu();
  applyFocusClass();
  setLive(focus ? 'Diagram only mode on' : 'Diagram only mode off');
}

function exitFocusMode(announce = true): void {
  if (!focus) return;
  focus = false;
  applyFocusClass();
  if (announce) setLive('Diagram only mode off');
}

function closeLibrary(): void {
  if (libraryOpen) {
    libraryOpen = false;
    shell.classList.remove('library-open');
    libraryToggle.setAttribute('aria-pressed', 'false');
  }
}

function toggleLibrary(): void {
  const isDrawer = window.matchMedia('(max-width: 1239px)').matches;
  if (isDrawer) {
    if (focus) exitFocusMode(false);
    libraryOpen = !libraryOpen;
    shell.classList.toggle('library-open', libraryOpen);
    libraryToggle.setAttribute('aria-pressed', String(libraryOpen));
    if (libraryOpen) {
      window.setTimeout(() => {
        const activeRow =
          sidebar.querySelector<HTMLElement>('.lesson-row[aria-current="true"]') ??
          sidebar.querySelector<HTMLElement>('.lesson-row');
        activeRow?.focus({ preventScroll: true });
      }, 80);
    }
    return;
  }
  if (focus) exitFocusMode(false);
  libraryHidden = !libraryHidden;
  shell.classList.toggle('is-list-hidden', libraryHidden);
  libraryToggle.setAttribute('aria-pressed', String(libraryHidden));
}

async function toggleFullscreen(): Promise<void> {
  try {
    if (!document.fullscreenElement) {
      if (shell.requestFullscreen) await shell.requestFullscreen();
      else if (!focus) toggleFocus();
    } else if (document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {
    // Fullscreen may be blocked by the embedding context; diagram-only is the graceful fallback.
    if (!focus) toggleFocus();
  }
}

function toggleMotion(): void {
  motionUserSet = true;
  player.setReducedMotion(!player.reducedMotion);
  persist();
}

function adjustSpeed(direction: 1 | -1): void {
  const speeds = SPEED_OPTIONS;
  let index = speeds.findIndex((speed) => Math.abs(speed - player.speed) < 0.001);
  if (index < 0) index = speeds.findIndex((speed) => speed > player.speed);
  if (index < 0) index = speeds.length - 1;
  if (direction === 1 && speeds[index] !== player.speed && speeds[index]! > player.speed) {
    player.setSpeed(speeds[index]!);
    return;
  }
  const nextIndex = clamp(index + direction, 0, speeds.length - 1);
  const next = speeds[nextIndex];
  if (next !== undefined && next !== player.speed) player.setSpeed(next);
}

/* ------------------------------------------------------------------ */
/* Speed menu                                                          */
/* ------------------------------------------------------------------ */

function openSpeedMenu(): void {
  speedMenuOpen = true;
  speedMenu.hidden = false;
  speedBtn.setAttribute('aria-expanded', 'true');
  // Fixed positioning keeps the popover above the bottom timeline panel and
  // outside every panel's overflow clipping. Measure after unhiding.
  const rect = speedBtn.getBoundingClientRect();
  const width = speedMenu.offsetWidth || 140;
  const height = speedMenu.offsetHeight || 170;
  const margin = 8;
  const left = clamp(rect.left, margin, Math.max(margin, window.innerWidth - width - margin));
  let top = rect.top - height - 6;
  if (top < margin) top = Math.min(rect.bottom + 6, window.innerHeight - height - margin);
  top = Math.max(margin, top);
  speedMenu.style.left = `${Math.round(left)}px`;
  speedMenu.style.top = `${Math.round(top)}px`;
}

function closeSpeedMenu(): void {
  if (!speedMenuOpen) return;
  speedMenuOpen = false;
  speedMenu.hidden = true;
  speedBtn.setAttribute('aria-expanded', 'false');
}

function bindSpeedMenuDismiss(): void {
  window.addEventListener('resize', closeSpeedMenu);
  window.addEventListener('scroll', closeSpeedMenu, true);
}

function toggleSpeedMenu(): void {
  if (speedMenuOpen) closeSpeedMenu();
  else openSpeedMenu();
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

let searchResults: UI.SearchResult[] = [];
let searchActiveIndex = 0;

function buildSearchResults(query: string): UI.SearchResult[] {
  const needle = query.trim().toLowerCase();
  const results: UI.SearchResult[] = [];
  for (const trackId of ['amt', 'dn'] as const) {
    const list = lessonStore[trackId];
    list.forEach((lesson, lessonIndex) => {
      const cat = categoryOf(lesson, trackId);
      const lessonHaystack = [
        lesson.title,
        lesson.subtitle,
        lesson.summary ?? '',
        cat,
        trackId === 'amt' ? 'amt advanced mobile technologies' : 'dn distributed networks',
        ...lesson.sources,
      ]
        .join(' ')
        .toLowerCase();
      const lessonMatches = !needle || lessonHaystack.includes(needle);
      if (lessonMatches) {
        results.push({
          track: trackId,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          title: lesson.title,
          subtitle: lesson.subtitle || `${lesson.steps.length} steps`,
          category: cat,
          kind: 'lesson',
          index: lessonIndex,
        });
      }
      if (!needle) return;
      lesson.steps.forEach((step, stepIndex) => {
        const stepHaystack = [step.title, step.description, step.ref ?? '', lesson.title, cat]
          .join(' ')
          .toLowerCase();
        if (stepHaystack.includes(needle)) {
          results.push({
            track: trackId,
            lessonId: lesson.id,
            stepIndex,
            lessonTitle: lesson.title,
            title: step.title,
            subtitle: step.description,
            category: cat,
            kind: 'step',
            index: lessonIndex,
          });
        }
      });
    });
  }
  return results.slice(0, 80);
}

function refreshSearchResults(resetActive = false): void {
  const query = searchInput.value;
  searchResults = buildSearchResults(query);
  if (resetActive) searchActiveIndex = 0;
  else searchActiveIndex = clamp(searchActiveIndex, 0, Math.max(0, searchResults.length - 1));
  renderView(searchResultsEl, () =>
    SearchResults({
      results: searchResults,
      activeIndex: searchActiveIndex,
      query,
      loadingDn: dnStatus === 'loading' || dnStatus === 'idle',
      counts: { amt: lessonStore.amt.length, dn: lessonStore.dn.length },
    }),
  );
  const total = lessonStore.amt.length + lessonStore.dn.length;
  searchCountEl.textContent = query.trim()
    ? `${searchResults.length} match${searchResults.length === 1 ? '' : 'es'}`
    : `${total} lesson${total === 1 ? '' : 's'} indexed`;
  searchResultsEl.querySelector('.search-item.is-active')?.scrollIntoView({ block: 'nearest' });
}

function openSearch(): void {
  if (searchDialog.open) return;
  closeSpeedMenu();
  closeLibrary();
  searchInput.value = '';
  searchActiveIndex = 0;
  refreshSearchResults(true);
  searchDialog.showModal();
  window.setTimeout(() => searchInput.focus(), 20);
  if (dnStatus === 'idle') void ensureDnLoaded();
}

function closeSearch(): void {
  if (searchDialog.open) searchDialog.close();
}

function moveSearchActive(delta: number): void {
  if (searchResults.length === 0) return;
  searchActiveIndex = (searchActiveIndex + delta + searchResults.length) % searchResults.length;
  searchResultsEl.querySelectorAll<HTMLElement>('.search-item').forEach((el, index) => {
    const active = index === searchActiveIndex;
    el.classList.toggle('is-active', active);
    el.setAttribute('aria-selected', String(active));
    if (active) el.scrollIntoView({ block: 'nearest' });
  });
}

function chooseSearchResult(index: number): void {
  const result = searchResults[index];
  if (!result) return;
  closeSearch();
  navigateTo(result.track, result.lessonId, result.stepIndex ?? 0);
}

function openShortcuts(): void {
  if (shortcutsDialog.open) return;
  closeSpeedMenu();
  shortcutsDialog.showModal();
}

/* ------------------------------------------------------------------ */
/* Event wiring                                                        */
/* ------------------------------------------------------------------ */

function bindEvents(): void {
  // Topbar
  document.querySelectorAll<HTMLButtonElement>('[data-track-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const next = tab.dataset.trackTab;
      if (next === 'amt' || next === 'dn') switchTrack(next);
    });
  });
  byId('search-open').addEventListener('click', openSearch);
  byId('shortcuts-open').addEventListener('click', openShortcuts);
  libraryToggle.addEventListener('click', toggleLibrary);
  themeToggle.addEventListener('click', toggleTheme);
  byId('brand-link').addEventListener('click', (event) => {
    const first = lessonStore.amt[0];
    if (!first) return;
    event.preventDefault();
    if (track !== 'amt') track = 'amt';
    selectLessonById(first.id, 0);
  });

  // Sidebar (delegated so it survives re-renders)
  sidebar.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (!target) return;
    if (target.closest('#sidebar-close')) {
      closeLibrary();
      libraryToggle.focus({ preventScroll: true });
      return;
    }
    if (target.closest('#motion-toggle')) {
      toggleMotion();
      return;
    }
    const stepBtn = target.closest<HTMLElement>('.step-link');
    if (stepBtn) {
      const index = Number.parseInt(stepBtn.dataset.step ?? '0', 10);
      const lessonId = stepBtn.dataset.lessonId;
      if (lessonId && lessonId !== activeLessonId) selectLessonById(lessonId, index);
      else if (player.lesson) player.goToStep(index);
      if (libraryOpen) {
        closeLibrary();
        libraryToggle.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }
      return;
    }
    const lessonBtn = target.closest<HTMLElement>('.lesson-row');
    if (lessonBtn?.dataset.lessonId) {
      const id = lessonBtn.dataset.lessonId;
      if (id === activeLessonId) {
        toggleLessonCollapsed();
      } else {
        collapsed = false;
        selectLessonById(id, 0);
      }
    }
  });

  // Stage tabs + buttons
  byId('view-tabs').addEventListener('click', (event) => {
    const tab = (event.target as Element | null)?.closest<HTMLElement>('[data-view]');
    if (
      tab?.dataset.view === 'map' ||
      tab?.dataset.view === 'diagram' ||
      tab?.dataset.view === 'sequence'
    ) {
      setView(tab.dataset.view);
    }
  });
  byId('stage-focus-btn').addEventListener('click', toggleFocus);
  byId('stage-fullscreen-btn').addEventListener('click', () => {
    void toggleFullscreen();
  });

  // Workspace dynamic actions: seq nodes, timeline rows, empty-state buttons
  byId('flow-toggle').addEventListener('click', (event) => {
    timelineWrap.hidden = !timelineWrap.hidden;
    (event.currentTarget as HTMLElement).setAttribute(
      'aria-expanded',
      String(!timelineWrap.hidden),
    );
    shell.classList.toggle('flow-open', !timelineWrap.hidden);
    const row = timelineBody.querySelector<HTMLElement>('.is-current');
    if (row) timelineWrap.scrollTop = row.offsetTop - 30;
  });
  byId('workspace').addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (!target) return;
    if (sidebar.contains(target)) return;
    const emptyAction = target.closest<HTMLElement>('[data-empty-action]');
    if (emptyAction) {
      if (emptyAction.dataset.emptyAction === 'go-amt') {
        switchTrack('amt');
      } else if (emptyAction.dataset.emptyAction === 'go-dn') {
        switchTrack('dn');
      } else if (emptyAction.dataset.emptyAction === 'retry-dn') {
        retryDn();
      } else if (emptyAction.dataset.emptyAction === 'retry-amt') {
        window.location.reload();
      }
      return;
    }
    const seqNode = target.closest<HTMLElement>('.seq-node');
    if (seqNode?.dataset.step) {
      player.goToStep(Number.parseInt(seqNode.dataset.step, 10));
      return;
    }
    const timelineRow = target.closest<HTMLElement>('.timeline-row');
    if (timelineRow?.dataset.step) {
      player.goToStep(Number.parseInt(timelineRow.dataset.step, 10));
    }
  });
  timelineBody.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement | null;
    if (!(target instanceof HTMLButtonElement) || !target.classList.contains('row-jump')) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      player.goToStep(Number.parseInt(target.dataset.step ?? '0', 10));
    }
  });

  // Player actions (timeline + focus overlay)
  shell.addEventListener('click', (event) => {
    const actionBtn = (event.target as Element | null)?.closest<HTMLElement>(
      '[data-player-action]',
    );
    if (!actionBtn) return;
    const action = actionBtn.dataset.playerAction;
    if (action === 'toggle-play') player.toggle();
    else if (action === 'next') {
      const fromBrief = actionBtn.classList.contains('next-topic');
      player.next();
      if (fromBrief && stagePanel.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
    } else if (action === 'prev') player.prev();
    else if (action === 'reset') player.reset();
    else if (action === 'cycle-speed') player.cycleSpeed();
    else if (action === 'exit-focus') exitFocusMode();
  });

  // Speed menu
  speedBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleSpeedMenu();
  });
  speedMenu.addEventListener('click', (event) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>('[data-speed]');
    if (!option?.dataset.speed) return;
    const speed = Number.parseFloat(option.dataset.speed);
    if (Number.isFinite(speed)) player.setSpeed(speed);
    closeSpeedMenu();
    speedBtn.focus({ preventScroll: true });
  });
  document.addEventListener('click', (event) => {
    if (!speedMenuOpen) return;
    const target = event.target as Node | null;
    if (target && (speedMenu.contains(target) || speedBtn.contains(target))) return;
    closeSpeedMenu();
  });
  bindSpeedMenuDismiss();

  // Drawer
  byId('drawer-backdrop').addEventListener('click', () => {
    closeLibrary();
    libraryToggle.focus({ preventScroll: true });
  });

  // Search dialog
  searchInput.addEventListener('input', () => refreshSearchResults(true));
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveSearchActive(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveSearchActive(-1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      chooseSearchResult(searchActiveIndex);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeSearch();
    }
  });
  searchResultsEl.addEventListener('click', (event) => {
    const item = (event.target as Element | null)?.closest<HTMLElement>('[data-result-index]');
    if (item?.dataset.resultIndex)
      chooseSearchResult(Number.parseInt(item.dataset.resultIndex, 10));
  });
  searchResultsEl.addEventListener('mousemove', (event) => {
    const item = (event.target as Element | null)?.closest<HTMLElement>('[data-result-index]');
    if (!item?.dataset.resultIndex) return;
    const index = Number.parseInt(item.dataset.resultIndex, 10);
    if (index !== searchActiveIndex) {
      searchActiveIndex = index;
      searchResultsEl.querySelectorAll<HTMLElement>('.search-item').forEach((el, i) => {
        const active = i === searchActiveIndex;
        el.classList.toggle('is-active', active);
        el.setAttribute('aria-selected', String(active));
      });
    }
  });
  byId('search-close').addEventListener('click', closeSearch);
  searchDialog.addEventListener('click', (event) => {
    if (event.target === searchDialog) closeSearch();
  });
  searchDialog.addEventListener('close', () => {
    byId('search-open').focus({ preventScroll: true });
  });

  // Shortcuts dialog
  byId('shortcuts-close').addEventListener('click', () => shortcutsDialog.close());
  shortcutsDialog.addEventListener('click', (event) => {
    if (event.target === shortcutsDialog) shortcutsDialog.close();
  });
  shortcutsDialog.addEventListener('close', () => {
    byId('shortcuts-open').focus({ preventScroll: true });
  });

  // Global keyboard shortcuts
  document.addEventListener('keydown', handleKeydown);

  // Native fullscreen state
  document.addEventListener('fullscreenchange', () => {
    const btn = byId('stage-fullscreen-btn');
    const active = Boolean(document.fullscreenElement);
    btn.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Fullscreen');
    btn.title = active ? 'Exit fullscreen (F)' : 'Fullscreen (F)';
  });

  // Hash navigation (manual URL edits / back-forward)
  window.addEventListener('hashchange', () => {
    const route = parseHash(window.location.hash);
    if (!route) return;
    if (route.track === 'amt') {
      const list = lessonStore.amt;
      const lesson =
        route.lessonId && list.some((item) => item.id === route.lessonId)
          ? route.lessonId
          : list[0]?.id;
      if (
        lesson &&
        (track !== 'amt' ||
          player.lesson?.id !== lesson ||
          player.stepIndex !== (route.stepIndex ?? 0))
      ) {
        track = 'amt';
        navigateTo('amt', lesson, route.stepIndex ?? 0);
      }
    } else if (route.lessonId) {
      navigateTo('dn', route.lessonId, route.stepIndex ?? 0);
    } else if (track !== 'dn') {
      switchTrack('dn');
    }
  });

  // Follow system reduced-motion changes until the user chooses explicitly.
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  motionQuery.addEventListener('change', (event) => {
    if (motionUserSet) return;
    player.setReducedMotion(event.matches);
  });

  window.addEventListener('beforeunload', () => {
    cleanupCurrent();
    player.destroy();
  });
}

function setView(nextView: ViewMode): void {
  if (view === nextView) return;
  view = nextView;
  closeSpeedMenu();
  syncAll('ui');
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented) return;
  const target = event.target instanceof Element ? event.target : null;
  const inDialog = searchDialog.open || shortcutsDialog.open;
  if (event.key === 'Escape') {
    if (inDialog) return; // native dialog handles Esc
    // Let the SDK's layer handler dismiss the tip before exiting focus mode.
    if (diagramHost.querySelector('[data-inspect][data-open]')) return;
    if (speedMenuOpen) {
      event.preventDefault();
      closeSpeedMenu();
      speedBtn.focus({ preventScroll: true });
      return;
    }
    if (libraryOpen) {
      event.preventDefault();
      closeLibrary();
      libraryToggle.focus({ preventScroll: true });
      return;
    }
    if (focus) {
      event.preventDefault();
      exitFocusMode();
      return;
    }
    return;
  }
  const lower = event.key.toLowerCase();
  if ((event.metaKey || event.ctrlKey) && lower === 'k') {
    event.preventDefault();
    if (!inDialog) openSearch();
    return;
  }
  if (inDialog) return;
  const typing = Boolean(
    target?.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]'),
  );
  if (typing) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  const onControl = Boolean(target?.closest('button, a, [role="button"], summary'));
  if (event.key === '?' || (event.key === '/' && event.shiftKey)) {
    event.preventDefault();
    openShortcuts();
    return;
  }
  if (event.key === '/') {
    event.preventDefault();
    openSearch();
    return;
  }
  if (event.key === ' ' || event.key === 'Spacebar') {
    if (onControl) return;
    event.preventDefault();
    player.toggle();
    return;
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    player.next();
    return;
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    player.prev();
    return;
  }
  if (/^[1-9]$/.test(event.key)) {
    event.preventDefault();
    player.goToStep(Number.parseInt(event.key, 10) - 1);
    return;
  }
  switch (lower) {
    case 's':
      event.preventDefault();
      player.next();
      break;
    case 'r':
      event.preventDefault();
      player.reset();
      break;
    case '[':
      event.preventDefault();
      adjustSpeed(-1);
      break;
    case ']':
      event.preventDefault();
      adjustSpeed(1);
      break;
    case 'm':
      event.preventDefault();
      toggleMotion();
      break;
    case 'v':
      event.preventDefault();
      setView(view === 'map' ? 'diagram' : view === 'diagram' ? 'sequence' : 'map');
      break;
    case 'd':
      event.preventDefault();
      toggleFocus();
      break;
    case 'l':
      event.preventDefault();
      toggleLibrary();
      break;
    case 'f':
      event.preventDefault();
      void toggleFullscreen();
      break;
    case 't':
      event.preventDefault();
      toggleTheme();
      break;
    case 'n':
      event.preventDefault();
      stepLesson(1);
      break;
    case 'p':
      event.preventDefault();
      stepLesson(-1);
      break;
    default:
      break;
  }
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

async function boot(): Promise<void> {
  applyTheme();
  shell.dataset.reduced = String(player.reducedMotion);

  // AMT generation modules are aggregated through amt/index.js. Missing,
  // blocked or invalid modules resolve to statuses instead of throwing.
  const amt = await loadAmtLessons();
  lessonStore.amt = amt.lessons.map((lesson: Lesson) => guidedLesson(lesson));
  amtStatuses = amt.statuses;
  bindEvents();

  const route = parseHash(window.location.hash);
  if (route?.track === 'dn') {
    track = 'dn';
    pendingDn = {
      lessonId: route.lessonId,
      stepIndex: route.stepIndex ?? 0,
    };
    syncAll('ui');
    await ensureDnLoaded();
    return;
  }

  track = 'amt';
  const list = lessonStore.amt;
  if (list.length === 0) {
    syncAll('ui');
    return;
  }
  const saved = lastByTrack.amt;
  let lessonId = list[0]?.id ?? '';
  let step = 0;
  if (route?.lessonId && list.some((lesson) => lesson.id === route.lessonId)) {
    lessonId = route.lessonId;
    step = route.stepIndex ?? 0;
  } else if (saved && list.some((lesson) => lesson.id === saved.lessonId)) {
    lessonId = saved.lessonId;
    step = saved.stepIndex;
  }
  selectLessonById(lessonId, step);
}

void boot();
