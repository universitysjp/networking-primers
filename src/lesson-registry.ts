import type { Lesson, TrackId } from '@/types';

/** A loaded lesson paired with its position and track-specific capabilities. */
export type RegisteredLesson<
  Capabilities extends object = Record<never, never>,
  Track extends string = TrackId,
> = {
  readonly id: string;
  readonly track: Track;
  readonly order: number;
  readonly lesson: Lesson;
  readonly capabilities: Capabilities;
};

/**
 * Build the runtime registry from lessons already discovered by a track loader.
 * Capability resolution stays outside this module so a generic lesson registry
 * does not need to know about network scenes, guides, or scenario controls.
 * Duplicate IDs within a track are rejected instead of making lookup order
 * silently decide which lesson wins.
 */
export function createLessonRegistry<Track extends string>(
  lessons: readonly Lesson[],
  track: Track,
): RegisteredLesson<Record<never, never>, Track>[];
export function createLessonRegistry<Track extends string, Capabilities extends object>(
  lessons: readonly Lesson[],
  track: Track,
  resolveCapabilities: (lesson: Lesson) => Capabilities,
): RegisteredLesson<Capabilities, Track>[];
export function createLessonRegistry(
  lessons: readonly Lesson[],
  track: string,
  resolveCapabilities?: (lesson: Lesson) => object,
): RegisteredLesson<object, string>[] {
  const seen = new Set<string>();
  return lessons.map((lesson, order) => {
    if (!lesson.id.trim()) throw new Error(`Cannot register a ${track} lesson without an id.`);
    if (seen.has(lesson.id)) {
      throw new Error(`Cannot register duplicate ${track} lesson id "${lesson.id}".`);
    }
    seen.add(lesson.id);
    return {
      id: lesson.id,
      track,
      order,
      lesson,
      capabilities: resolveCapabilities ? resolveCapabilities(lesson) : {},
    };
  });
}

/** Find a loaded lesson without losing its attached capability types. */
export function findRegisteredLesson<Capabilities extends object, Track extends string>(
  registry: readonly RegisteredLesson<Capabilities, Track>[],
  id: string,
): RegisteredLesson<Capabilities, Track> | undefined {
  return registry.find((entry) => entry.id === id);
}
