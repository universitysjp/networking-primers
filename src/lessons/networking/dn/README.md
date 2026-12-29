# Distributed Networks (IIN3502)

[Open the public track](https://universitysjp.github.io/networking-primers/#/dn) · [Study guide with overview and scenario links](../../README.md#distributed-networks-study-guide)

## How the lessons are counted

[`index.ts`](index.ts) exports the native lessons in library order and loads a [guide](guide/) for each lesson ID. The [guided lesson renderer](../guides.ts) combines three parts:

1. **Overview** shows the full scene at index `0`.
2. **Build the path** adds one step per `build` close-up.
3. **Explore** follows the native step indices in `explore`. Steps with an `action` appear under **Scenarios** and show the scenario controls.

Across **13 lessons**, 13 overviews and 39 close-ups add **52 steps** to the 86 native steps, giving **138 displayed steps**. The first native step has URL index `1 + build.length`. In all eight interactive lessons, this is also the first scenario.

## Lesson coverage

The lecture numbers refer to the LMS sections below. Page ranges use PDF numbering. Lesson `sources` and step `ref` fields provide more detail.

| Lesson module                                  | Close-ups | Native | Displayed | Coverage and lecture references                                                                                   |
| ---------------------------------------------- | --------: | -----: | --------: | ----------------------------------------------------------------------------------------------------------------- |
| [01 · LAN design](lan.js)                      |         2 |      6 |         9 | Layers, uplink failure and redundancy · L1 pp. 5–9, 12, 14–19                                                     |
| [02 · VLANs](vlans.js)                         |         3 |      7 |        11 | Access ports, DTP, trunk tagging and router-on-a-stick · L2 pp. 2–7, 26, 30, 32, 38, 40–41                        |
| [03 · STP](stp.js)                             |         4 |     14 |        19 | Loops, failover, root election, path cost, port roles and BPDUs · L1 p. 13; L3 pp. 2–17, 19, 21–23, 31, 33–34, 37 |
| [04 · STP varieties](stp-variants.js)          |         2 |      7 |        10 | PVST+, RSTP, Rapid PVST+, MSTP, CST and interoperability · L3                                                     |
| [05 · EtherChannel](etherchannel.js)           |         3 |      4 |         8 | LACP, load sharing and member failure · L4 pp. 2–4, 6–7, 11–12, 14–15, 18                                         |
| [06 · VTP](vtp.js)                             |         2 |      8 |        11 | Trunks, advertisements, modes, DTP and extended VLANs · L2                                                        |
| [07 · VTP modes and versions](vtp-variants.js) |         2 |      8 |        11 | Status fields, mode interactions and 802.1Q tagging · L2 and L9                                                   |
| [08 · HSRP](hsrp.js)                           |         4 |      4 |         9 | Active router failure and standby takeover · L4 pp. 26–27, 29, 31–32, 35                                          |
| [09 · Dynamic routing](routing.js)             |         3 |      4 |         8 | Direct routes, updates and convergence · L5 pp. 12–15                                                             |
| [10 · ACLs](acl.js)                            |         4 |      4 |         9 | SURFING rules, HTTP, HTTPS and implicit deny · L8 pp. 19, 26–27, 29                                               |
| [11 · QoS](qos.js)                             |         4 |      4 |         9 | FIFO and LLQ packet order · L9 pp. 4, 9, 12–13, 15–16                                                             |
| [12 · WANs](wan.js)                            |         3 |     11 |        15 | Topologies, switching, private and public WANs, PPP, PPPoE and VPNs · L6–7                                        |
| [13 · Network evolution](evolution.js)         |         3 |      5 |         9 | Switch forwarding and SDN control · L10 pp. 24–25, 27–28                                                          |
| **Total**                                      |    **39** | **86** |   **138** | Includes one overview per lesson                                                                                  |

## LMS sources

Teaching material comes from **Distributed Networks IIN3502 B8** (`DN-B8`, course 2881), retrieved through `mcp-lms`. The resource IDs identify the original lecture files. The PDFs are excluded from the repository.

| Lecture | PDF                                    | LMS resource ID (cmid) | Pages |
| ------- | -------------------------------------- | ---------------------: | ----: |
| L1      | `IIN3502_01_LAN_Design.pdf`            |                  48545 |    29 |
| L2      | `IIN3502_02_Scaling_VLANs.pdf`         |                  48671 |    50 |
| L3      | `IIN3502_03_STP.pdf`                   |                  48786 |    40 |
| L4      | `IIN3502_04_Link_Aggregation_FHRP.pdf` |                  48883 |    36 |
| L5      | `IIN3502_05_Dynamic_Routing.pdf`       |                  49330 |    35 |
| L6      | `IIN3502_07_WAN_Concepts.pdf`          |                  49539 |    40 |
| L7      | `IIN3502_08_WAN_Connectivity.pdf`      |                  49635 |    30 |
| L8      | `IIN3502_09_ACL.pdf`                   |                  49805 |    40 |
| L9      | `IIN3502_11_QoS.pdf`                   |                  49933 |    25 |
| L10     | `IIN3502_12_Network_Evolution.pdf`     |                  50191 |    30 |

The QoS deck’s printed slide numbers differ from PDF pages. For example, “Marking at Layer 2” is printed slide 26 on PDF page 21.

## Source gaps and diagram choices

- **STP:** L3 p. 7 describes a blocked port on S2 during failover. The role diagram on p. 8 marks S3 F0/2 as blocked. Each scene follows its own reference. On p. 12 the first panel already shows S3 accepting S2 as root; the animation follows the written sequence from each switch initially claiming root. The BPDU view uses the 12 individual field widths on p. 11.
- **STP varieties:** L3 covers shared spanning-tree instances. It omits MST region configuration, instance numbering and regional root tuning.
- **VTP:** L2 shows capable and running version fields in `show vtp status` (pp. 16, 18, 22). It gives no detailed version comparison, VTP v3 operation, pruning mechanics, trap handling or password internals.
- **Labs:** The LMS returned assignment metadata only. The lessons therefore contain no lab-derived instructions or packet details.
