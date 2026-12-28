import type { Lesson, LessonFact, LessonStep, TrackId } from '@/types';

export const DEFAULT_BASE_DURATION = 6500;

export const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function computeStepDuration(baseMs: number, speed: number): number {
  const safeBase = Number.isFinite(baseMs) && baseMs > 0 ? baseMs : DEFAULT_BASE_DURATION;
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? speed : 1;
  return Math.max(250, Math.round(safeBase / safeSpeed));
}

export function formatSpeed(speed: number): string {
  return `${Number(speed.toFixed(2))}×`;
}

export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

export function formatStepLabel(index: number, total: number): string {
  return `STEP ${String(index + 1).padStart(2, '0')} OF ${String(total).padStart(2, '0')}`;
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

const ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function esc(value: string | number | null | undefined): string {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPE_MAP[char] ?? char);
}

export function categoryOf(lesson: Lesson, track: TrackId): string {
  const raw = (lesson.category ?? (track === 'dn' ? 'DN' : 'AMT')).trim().toUpperCase();
  return raw || (track === 'dn' ? 'DN' : 'AMT');
}

export function trackLabel(track: TrackId): string {
  return track === 'amt' ? 'Advanced Mobile Technologies' : 'Distributed Networks';
}

export function trackShortLabel(track: TrackId): string {
  return track === 'amt' ? 'AMT' : 'DN';
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function normalizeStep(raw: unknown): LessonStep | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const title = asString(item.title).trim();
  const description = asString(item.description).trim();
  if (!title || !description) return null;
  const step: LessonStep = { title, description };
  if (typeof item.ref === 'string' && item.ref.trim()) step.ref = item.ref.trim();
  if (typeof item.action === 'string' && item.action.trim()) step.action = item.action.trim();
  return step;
}

function normalizeFacts(raw: unknown): LessonFact[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const facts = raw
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const fact = entry as Record<string, unknown>;
      const label = asString(fact.label).trim();
      const value = asString(fact.value).trim();
      return label && value ? { label, value } : null;
    })
    .filter((fact): fact is LessonFact => fact !== null);
  return facts.length ? facts : undefined;
}

/**
 * Accepts the exported `lessons` array from a lazily loaded module (notably
 * dn/index.js) and returns only entries that satisfy the shared contract.
 */
export function normalizeLessons(
  raw: unknown,
  _track: TrackId,
): { lessons: Lesson[]; skipped: number } {
  if (!Array.isArray(raw)) return { lessons: [], skipped: 0 };
  const lessons: Lesson[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') {
      skipped += 1;
      continue;
    }
    const item = entry as Record<string, unknown>;
    const id = asString(item.id).trim();
    const title = asString(item.title).trim();
    const render = item.render;
    const stepsRaw = Array.isArray(item.steps) ? item.steps : [];
    const steps = stepsRaw.map(normalizeStep).filter((step): step is LessonStep => step !== null);
    if (
      !id ||
      !title ||
      typeof render !== 'function' ||
      steps.length === 0 ||
      steps.length !== stepsRaw.length ||
      seen.has(id)
    ) {
      skipped += 1;
      continue;
    }
    seen.add(id);
    const lesson: Lesson = {
      id,
      title,
      subtitle: asString(item.subtitle).trim(),
      sources: Array.isArray(item.sources)
        ? item.sources
            .filter((source): source is string => typeof source === 'string')
            .map((source) => source.trim())
            .filter(Boolean)
        : [],
      steps,
      render: render as Lesson['render'],
    };
    if (typeof item.category === 'string' && item.category.trim()) {
      lesson.category = item.category.trim();
    }
    if (typeof item.era === 'string' && item.era.trim()) lesson.era = item.era.trim();
    if (typeof item.summary === 'string' && item.summary.trim()) {
      lesson.summary = item.summary.trim();
    }
    const facts = normalizeFacts(item.facts);
    if (facts) lesson.facts = facts;
    if (Array.isArray(item.gaps)) {
      const gaps = item.gaps
        .filter((gap): gap is string => typeof gap === 'string')
        .map((gap) => gap.trim())
        .filter(Boolean);
      if (gaps.length) lesson.gaps = gaps;
    }
    if (typeof item.baseDuration === 'number' && Number.isFinite(item.baseDuration)) {
      lesson.baseDuration = clamp(item.baseDuration, 1200, 60000);
    }
    if (typeof item.figure === 'string' && item.figure.trim()) lesson.figure = item.figure.trim();
    if (typeof item.accent === 'string' && item.accent.trim()) lesson.accent = item.accent.trim();
    lessons.push(lesson);
  }
  return { lessons, skipped };
}

