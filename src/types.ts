export type TrackId = 'amt' | 'dn';
export type ViewMode = 'map' | 'diagram' | 'sequence';
export type ThemeName = 'light' | 'dark';

export interface DiagramOptions {
  playing: boolean;
  speed: number;
  reducedMotion: boolean;
  /** Real milliseconds this step stays on screen at the current speed. */
  duration: number;
  /** Current position when remounting a running or paused animation. */
  progress?: number;
  /** Report a measured animation length at 1×; returns scaled milliseconds. */
  setBaseDuration?: (ms: number) => number;
}

export interface LessonStep {
  baseDuration?: number;
  section?: 'Overview' | 'Build the path' | 'Explore' | 'Scenarios';
  title: string;
  description: string;
  /** Optional short lecture/page marker shown in the timeline and step detail. */
  ref?: string;
  action?: string;
}

export interface LessonFact {
  label: string;
  value: string;
}

export type LessonCleanup = () => void;

export type LessonRender = (
  container: HTMLElement,
  stepIndex: number,
  options: DiagramOptions,
) => void | LessonCleanup;

/**
 * Shared lesson contract for both tracks. Only id, title, subtitle, sources,
 * steps and render are required; the remaining metadata enriches the brief
 * when a module supplies it.
 */
export interface Lesson {
  scenes?: import('./maps/scene').Scene[];
  id: string;
  title: string;
  subtitle: string;
  sources: string[];
  steps: LessonStep[];
  render: LessonRender;
  category?: string;
  era?: string;
  summary?: string;
  facts?: LessonFact[];
  gaps?: string[];
  baseDuration?: number;
  figure?: string;
  accent?: string;
}

export interface DnModuleShape {
  lessons?: unknown;
}

export interface PlayerSnapshot {
  stepIndex: number;
  playing: boolean;
  speed: number;
  reducedMotion: boolean;
  elapsed: number;
  duration: number;
  progress: number;
}
