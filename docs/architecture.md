# Architecture and reuse

This is a working networking course application, not a standalone generic lesson framework. Lesson playback and some UI components are reusable patterns, while network maps, guides, scenario controls, track selection and the application controller still reflect this course.

## What owns what

- `src/types.ts` defines the lesson contract: metadata, native steps, a renderer and playback options. A renderer receives a DOM host, handles progress and reduced-motion settings, and may return a cleanup function.
- `src/lesson-registry.ts` defines the generic typed registry for already-loaded lessons. Entries retain the lesson, track, order and a typed capabilities object; duplicate IDs within a track are rejected. It does not discover modules or define network features.
- `src/lessons/networking/` contains the course-specific layer. `amt/` and `dn/` own their lessons and related materials. `registry.ts` attaches optional network capabilities to loaded lessons: a map (scene list), guide data, and/or scenario configuration. The generic registry can also be used with another capability type.
- `src/guides.ts` combines guide and lesson data for overview and progressive close-up steps. `src/maps/` owns network scene types, map composition and renderers. Map capability resolution can use guided lesson scenes, then fall back to the native map registry. A lesson can have no map capability.
- `src/lessons/networking/scenario-config.ts` holds data-driven scenario configuration, currently the VLAN DTP choice group. `src/scenarios.ts` validates configurations and coordinates step navigation, while `src/scenario-view.tsx` renders the reusable controls.
- `src/player.ts` owns step timing and transitions without depending on Solid. `src/components/` contains Solid UI components. `src/app/` wires loaders, player, browser state and views.
- `src/app/view-host.ts` mounts reactive components under the shell owner in existing containers. It updates props without replacing those components, disposes their child owners, and owns listeners and deferred work. Imperative lesson and map renderers retain their own cleanup contracts.

`src/app/main.ts` remains a large controller for navigation, persistence, search, rendering and DOM events. `src/app/view-host.ts` provides cleanup ownership for views and listeners, but track and view use Solid signals, but the application still combines imperative DOM coordination, player state and owned Solid views. The controller and its remaining state are not fully instance-scoped for repeated application mounts. This is not yet a standalone framework or a drop-in reusable app component.

## Adding course material here

1. Add a lesson module under `src/lessons/networking/amt/` or `src/lessons/networking/dn/`, following `Lesson` and `DiagramOptions` in `src/types.ts`. Keep sourced teaching text and references with the lesson; follow the LMS-only rule in `AGENTS.md`.
2. Add the lesson to its track loader. AMT uses Vite module discovery; DN exports a `lessons` list from its index and is loaded lazily. The app builds a typed networking registry after loading, attaching guide, map and scenario capabilities when they exist.
3. For a network map, add scenes in `src/maps/` and expose them through its registry, or provide guided scenes via the lesson's guide data. For scenarios, prefer a `ScenarioConfiguration` in `src/lessons/networking/scenario-config.ts` where the existing controls express the behavior.
4. Update coverage documentation and add tests for lesson loading, optional capabilities, references and rendering where applicable.

DN source stays under `src/lessons/networking/dn/` and is lazy-loaded as browser ESM under `/dn/`. `tools/build/raw-modules.ts` serves TypeScript source as `.js` URLs during development and emits compiled JavaScript with the same nested layout into `dist/dn/` on build. Shared modules from `src/lessons/networking/utils/` are served/emitted under `/utils/`. This keeps source-relative imports working in both modes. Preserve this dev/build contract unless the loader is intentionally replaced and both failure handling and deployed output are checked.

## Direction for a reusable starting point

1. Keep lesson metadata, sources, steps and optional capabilities explicitly typed. The current registry checks IDs on already-loaded lessons and attaches resolved capability types; module discovery and loading remain in separate track loaders.
2. Continue keeping network scenes and scenario controls behind optional capabilities. A lesson without a map can omit it, while the app may still use network-specific fallback registries for lessons that have native scenes.
3. Continue splitting the large app controller into focused, instance-owned state and actions. Keep imperative diagram rendering behind an owned lifecycle boundary and preserve reactive view props and cleanup.
4. Add a small example lesson and end-to-end test only with an approved content source. Check loading, navigation, keyboard interaction, reduced motion, cleanup and static deployment before treating the app as a standalone template.

Solid's [manual Vite setup](https://docs.solidjs.com/getting-started/manual-setup/) uses the native Solid Vite plugin and a single entry root; its [reactivity guide](https://docs.solidjs.com/concepts/reactivity/) explains why state should be read within reactive scopes and owned by the components that use it. The [official templates](https://github.com/solidjs/templates/tree/main/solid-v2) show both a small static app and larger routed structures. This project can remain a static Vite app; it does not need routing or server rendering merely to follow those patterns.
