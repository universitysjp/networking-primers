/**
 * Primers diagram icon library — original, blueprint-style pictograms for the
 * AMT / DN SVG diagrams.
 *
 * Every icon is authored on a 64 × 64 grid centred on (32, 32) and emitted as a
 * plain `<g>` fragment so it can be dropped directly into an existing `<svg>`:
 *
 *   <svg viewBox="0 0 760 540">
 *     ${icon('router', 180, 220, 44)}
 *     ${icon('tower', 420, 180, 56)}
 *   </svg>
 *
 * Design rules
 * - Accent ink is always `currentColor` (pair with `.t-accent`, `.t-teal`, …).
 * - Body panels and soft faces mix `currentColor` into a theme-aware surface
 *   (`--amt-panel`, then `--diagram-panel`, `--panel`, then white), so the same
 *   geometry reads cleanly on light and dark themes.
 * - Isometric solids share one lighting model: top faces lightest, left faces
 *   mid-tint, right faces deepest; 2D icons echo it with tinted screens/panels
 *   and solid `currentColor` LEDs, dials and accent marks.
 * - No `<defs>`, gradients, clip paths or ids: safe to inline any number of
 *   times without collisions.
 *
 * Use:
 *   import { icon } from '@/lessons/networking/utils/diagram-icons';
 *
 * API: `icon(name, x, y, size = 40)` centres the icon on (x, y) inside the host
 * SVG user space and fits it to a `size × size` square; `iconNames` lists the
 * 20 available names. Unknown names render a neutral dashed placeholder.
 */

const SURFACE = 'var(--amt-panel, var(--diagram-panel, var(--panel, #fcfdff)))';

// Inside each icon the resolved surface is bound once on the root group.
const BG = 'var(--ic-bg)';
const tint = (pct: number): string => `color-mix(in srgb, currentColor ${pct}%, var(--ic-bg))`;
const F1 = tint(8);
const F2 = tint(16);
const F3 = tint(26);
const F4 = tint(40);
const SOLID = 'currentColor';

const dot = (cx: number, cy: number, r: number, ring = 0): string =>
  ring > 0
    ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${SOLID}" stroke="${BG}" stroke-width="${ring}"/>`
    : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${SOLID}" stroke="none"/>`;

// Nudges geometry whose optical/ink centre is not exactly (32, 32).
const shift = (dx: number, dy: number, body: string): string =>
  dx === 0 && dy === 0 ? body : `<g transform="translate(${dx} ${dy})">${body}</g>`;

/* ------------------------------------------------------------------ */
/* Isometric face helpers                                              */
/* ------------------------------------------------------------------ */

const windows = (pattern: readonly (readonly number[])[], x: number, y: number): string => {
  const cols = [x, x + 7.4];
  return pattern
    .map((row, r) =>
      row
        .map((lit, c) => {
          const wx = cols[c];
          const wy = y + r * 8.95;
          return `<rect x="${wx}" y="${wy}" width="4.2" height="5.4" rx="1.1" fill="${
            lit ? SOLID : F3
          }" stroke="none"/>`;
        })
        .join(''),
    )
    .join('');
};

/* ------------------------------------------------------------------ */
/* Icon geometry                                                       */
/* ------------------------------------------------------------------ */

