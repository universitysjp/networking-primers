import { describe, expect, it, vi } from 'vite-plus/test';
import { loadAmtLessons } from '@/lessons/networking/amt/index.js';
import { lessons, guides } from '@/lessons/networking/dn/index.js';
import { guidedLesson } from '../src/guides';
import { guide as gsmGuide } from '../src/lessons/networking/amt/guide/2g';
import { describeStation, describeSignal } from '../src/maps/descriptions';
import { scenarioControls } from '../src/scenarios';
import { networkScenarioConfigurations } from '../src/lessons/networking/scenario-config';
import type { Lesson } from '../src/types';
import { normalizeLessons } from '../src/util';

const amt = (await loadAmtLessons()).lessons.map((lesson: Lesson) => guidedLesson(lesson));
const dn = normalizeLessons(lessons, 'dn').lessons.map((lesson) =>
  guidedLesson(lesson, guides[lesson.id]),
);

describe('guide validation', () => {
  it('keeps the original lesson available when a guide references missing content', async () => {
    const lesson = (await loadAmtLessons()).lessons.find((item) => item.id === '2g')!;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const missingStep = { ...gsmGuide, explore: [lesson.steps.length] };
      expect(guidedLesson(lesson, missingStep)).toBe(lesson);
      const missingStation = {
        ...gsmGuide,
        build: [{ ...gsmGuide.build[0]!, path: 'ms unknown' }],
      };
      expect(guidedLesson(lesson, missingStation)).toBe(lesson);
      expect(warn).toHaveBeenCalledTimes(2);
    } finally {
      warn.mockRestore();
    }
  });
});

describe('Guided lessons', () => {
  it('starts each lesson wide, isolates one exchange, then builds toward the full examples', () => {
    expect(amt).toHaveLength(4);
    expect(dn).toHaveLength(13);
    expect(dn[0]?.id).toBe('lan');
    expect(amt.flatMap((lesson: Lesson) => lesson.steps)).toHaveLength(51);
    expect(dn.flatMap((lesson) => lesson.steps)).toHaveLength(138);
    for (const lesson of [...amt, ...dn]) {
      expect(lesson.steps[0]?.section, lesson.id).toBe('Overview');
      expect(lesson.steps[1]?.section, lesson.id).toBe('Build the path');
      expect(lesson.map?.scenes[1]?.nodes, lesson.id).toHaveLength(2);
      expect(lesson.map?.scenes, lesson.id).toHaveLength(lesson.steps.length);
      expect(['Explore', 'Scenarios']).toContain(lesson.steps.at(-1)?.section);
      for (const [i, step] of lesson.steps.entries()) {
        const where = `${lesson.id} ${i}`;
        const scene = lesson.map!.scenes[i]!;
        expect(scene.beats.length, where).toBeGreaterThan(0);
        if (step.section === 'Overview' || step.section === 'Build the path') {
          expect(step.ref, where).toMatch(/\d/);
          for (const node of [...scene.nodes, ...(scene.portrait ?? [])]) {
            expect(describeStation(node), `${where} ${node.name}`).toBeTruthy();
          }
        }
        if (step.section !== 'Build the path') continue;
        expect(scene.beats, where).toHaveLength(scene.nodes.length - 1);
        for (const [j, beat] of scene.beats.entries()) {
          const hop = beat[0]!;
          expect(hop.from, where).toBe(scene.nodes[j]!.id);
          expect(hop.to, where).toBe(scene.nodes[j + 1]!.id);
          expect(describeSignal(hop.label), where).toBeTruthy();
        }
      }
    }
  });

  it('introduces GSM one link at a time after the complete overview', () => {
    const gsm = amt[0]!;
    const scenes = gsm.map!.scenes;
    expect(scenes[0]!.nodes.map((n) => n.id).sort()).toEqual(
      ['ms', 'bts', 'bsc', 'msc', 'pstn', 'hlr', 'auc', 'eir', 'sgsn', 'ggsn', 'net'].sort(),
    );
    expect(scenes[1]!.beats).toEqual([[{ from: 'ms', to: 'bts', label: 'Um' }]]);
    expect(scenes.slice(1, 8).map((s) => s.beats.at(-1)![0]!.label)).toEqual([
      'Um',
      'Abis',
      'A',
      'Voice',
      'Gb',
      'Gn / GTP',
      'IP',
    ]);
  });

  it('keeps the GSM overview and each close-up inspectable at both stage sizes', () => {
    const gsm = amt[0]!;
    for (const width of [350, 850]) {
      const host = document.createElement('div');
      Object.defineProperties(host, {
        clientWidth: { value: width },
        clientHeight: { value: 520 },
      });
      for (let i = 0; i < 8; i++) {
        const current = gsm.map!.scenes[i]!;
        let duration = 0;
        const cleanup = gsm.render(host, i, {
          playing: false,
          reducedMotion: true,
          speed: 1,
          duration: 5500,
          setBaseDuration: (ms) => (duration = ms),
        });
        try {
          expect(duration).toBeGreaterThanOrEqual(5500);
          expect(
            Array.from(host.querySelectorAll('g[data-station]'), (g) =>
              g.getAttribute('data-station'),
            ),
          ).toEqual(current.nodes.map((n) => n.id));
          expect(
            host.querySelector(`[data-signal="${current.beats.at(-1)![0]!.label}"]`),
          ).toBeTruthy();
          expect(host.querySelector('animateMotion')).toBeNull();
        } finally {
          cleanup?.();
        }
      }
    }
  });

  it('keeps DTP combinations aligned when the introductory path precedes them', () => {
    const lesson = dn.find((item) => item.id === 'vlans')!;
    const root = document.createElement('div');
    const runs: number[] = [];
    const paint = scenarioControls(
      root,
      (i) => runs.push(i),
      (item) => networkScenarioConfigurations[item.id],
    );
    paint(lesson, 0);
    expect(root.hidden).toBe(true);
    const start = lesson.steps.findIndex((s) => s.action);
    paint(lesson, start);
    const [a, b] = root.querySelectorAll('select');
    root.querySelector<HTMLButtonElement>('[data-scenario="choice-group"]')!.click();
    for (const port of [a!, b!, a!]) {
      port.selectedIndex = 1 - port.selectedIndex;
      port.dispatchEvent(new Event('change', { bubbles: true }));
    }
    expect(runs).toEqual([1, 2, 4, 3].map((i) => start + i));
    paint(lesson, start + 3);
    expect([a!.value, b!.value]).toEqual(['Auto', 'Desirable']);
  });

  it('keeps user traffic on the data planes under either control model', () => {
    const scenes = dn.find((l) => l.id === 'evolution')!.map!.scenes;
    for (const index of [-4, -1]) {
      expect(
        scenes
          .at(index)!
          .beats.flat()
          .map((h) => h.to),
      ).toEqual(['a', 'dpA', 'dpB', 'b', 'sink']);
    }
  });
});
