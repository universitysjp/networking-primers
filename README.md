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

## Architecture

See [architecture and reuse](docs/architecture.md) for the lesson boundaries, current limitations and direction for a reusable starter.

```text
index.html                 static metadata and app mount
src/main.ts                small Vite entrypoint
src/app/                   app composition, routing, persistence and shell state
src/components/            Solid UI SDK components and their prop contracts
src/maps/                  framework-independent network maps, scenes and renderers
src/lessons/networking/amt/                   AMT lesson modules, guide data and motion helpers
src/lessons/networking/dn/                    DN lesson modules, guides, content and lesson kit
src/lessons/networking/utils/                 canvas SVG icons and path-based motion utility
src/guides.ts              maps track lessons into overview/build/explore steps
src/player.ts              playback state and timing
src/scenarios.ts           interactive one-shot scenarios
src/types.ts, src/util.ts  shared lesson contracts and pure helpers
src/styles.css             Tailwind entry, tokens, shell/layout and responsive styles
tools/build/               Vite middleware and emitted raw lesson modules
tests/                     unit and integration tests
```

`@/` resolves to `src/` in both TypeScript and Vite. Use it for imports across the app; keep relative imports for nearby files within a feature. AMT is code-split through Vite. DN stays lazy and is served/emitted as browser ESM under `/dn/`; `src/lessons/networking/utils/` is emitted under `/utils/` for DN's shared diagram icons and motion helper.

## Distributed Networks study guide

[Open the DN track](https://universitysjp.github.io/networking-primers/#/dn) · [Lecture sources and coverage](src/lessons/networking/dn/README.md)

The 13 lessons contain **138 displayed steps**: 13 overviews, 39 close-ups and 86 native lesson steps. Start with **Overview** to see the network, then follow **Build the path** one connection at a time. The remaining steps appear under **Explore** or **Scenarios**.

Lesson titles open the overview. In the eight lessons with scenarios, the next link jumps straight to the first **Scenarios** step. Scenario controls appear only on those steps. The links use zero-based step indices, so `/0` always opens the overview.

| Overview                                                                                                            | Steps | First scenario                                                                           | What to look for                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------- | ----: | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| [01 · LAN design](https://universitysjp.github.io/networking-primers/#/dn/lan/0)                                    |     9 | [Connect users](https://universitysjp.github.io/networking-primers/#/dn/lan/3)           | Follow the access, distribution and core layers. Compare an uplink failure before and after adding a second path. |
| [02 · VLANs](https://universitysjp.github.io/networking-primers/#/dn/vlans/0)                                       |    11 | [Access ports](https://universitysjp.github.io/networking-primers/#/dn/vlans/4)          | Try all four DTP combinations, then follow the VLAN 2 tag across the trunk.                                       |
| [03 · Spanning Tree Protocol (STP)](https://universitysjp.github.io/networking-primers/#/dn/dn-stp/0)               |    19 | —                                                                                        | Trace a looping frame, then use bridge IDs and path costs to explain the final port roles.                        |
| [04 · STP varieties and interoperability](https://universitysjp.github.io/networking-primers/#/dn/stp-variants/0)   |    10 | —                                                                                        | Compare how the spanning-tree variants group VLANs into trees.                                                    |
| [05 · EtherChannel](https://universitysjp.github.io/networking-primers/#/dn/etherchannel/0)                         |     8 | [Separate links](https://universitysjp.github.io/networking-primers/#/dn/etherchannel/4) | Watch LACP bundle two links. Follow traffic when one member fails.                                                |
| [06 · VLAN Trunking Protocol (VTP)](https://universitysjp.github.io/networking-primers/#/dn/vtp/0)                  |    11 | —                                                                                        | Follow a VLAN advertisement across the trunk and check which switches update their databases.                     |
| [07 · VTP modes, versions and interactions](https://universitysjp.github.io/networking-primers/#/dn/vtp-variants/0) |    11 | —                                                                                        | Read the running version and operating mode in `show vtp status`.                                                 |
| [08 · First-hop redundancy (HSRP)](https://universitysjp.github.io/networking-primers/#/dn/hsrp/0)                  |     9 | [R1 forwards](https://universitysjp.github.io/networking-primers/#/dn/hsrp/5)            | Check the host’s gateway before and after R2 takes over.                                                          |
| [09 · Dynamic routing](https://universitysjp.github.io/networking-primers/#/dn/routing/0)                           |     8 | [Direct routes](https://universitysjp.github.io/networking-primers/#/dn/routing/4)       | Compare three routing tables over two rounds of updates.                                                          |
| [10 · Access control lists (ACLs)](https://universitysjp.github.io/networking-primers/#/dn/acl/0)                   |     9 | [Rule order](https://universitysjp.github.io/networking-primers/#/dn/acl/5)              | Find the first match for HTTP and HTTPS, then follow an unmatched packet to the implicit deny.                    |
| [11 · Quality of service (QoS)](https://universitysjp.github.io/networking-primers/#/dn/qos/0)                      |     9 | [Queue a burst](https://universitysjp.github.io/networking-primers/#/dn/qos/5)           | Compare when voice leaves a busy link under FIFO and low-latency queuing.                                         |
| [12 · How WANs work](https://universitysjp.github.io/networking-primers/#/dn/wan/0)                                 |    15 | —                                                                                        | Follow an expanding office network and compare private and public WAN connections.                                |
| [13 · Network evolution](https://universitysjp.github.io/networking-primers/#/dn/evolution/0)                       |     9 | [Switch decisions](https://universitysjp.github.io/networking-primers/#/dn/evolution/4)  | Trace a packet before and after moving control to an SDN controller.                                              |

**Try one step:** Select a scenario button under the stage to run that step once. In VLANs, changing either DTP port to **Auto** or **Desirable** runs the matching combination.

**Follow the sequence:** **Play** advances from the current step. Reduced motion shows each step’s static result.
