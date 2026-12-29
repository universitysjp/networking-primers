# AGENTS.md — Networking Primers

## Stack (verified)

- **Runtime + package manager:** Bun 1.4.4 (`bun install`, `bun add`, `bun run`). Commit `bun.lock`.
- **Styling:** Tailwind CSS 4 via `@tailwindcss/vite`, imported in `src/styles.css`. Tokens are CSS variables in `:root` / `[data-theme="dark"]` and mapped with `@theme inline`. Tailwind scans `src/`, including both track folders (`@source`).
- **UI:** Solid 2 with `@ui-sdk/solid` primitives and Phosphor icons. Migrate shell components incrementally and style them with Tailwind utilities and ICTS tokens. Existing lesson renderers remain framework-independent.
- **Toolchain:** Vite+ (`vite-plus` 1.11.1, project-local `vp` CLI): Vite 8 + Rolldown, Vitest 5, Oxlint, Oxfmt, tsgo type checks. Config lives in `vite.config.ts`.
- **Fonts:** self-hosted `@fontsource-variable/roboto` and `@fontsource-variable/roboto-mono` (no runtime network requests).

## Commands

Run from the repository root. `bunx vp` uses the project-local Vite+ CLI recorded in `bun.lock`.

| Task                             | Command                                                    |
| -------------------------------- | ---------------------------------------------------------- |
| Install (frozen lockfile in CI)  | `bun install` / `bun install --frozen-lockfile`            |
| Dev server (`127.0.0.1:5173`)    | `bun run dev` or `bunx vp dev`                             |
| Production build → `dist/`       | `bun run build` or `bunx vp build`                         |
| Preview build (`127.0.0.1:4173`) | `bun run preview` or `bunx vp preview`                     |
| Unit tests (Vitest)              | `bun run test` or `bunx vp test --run`                     |
| Format, lint + type check        | `bun run check` or `bunx vp check`                         |
| Format only                      | `bun run fmt` or `bunx vp fmt`                             |
| Lint / type check only           | `bun run lint` or `bunx vp lint`; `bunx vp check --no-fmt` |

`vp` is installed locally by Bun. A global `vp` install is optional; `bunx vp` works in a clean checkout after `bun install`. Package scripts call `vp` through Bun (`bun run …`).

## Structure

```text
index.html                 static metadata and app mount
src/main.ts                small Vite entrypoint importing app/main.ts
src/app/                   application orchestration and Solid shell state
src/components/            Solid UI SDK shell components + component prop contracts
src/maps/                  shared interactive map canvas, scene graphs and SVG renderers
src/lessons/networking/amt/ AMT lessons, aggregator, guide data and motion support
src/lessons/networking/dn/  DN lessons, guides, course content and lesson kit (DN-owned)
src/lessons/networking/utils/  diagram-specific SVG set and path-based motion helper
src/guides.ts              overview, progressive close-ups and detailed examples
src/player.ts              step timer / auto-advance / progress (duration = base / speed)
src/lesson-registry.ts     generic loaded-lesson registry and optional capabilities
src/scenarios.ts           data-driven scenario controller and validation
src/scenario-view.tsx      reusable Solid scenario controls
src/types.ts, src/util.ts  shared lesson contracts and pure helpers
src/styles.css             Tailwind entry, tokens, shell/layout/responsive/reduced-motion CSS
tools/build/               serves/emits the nested DN source as `/dn/` and `src/lessons/networking/utils/` as `/utils/`
tests/                     Vitest unit and integration tests
vite.config.ts             Vite+ config for Solid, Tailwind, checks and raw modules
```

### Lesson contracts

- **AMT generation module:** `export const lesson = { id, title, subtitle, sources: string[], steps: [{ title, description, ref? }], render(container, stepIndex, options) }` or `lesson = null` while blocked. `src/lessons/networking/amt/index.ts` loads present modules via `import.meta.glob('./{2g,3g,4g,5g}.ts')`, skips missing/null/invalid modules, adds presentation defaults (`category`, `era`, `figure`), and never throws. Pending modules are surfaced in the library, lens chips, brief and empty state.
- **DN module:** `src/lessons/networking/dn/index.ts` exports named `export const lessons = [...]` with the same step/render interface. It is loaded lazily on first DN open (or search). Because DN uses non-analyzable dynamic imports to skip optional lesson files, its TypeScript is transpiled to browser ESM: dev middleware maps `.js` requests to `src/lessons/networking/dn/` and the build emits it to `dist/dn/`. `src/lessons/networking/utils/` is emitted to `dist/utils/` for DN's canvas icon and motion imports. AMT modules use ordinary Vite code splitting (`import.meta.glob` + per-generation chunks).
- **Renderer options:** `{ playing, speed, reducedMotion, duration, progress, setBaseDuration }`; `stepIndex` is zero-based. Use `travelMs` with the fitted path length in CSS pixels, report the full step time at 1× via `setBaseDuration(ms)` and use its returned duration at the current speed. Resume from the `progress` fraction on remount. Return a cleanup function; the shell calls it before replacing/clearing a diagram.
- **Diagram tokens:** `#diagram-host` sets `--bg`, `--panel`, `--text`, `--muted`, `--border`, `--accent` (light/dark + generation accent for AMT; cobalt for DN). Lesson diagrams must consume these tokens so both themes work. Diagram area only — navigation, titles and step text belong to the shell.
- **View modes:** `MAP` (default), `DIAGRAM` and `SEQUENCE`. MAP uses `lesson.scenes[stepIndex]` for guided lessons and `maps[lesson.id][stepIndex]` for native lessons. DIAGRAM calls `lesson.render()`; SEQUENCE uses the current lesson's step text. `V` cycles map → diagram → sequence → map.
- **Playback:** lessons render static state when `playing` is false or `reducedMotion` is true; animations only run when `playing && !reducedMotion`. Implements `prefers-reduced-motion`, a manual motion toggle (`M`), and keyboard shortcuts (`?`).

## LMS-only sourcing rule

All teaching content must be grounded **only** in actual course materials retrieved through the registered **`mcp-lms`** MCP server (`lms_whoami` → `lms_list_courses` → `lms_get_course_contents` → `lms_download_resource`). Do not substitute general knowledge, web searches or fabricated protocol details.

- AMT: LMS course id **2908**, _Advanced Mobile Technologies B8_ (ITN3152). Cite lecture/file + **PDF page numbers** in lesson `sources` (and optional step `ref`). If the materials do not support a detail, omit it and record the gap in lesson `gaps` and `COVERAGE.md`.
- DN: use the DN LMS course materials supplied to the DN contributors; cite source + page/slide in `sources`/`ref`.
- Never commit downloaded PDFs, credentials, LMS tokens or private temp files. The AMT working corpus lives outside the repo at `$TMPDIR/opencode/primers-lms/amt/` (`pdfs/`, `text/`, `diagrams/`, `MANIFEST.md`).

## Boundaries

- Do not edit `src/lessons/networking/dn/` from shell/tooling work; DN lead owns its lesson content.
- Keep canvas-specific SVGs in `src/lessons/networking/utils/diagram-icons.ts`; use the Phosphor icon set for shell controls.
- Keep `src/app/` shell-focused; AMT and DN lesson modules must not depend on app internals. GitHub Pages serves the built site from the root of `gh-pages`.
