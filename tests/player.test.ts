import { describe, expect, it } from 'vite-plus/test';
import { StepPlayer } from '../src/player';
import type { Lesson } from '../src/types';
import { computeStepDuration } from '../src/util';

function makeLesson(baseDuration = 4000, stepCount = 3): Lesson {
  return {
    id: 'test-lesson',
    title: 'Test lesson',
    subtitle: 'Unit test fixture',
    sources: ['Fixture source'],
    baseDuration,
    steps: Array.from({ length: stepCount }, (_, index) => ({
      title: `Step ${index + 1}`,
      description: `Description ${index + 1}`,
    })),
    render() {
      return undefined;
    },
  };
}

function harness() {
  let now = 1000;
  let nextHandle = 1;
  const frames = new Map<number, FrameRequestCallback>();
  const changes: string[] = [];
  const progress: number[] = [];
  const player = new StepPlayer(
    {
      onChange: (reason) => changes.push(reason),
      onProgress: (value) => progress.push(value),
    },
    {
      raf: (callback) => {
        const handle = nextHandle;
        nextHandle += 1;
        frames.set(handle, callback);
        return handle;
      },
      caf: (handle) => {
        frames.delete(handle);
      },
      now: () => now,
    },
  );
  const advance = (ms: number) => {
    now += ms;
    const pending = [...frames.values()];
    frames.clear();
    for (const callback of pending) callback(now);
  };
  return {
    player,
    changes,
    progress,
    advance,
    pending: () => frames.size,
  };
}

describe('computeStepDuration', () => {
  it('scales the base duration by speed and never returns a non-positive value', () => {
    expect(computeStepDuration(6000, 1)).toBe(6000);
    expect(computeStepDuration(6000, 2)).toBe(3000);
    expect(computeStepDuration(6000, 0.5)).toBe(12000);
    expect(computeStepDuration(6000, 1.5)).toBe(4000);
    expect(computeStepDuration(6000, 0)).toBe(6000);
    expect(computeStepDuration(0, 4)).toBe(1625);
  });
});