const ICONS: Record<string, string> = {
  /* Smartphone: tall puck with tinted screen, signal bars and side key. */
  phone: `
    <path d="M46.7 23.2v6.6" stroke-width="2.3"/>
    <rect x="19" y="7" width="26" height="50" rx="7" fill="${BG}"/>
    <rect x="22.8" y="11.6" width="18.4" height="38.8" rx="3.2" fill="${F2}" stroke-width="2"/>
    <rect x="28.6" y="9.1" width="6.8" height="2.4" rx="1.2" fill="${SOLID}" stroke="none"/>
    <rect x="26.4" y="34" width="2.8" height="5.6" rx="0.9" fill="${SOLID}" stroke="none" opacity=".45"/>
    <rect x="30.5" y="31.2" width="2.8" height="8.4" rx="0.9" fill="${SOLID}" stroke="none" opacity=".45"/>
    <rect x="34.6" y="28.2" width="2.8" height="11.4" rx="0.9" fill="${SOLID}" stroke="none"/>
    <path d="M35.2 15.4 38.6 18.8" stroke="${BG}" stroke-width="1.8" opacity=".8"/>
    <rect x="28.2" y="52.4" width="7.6" height="1.8" rx="0.9" fill="${SOLID}" stroke="none"/>
  `,

  /* Macro cell tower: lattice mast, beacon and symmetric radio arcs. */
  tower: shift(
    0,
    -1.25,
    `
    <rect x="15" y="54" width="34" height="5.4" rx="2.7" fill="${F3}"/>
    <path d="M32 20.5 46 54.2H18Z" fill="${F1}"/>
    <path d="M28.1 30h7.8M24.4 39h15.2M20.7 48h22.6" stroke-width="2"/>
    <path d="M24.4 39 39.6 48M39.6 39 24.4 48" stroke-width="1.8" opacity=".85"/>
    <path d="M32 20.5V12" stroke-width="2.8"/>
    ${dot(32, 11, 2.9)}
    <path d="M26.34 11.34a8 8 0 0 0 0 11.32" stroke-width="2.2"/>
    <path d="M37.66 11.34a8 8 0 0 1 0 11.32" stroke-width="2.2"/>
    <path d="M22.1 7.1a14 14 0 0 0 0 19.8" stroke-width="2.2" opacity=".72"/>
    <path d="M41.9 7.1a14 14 0 0 1 0 19.8" stroke-width="2.2" opacity=".72"/>
  `,
  ),

  /* Network controller console: LED header, tuning dial and twin faders. */
  controller: `
    <rect x="8" y="12.5" width="48" height="40.5" rx="8.5" fill="${F1}"/>
    <rect x="13" y="17" width="38" height="6.4" rx="3.2" fill="${F2}" stroke="none"/>
    ${dot(19, 20.2, 1.5)}
    ${dot(24.4, 20.2, 1.5)}
    <rect x="29.8" y="18.8" width="16" height="2.8" rx="1.4" fill="${F4}" stroke="none"/>
    <circle cx="25.5" cy="36.5" r="8.7" fill="${BG}"/>
    <circle cx="25.5" cy="36.5" r="4.1" fill="${F3}" stroke="none"/>
    <path d="M25.5 36.5 29.8 32.2" stroke-width="2.5"/>
    <path d="M42 29.5v17.2M48.8 29.5v17.2" stroke-width="2.2" opacity=".5"/>
    <rect x="38.9" y="31.4" width="6.2" height="4.8" rx="2.2" fill="${SOLID}" stroke="${BG}" stroke-width="1.4"/>
    <rect x="45.7" y="39.6" width="6.2" height="4.8" rx="2.2" fill="${SOLID}" stroke="${BG}" stroke-width="1.4"/>
  `,

  /* Ethernet switch: isometric slab with four ports and bidirectional arrows. */
  switch: shift(
    0,
    3.5,
    `
    <path d="M8 22 32 9.5 56 22 32 34.5Z" fill="${F1}"/>
    <path d="M8 22 32 34.5v13L8 35Z" fill="${F2}"/>
    <path d="M32 34.5 56 22v13L32 47.5Z" fill="${F3}"/>
    <path d="M32 15.2 47.6 23 32 30.8 16.4 23Z" fill="none" stroke-width="1.7" opacity=".5"/>
    <path d="M12.2 29.28 15.4 31.01v5.4l-3.2-1.73ZM17 31.88l3.2 1.73v5.4L17 37.28ZM21.8 34.48l3.2 1.73v5.4l-3.2-1.73ZM26.6 37.08l3.2 1.73v5.4l-3.2-1.73Z" fill="${BG}" stroke-width="1.7"/>
    <path d="M38.4 35.4 49 29.85M44 29.75l5 .1-2.8 4.15M50 34 39.4 39.55M42.2 35.4l-2.8 4.15 5-.1" stroke-width="2.1"/>
  `,
  ),

  /* Wi-Fi router: dual antennas, four status LEDs, ports and link lights. */
  router: shift(
    0,
    -1.7,
    `
    <path d="M17.5 33V12.5M46.5 33V12.5" stroke-width="3"/>
    ${dot(17.5, 12, 2.6)}
    ${dot(46.5, 12, 2.6)}
    <path d="M32 25 55 36.5 32 48 9 36.5Z" fill="${F1}"/>
    <path d="M9 36.5 32 48v10L9 46.5Z" fill="${F2}"/>
    <path d="M32 48 55 36.5v10L32 58Z" fill="${F3}"/>
    <rect x="23.2" y="35.2" width="3.4" height="2.6" rx="1.3" fill="${SOLID}" stroke="none"/>
    <rect x="28.4" y="35.2" width="3.4" height="2.6" rx="1.3" fill="${SOLID}" stroke="none" opacity=".5"/>
    <rect x="33.6" y="35.2" width="3.4" height="2.6" rx="1.3" fill="${SOLID}" stroke="none"/>
    <rect x="38.8" y="35.2" width="3.4" height="2.6" rx="1.3" fill="${SOLID}" stroke="none"/>
    <path d="M13.2 42.6 16.8 44.4v5.2l-3.6-1.8ZM19.4 45.7 23 47.5v5.2l-3.6-1.8Z" fill="${BG}" stroke-width="1.8"/>
    ${dot(37.5, 50.25, 1.9)}
    ${dot(44, 47, 1.9)}
    ${dot(50.5, 43.75, 1.9)}
  `,
  ),

  /* Database: three-band cylinder with shaded middle band and inner rim. */
  database: `
    <path d="M13 15v34a19 6.8 0 0 0 38 0V15Z" fill="${F1}"/>
    <path d="M13 26.3a19 6.8 0 0 0 38 0v11.3a19 6.8 0 0 1-38 0Z" fill="${F2}" stroke="none"/>
    <path d="M13 26.3a19 6.8 0 0 0 38 0M13 37.6a19 6.8 0 0 0 38 0" stroke-width="2.2"/>
    <ellipse cx="32" cy="15" rx="19" ry="6.8" fill="${F3}"/>
    <ellipse cx="32" cy="15" rx="10" ry="3.1" fill="${BG}" stroke-width="1.9"/>
    ${dot(43.6, 26.2, 1.9)}
    ${dot(43.6, 37.6, 1.9)}
  `,

  /* Server: three stacked rack units with LEDs, bays and vents. */
  server: `
    <rect x="13" y="8.1" width="38" height="13" rx="4.2" fill="${F2}"/>
    <rect x="13" y="25.5" width="38" height="13" rx="4.2" fill="${BG}"/>
    <rect x="13" y="42.9" width="38" height="13" rx="4.2" fill="${BG}"/>
    ${dot(19.9, 14.6, 2.2)}
    ${dot(19.9, 32, 2.2)}
    ${dot(19.9, 49.4, 2.2)}
    <rect x="26.3" y="12" width="10.4" height="5.2" rx="1.6" fill="${F3}" stroke="none"/>
    <rect x="26.3" y="29.4" width="10.4" height="5.2" rx="1.6" fill="${F3}" stroke="none"/>
    <rect x="26.3" y="46.8" width="10.4" height="5.2" rx="1.6" fill="${F3}" stroke="none"/>
    <path d="M41.4 12.4h5.4M41.4 16.8h5.4M41.4 29.8h5.4M41.4 34.2h5.4M41.4 47.2h5.4M41.4 51.6h5.4" stroke-width="2"/>
  `,

  /* Gateway: arched portal with traffic passing straight through it. */
  gateway: shift(
    0,
    -2.5,
    `
    <path d="M14 54V29a18 18 0 0 1 36 0v25Z" fill="${F1}"/>
    <path d="M22 54V31a10 10 0 0 1 20 0v23Z" fill="${F3}" stroke-width="2.2"/>
    ${dot(32, 17.2, 2.1)}
    <path d="M3.5 39h56" stroke="${BG}" stroke-width="7.6"/>
    <path d="M3.5 39h56.5" stroke-width="3.2"/>
    <path d="M52.4 32.1 59.8 39l-7.4 6.9" stroke-width="3.2"/>
    <rect x="9" y="53" width="46" height="5" rx="2.5" fill="${F2}"/>
  `,
  ),

  /* Cloud: three-lobe silhouette with soft highlight and data dots. */
  cloud: `
    <path d="M17.6 50.5a11.2 11.2 0 1 1 1.39-22.31 13.7 13.7 0 1 1 27.3-.98 11.6 11.6 0 1 1 .51 23.19Z" fill="${F1}"/>
    <path d="M25 27.6c2.2-3.4 5.4-5.2 9-5.4" stroke="${BG}" stroke-width="2.4"/>
    ${dot(25.6, 39.2, 2)}
    ${dot(32, 39.2, 2)}
    ${dot(38.4, 39.2, 2)}
  `,

  /* Internet: globe with meridians, parallels and a foreground orbit node. */
  internet: `
    <path d="M5.11 42.86a29 10.2 -22 0 1 53.78-21.72" stroke-width="2" stroke-dasharray="4.4 4.4" opacity=".62"/>
    <circle cx="32" cy="32" r="21" fill="${F1}"/>
    <ellipse cx="32" cy="32" rx="9" ry="21" stroke-width="2"/>
    <path d="M13.5 22c7.5 3.9 29.5 3.9 37 0M11 32c9 5.6 33 5.6 42 0M13.5 42c7.5 3.9 29.5 3.9 37 0" stroke-width="1.9" opacity=".82"/>
    <path d="M58.89 21.14a29 10.2 -22 0 1-53.78 21.72" stroke-width="2.2"/>
    ${dot(50.55, 33.52, 2.8, 1.6)}
  `,

  /* Core: isometric cube with a bright nucleus over the three-face vertex. */
  core: `
    <path d="M32 6 54.5 19 32 32 9.5 19Z" fill="${F1}"/>
    <path d="M9.5 19 32 32v26L9.5 45Z" fill="${F2}"/>
    <path d="M32 32 54.5 19v26L32 58Z" fill="${F3}"/>
    <circle cx="32" cy="32" r="10.6" fill="${BG}" stroke-width="2.4"/>
    <circle cx="32" cy="32" r="5.2" fill="${SOLID}" stroke="none"/>
    ${dot(32, 16.6, 2.1)}
    ${dot(19.6, 41.6, 2.1)}
    ${dot(44.4, 41.6, 2.1)}
  `,

  /* Panel antenna: mast and solid panel radiating three clean wavefronts. */
  antenna: shift(
    0,
    -2.9,
    `
    <path d="M13 57 17 49.5 21 57Z" fill="${F3}"/>
    <path d="M17 51V16" stroke-width="3"/>
    ${dot(17, 15.6, 2.8)}
    <path d="M17 21.5h3.5M17 39.5h3.5" stroke-width="2.4"/>
    <rect x="20.5" y="15.5" width="9" height="29.5" rx="4.5" fill="${SOLID}" stroke="none"/>
    <path d="M25 21.5v17.5" stroke="${BG}" stroke-width="2.2"/>
    <path d="M36.3 25.08a8 8 0 0 1 0 9.84" stroke-width="2.6"/>
    <path d="M41.82 20.77a15 15 0 0 1 0 18.46" stroke-width="2.6"/>
    <path d="M47.34 16.46a22 22 0 0 1 0 27.08" stroke-width="2.6"/>
  `,
  ),

  /* Desktop PC: monitor with dashboard screen, neck and foot. */
  pc: `
    <rect x="7" y="9" width="50" height="33" rx="5.5" fill="${BG}"/>
    <rect x="12.5" y="14.5" width="39" height="22" rx="3" fill="${F2}" stroke-width="2"/>
    ${dot(17.8, 19.8, 1.4)}
    ${dot(22, 19.8, 1.4)}
    ${dot(26.2, 19.8, 1.4)}
    <rect x="17" y="25" width="18" height="3.2" rx="1.6" fill="${SOLID}" stroke="none"/>
    <rect x="17" y="30.4" width="11.5" height="3.2" rx="1.6" fill="${SOLID}" stroke="none" opacity=".45"/>
    <rect x="40.6" y="24.4" width="2.7" height="6.6" rx="1.35" fill="${SOLID}" stroke="none" opacity=".45"/>
    <rect x="44.6" y="20.2" width="2.7" height="10.8" rx="1.35" fill="${SOLID}" stroke="none"/>
    ${dot(32, 39.2, 1.5)}
    <path d="M28.6 42 27.4 50h9.2l-1.2-8Z" fill="${F3}"/>
    <rect x="19" y="50" width="26" height="5.6" rx="2.8" fill="${F2}"/>
  `,

  /* Network bridge: suspension span linking two anchors over a deck. */
  bridge: shift(
    0,
    -1.15,
    `
    <path d="M20 14.5v40M44 14.5v40" stroke-width="3.2"/>
    ${dot(20, 14.5, 2.7)}
    ${dot(44, 14.5, 2.7)}
    <path d="M5.5 39.5 20 14.5Q32 32 44 14.5l14.5 25" stroke-width="2.4"/>
    <path d="M26 21.8v17.4M32 24v15.2M38 21.8v17.4" stroke-width="1.8" opacity=".75"/>
    <rect x="4" y="39.2" width="56" height="6" rx="3" fill="${F2}"/>
    <path d="M9.5 42.2h45" stroke="${BG}" stroke-width="1.8" stroke-dasharray="3 4.5"/>
  `,
  ),

  /* Satellite: twin solar wings, bus body and dish beaming upward. */
  satellite: `
    <path d="M23 16.7a11 11 0 0 1 18 0" stroke-width="2.4"/>
    <path d="M27.08 19.56a6 6 0 0 1 9.84 0" stroke-width="2.4"/>
    <path d="M22.5 25c1.7 8.5 17.3 8.5 19 0Z" fill="${F3}" stroke-width="2.4"/>
    <path d="M32 31.4V35" stroke-width="2.4"/>
    <rect x="3.5" y="36.5" width="17.5" height="13" rx="2.4" fill="${F2}" stroke-width="2.4"/>
    <rect x="43" y="36.5" width="17.5" height="13" rx="2.4" fill="${F2}" stroke-width="2.4"/>
    <path d="M9.33 36.5v13M15.17 36.5v13M3.5 43h17.5M48.83 36.5v13M54.67 36.5v13M43 43h17.5" stroke-width="1.7" opacity=".85"/>
    <path d="M21 43h3.5M39.5 43H43" stroke-width="2.8"/>
    <rect x="24.5" y="34.5" width="15" height="17" rx="4.8" fill="${BG}"/>
    ${dot(32, 43, 3.4)}
  `,

  /* Building: isometric tower with lit and tinted window panes. */
  building: shift(
    -1,
    0,
    `
    <path d="M15 17.5 33 26.5V56L15 47Z" fill="${BG}"/>
    <g transform="translate(15 17.5) skewY(26.565)">
      ${windows(
        [
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        3.2,
        3.1,
      )}
    </g>
    <path d="M33 26.5 51 17.5V47L33 56Z" fill="${F1}"/>
    <g transform="translate(33 26.5) skewY(-26.565)">
      ${windows(
        [
          [0, 1],
          [1, 0],
          [1, 0],
        ],
        3.2,
        3.1,
      )}
    </g>
    <path d="M33 8.5 51 17.5 33 26.5 15 17.5Z" fill="${F3}"/>
    <path d="M33 11.9 44.2 17.5 33 23.1 21.8 17.5Z" fill="none" stroke="${BG}" stroke-width="2.1" opacity=".8"/>
  `,
  ),

  /* Firewall: staggered brick wall guarded by a solid flame. */
  firewall: shift(
    0,
    0.9,
    `
    <rect x="6" y="26.5" width="52" height="29.5" rx="4.5" fill="${F1}"/>
    <rect x="24.6" y="27.8" width="14.8" height="7" rx="1.4" fill="${F3}" stroke="none"/>
    <rect x="16" y="37.6" width="14.8" height="7.3" rx="1.4" fill="${F4}" stroke="none"/>
    <rect x="33.2" y="37.6" width="14.8" height="7.3" rx="1.4" fill="${F2}" stroke="none"/>
    <rect x="24.6" y="47.6" width="14.8" height="7.1" rx="1.4" fill="${F3}" stroke="none"/>
    <path d="M6 36.2h52M6 46.1h52M23.33 26.5v9.7M40.67 26.5v9.7M14.67 36.2v9.9M32 36.2v9.9M49.33 36.2v9.9M23.33 46.1v9.9M40.67 46.1v9.9" stroke-width="2.2"/>
    <path d="M32 6.2c2.2 4 6.8 6.4 8.8 11 2.2 4.4 1.4 9.6-2.4 12-1.8 1.2-4 1.6-6.4 1.6-5.4 0-9.8-3-10.4-7.6-.4-3.4 1.2-6 3.4-7.6.4 2.6 1.8 3.6 3.2 2.6 1.6-2 1.8-6 3.8-12Z" fill="${SOLID}" stroke="${BG}" stroke-width="4.4"/>
    <path d="M32.4 17.8c1.6 3.2 5.2 4.8 5.2 8.2 0 2.6-2.4 4-5.4 4-3.2 0-5.4-1.6-5.4-4.6 0-1.8 1.2-2.8 2.2-3.8.4 1.6 1.4 2 2 1 .4-1.6.6-3.6 1.4-4.8Z" fill="${BG}" stroke="none"/>
  `,
  ),

  /* Broadband modem: isometric box with LEDs and a curly line cord to a plug. */
  modem: shift(
    0,
    -8.5,
    `
    <path d="M24 39.8C16.5 38.4 10.2 41 9.4 46.5c-.5 3.7 1 6.1 1.7 8.1" stroke-width="2.4"/>
    <path d="M38 22 58 32 38 42 18 32Z" fill="${F1}"/>
    <path d="M18 32 38 42v11L18 43Z" fill="${F2}"/>
    <path d="M38 42 58 32v11L38 53Z" fill="${F3}"/>
    <rect x="29.2" y="30.7" width="3.2" height="2.6" rx="1.3" fill="${SOLID}" stroke="none"/>
    <rect x="34" y="30.7" width="3.2" height="2.6" rx="1.3" fill="${SOLID}" stroke="none" opacity=".5"/>
    <rect x="38.8" y="30.7" width="3.2" height="2.6" rx="1.3" fill="${SOLID}" stroke="none"/>
    <rect x="43.6" y="30.7" width="3.2" height="2.6" rx="1.3" fill="${SOLID}" stroke="none"/>
    <path d="M43.5 43.9 52 39.65M43.5 47.2 52 42.95" stroke-width="2" opacity=".8"/>
    <rect x="6.8" y="53.4" width="10" height="5.6" rx="2" fill="${SOLID}" stroke="${BG}" stroke-width="2"/>
    <path d="M9.8 56.2h.01M12.6 56.2h.01M15.4 56.2h.01" stroke="${BG}" stroke-width="1.8"/>
  `,
  ),

  /* Laptop: open lid with dashboard screen and perspective keyboard deck. */
  laptop: shift(
    0,
    1.2,
    `
    <rect x="13" y="7" width="38" height="32" rx="4.5" fill="${BG}"/>
    <rect x="17" y="11" width="30" height="23.2" rx="2.4" fill="${F2}" stroke-width="2"/>
    ${dot(21.2, 15.5, 1.25)}
    ${dot(24.8, 15.5, 1.25)}
    ${dot(28.4, 15.5, 1.25)}
    <rect x="20.5" y="19.8" width="15" height="2.8" rx="1.4" fill="${SOLID}" stroke="none"/>
    <rect x="20.5" y="24.4" width="9.5" height="2.8" rx="1.4" fill="${SOLID}" stroke="none" opacity=".45"/>
    <rect x="38" y="19.8" width="5.2" height="7.4" rx="1.4" fill="${F3}" stroke="none"/>
    <path d="M14.4 39.4 7 51.2Q5.8 53.2 8.2 54.6h47.6q2.4-1.4 1.2-3.4l-7.4-11.8Z" fill="${F1}"/>
    <path d="M18.6 42.1h26.8l4.2 7.2H14.4Z" fill="${F3}" stroke-width="1.9"/>
    <path d="M21.4 44.4h2.5M25.3 44.4h2.5M29.2 44.4h2.5M33.1 44.4h2.5M37 44.4h2.5M40.9 44.4h2.5M19.4 47h2.5M23.3 47h2.5M27.2 47h2.5M31.1 47h2.5M35 47h2.5M38.9 47h2.5M42.8 47h2.5" stroke-width="2" opacity=".85"/>
    <rect x="28.4" y="49.9" width="7.2" height="2.9" rx="1.2" fill="${BG}" stroke-width="1.6"/>
  `,
  ),

  /* User: friendly circled head and rounded shoulders. */
  user: shift(
    0,
    -2.35,
    `
    <path d="M13 54.6c0-9.6 7.6-17 19-17s19 7.4 19 17c0 1.9-1.3 3.2-3.2 3.2H16.2c-1.9 0-3.2-1.3-3.2-3.2Z" fill="${F1}"/>
    <circle cx="32" cy="20.5" r="9.6" fill="${F2}"/>
    <path d="M20.2 53.6c1.1-6.9 5.5-11.2 11.8-11.2s10.7 4.3 11.8 11.2" stroke-width="1.9" opacity=".45"/>
  `,
  ),
};

