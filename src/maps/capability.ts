import type { Lesson } from '@/types';
import type { Scene } from './scene';

/** Optional network visualization data attached by a networking course. */
export interface LessonMapCapability {
  readonly scenes: readonly Scene[];
}

/** Lesson shape used by the networking app when a lesson can show network maps. */
export interface NetworkLesson extends Lesson {
  map?: LessonMapCapability;
}

export function withMapCapability(
  lesson: Lesson,
  scenes: readonly Scene[],
): NetworkLesson {
  return { ...lesson, map: { scenes } };
}

export function mapScenes(lesson: Lesson): readonly Scene[] | undefined {
  const map = (lesson as NetworkLesson).map;
  return map?.scenes;
}
