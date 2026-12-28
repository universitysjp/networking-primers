/// <reference types="vite/client" />

import type { Lesson, LessonStep } from '../src/types';

type Generation = (typeof AMT_GENERATIONS)[number];
type Status = { status: string; label: string; file: string; reason?: string };

/**
 * Advanced Mobile Technologies (ITN3152) — lesson aggregator.
 *
 * Four generation modules are authored independently:
 *   amt/2g.ts, amt/3g.ts, amt/4g.js, amt/5g.js
 * Each exports `lesson` (or `null` while pending/blocked) following the shared
 * contract:
 *   { id, title, subtitle, sources: string[], steps: [{ title, description }],
 *     render(container, stepIndex, options) -> cleanup | void }
 *
 * Modules are discovered through Vite's import.meta.glob so the shell never
 * fails when a file has not landed yet. Missing, blocked and invalid modules
 * are reported through `statuses` so the UI can explain what is pending.
 */

export const AMT_GENERATIONS = [
  {
    key: '2g',
    label: '2G',
    file: '2g.ts',
    path: './2g.ts',
    era: '2G · GSM / GPRS / EDGE',
    figure: 'FIG. 2G-01',
  },
  {
    key: '3g',
    label: '3G',
    file: '3g.ts',
    path: './3g.ts',
    era: '3G · UMTS / WCDMA / HSPA',
    figure: 'FIG. 3G-01',
  },
  {
    key: '4g',
    label: '4G',
    file: '4g.js',
    path: './4g.js',
    era: '4G · LTE / EPC',
    figure: 'FIG. 4G-01',
  },
  {
    key: '5g',
    label: '5G',
    file: '5g.js',
    path: './5g.js',
    era: '5G · Vision & enablers',
    figure: 'FIG. 5G-01',
  },
];

const MODULE_LOADERS = import.meta.glob(['./{4g,5g}.js', './{2g,3g}.ts']);

const DEFAULT_DURATION = 7600;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateSteps(rawSteps: unknown): { steps: LessonStep[]; error: string } {
  if (!Array.isArray(rawSteps) || rawSteps.length === 0) {
    return { steps: [], error: 'steps must be a non-empty array' };
  }
  const steps: LessonStep[] = [];
  for (let i = 0; i < rawSteps.length; i += 1) {
    const candidate = rawSteps[i];
    if (!candidate || typeof candidate !== 'object') {
      return { steps: [], error: `step ${i + 1} is not an object` };
    }
    if (!isNonEmptyString(candidate.title) || !isNonEmptyString(candidate.description)) {
      return { steps: [], error: `step ${i + 1} needs a title and description` };
    }
    const step: LessonStep = {
      title: candidate.title.trim(),
      description: candidate.description.trim(),
    };
    if (isNonEmptyString(candidate.ref)) step.ref = candidate.ref.trim();
    steps.push(step);
  }
  return { steps, error: '' };
}

/**
 * Validate one module export and enrich optional presentation metadata.
 * Content fields authored by the module are never rewritten.
 */
