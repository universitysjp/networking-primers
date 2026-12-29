/**
 * Distributed Networks (IIN3502) — interactive diagram lessons.
 *
 * Shared contract: `lessons` is an array of
 *   { id, title, subtitle, sources: string[], steps: [{ title, description, ref? }],
 *     render(container, stepIndex, options) -> cleanup | void, ...optional metadata }
 * where options = { playing, speed, reducedMotion, duration } and duration is
 * the real milliseconds allotted to the current step at the current speed.
 *
 * The shared shell owns navigation, step text, references and playback. Each
 * lesson draws (and animates) its diagram inside `container` and returns a
 * cleanup function that cancels any pending animation frame.
 *
 * Integration note: this file is loaded lazily as a raw browser ES module (the
 * build emits src/lessons/networking/dn as /dn beside the app instead of bundling it), so bundler-only
 * features such as import.meta.glob are intentionally not used. Each lesson
 * module exports a named `lesson` (or `null` when the LMS materials do not
 * support it). Every slot below tries its expected file paths in order and
 * silently skips missing or null modules, so the DN track still works while
 * separate lesson modules land.
 *
 * See src/lessons/networking/dn/README.md for source mapping, coverage and documented gaps.
 */

const SLOTS = [
  { name: 'lan', candidates: ['./lan.js'] },
  { name: 'vlans', candidates: ['./vlans.js'] },
  { name: 'stp', candidates: ['./stp.js'] },
  { name: 'stp-variants', candidates: ['./stp-variants.js', './lessons/stp-variants.js'] },
  { name: 'etherchannel', candidates: ['./etherchannel.js'] },
  { name: 'vtp', candidates: ['./vtp.js', './lessons/vtp.js'] },
  { name: 'vtp-variants', candidates: ['./vtp-variants.js', './lessons/vtp-variants.js'] },
  { name: 'hsrp', candidates: ['./hsrp.js'] },
  { name: 'routing', candidates: ['./routing.js'] },
  { name: 'acl', candidates: ['./acl.js'] },
  { name: 'qos', candidates: ['./qos.js'] },
  { name: 'wan', candidates: ['./wan.js', './lessons/wan.js'] },
  { name: 'evolution', candidates: ['./evolution.js'] },
];

type Lesson = { id: string; render: (...args: never[]) => unknown; steps: unknown[] };
type Slot = { name: string; candidates: string[] };

function isLessonShape(value: unknown): value is Lesson {
  if (value === null || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.trim().length > 0 &&
    typeof candidate.render === 'function' &&
    Array.isArray(candidate.steps) &&
    candidate.steps.length > 0
  );
}

async function loadSlot(slot: Slot): Promise<Lesson | null> {
  for (const path of slot.candidates) {
    let mod;
    try {
      mod = await import(path);
    } catch {
      // The module for this slot has not been delivered at this path.
      continue;
    }
    if (!mod) continue;
    const lesson = mod.lesson ?? mod.default?.lesson ?? null;
    // null (or an unfinished module with no export yet) means "no lesson here".
    if (lesson === null || lesson === undefined) return null;
    if (isLessonShape(lesson)) return lesson;
    console.warn(`[dn] "${path}" did not export a valid lesson; skipped.`);
    return null;
  }
  return null;
}

const resolved = await Promise.all(SLOTS.map((slot) => loadSlot(slot)));

/** Lessons in teaching order, filtered to delivered, valid modules. */
export const lessons = resolved.filter(isLessonShape);

export const guides = Object.fromEntries(
  await Promise.all(
    lessons.map(async ({ id }) => {
      try {
        const { guide } = await import(`./guide/${id}.js`);
        return [id, guide];
      } catch {
        // Keep the native examples usable if an optional guide is unavailable.
        return [id, undefined];
      }
    }),
  ),
);
