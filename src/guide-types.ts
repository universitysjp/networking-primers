import type { LessonStep } from './types';

/** A guided introduction or close-up referencing a native lesson step. */
export type GuideIntroduction = LessonStep & { base: number };

/** A path through the stations in the referenced network scene. */
export type GuideCloseup = GuideIntroduction & { path: string; labels: string[] };

/** Course-authored data used to build the overview, close-ups, and native steps. */
export type Guide = {
  overview: GuideIntroduction;
  build: GuideCloseup[];
  explore: number[];
};
