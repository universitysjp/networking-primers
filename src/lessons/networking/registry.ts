import type { Guide } from '@/guide-types';
import { createLessonRegistry, type RegisteredLesson } from '@/lesson-registry';
import type { Lesson, TrackId } from '@/types';
import { maps } from '@/maps/registry';
import { mapScenes, type LessonMapCapability } from '@/maps/capability';
import { networkScenarioConfigurations } from './scenario-config';
import type { ScenarioConfiguration } from '@/scenario-types';

export interface NetworkingLessonCapabilities {
  readonly map?: LessonMapCapability;
  readonly guide?: Guide;
  readonly scenario?: ScenarioConfiguration;
}

export type NetworkingLessonEntry = RegisteredLesson<NetworkingLessonCapabilities>;

/**
 * Attach network-only features to the lessons discovered by their track
 * loaders. Guided map scenes take precedence over the native map registry.
 */
export function createNetworkingLessonRegistry(
  lessons: readonly Lesson[],
  track: TrackId,
  guides: Readonly<Record<string, Guide | undefined>> = {},
  scenarios: Readonly<
    Record<string, ScenarioConfiguration | undefined>
  > = networkScenarioConfigurations,
): NetworkingLessonEntry[] {
  return createLessonRegistry(lessons, track, (lesson) => {
    const scenes = mapScenes(lesson) ?? maps[lesson.id];
    return {
      ...(scenes ? { map: { scenes } } : {}),
      ...(guides[lesson.id] ? { guide: guides[lesson.id] } : {}),
      ...(scenarios[lesson.id] ? { scenario: scenarios[lesson.id] } : {}),
    };
  });
}
