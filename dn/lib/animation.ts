import { circle, esc, makeRenderer, wire } from './kit.js';
import { travelMs } from '../../shared/motion.js';

type Flow = { start: number; tone: string };
type FlowSlot = { start: number; duration: number };
type LessonContent = { steps: { title: string; description: string }[] };
export type DrawFlow = (label: string, d: string, start?: number, end?: number, tone?: string) => string;
type MotionApi = {
  qa: (selector: string) => SVGPathElement[];
  q: (selector: string) => SVGPathElement;
  renderedLength: (path: SVGPathElement) => number;
  setBaseDuration: (duration: number) => void;
  along: (path: SVGPathElement, element: SVGPathElement, progress: number, options: { opacity: number }) => void;
};

// Authored start times specify the order of events. Parallel flows start
// together; each gets enough time to cover its own rendered path at 1×.
export function scheduleFlows(paths: { start: number }[], lengths: number[]) {
  const starts = [...new Set(paths.map((p) => p.start))].sort((a, b) => a - b);
  const slots: FlowSlot[] = [];
  let cursor = 240;
  for (const start of starts) {
    let end = cursor;
    paths.forEach((path, i) => {
      if (path.start !== start) return;
      const duration = travelMs(lengths[i]!);
      slots[i] = { start: cursor, duration };
      end = Math.max(end, cursor + duration);
    });
    cursor = end + 160;
  }
  return { slots, duration: Math.max(5500, Math.ceil(cursor + 240)) };
}

export function station(id: string, svg: string) {
  return `<g data-station="${esc(id)}">${svg}</g>`;
}

// Use the same SVG path for the inspection target, arrow and travelling packet.
export function animatedLesson<T extends LessonContent>(content: T, draw: (index: number, flow: DrawFlow) => string) {
  const render = makeRenderer(
    content.steps.map((step, index) => () => {
      const paths: Flow[] = [];
      function flow(label: string, d: string, start = 0, end = 1, tone = 'accent') {
        const id = paths.length;
        paths.push({ start, tone });
        return `<g data-signal="${esc(label)}">
        <path d="${d}" fill="none" stroke="transparent" stroke-width="26" pointer-events="stroke"/>
        ${wire(d, { tone, w: 3, arrow: true, data: `data-path="${id}"` })}
      </g>`;
      }
      const svg = draw(index, flow);
      const packets = paths
        .map(
          ({ tone }) =>
            `<g data-traveller opacity="0" pointer-events="none">
        ${circle(0, 0, 16, { fill: tone, stroke: 'none', fo: 0.2 })}
        ${circle(0, 0, 9, { fill: tone, stroke: 'white', sw: 3 })}
      </g>`,
        )
        .join('');
      return {
        title: step.title,
        desc: step.description,
        svg: svg + packets,
        motion(api: MotionApi) {
          const dots = api.qa('[data-traveller]');
          const tracks = paths.map((_, i) => api.q(`[data-path="${i}"]`));
          const lengths = tracks.map((track) => api.renderedLength(track));
          const plan = scheduleFlows(paths, lengths);
          api.setBaseDuration(plan.duration);
          return (progress: number) => {
            plan.slots.forEach(({ start, duration }, i) => {
              const t = (progress * plan.duration - start) / duration;
              if (t <= 0 || t >= 1) {
                dots[i]!.style.opacity = '0';
                return;
              }
              api.along(tracks[i]!, dots[i]!, t, { opacity: Math.min(t, 1 - t) * 12 });
            });
          };
        },
      };
    }),
  );
  return { ...content, render };
}
