# AGENTS.md — Networking Primers

## Stack (verified)

- **Runtime + package manager:** Bun 1.4.4 (`bun install`, `bun add`, `bun run`). Commit `bun.lock`.
- **Styling:** Tailwind CSS 4 via `@tailwindcss/vite`, imported in `src/styles.css`. Tokens are CSS variables in `:root` / `[data-theme="dark"]` and mapped with `@theme inline`. Tailwind scans `src/`, `amt/`, `shared/` and `dn/` (`@source`).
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
index.html                 app entry
src/                       shared shell only (state, player, views, styles, shell icons)
  main.ts                  boot, routing, persistence, keyboard shortcuts, lazy DN loading
  components/              Solid UI SDK shell components
  player.ts                step timer / auto-advance / progress (duration = base / speed)
  guides.ts                overview, progressive close-ups and detailed examples
  scenarios.ts             one-shot scenarios and DTP port combinations
  ui.ts                    shell mount and shared UI types
  styles.css               Tailwind entry, tokens, shell/layout/responsive/reduced-motion CSS
  maps/                    shared interactive MAP canvas (pan/zoom/camera playback) + scene graphs
                           for AMT 2G–5G and DN; map.css holds its themed styles
amt/                       Advanced Mobile Technologies (AMT) track
  index.ts                 aggregator: validates modules, filters missing/null, reports status
  2g.ts 3g.ts 4g.ts 5g.ts  generation lessons, each `export const lesson` (or `null`)
  guide/*.ts               typed order and close-ups for the four mobile generations
shared/icons.ts            visual primitive: `icon(name, x, y, size=40)` → centered SVG markup
shared/motion.ts           common travel time from rendered path length
dn/                        Distributed Networks (DN) track (owned by DN lead)
  index.ts                 exports named `lessons` array; emitted and loaded lazily as ESM
  *.ts                     DN lessons
  guide/ content/           guided paths and interactive scenario text
  lib/ README.md           DN kit + DN source/coverage notes
tests/                     Vitest unit tests for player, util/normalizer, aggregator, UI markup
vite.config.ts             Vite+ config for Solid, Tailwind, checks and raw modules
build/raw-modules.ts       serves and emits browser ESM for DN and shared modules
```

### Lesson contracts

- **AMT generation module:** `export const lesson = { id, title, subtitle, sources: string[], steps: [{ title, description, ref? }], render(container, stepIndex, options) }` or `lesson = null` while blocked. `amt/index.ts` loads present modules via `import.meta.glob('./{2g,3g,4g,5g}.ts')`, skips missing/null/invalid modules, adds presentation defaults (`category`, `era`, `figure`), and never throws. Pending modules are surfaced in the library, lens chips, brief and empty state.
- **DN module:** `dn/index.ts` exports named `export const lessons = [...]` with the same step/render interface. It is loaded lazily on first DN open (or search). Because DN uses non-analyzable dynamic imports to skip optional lesson files, its TypeScript is transpiled to browser ESM: dev middleware serves `.js` requests from `.ts` sources, and the build emits `dn/` → `dist/dn/` plus `shared/` → `dist/shared/` so imports such as `../shared/icons.js` resolve in production. AMT modules use ordinary Vite code splitting (`import.meta.glob` + per-generation chunks).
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

- Do not edit `dn/` from shell/tooling work; DN lead owns it.
- Do not edit `shared/icons.ts` from shell/tooling work; visual primitive owner owns it.
- Keep `src/` shell-focused; generation lessons live in `amt/*.ts` and should not depend on shell internals. GitHub Pages serves the built site from the root of `gh-pages`.
