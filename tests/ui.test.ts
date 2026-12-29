import { render, type JSX } from '@solidjs/web';
import { Sidebar } from '../src/components/sidebar';
import { Overview } from '../src/components/overview';
import { SearchResults, Sequence, TimelineRows } from '../src/components/dynamic';
import { SpeedMenu, StageEmpty } from '../src/components/states';

function markup(view: () => JSX.Element): string {
  const root = document.createElement('div');
  const dispose = render(view, root);
  const html = root.innerHTML;
  dispose();
  return html;
}
const views = {
  sidebarMarkup: (options: SidebarOptions) => markup(() => Sidebar(options)),
  overviewMarkup: (options: OverviewOptions) => markup(() => Overview(options)),
  timelineRowsMarkup: (lesson: Lesson | null, stepIndex: number, speed: number) =>
    markup(() => TimelineRows({ lesson, stepIndex, speed })),
  sequenceMarkup: (lesson: Lesson, stepIndex: number, category: string, durationMs: number) =>
    markup(() => Sequence({ lesson, stepIndex, category, durationMs })),
  speedMenuMarkupForBase: (currentSpeed: number, baseMs: number) =>
    markup(() => SpeedMenu({ currentSpeed, baseMs })),
  stageEmptyMarkup: (
    track: SidebarOptions['track'],
    dnStatus: SidebarOptions['dnStatus'],
    dnSkipped: number,
    moduleStatuses?: Record<string, ModuleStatus>,
  ) => markup(() => StageEmpty({ track, dnStatus, dnSkipped, moduleStatuses })),
  searchResultsMarkup: (
    results: SearchResult[],
    activeIndex: number,
    query: string,
    loadingDn: boolean,
    counts: { amt: number; dn: number },
  ) => markup(() => SearchResults({ results, activeIndex, query, loadingDn, counts })),
};
import { describe, expect, it } from 'vite-plus/test';
import type { Lesson } from '@/types';
import type {
  ModuleStatus,
  OverviewOptions,
  SearchResult,
  SidebarOptions,
} from '@/components/types';
import * as UI from '@/app/ui';

const baseLesson: Lesson = {
  id: '2g',
  title: '2G <Infrastructure>',
  subtitle: 'GSM & GPRS',
  category: '2G',
  era: '2G · GSM / GPRS / EDGE',
  figure: 'FIG. 2G-01',
  baseDuration: 8000,
  summary: 'A grounded summary.',
  facts: [{ label: 'Standard', value: 'GSM' }],
  gaps: ['Only 2G–5G are covered.'],
  sources: ['Lecture 08 — 2G 3G Infrastructure, pp. 9–11'],
  steps: [
    { title: 'GSM architecture', description: 'BSS, NSS and databases.', ref: 'p. 9' },
    { title: 'GPRS add-on', description: 'SGSN and GGSN.' },
  ],
  render() {
    return undefined;
  },
};

