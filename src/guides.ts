import type { Lesson, LessonStep } from '@/types';
import { withMapCapability, type NetworkLesson } from '@/maps/capability';
import type { Guide, GuideCloseup } from '@/guide-types';
import { maps } from '@/maps/registry';
import { gsmOverview } from '@/maps/gsm';
import { renderGsmOverview } from '@/maps/gsm-overview';
import { renderCloseup } from '@/maps/closeup';
import { portrait, route, scene, type Scene } from '@/maps/scene';

const amtGuideModules = import.meta.glob<Guide>('./lessons/networking/amt/guide/*.ts', {
  eager: true,
  import: 'guide',
});

/** Guides indexed by the lesson IDs used by the course registry. */
export const amtGuides = Object.entries(amtGuideModules).reduce<Record<string, Guide>>(
  (guides, [path, guide]) => {
    const id = path.match(/\/([^/]+)\.ts$/)?.[1];
    if (id) guides[id] = guide;
    return guides;
  },
  {},
);

// Reuse the authored devices, including their lesson-specific inspection text.
// Each step adds just one exchange; previous links stay visible for context.
function closeup(source: Scene, step: GuideCloseup): Scene {
  const nodes = step.path.split(' ').map((id, i) => {
    const device = source.nodes.find((n) => n.id === id);
    if (!device) throw new Error(`Unknown station ${id} in ${step.path}`);
    return { ...device, x: i * 200, y: i % 2 ? 0 : 112, above: i % 2 === 1 };
  });
  const result = scene(nodes, route(step.path, ...step.labels));
  result.closeup = true;
  if (nodes.length < 4) return result;
  const positions: [number, number, boolean?][] = [
    [0, 0, true],
    [1, 1, true],
    [2, 2, true],
    [1, 3],
    [0, 4],
  ];
  return portrait(result, Object.fromEntries(nodes.map((n, i) => [n.id, positions[i]!])));
}

/** Validate the references a guide makes into its lesson and network scenes. */
function guideProblem(guide: Guide, lesson: Lesson, originals: Scene[]): string | undefined {
  const validIndex = (index: number) =>
    Number.isInteger(index) && index >= 0 && index < lesson.steps.length && !!originals[index];
  if (!validIndex(guide.overview.base)) return 'overview refers to a missing lesson step or scene';
  for (const item of guide.build) {
    if (!validIndex(item.base)) return `close-up refers to missing step or scene ${item.base}`;
    const stops = item.path.split(' ');
    if (stops.length < 2 || stops.length > 5 || stops.some((id) => !id)) {
      return `close-up path must contain between two and five stations: ${item.path}`;
    }
    if (item.labels.length === 0) return `close-up path has no link labels: ${item.path}`;
    const source = originals[item.base]!;
    const missing = stops.find((id) => !source.nodes.some((node) => node.id === id));
    if (missing) return `close-up refers to unknown station ${missing}`;
  }
  if (guide.explore.some((index) => !validIndex(index))) {
    return 'explore refers to a missing lesson step or scene';
  }
  return undefined;
}

export function guidedLesson(lesson: Lesson, guide = amtGuides[lesson.id]): NetworkLesson {
  const originals = maps[lesson.id];
  if (!guide || !originals) return lesson;
  const problem = guideProblem(guide, lesson, originals);
  if (problem) {
    console.warn(`[guides] ${lesson.id}: ${problem}; using the original lesson.`);
    return lesson;
  }
  const { overview, build, explore } = guide;
  const gsm = lesson.id === '2g';
  const scenes = [
    gsm ? gsmOverview : originals[overview.base]!,
    ...build.map((item) => closeup(originals[item.base]!, item)),
    ...explore.map((i) => originals[i]!),
  ];
  const steps: LessonStep[] = [
    { ...overview, section: 'Overview' },
    ...build.map((item) => ({ ...item, section: 'Build the path' as const })),
    ...explore.map((i): LessonStep => {
      const step = lesson.steps[i]!;
      return { ...step, section: step.action ? 'Scenarios' : 'Explore' };
    }),
  ];
  return {
    ...withMapCapability(lesson, scenes),
    steps,
    render(host, i, options) {
      if (i === 0 && gsm) return renderGsmOverview(host, gsmOverview, options);
      if (i > 0 && i <= build.length) return renderCloseup(host, scenes[i]!, options);
      return lesson.render(host, i === 0 ? overview.base : explore[i - build.length - 1]!, options);
    },
  };
}
