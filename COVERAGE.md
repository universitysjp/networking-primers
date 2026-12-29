# Lesson coverage and sources

[Open Networking Primers](https://universitysjp.github.io/networking-primers/) · [Project guide](./README.md)

The two tracks contain **17 lessons and 189 guided steps**. Teaching content comes exclusively from Faculty of Technology LMS materials retrieved through `mcp-lms`. Expand **Sources** in a lesson for its references. Page numbers refer to the source PDFs. The course files are excluded from this repository.

## How steps are counted

Each lesson follows **Overview → Build the path → Explore or Scenarios**. The counts below include the overview, each close-up and each original step selected for the final section.

[The guide builder](./src/guides.ts) uses two zero-based indices:

- **Original index:** `base` selects a source scene for an overview or close-up. Entries in `explore` select original lesson steps and their scenes. Steps with an action appear under **Scenarios**.
- **Guided index:** the player and shared URLs use the assembled lesson order. Index `0` opens the overview; `1` opens the first close-up. An original step can appear at a different position in the guide.

## Advanced Mobile Technologies

**ITN3152 · LMS course 2908 · 4 lessons · 51 guided steps**

| Lesson                                                              | Steps | Topics                                                                   | Main sources                           |
| ------------------------------------------------------------------- | ----: | ------------------------------------------------------------------------ | -------------------------------------- |
| [2G](https://universitysjp.github.io/networking-primers/#/amt/2g/0) |    15 | GSM radio access, switching, subscriber records, mobility, GPRS and EDGE | Lectures 07–08; _Cellular systems_     |
| [3G](https://universitysjp.github.io/networking-primers/#/amt/3g/0) |    12 | WCDMA, UTRAN, voice and data paths, soft handover, HSPA                  | Lectures 02, 07–08; _Cellular systems_ |
| [4G](https://universitysjp.github.io/networking-primers/#/amt/4g/0) |    12 | LTE radio access, scheduling, EPC control and user paths, X2 handoff     | _LTE.pdf_                              |
| [5G](https://universitysjp.github.io/networking-primers/#/amt/5g/0) |    12 | Radio edge, Cloud-RAN, fronthaul and backhaul, spectrum, NFV and SDN     | _5G.pdf_                               |

### Reading the diagrams

- **2G:** Subscriber database links represent logical lookups (Lecture 08, pp. 11, 15). The EDGE peak rate follows Lecture 08, p. 18. Lecture 02, p. 41 and _Cellular systems_, p. 50 give a different figure.
- **3G:** The architecture follows Release 99. HSPA coverage is introductory. Lecture 08, p. 3 and Lecture 07, p. 2 disagree on the launch year.
- **4G:** The LTE reading names X2. Other core links carry functional labels. The lesson leaves detailed HSS protocols and LTE-Advanced outside its scope.
- **5G:** The diagram follows the conceptual service vision on p. 9. The reading omits detailed 3GPP core functions and interfaces. Figures on pp. 6–7, 18 and 20 describe targets for different scenarios; the timeline on p. 17 reflects the deck’s publication context.

<details>
<summary>AMT resource inventory (16 files)</summary>

LMS resource IDs identify the course files behind the citations.

| Material                                            | Resource IDs, in order                                 |
| --------------------------------------------------- | ------------------------------------------------------ |
| Module outline                                      | 48447                                                  |
| Lectures 01, 02, 03–04, 05, 06, 07, 08, 09          | 48442, 48443, 48440, 48441, 48445, 48446, 49011, 48444 |
| Readings: Cellular systems, LTE, WiMAX Networks, 5G | 48448, 48449, 48450, 48451                             |
| Tutorials 01 and 02, class test                     | 48708, 49012, 49015                                    |

Lecture 08 is the 2G/3G infrastructure deck. The LMS lists Mobile IP as Lecture 09 despite its filename. The track uses 1G for context and has no separate lessons on Mobile IP, error coding, multiple-access theory or WiMAX.

</details>

## Distributed Networks

**IIN3502 · LMS course 2881 · 13 lessons · 138 guided steps**

Start with [LAN design](https://universitysjp.github.io/networking-primers/#/dn/lan/0). The [lesson library](./src/lessons/networking/dn/index.ts) continues in this order:

- **Lessons 2–7:** VLANs, STP, STP variants, EtherChannel, VTP and VTP variants.
- **Lessons 8–11:** HSRP, routing, access control lists and quality of service.
- **Lessons 12–13:** WAN and network evolution.

<details>
<summary>DN resource inventory (10 lecture decks)</summary>

| LMS lectures | Topics                                                      | Resource IDs, in order |
| ------------ | ----------------------------------------------------------- | ---------------------- |
| 1–3          | LAN Design, Scaling VLANs, Spanning Tree Protocol           | 48545, 48671, 48786    |
| 4–5          | Link Aggregation & FHRP, Dynamic Routing                    | 48883, 49330           |
| 6–7          | WAN Concepts, WAN Connectivity                              | 49539, 49635           |
| 8–10         | Access Control Lists, Quality of Service, Network Evolution | 49805, 49933, 50191    |

Lecture numbers follow the LMS sections. Some PDF filenames use different numbers. The available lab assignment metadata supplied no teaching material.

</details>