describe('pending AMT module handling', () => {
  const statuses: Record<string, ModuleStatus> = {
    '2g': { status: 'ready', label: '2G', file: '2g.js' },
    '3g': {
      status: 'pending',
      label: '3G',
      file: '3g.js',
      reason: '3g.js has not been added yet.',
    },
    '4g': { status: 'blocked', label: '4G', file: '4g.js', reason: 'exports lesson = null' },
    '5g': {
      status: 'invalid',
      label: '5G',
      file: '5g.js',
      reason: 'steps must be a non-empty array',
    },
  };

  it('keeps the track switch and uses lesson rows for navigation', () => {
    const root = document.createElement('div');
    const shell = UI.mountShell(root);
    expect(Array.from(root.querySelectorAll('[data-track-tab]'), (tab) => tab.textContent)).toEqual(
      ['AMT', 'DN'],
    );
    expect(root.querySelector('#gen-lens, .brand-sub, #track-note')).toBeNull();
    shell.dispose();
    const options: SidebarOptions = {
      track: 'amt',
      lessons: [baseLesson, { ...baseLesson, id: '3g' }],
      collapsed: false,
      activeLessonId: '2g',
      stepIndex: 1,
      dnStatus: 'idle',
      dnSkipped: 0,
    };
    root.innerHTML = views.sidebarMarkup(options);
    expect(root.querySelector('[data-filter]')).toBeNull();
    expect(root.querySelectorAll('.lesson-row')).toHaveLength(2);
    expect(root.querySelector('[aria-expanded="true"]')?.getAttribute('aria-controls')).toBe(
      'steps-2g',
    );
    expect(root.querySelector('[aria-current="step"]')?.getAttribute('data-step')).toBe('1');
    const activeNumber = root.querySelector<HTMLElement>('.step-link[aria-current="step"] span');
    expect(activeNumber?.classList.contains('bg-accent')).toBe(true);
    expect(activeNumber?.classList.contains('text-accentink')).toBe(true);
    expect(activeNumber?.classList.contains('bg-panel')).toBe(false);
    expect(activeNumber?.textContent).toBe('2');
    root.innerHTML = views.sidebarMarkup({ ...options, stepIndex: 0 });
    const firstNumber = root.querySelector<HTMLElement>('.step-link[aria-current="step"] span');
    expect(firstNumber?.textContent).toBe('1');
    expect(firstNumber?.classList.contains('bg-accent')).toBe(true);
    expect(firstNumber?.classList.contains('text-accentink')).toBe(true);
    expect(firstNumber?.classList.contains('bg-panel')).toBe(false);
    root.innerHTML = views.sidebarMarkup({ ...options, collapsed: true });
    expect(root.querySelector('.step-list')).toBeNull();
    expect(root.querySelector('.is-active button')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps shell actions available through the Solid header buttons', () => {
    const root = document.createElement('div');
    const shell = UI.mountShell(root);
    const search = root.querySelector<HTMLButtonElement>('#search-open');
    const track = root.querySelector<HTMLButtonElement>('[data-track-tab="dn"]');
    expect(search).not.toBeNull();
    expect(track).not.toBeNull();
    let clicks = 0;
    search?.addEventListener('click', () => {
      clicks += 1;
    });
    search?.click();
    expect(clicks).toBe(1);
    track?.setAttribute('aria-selected', 'true');
    expect(track?.getAttribute('aria-selected')).toBe('true');
    shell.dispose();
  });

  it('shows pending module details in the library when no AMT lesson is loaded', () => {
    const html = views.sidebarMarkup({
      track: 'amt',
      lessons: [],
      collapsed: false,
      activeLessonId: null,
      stepIndex: 0,
      dnStatus: 'idle',
      dnSkipped: 0,
      moduleStatuses: statuses,
    });
    expect(html).toContain('AMT modules are landing');
    expect(html).toContain('Pending AMT modules');
    expect(html).toContain('amt/3g.js');
    expect(html).toContain('amt/5g.js');
  });

  it('adds a pending strip when some AMT lessons are ready', () => {
    const html = views.sidebarMarkup({
      track: 'amt',
      lessons: [baseLesson],
      collapsed: false,
      activeLessonId: '2g',
      stepIndex: 0,
      dnStatus: 'idle',
      dnSkipped: 0,
      moduleStatuses: statuses,
    });
    expect(html).toContain('pending-strip');
    expect(html).toContain('3G · 4G · 5G');
    expect(html).toContain('2G &lt;Infrastructure&gt;');
  });

  it('renders friendly empty states for pending AMT and missing DN', () => {
    const amt = views.stageEmptyMarkup('amt', 'idle', 0, statuses);
    expect(amt).toContain('AMT modules are landing');
    expect(amt).toContain('data-empty-action="retry-amt"');
    expect(amt).toContain('data-empty-action="go-dn"');
    const dn = views.stageEmptyMarkup('dn', 'missing', 0);
    expect(dn).toContain('DN module not integrated yet');
    expect(dn).toContain('data-empty-action="retry-dn"');
  });
});

describe('brief, timeline and sequence markup', () => {
  it('escapes lesson content and shows refs, sources and evidence boundaries', () => {
    const html = views.overviewMarkup({
      track: 'amt',
      lesson: baseLesson,
      stepIndex: 0,
      dnStatus: 'idle',
    });
    expect(html).toContain('2G &lt;Infrastructure&gt;');
    expect(html).not.toContain('2G <Infrastructure>');
    expect(html).toContain('A grounded summary.');
    expect(html.trim().startsWith('<section class="step-card ')).toBe(true);
    expect(html).not.toContain('ov-era');
    expect(html).toContain('p. 9');
    expect(html).toContain('SOURCES · 1');
    expect(html).toContain('EVIDENCE BOUNDARY');
    expect(html).toContain('Only 2G–5G are covered.');
  });

  it('shows basic facts without a placeholder summary when metadata is absent', () => {
    const bare: Lesson = {
      id: 'dn-x',
      title: 'Bare DN lesson',
      subtitle: 'Sub',
      sources: ['LMS slide 3'],
      steps: [{ title: 'One', description: 'First step' }],
      render() {
        return undefined;
      },
    };
    const html = views.overviewMarkup({
      track: 'dn',
      lesson: bare,
      stepIndex: 0,
      dnStatus: 'ready',
    });
    expect(html).not.toContain('ov-summary');
    expect(html).toContain('Distributed Networks');
    expect(html).toContain('1 citation');
    expect(html).not.toContain('EVIDENCE BOUNDARY');
  });

  it('builds timeline rows with current/past states and fallback source refs', () => {
    const html = views.timelineRowsMarkup(baseLesson, 1, 2);
    expect(html).toContain('data-step="0"');
    expect(html).toContain('timeline-row is-past');
    expect(html).toContain('timeline-row is-current');
    expect(html).toContain('See brief sources');
    expect(html).toContain('4.0s');
    expect(views.timelineRowsMarkup(null, 0, 1)).toContain('No steps to show');
  });

  it('applies the selected speed separately to measured step times', () => {
    const lesson = {
      ...baseLesson,
      steps: baseLesson.steps.map((step, i) => ({ ...step, baseDuration: i ? 9300 : 5500 })),
    };
    const html = views.timelineRowsMarkup(lesson, 1, 0.5);
    expect(html).toContain('11.0s');
    expect(html).toContain('18.6s');
    expect(views.speedMenuMarkupForBase(0.5, 9300)).toContain('18.6s this step');
  });

  it('builds an accessible sequence trace from real step text only', () => {
    const html = views.sequenceMarkup(baseLesson, 1, '2G', 4000);
    expect(html).toContain('SEQUENCE TRACE');
    expect(html).toContain('GPRS add-on');
    expect(html).toContain('SGSN and GGSN.');
    expect(html).toContain('aria-current="step"');
    expect(html).not.toContain('p. 9</span>');
  });
});

describe('search results markup', () => {
  it('renders lessons and steps grouped by track with escaped text', () => {
    const html = views.searchResultsMarkup(
      [
        {
          track: 'amt',
          lessonId: '2g',
          lessonTitle: '2G <Infrastructure>',
          title: '2G <Infrastructure>',
          subtitle: 'GSM & GPRS',
          category: '2G',
          kind: 'lesson',
          index: 0,
        },
        {
          track: 'dn',
          lessonId: 'dn-stp',
          stepIndex: 2,
          lessonTitle: 'STP',
          title: 'Port states',
          subtitle: 'Blocking & listening',
          category: 'DN',
          kind: 'step',
          index: 0,
        },
      ],
      1,
      'port',
      false,
      { amt: 4, dn: 1 },
    );
    expect(html).toContain('AMT · ADVANCED MOBILE TECHNOLOGIES');
    expect(html).toContain('DN · DISTRIBUTED NETWORKS');
    expect(html).toContain('2G &lt;Infrastructure&gt;');
    expect(html).toContain('Step 3 · STP');
    expect(html).toContain('data-result-index="1"');
    expect(html).toContain('is-active');
    expect(html).toContain('aria-selected="true"');
  });

  it('shows a helpful empty result message', () => {
    const html = views.searchResultsMarkup([], 0, 'zzz', true, { amt: 4, dn: 1 });
    expect(html).toContain('No lessons or steps match');
    expect(html).toContain('DN is still loading');
  });
});

describe('shell lifecycle', () => {
  it('keeps state independent for each mount and disposes its DOM', async () => {
    const firstRoot = document.createElement('div');
    const secondRoot = document.createElement('div');
    const first = UI.mountShell(firstRoot);
    const second = UI.mountShell(secondRoot);

    first.setSelectedTrack('dn');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(firstRoot.querySelector('[data-track-tab="dn"]')?.getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(secondRoot.querySelector('[data-track-tab="amt"]')?.getAttribute('aria-selected')).toBe(
      'true',
    );

    first.dispose();
    expect(firstRoot.childElementCount).toBe(0);
    expect(secondRoot.querySelector('[data-track-tab="amt"]')).not.toBeNull();
    second.dispose();
  });
});

describe('SDK tabs', () => {
  it('routes selection changes through the controlled track and view state', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const shell = UI.mountShell(root, {
      onTrackChange: (track) => shell.setSelectedTrack(track),
      onViewChange: (view) => shell.setSelectedView(view),
    });
    expect(root.querySelector('[data-track-tab="amt"]')?.getAttribute('aria-controls')).toBe(
      'workspace',
    );
    expect(root.querySelector('#workspace')?.getAttribute('role')).toBe('tabpanel');
    expect(root.querySelector('#view-tab-map')?.getAttribute('aria-controls')).toBe('stage-panel');
    expect(root.querySelector('#stage-panel')?.getAttribute('role')).toBe('tabpanel');
    expect(document.querySelector('#search-input')?.getAttribute('role')).toBe('combobox');
    expect(document.querySelector('#search-input')?.getAttribute('aria-controls')).toBe(
      'search-results',
    );
    expect(document.querySelector('#search-input')?.getAttribute('aria-expanded')).toBe('false');

    shell.setSearchOpen(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(shell.searchOpen()).toBe(true);
    expect(document.querySelector('#search-input')?.getAttribute('aria-expanded')).toBe('true');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(shell.searchOpen()).toBe(false);
    expect(document.querySelector('#search-input')?.getAttribute('aria-expanded')).toBe('false');

    root.querySelector<HTMLButtonElement>('[data-track-tab="dn"]')!.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(root.querySelector('[data-track-tab="dn"]')?.getAttribute('aria-selected')).toBe('true');
    root.querySelector<HTMLButtonElement>('#view-tabs [data-view="sequence"]')!.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(
      root.querySelector('#view-tabs [data-view="sequence"]')?.getAttribute('aria-selected'),
    ).toBe('true');
    shell.setSelectedView('diagram');
    await new Promise((resolve) => setTimeout(resolve, 0));
    const diagram = root.querySelector<HTMLButtonElement>('#view-tabs [data-view="diagram"]')!;
    diagram.focus();
    diagram.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(
      root.querySelector('#view-tabs [data-view="sequence"]')?.getAttribute('aria-selected'),
    ).toBe('true');
    shell.setSelectedView('diagram');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(
      root.querySelector('#view-tabs [data-view="diagram"]')?.getAttribute('aria-selected'),
    ).toBe('true');
    shell.dispose();
    root.remove();
  });
});
