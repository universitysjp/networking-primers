import { describe, expect, it } from 'vite-plus/test';
import type { Lesson } from '../src/types';
import {
  buildHash,
  categoryOf,
  computeStepDuration,
  esc,
  factsFor,
  formatSpeed,
  formatStepLabel,
  normalizeLessons,
  parseHash,
  readPersisted,
  writePersisted,
} from '../src/util';

function validLesson(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    title: `Lesson ${id}`,
    subtitle: 'A subtitle',
    sources: ['LMS source p. 1'],
    steps: [{ title: 'Step one', description: 'First step description' }],
    render() {
      return undefined;
    },
    ...overrides,
  };
}

describe('formatting helpers', () => {
  it('formats speed, step labels and duration', () => {
    expect(formatSpeed(1)).toBe('1×');
    expect(formatSpeed(0.75)).toBe('0.75×');
    expect(formatSpeed(1.5)).toBe('1.5×');
    expect(formatStepLabel(0, 5)).toBe('STEP 01 OF 05');
    expect(formatStepLabel(4, 12)).toBe('STEP 05 OF 12');
    expect(computeStepDuration(7200, 1.5)).toBe(4800);
  });

  it('escapes HTML-sensitive characters', () => {
    expect(esc('<script>"x" & \'y\'</script>')).toBe(
      '&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;',
    );
    expect(esc(null)).toBe('');
    expect(esc(42)).toBe('42');
  });
});

describe('normalizeLessons', () => {
  it('accepts valid entries and keeps optional metadata', () => {
    const raw = [
      validLesson('dn-a', {
        sources: [' IIN3502 Lecture 1 ', 'IIN3502 Lecture 2'],
        steps: [
          { title: 'One', description: 'First', ref: 'L1 p.2' },
          { title: 'Two', description: 'Second' },
        ],
        summary: 'Short summary',
        baseDuration: 7000,
        facts: [{ label: 'Standard', value: 'STP' }],
        gaps: ['No fabricated detail'],
      }),
    ];
    const { lessons, skipped } = normalizeLessons(raw, 'dn');
    expect(skipped).toBe(0);
    expect(lessons).toHaveLength(1);
    const lesson = lessons[0]!;
    expect(lesson.id).toBe('dn-a');
    expect(lesson.sources).toEqual(['IIN3502 Lecture 1', 'IIN3502 Lecture 2']);
    expect(lesson.steps[0]?.ref).toBe('L1 p.2');
    expect(lesson.summary).toBe('Short summary');
    expect(lesson.baseDuration).toBe(7000);
    expect(lesson.facts).toEqual([{ label: 'Standard', value: 'STP' }]);
    expect(lesson.gaps).toEqual(['No fabricated detail']);
  });

  it('skips invalid, incomplete and duplicate entries without throwing', () => {
    const raw = [
      null,
      'nope',
      validLesson(''),
      validLesson('no-render', { render: 'not a function' }),
      validLesson('no-steps', { steps: [] }),
      validLesson('bad-step', { steps: [{ title: 'Only title' }] }),
      validLesson('dup'),
      validLesson('dup'),
      validLesson('good', { sources: undefined, subtitle: 123 }),
      validLesson('good-2', { facts: 'not-an-array', gaps: ['ok', 5, '  '] }),
    ];
    const { lessons, skipped } = normalizeLessons(raw, 'dn');
    expect(lessons.map((lesson) => lesson.id)).toEqual(['dup', 'good', 'good-2']);
    expect(skipped).toBe(7);
    const good = lessons[1]!;
    expect(good.sources).toEqual([]);
    expect(good.subtitle).toBe('');
    const good2 = lessons[2]!;
    expect(good2.sources).toEqual(['LMS source p. 1']);
    expect(good2.facts).toBeUndefined();
    expect(good2.gaps).toEqual(['ok']);
  });

  it('returns an empty list for non-array input', () => {
    expect(normalizeLessons(null, 'dn')).toEqual({ lessons: [], skipped: 0 });
    expect(normalizeLessons({ lessons: [] }, 'dn')).toEqual({ lessons: [], skipped: 0 });
  });
});