// Unknown names render a neutral dashed placeholder instead of throwing, so a
// typo in a lesson never breaks the surrounding diagram.
const FALLBACK = 'unknown';
const PLACEHOLDER = `<rect x="9" y="9" width="46" height="46" rx="12" fill="${F1}" stroke-dasharray="6 5"/><path d="M32 20 44 32 32 44 20 32Z" fill="${F3}" stroke-width="2.2"/>${dot(32, 32, 2.4)}`;

export const iconNames = Object.freeze(Object.keys(ICONS));

/**
 * Render a named diagram icon as an SVG group fragment.
 *
 * @param name icon name (see `iconNames`); unknown names yield a placeholder
 * @param x centre x in host SVG user units
 * @param y centre y in host SVG user units
 * @param size [default=40] bounding square edge in host user units
 * @returns SVG markup
 */
export function icon(name: string, x: number, y: number, size = 40): string {
  const known = Object.prototype.hasOwnProperty.call(ICONS, name);
  const key = known ? name : FALLBACK;
  const body = known ? ICONS[key] : PLACEHOLDER;
  const cx = Number.isFinite(Number(x)) ? Number(x) : 0;
  const cy = Number.isFinite(Number(y)) ? Number(y) : 0;
  const edge = Number(size);
  const s = Number.isFinite(edge) && edge > 0 ? edge : 40;
  const px = Math.round((cx - s / 2) * 100) / 100;
  const py = Math.round((cy - s / 2) * 100) / 100;
  const k = Math.round((s / 64) * 10000) / 10000;
  return `<g class="amt-icon amt-icon-${key}" data-icon="${key}" transform="translate(${px} ${py}) scale(${k})" style="--ic-bg:${SURFACE}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</g>`;
}

export default icon;
