# Architecture and reuse

This repository is a working networking course application, not yet a generic lesson framework. Its playback and shell patterns are useful references for a new project, but the lesson model, map views, scenarios and track selection still contain networking-specific assumptions.

## What owns what

- `src/types.ts` defines a lesson's metadata, steps, renderer and playback options. A renderer receives a DOM host and returns an optional cleanup function; it must handle the supplied progress and reduced-motion settings.
- `src/guide-types.ts` describes the network-specific guide data. `src/guides.ts` combines it with scenes and native lesson steps. Invalid step, scene and station references fall back to the native lesson with a warning.
- `src/lessons/networking/amt/` and `src/lessons/networking/dn/` own course content, citations, guides and diagram renderers. `src/maps/` owns the network scene model and visualization; `src/scenarios.ts` owns the current interactive scenarios. These are not general-purpose lesson primitives.
- `src/player.ts` owns timing, step transitions and playback state without depending on Solid. `src/components/` provides the Solid UI SDK shell. `src/app/` connects the player, lessons, browser state and views.
- `src/app/view-host.ts` owns Solid roots mounted into existing imperative containers. It disposes an old view before replacing it and disposes all tracked views on shutdown. Diagram renderers keep their own cleanup contract.

The application currently mounts several Solid view roots and updates them from `src/app/main.ts`. This is a transitional integration: it preserves the existing diagram renderers and behavior, but it is not the usual single-tree Solid architecture. The controller still coordinates navigation, persistence, search, rendering and DOM events in one large module. State and DOM listeners are not yet fully instance-scoped, so this application should not be embedded or mounted repeatedly as a reusable component.

## Adding course material here

1. Add a lesson module in the appropriate track, following `Lesson` and `DiagramOptions` in `src/types.ts`. Keep sourced teaching text and references with the lesson; follow the LMS-only rule in `AGENTS.md`.
2. Register the lesson in its track loader. For network map and guided views, add scenes to `src/maps/`, add them to its registry and provide guide data matching `Guide` in `src/guide-types.ts`.
3. Add scenario data and controls if the lesson needs them. Current scenario behavior includes track-specific code in `src/scenarios.ts`.
4. Update coverage documentation and add tests for the lesson, its scene and guide references, and both static and animated rendering where applicable.

AMT uses Vite's module discovery. DN source lives under `src/lessons/networking/dn/` and is lazy-loaded as browser ESM under `/dn/`; `tools/build/raw-modules.ts` compiles and serves TypeScript as `.js` paths, including shared diagram utilities under `/utils/`. The emitted URL layout stays shallow so relative imports keep working under the GitHub Pages base path. The test-only guide-resolution plugin exists because Vitest analyzes dynamic guide imports differently. Preserve this dev/build contract until the loader is intentionally replaced and both missing-lesson behavior and deployed output are tested.

## Direction for a reusable starting point

1. Keep lesson metadata, sources, steps and optional capabilities in an explicit typed manifest. A track registry should own discovery and validation instead of requiring matching IDs in separate loader and map registries.
2. Move network-specific scenes, close-up construction and scenario controls behind optional capabilities. A lesson that does not describe a network should not need `Scene`, station paths or a networking-specific category.
3. Move application state and event ownership into one Solid root, with reactive props or context and cleanup at the owning component. Keep the existing imperative renderer behind a small component that mounts and cleans it up. This avoids repeated view-root replacement and manual focus, scroll and details-state restoration.
4. Add a small example lesson and an end-to-end test only when there is an approved content source. Test loading, navigation, keyboard interaction, reduced motion, cleanup and static deployment before extracting a standalone template.

Solid's [manual Vite setup](https://docs.solidjs.com/getting-started/manual-setup/) uses the native Solid Vite plugin and a single entry root; its [reactivity guide](https://docs.solidjs.com/concepts/reactivity/) explains why state should be read within reactive scopes and owned by the components that use it. The [official templates](https://github.com/solidjs/templates/tree/main/solid-v2) show both a small static app and larger routed structures. This project can remain a static Vite app; it does not need routing or server rendering merely to follow those patterns.