describe('StepPlayer', () => {
  it('keeps a separate measured duration per step and preserves progress on resize', () => {
    const { player, advance } = harness();
    player.setLesson(makeLesson(6500));
    player.play();
    expect(player.setBaseDuration(10000)).toBe(10000);
    advance(4000);
    expect(player.progress).toBeCloseTo(0.4);
    player.setSpeed(2);
    expect(player.setBaseDuration(12000)).toBe(6000);
    expect(player.elapsed).toBe(2400);
    advance(3600);
    expect(player.stepIndex).toBe(1);
    expect(player.duration).toBe(3250);
    player.prev();
    expect(player.duration).toBe(6000);
  });

  it('runs a selected scenario once and lets normal playback continue from it', () => {
    const { player, advance, pending } = harness();
    player.setLesson(makeLesson(4000));
    player.goToStep(1, { runOnce: true });
    expect(player.playing).toBe(true);
    advance(4000);
    expect(player.playing).toBe(false);
    expect(player.progress).toBe(1);
    expect(player.stepIndex).toBe(1);
    expect(pending()).toBe(0);
    player.play();
    advance(4000);
    expect(player.stepIndex).toBe(2);
    player.setReducedMotion(true);
    player.goToStep(0, { runOnce: true });
    expect(player.playing).toBe(false);
    expect(pending()).toBe(0);
    player.play();
    advance(4000);
    expect(player.stepIndex).toBe(1);
  });

  it('loads a lesson paused at a clamped step and exposes diagram options', () => {
    const { player, changes } = harness();
    player.speed = 1.25;
    player.setLesson(makeLesson(5000, 3), 99);
    expect(player.stepIndex).toBe(2);
    expect(player.playing).toBe(false);
    expect(changes[0]).toBe('lesson');
    expect(player.getOptions()).toEqual({
      playing: false,
      speed: 1.25,
      reducedMotion: false,
      duration: 4000,
    });
  });

  it('plays, reports progress, auto-advances and stops after the final step', () => {
    const { player, changes, advance, pending } = harness();
    player.setLesson(makeLesson(4000, 3), 0);
    player.play();
    expect(player.playing).toBe(true);
    expect(pending()).toBe(1);

    advance(2000);
    expect(player.stepIndex).toBe(0);
    expect(player.progress).toBeCloseTo(0.5, 4);

    advance(2000);
    expect(player.stepIndex).toBe(1);
    expect(player.progress).toBe(0);
    expect(player.playing).toBe(true);
    expect(changes).toContain('auto');

    advance(4000);
    expect(player.stepIndex).toBe(2);
    advance(4000);
    expect(player.playing).toBe(false);
    expect(player.progress).toBe(1);
    expect(player.stepIndex).toBe(2);
    expect(pending()).toBe(0);
    expect(changes[changes.length - 1]).toBe('playing');
  });

  it('pauses with frozen progress and resumes from the same position', () => {
    const { player, advance, pending } = harness();
    player.setLesson(makeLesson(4000, 2), 0);
    player.play();
    advance(1000);
    player.pause();
    expect(player.playing).toBe(false);
    expect(player.progress).toBeCloseTo(0.25, 4);
    expect(pending()).toBe(0);
    advance(5000);
    expect(player.progress).toBeCloseTo(0.25, 4);
    expect(player.stepIndex).toBe(0);

    player.play();
    advance(1000);
    expect(player.progress).toBeCloseTo(0.5, 4);
    expect(player.stepIndex).toBe(0);
  });

  it('navigates steps manually, resets to step 1 and clamps at the ends', () => {
    const { player, advance } = harness();
    player.setLesson(makeLesson(4000, 3), 0);
    player.next();
    expect(player.stepIndex).toBe(1);
    player.prev();
    expect(player.stepIndex).toBe(0);
    player.prev();
    expect(player.stepIndex).toBe(0);

    advance(1000);
    player.goToStep(5);
    expect(player.stepIndex).toBe(2);
    player.next();
    expect(player.stepIndex).toBe(2);

    player.reset();
    expect(player.stepIndex).toBe(0);
    expect(player.playing).toBe(false);
    expect(player.progress).toBe(0);
  });

  it('keeps playing after a manual step jump and while speed changes', () => {
    const { player, advance, pending } = harness();
    player.setLesson(makeLesson(4000, 3), 0);
    player.play();
    advance(800);
    player.goToStep(2);
    expect(player.playing).toBe(true);
    expect(player.stepIndex).toBe(2);
    expect(player.progress).toBe(0);

    player.setSpeed(2);
    expect(player.duration).toBe(2000);
    expect(player.playing).toBe(true);
    advance(1000);
    expect(player.progress).toBeCloseTo(0.5, 4);
    advance(1000);
    expect(player.playing).toBe(false);
    expect(player.stepIndex).toBe(2);
    expect(pending()).toBe(0);
  });

  it('keeps a packet at its current position when the speed changes', () => {
    const { player, advance } = harness();
    player.setLesson(makeLesson(4000));
    player.play();
    advance(1500);
    player.setSpeed(2);
    expect(player.progress).toBeCloseTo(0.375);
    advance(250);
    expect(player.progress).toBeCloseTo(0.5);
    player.pause();
    player.setSpeed(0.5);
    expect(player.progress).toBeCloseTo(0.5);
    player.play();
    advance(4000);
    expect(player.stepIndex).toBe(1);
  });

  it('replays from step 1 after a completed run', () => {
    const { player, advance } = harness();
    player.setLesson(makeLesson(2000, 1), 0);
    player.play();
    advance(2000);
    expect(player.playing).toBe(false);
    expect(player.progress).toBe(1);
    player.play();
    expect(player.stepIndex).toBe(0);
    expect(player.playing).toBe(true);
    expect(player.progress).toBe(0);
  });

  it('reduced motion pauses playback and is reflected in diagram options', () => {
    const { player, changes } = harness();
    player.setLesson(makeLesson(4000, 2), 0);
    player.play();
    player.setReducedMotion(true);
    expect(player.playing).toBe(false);
    expect(player.reducedMotion).toBe(true);
    expect(changes[changes.length - 1]).toBe('motion');
    expect(player.getOptions().reducedMotion).toBe(true);
  });

  it('unloads cleanly when a track has no lessons', () => {
    const { player, changes, pending } = harness();
    player.setLesson(makeLesson(4000, 2), 0);
    player.play();
    player.unload();
    expect(player.lesson).toBeNull();
    expect(player.playing).toBe(false);
    expect(player.stepCount).toBe(0);
    expect(pending()).toBe(0);
    expect(changes[changes.length - 1]).toBe('unload');
  });
});
