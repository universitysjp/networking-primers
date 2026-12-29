import type { Lesson, TrackId } from '@/types';

/** A loaded lesson paired with its position and track-specific capabilities. */
export type RegisteredLesson<Capabilities extends object = Record<never, never>> = {
  readonly id: string;
  readonly track: TrackId;
  readonly order: number;
  readonly lesson: Lesson;
} & Capabilities;

/**
 * Build the runtime registry from lessons already discovered by a track loader.
 * Capability resolution stays outside this module so a generic lesson registry
 * does not need to know about network scenes, guides, or scenario controls.
 * Duplicate IDs within a track are rejected instead of making lookup order
 * silently decide which lesson wins.
 */
export function createLessonRegistry<Capabilities extends object = Record<never, never>>(
  lessons: readonly Lesson[],
  track: TrackId,
  resolveCapabilities?: (lesson: Lesson) => Capabilities,
): RegisteredLesson<Capabilities>[] {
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
      ...(resolveCapabilities?.(lesson) ?? ({} as Capabilities)),
    };
  });
}

/** Find a loaded lesson without losing its attached capability types. */
export function findRegisteredLesson<Capabilities extends object>(
  registry: readonly RegisteredLesson<Capabilities>[],
  id: string,
): RegisteredLesson<Capabilities> | undefined {
  return registry.find((entry) => entry.id === id);
}
