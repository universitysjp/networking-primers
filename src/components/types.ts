import type { Lesson, TrackId } from '@/types';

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