export function normalizeAmtLesson(
  raw: unknown,
  generation?: Generation,
): { lesson: Lesson | null; error: string } {
  const gen = generation ?? AMT_GENERATIONS[0]!;
  if (raw == null)
    return { lesson: null, error: 'module exports lesson = null (pending or blocked)' };
  if (typeof raw !== 'object') return { lesson: null, error: 'lesson export is not an object' };
  const record = raw as Record<string, unknown>;
  if (!isNonEmptyString(record.id))
    return { lesson: null, error: 'lesson.id must be a non-empty string' };
  if (!isNonEmptyString(record.title)) {
    return { lesson: null, error: 'lesson.title must be a non-empty string' };
  }
  if (record.subtitle !== undefined && typeof record.subtitle !== 'string') {
    return { lesson: null, error: 'lesson.subtitle must be a string when present' };
  }
  if (typeof record.render !== 'function') {
    return { lesson: null, error: 'lesson.render must be a function' };
  }
  if (!Array.isArray(record.sources) || record.sources.length === 0) {
    return { lesson: null, error: 'lesson.sources must be a non-empty string array' };
  }
  if (record.sources.some((source) => !isNonEmptyString(source))) {
    return { lesson: null, error: 'every entry in lesson.sources must be a non-empty string' };
  }
  const { steps, error } = validateSteps(record.steps);
  if (error) return { lesson: null, error };

  const sources = record.sources.map((source) => source.trim());
  const baseDuration =
    typeof record.baseDuration === 'number' && Number.isFinite(record.baseDuration)
      ? Math.min(Math.max(Math.round(record.baseDuration), 1500), 60000)
      : DEFAULT_DURATION;

  const lesson: Lesson = {
    ...record,
    render: record.render as Lesson['render'],
    id: record.id.trim(),
    title: record.title.trim(),
    subtitle: typeof record.subtitle === 'string' ? record.subtitle.trim() : '',
    sources,
    steps,
    baseDuration,
    category: isNonEmptyString(record.category) ? record.category.trim() : gen.label,
    era: isNonEmptyString(record.era) ? record.era.trim() : gen.era,
    figure: isNonEmptyString(record.figure) ? record.figure.trim() : gen.figure,
  };

  if (isNonEmptyString(record.summary)) lesson.summary = record.summary.trim();
  if (Array.isArray(record.gaps)) {
    const gaps = record.gaps
      .filter((gap) => typeof gap === 'string')
      .map((gap) => gap.trim())
      .filter(Boolean);
    if (gaps.length > 0) lesson.gaps = gaps;
  }
  return { lesson, error: '' };
}

/**
 * Load every available AMT module. Always resolves; never throws.
 * @returns {Promise<{lessons: import('../src/types').Lesson[], statuses: Record<string, {status: string, label: string, file: string, reason?: string}>}>}
 */
export async function loadAmtLessons() {
  const statuses: Record<string, Status> = {};
  const lessons: Lesson[] = [];
  const seenIds = new Set<string>();

  for (const gen of AMT_GENERATIONS) {
    const loader = MODULE_LOADERS[gen.path];
    if (!loader) {
      statuses[gen.key] = {
        status: 'pending',
        label: gen.label,
        file: gen.file,
        reason: `${gen.file} has not been added to this workspace yet.`,
      };
      continue;
    }
    try {
      const mod = await loader();
      const module = mod as { lesson?: unknown; default?: unknown };
      const raw =
        module && typeof module === 'object'
          ? module.lesson !== undefined
            ? module.lesson
            : module.default
          : undefined;
      if (raw == null) {
        statuses[gen.key] = {
          status: 'blocked',
          label: gen.label,
          file: gen.file,
          reason: `${gen.file} exports lesson = null (pending or blocked).`,
        };
        continue;
      }
      const { lesson, error } = normalizeAmtLesson(raw, gen);
      if (!lesson) {
        statuses[gen.key] = {
          status: 'invalid',
          label: gen.label,
          file: gen.file,
          reason: error,
        };
        console.warn(`[atlas] AMT ${gen.label} module skipped: ${error}`);
        continue;
      }
      if (seenIds.has(lesson.id)) {
        statuses[gen.key] = {
          status: 'invalid',
          label: gen.label,
          file: gen.file,
          reason: `duplicate lesson id "${lesson.id}"`,
        };
        console.warn(`[atlas] AMT ${gen.label} module skipped: duplicate id ${lesson.id}`);
        continue;
      }
      seenIds.add(lesson.id);
      lessons.push(lesson);
      statuses[gen.key] = { status: 'ready', label: gen.label, file: gen.file };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      statuses[gen.key] = { status: 'error', label: gen.label, file: gen.file, reason };
      console.warn(`[atlas] AMT ${gen.label} module failed to load: ${reason}`);
    }
  }

  const order = new Map(AMT_GENERATIONS.map((gen, index) => [gen.label, index]));
  lessons.sort((a, b) => {
    const ai = order.get(a.category ?? '') ?? 99;
    const bi = order.get(b.category ?? '') ?? 99;
    return ai - bi;
  });

  return { lessons, statuses };
}

export function pendingGenerations(statuses: Record<string, Status> | null | undefined) {
  return AMT_GENERATIONS.filter((gen) => statuses?.[gen.key]?.status !== 'ready');
}