describe('track metadata helpers', () => {
  const amt: Lesson[] = [
    {
      ...(validLesson('gsm', { category: '2G' }) as unknown as Lesson),
    },
    {
      ...(validLesson('lte', { category: '4G' }) as unknown as Lesson),
    },
    {
      ...(validLesson('umts') as unknown as Lesson),
    },
  ];
  const dn: Lesson[] = [
    validLesson('dn-stp', { category: 'Layer 2' }) as unknown as Lesson,
    validLesson('dn-ospf', { category: 'Layer 3' }) as unknown as Lesson,
  ];

  it('normalizes categories with a track fallback', () => {
    expect(categoryOf(amt[0]!, 'amt')).toBe('2G');
    expect(categoryOf(amt[2]!, 'amt')).toBe('AMT');
    expect(categoryOf(dn[0]!, 'dn')).toBe('LAYER 2');
  });

  it('builds fallback facts for modules without metadata', () => {
    const facts = factsFor(dn[0]!, 'dn');
    expect(facts).toEqual([
      { label: 'Track', value: 'Distributed Networks' },
      { label: 'Steps', value: '1' },
      { label: 'Sources', value: '1 citation' },
    ]);
  });
});

describe('hash routing', () => {
  it('round-trips track, lesson id and step', () => {
    const hash = buildHash('amt', '2g', 3);
    expect(hash).toBe('#/amt/2g/3');
    expect(parseHash(hash)).toEqual({ track: 'amt', lessonId: '2g', stepIndex: 3 });
    expect(parseHash('#/dn/dn-stp/0')).toEqual({ track: 'dn', lessonId: 'dn-stp', stepIndex: 0 });
    expect(parseHash('#/dn')).toEqual({ track: 'dn', lessonId: undefined, stepIndex: 0 });
  });

  it('ignores unknown tracks and clamps negative step numbers', () => {
    expect(parseHash('')).toBeNull();
    expect(parseHash('#/unknown/x/1')).toBeNull();
    expect(parseHash('#/amt/%E0%A4%A/1')).toBeNull();
    expect(parseHash('#/amt/2g/-4')).toEqual({ track: 'amt', lessonId: '2g', stepIndex: 0 });
    expect(parseHash('#/amt/2g/not-a-number')).toEqual({
      track: 'amt',
      lessonId: '2g',
      stepIndex: 0,
    });
  });
});

describe('persisted state migration', () => {
  it('falls back to the legacy key and shifts old 5G steps by one', () => {
    window.localStorage.clear();
    window.localStorage.setItem(
      'mobile-systems-atlas:v1',
      JSON.stringify({
        theme: 'dark',
        reducedMotion: true,
        speed: 1.5,
        last: {
          amt: { lessonId: '5g', stepIndex: 3 },
          dn: { lessonId: 'dn-stp', stepIndex: 2 },
        },
      }),
    );

    expect(readPersisted()).toEqual({
      theme: 'dark',
      reducedMotion: true,
      speed: 1.5,
      last: {
        amt: { lessonId: '5g', stepIndex: 4 },
        dn: { lessonId: 'dn-stp', stepIndex: 2 },
      },
    });
    expect(window.localStorage.getItem('mobile-systems-atlas:v1')).not.toBeNull();
  });

  it('prefers the new key, keeps its 5G steps unshifted, and persists without clearing legacy state', () => {
    window.localStorage.clear();
    const legacy = JSON.stringify({
      theme: 'dark',
      last: { amt: { lessonId: '5g', stepIndex: 1 } },
    });
    window.localStorage.setItem('mobile-systems-atlas:v1', legacy);
    window.localStorage.setItem(
      'networking-primers:v1',
      JSON.stringify({
        theme: 'light',
        speed: 1.25,
        last: { amt: { lessonId: '5g', stepIndex: 2 } },
      }),
    );

    expect(readPersisted()).toEqual({
      theme: 'light',
      speed: 1.25,
      last: { amt: { lessonId: '5g', stepIndex: 2 } },
    });

    const next = {
      theme: 'light' as const,
      speed: 2,
      last: { amt: { lessonId: '5g', stepIndex: 5 } },
    };
    writePersisted(next);
    expect(JSON.parse(window.localStorage.getItem('networking-primers:v1') ?? 'null')).toEqual(
      next,
    );
    expect(window.localStorage.getItem('mobile-systems-atlas:v1')).toBe(legacy);
  });
});
