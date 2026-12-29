import { describe, expect, it } from 'vite-plus/test';
import {
  AMT_GENERATIONS,
  loadAmtLessons,
  normalizeAmtLesson,
  pendingGenerations,
} from '@/lessons/networking/amt/index.js';

const GEN_2G = AMT_GENERATIONS[0]!;

function sample(overrides: Record<string, unknown> = {}) {
  return {
    id: '2g',
    title: '2G Infrastructure',
    subtitle: 'GSM and GPRS',
    baseDuration: 8200,
    sources: ['Lecture 08 — 2G 3G Infrastructure, p. 9'],
    steps: [
      { title: 'GSM architecture', description: 'BSS, NSS and databases.', ref: 'p. 9' },
      { title: 'Radio', description: 'FDMA + TDMA.' },
    ],
    render() {
      return undefined;
    },
    ...overrides,
  };
}

describe('AMT aggregator metadata', () => {
  it('lists the four generation modules in teaching order', () => {
    expect(AMT_GENERATIONS.map((gen) => gen.label)).toEqual(['2G', '3G', '4G', '5G']);
    expect(AMT_GENERATIONS.map((gen) => gen.file)).toEqual(['2g.ts', '3g.ts', '4g.ts', '5g.ts']);
  });
});

describe('normalizeAmtLesson', () => {
  it('validates a full module export and adds presentation defaults only where absent', () => {
    const { lesson, error } = normalizeAmtLesson(sample({ steps: sample().steps }), GEN_2G);
    expect(error).toBe('');
    expect(lesson).not.toBeNull();
    expect(lesson?.id).toBe('2g');
    expect(lesson?.subtitle).toBe('GSM and GPRS');
    expect(lesson?.steps).toHaveLength(2);
    expect(lesson?.steps[0]?.ref).toBe('p. 9');
    expect(lesson?.category).toBe('2G');
    expect(lesson?.era).toBe('2G · GSM / GPRS / EDGE');
    expect(lesson?.figure).toBe('FIG. 2G-01');
    expect(lesson?.baseDuration).toBe(8200);
  });

  it('preserves metadata supplied by the lesson author', () => {
    const { lesson } = normalizeAmtLesson(
      sample({
        category: '2G+',
        era: 'Custom era',
        figure: 'CUSTOM FIG',
        summary: 'A summary',
        facts: [{ label: 'Standard', value: 'GSM' }],
        gaps: ['Only 2G is covered.'],
        baseDuration: 1200,
      }),
      GEN_2G,
    );
    expect(lesson?.category).toBe('2G+');
    expect(lesson?.era).toBe('Custom era');
    expect(lesson?.figure).toBe('CUSTOM FIG');
    expect(lesson?.summary).toBe('A summary');
    expect(lesson?.facts).toEqual([{ label: 'Standard', value: 'GSM' }]);
    expect(lesson?.gaps).toEqual(['Only 2G is covered.']);
    expect(lesson?.baseDuration).toBe(1500);
  });

  it('rejects null, blocked and malformed exports with a reason', () => {
    expect(normalizeAmtLesson(null, GEN_2G).error).toMatch(/lesson = null/);
    expect(normalizeAmtLesson('string', GEN_2G).error).toMatch(/not an object/);
    expect(normalizeAmtLesson(sample({ id: ' ' }), GEN_2G).error).toMatch(/lesson.id/);
    expect(normalizeAmtLesson(sample({ title: '' }), GEN_2G).error).toMatch(/lesson.title/);
    expect(normalizeAmtLesson(sample({ subtitle: 4 }), GEN_2G).error).toMatch(/subtitle/);
    expect(normalizeAmtLesson(sample({ render: 'x' }), GEN_2G).error).toMatch(/render/);
    expect(normalizeAmtLesson(sample({ sources: [] }), GEN_2G).error).toMatch(/sources/);
    expect(normalizeAmtLesson(sample({ sources: ['ok', 2] }), GEN_2G).error).toMatch(/sources/);
    expect(normalizeAmtLesson(sample({ steps: [] }), GEN_2G).error).toMatch(/steps/);
    expect(
      normalizeAmtLesson(sample({ steps: [{ title: 'No description' }] }), GEN_2G).error,
    ).toMatch(/step 1/);
  });
});

describe('loadAmtLessons', () => {
  it('always resolves with one status per generation and only valid lessons', async () => {
    const { lessons, statuses } = await loadAmtLessons();
    expect(Object.keys(statuses)).toEqual(['2g', '3g', '4g', '5g']);
    for (const status of Object.values(statuses)) {
      expect(['ready', 'pending', 'blocked', 'invalid', 'error']).toContain(status.status);
      expect(typeof status.reason === 'string' || status.status === 'ready').toBe(true);
    }
    for (const lesson of lessons) {
      expect(typeof lesson.id).toBe('string');
      expect(lesson.id.length).toBeGreaterThan(0);
      expect(typeof lesson.title).toBe('string');
      expect(Array.isArray(lesson.sources)).toBe(true);
      expect(lesson.steps.length).toBeGreaterThan(0);
      expect(typeof lesson.render).toBe('function');
      expect(['2G', '3G', '4G', '5G']).toContain(lesson.category);
    }
    expect(pendingGenerations(statuses).every((gen) => statuses[gen.key]?.status !== 'ready')).toBe(
      true,
    );
  });
});

describe.each(['2g', '3g', '4g', '5g'])('%s renderer', (id) => {
  it.each([390, 1400])('renders every step at %i px in static and playing modes', async (width) => {
    const { lessons, statuses } = await loadAmtLessons();
    const lesson = lessons.find((item) => item.id === id);
    expect(statuses[id]?.status).toBe('ready');
    expect(lesson).toBeDefined();
    const host = document.createElement('div');
    Object.defineProperty(host, 'clientWidth', { value: width });
    document.body.append(host);
    try {
      for (const [index, step] of lesson!.steps.entries()) {
        for (const playing of [false, true]) {
          const cleanup = lesson!.render(host, index, {
            playing,
            speed: 1,
            reducedMotion: false,
            duration: 8000,
          });
          expect(host.querySelector('svg title')?.textContent).toBe(step.title);
          if (typeof cleanup === 'function') cleanup();
        }
      }
    } finally {
      host.remove();
    }
  });
});
