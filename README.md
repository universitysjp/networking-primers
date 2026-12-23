# Networking Primers

[Open the interactive lessons](https://universitysjp.github.io/networking-primers/) · [GitHub](https://github.com/universitysjp/networking-primers) · [Coverage and sources](./COVERAGE.md)

Trace a route through a network, one connection at a time. **17 lessons** across two tracks combine interactive maps, diagrams and **189 guided steps**.

| Track                              | Start here                                                                         | Lessons | Guided steps |
| ---------------------------------- | ---------------------------------------------------------------------------------- | ------: | -----------: |
| Advanced Mobile Technologies (AMT) | [2G infrastructure](https://universitysjp.github.io/networking-primers/#/amt/2g/0) |       4 |           51 |
| Distributed Networks (DN)          | [LAN design](https://universitysjp.github.io/networking-primers/#/dn/lan/0)        |      13 |          138 |

## Follow a lesson

1. **Overview** — See the whole network. Select a device or link to inspect it.
2. **Build the path** — Follow each exchange in close-up. Earlier connections stay visible as the path grows.
3. **Explore** or **Scenarios** — Revisit the full diagram for more detail, or choose an action and watch the result.

Press **Space** to play or pause, **← / →** to step through the lesson and **V** to switch between Map, Diagram and Sequence. Press **?** for all shortcuts.

At **1×**, packets travel at 110 CSS pixels per second on the fitted map or diagram. Longer paths take more time. Adjust the playback speed to change the pace across lessons. Manual zoom magnifies the animation without changing its duration.

Expand **Lesson notes** for context, **Sources** for citations or the **Step Flow** table to jump to a step. Copy the address bar link to share your place. URLs count guided steps from zero, so `/0` opens the overview.

## Run locally

With [Bun](https://bun.sh/) 1.4.x installed, run these commands from the repository root:

```sh
bun install
bun run dev
```

Open [localhost:5173](http://127.0.0.1:5173). Use `bun run check` for formatting, linting and type checks, and `bun run test` for unit tests.

## Build and publish

`bun run build` writes the static site to `dist/`. Run `bun run preview` to inspect it locally. For GitHub Pages, publish the contents of `dist/` to the `gh-pages` branch. Vite’s relative base keeps asset URLs under `/networking-primers/`.
