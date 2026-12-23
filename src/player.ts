import type { DiagramOptions, Lesson } from './types';
import { clamp, computeStepDuration, DEFAULT_BASE_DURATION } from './util';

export type PlayerChangeReason =
  | 'lesson'
  | 'step'
  | 'auto'
  | 'reset'
  | 'playing'
  | 'speed'
  | 'motion'
  | 'unload';

export interface PlayerCallbacks {
  onChange: (reason: PlayerChangeReason) => void;
  onProgress: (progress: number, elapsed: number, duration: number) => void;
}

type Raf = (callback: FrameRequestCallback) => number;
type Caf = (handle: number) => void;

const fallbackRaf: Raf = (callback) =>
  window.setTimeout(() => callback(performance.now()), 16) as unknown as number;
const fallbackCaf: Caf = (handle) => window.clearTimeout(handle);

/**
 * Drives the step timeline. It is deliberately independent from rendering:
 * the shell reacts to change events and calls the active lesson's render().
 * Duration passed to render() is always the real time of one step in ms at
 * the current speed.
 */
export class StepPlayer {
  lesson: Lesson | null = null;
  stepIndex = 0;
  playing = false;
  speed = 1;
  reducedMotion = false;

  private elapsedMs = 0;
  private progressValue = 0;
  private startedAt = 0;
  private singleStep = false;
  private rafId: number | null = null;
  private readonly raf: Raf;
  private readonly caf: Caf;

  constructor(
    private readonly callbacks: PlayerCallbacks,
    deps?: { raf?: Raf; caf?: Caf; now?: () => number },
  ) {
    this.raf =
      deps?.raf ??
      (typeof window !== 'undefined' && window.requestAnimationFrame
        ? window.requestAnimationFrame.bind(window)
        : fallbackRaf);
    this.caf =
      deps?.caf ??
      (typeof window !== 'undefined' && window.cancelAnimationFrame
        ? window.cancelAnimationFrame.bind(window)
        : fallbackCaf);
    this.now = deps?.now ?? (() => performance.now());
  }

  private readonly now: () => number;

  get stepCount(): number {
    return this.lesson?.steps.length ?? 0;
  }

  get baseDuration(): number {
    return (
      this.lesson?.steps[this.stepIndex]?.baseDuration ??
      this.lesson?.baseDuration ??
      DEFAULT_BASE_DURATION
    );
  }

  // A renderer knows the actual path length only after the stage has a size.
  // Preserve the playhead when the layout, speed or view changes.
  setBaseDuration(ms: number): number {
    const step = this.lesson?.steps[this.stepIndex];
    if (!step || !Number.isFinite(ms) || ms <= 0) return this.duration;
    const next = Math.max(5500, Math.ceil(ms));
    if (step.baseDuration !== next) {
      step.baseDuration = next;
      this.elapsedMs = this.progressValue * this.duration;
      this.startedAt = this.now() - this.elapsedMs;
    }
    return this.duration;
  }

  get duration(): number {
    return computeStepDuration(this.baseDuration, this.speed);
  }

  get progress(): number {
    return this.progressValue;
  }

  get elapsed(): number {
    return this.elapsedMs;
  }

  getOptions(): DiagramOptions {
    return {
      playing: this.playing,
      speed: this.speed,
      reducedMotion: this.reducedMotion,
      duration: this.duration,
    };
  }

  snapshot() {
    return {
      stepIndex: this.stepIndex,
      playing: this.playing,
      speed: this.speed,
      reducedMotion: this.reducedMotion,
      elapsed: this.elapsedMs,
      duration: this.duration,
      progress: this.progressValue,
    };
  }

  setLesson(lesson: Lesson, stepIndex = 0): void {
    this.cancelLoop();
    this.singleStep = false;
    this.lesson = lesson;
    this.stepIndex = clamp(Math.floor(stepIndex), 0, Math.max(0, lesson.steps.length - 1));
    this.playing = false;
    this.elapsedMs = 0;
    this.progressValue = 0;
    this.startedAt = this.now();
    this.emit('lesson');
    this.emitProgress();
  }

  unload(): void {
    this.cancelLoop();
    this.lesson = null;
    this.stepIndex = 0;
    this.playing = false;
    this.elapsedMs = 0;
    this.progressValue = 0;
    this.emit('unload');
    this.emitProgress();
  }