export function factsFor(lesson: Lesson, track: TrackId): LessonFact[] {
  if (lesson.facts && lesson.facts.length > 0) return lesson.facts;
  return [
    { label: 'Track', value: trackLabel(track) },
    { label: 'Steps', value: `${lesson.steps.length}` },
    {
      label: 'Sources',
      value: `${lesson.sources.length} citation${lesson.sources.length === 1 ? '' : 's'}`,
    },
  ];
}

export interface PersistedState {
  guided?: boolean;
  theme?: 'light' | 'dark';
  reducedMotion?: boolean;
  speed?: number;
  last?: Partial<Record<TrackId, { lessonId: string; stepIndex: number }>>;
}

const STORE_KEY = 'networking-primers:v1';
const LEGACY_STORE_KEY = 'mobile-systems-atlas:v1';

export function readPersisted(): PersistedState {
  try {
    const currentRaw = window.localStorage.getItem(STORE_KEY);
    const raw = currentRaw || window.localStorage.getItem(LEGACY_STORE_KEY);
    if (!raw) return {};
    const fromLegacy = !currentRaw;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const data = parsed as Record<string, unknown>;
    const out: PersistedState = {};
    if (data.guided === true) out.guided = true;
    if (data.theme === 'light' || data.theme === 'dark') out.theme = data.theme;
    if (typeof data.reducedMotion === 'boolean') out.reducedMotion = data.reducedMotion;
    if (
      typeof data.speed === 'number' &&
      (SPEED_OPTIONS as readonly number[]).includes(data.speed)
    ) {
      out.speed = data.speed;
    }
    if (data.last && typeof data.last === 'object') {
      const lastRaw = data.last as Record<string, unknown>;
      const last: PersistedState['last'] = {};
      for (const track of ['amt', 'dn'] as const) {
        const entry = lastRaw[track];
        if (entry && typeof entry === 'object') {
          const rec = entry as Record<string, unknown>;
          if (typeof rec.lessonId === 'string' && typeof rec.stepIndex === 'number') {
            const stepIndex = Math.max(0, Math.floor(rec.stepIndex));
            const legacy5gShift = fromLegacy && track === 'amt' && rec.lessonId === '5g' ? 1 : 0;
            last[track] = {
              lessonId: rec.lessonId,
              stepIndex: stepIndex + legacy5gShift,
            };
          }
        }
      }
      out.last = last;
    }
    return out;
  } catch {
    return {};
  }
}

export function writePersisted(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable in private or embedded contexts; persistence is optional.
  }
}

export interface RouteTarget {
  track: TrackId;
  lessonId?: string;
  stepIndex?: number;
}

export function parseHash(hash: string): RouteTarget | null {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return null;
  let parts: string[];
  try {
    parts = clean
      .split('/')
      .filter(Boolean)
      .map((part) => decodeURIComponent(part));
  } catch {
    return null;
  }
  const [trackRaw, lessonId, stepRaw] = parts;
  const track: TrackId | null = trackRaw === 'amt' || trackRaw === 'dn' ? trackRaw : null;
  if (!track) return null;
  const stepNum = stepRaw ? Number.parseInt(stepRaw, 10) : 0;
  return {
    track,
    lessonId: lessonId || undefined,
    stepIndex: Number.isFinite(stepNum) ? Math.max(0, stepNum) : 0,
  };
}

export function buildHash(track: TrackId, lessonId: string, stepIndex: number): string {
  return `#/${track}/${encodeURIComponent(lessonId)}/${stepIndex}`;
}