  play(): void {
    if (!this.lesson || this.playing) return;
    if (this.singleStep && this.progressValue === 1) {
      this.singleStep = false;
      if (this.stepIndex < this.stepCount - 1) {
        this.elapsedMs = 0;
        this.progressValue = 0;
      }
    }
    if (this.stepIndex >= this.stepCount - 1 && this.progressValue >= 0.999) {
      // Replay from the start after a completed run.
      this.stepIndex = 0;
      this.elapsedMs = 0;
      this.progressValue = 0;
    }
    this.playing = true;
    this.startedAt = this.now() - this.elapsedMs;
    this.emit('playing');
    this.emitProgress();
    this.startLoop();
  }

  pause(): void {
    if (!this.lesson || !this.playing) return;
    const duration = this.duration;
    this.elapsedMs = clamp(this.now() - this.startedAt, 0, duration);
    this.progressValue = duration > 0 ? this.elapsedMs / duration : 1;
    this.playing = false;
    this.cancelLoop();
    this.emit('playing');
    this.emitProgress();
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  goToStep(index: number, options: { resetTimer?: boolean; runOnce?: boolean } = {}): void {
    if (!this.lesson) return;
    const next = clamp(Math.floor(index), 0, this.stepCount - 1);
    const resetTimer = options.resetTimer ?? true;
    if (next === this.stepIndex && !resetTimer) return;
    this.cancelLoop();
    this.singleStep = Boolean(options.runOnce && !this.reducedMotion);
    if (options.runOnce) this.playing = this.singleStep;
    this.stepIndex = next;
    this.elapsedMs = 0;
    this.progressValue = 0;
    this.startedAt = this.now();
    this.emit('step');
    this.emitProgress();
    if (this.playing) this.startLoop();
  }

  next(): void {
    if (!this.lesson) return;
    if (this.stepIndex < this.stepCount - 1) this.goToStep(this.stepIndex + 1);
  }

  prev(): void {
    if (!this.lesson) return;
    if (this.stepIndex > 0) this.goToStep(this.stepIndex - 1);
    else if (this.elapsedMs > 0) this.goToStep(0);
  }

  reset(): void {
    if (!this.lesson) return;
    this.cancelLoop();
    this.singleStep = false;
    this.playing = false;
    this.stepIndex = 0;
    this.elapsedMs = 0;
    this.progressValue = 0;
    this.startedAt = this.now();
    this.emit('reset');
    this.emitProgress();
  }

  setSpeed(speed: number): void {
    if (!Number.isFinite(speed) || speed <= 0 || speed === this.speed) return;
    this.cancelLoop();
    this.speed = speed;
    this.elapsedMs = this.progressValue * this.duration;
    this.startedAt = this.now() - this.elapsedMs;
    this.emit('speed');
    this.emitProgress();
    if (this.playing) this.startLoop();
  }

  cycleSpeed(): void {
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
    const index = speeds.findIndex((candidate) => candidate >= this.speed - 0.001);
    const next = speeds[(index + 1) % speeds.length] ?? 1;
    this.setSpeed(next);
  }

  setReducedMotion(reduced: boolean): void {
    if (reduced === this.reducedMotion) return;
    this.cancelLoop();
    this.singleStep = false;
    this.playing = false;
    this.reducedMotion = reduced;
    this.elapsedMs = 0;
    this.progressValue = 0;
    this.startedAt = this.now();
    this.emit('motion');
    this.emitProgress();
  }

  destroy(): void {
    this.cancelLoop();
  }

  private startLoop(): void {
    this.cancelLoop();
    this.rafId = this.raf(this.tick);
  }

  private cancelLoop(): void {
    if (this.rafId !== null) {
      this.caf(this.rafId);
      this.rafId = null;
    }
  }

  private readonly tick = (): void => {
    this.rafId = null;
    if (!this.playing || !this.lesson) return;
    const duration = this.duration;
    const elapsed = this.now() - this.startedAt;
    if (elapsed >= duration) {
      if (!this.singleStep && this.stepIndex < this.stepCount - 1) {
        this.stepIndex += 1;
        this.elapsedMs = 0;
        this.progressValue = 0;
        this.startedAt = this.now();
        this.emit('auto');
        this.emitProgress();
        this.rafId = this.raf(this.tick);
        return;
      }
      this.elapsedMs = duration;
      this.progressValue = 1;
      this.playing = false;
      this.emitProgress();
      this.emit('playing');
      return;
    }
    this.elapsedMs = Math.max(0, elapsed);
    this.progressValue = duration > 0 ? Math.min(1, elapsed / duration) : 1;
    this.emitProgress();
    this.rafId = this.raf(this.tick);
  };

  private emit(reason: PlayerChangeReason): void {
    this.callbacks.onChange(reason);
  }

  private emitProgress(): void {
    this.callbacks.onProgress(this.progressValue, this.elapsedMs, this.duration);
  }
}
