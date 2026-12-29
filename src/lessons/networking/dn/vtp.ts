import type { MotionApi, Scene } from './lib/kit.js';
import {
  txt,
  lines,
  rect,
  circle,
  wire,
  pill,
  tag,
  term,
  segBar,
  at,
  span,
  clamp01,
  makeRenderer,
  FILL,
  STROKE,
} from './lib/kit.js';
import { icon } from '../utils/diagram-icons.js';

/* ================================================================== */
/*  VTP — VLAN Trunking Protocol (IIN3502 · Distributed Networks)     */
/*                                                                    */
/*  Source-locked to Lecture 2 "Scaling VLANs" (IIN3502_02_Scaling_  */
/*  VLANs.pdf): slides 7, 11–22, 24, 28, 36 and 50. Every diagram is  */
/*  original SVG drawn with the shared tokens (--bg, --panel, --text, */
/*  --muted, --border, --accent).                                     */
/*  Lesson contract: export const lesson = { id, title, subtitle,     */
/*  sources, steps, render(container, stepIndex, options) }.          */
/*  options = { playing, speed, reducedMotion, duration } — duration  */
/*  is the real milliseconds of the step at the current speed.        */
/* ================================================================== */

/* ---------------- palette helpers ---------------- */

/* Icon colour classes (icons use currentColor). All literals so Tailwind
   generates them when it scans dn/. */
const IC_TONE: Record<string, string> = {
  ink: 'text-[var(--text,#0f172a)]',
  accent: 'text-[var(--accent,#2563eb)]',
  muted: 'text-[var(--muted,#64748b)]',
  teal: 'text-[#0d9488]',
  sky: 'text-[#0284c7]',
  amber: 'text-[#b45309]',
  violet: 'text-[#7c3aed]',
  rose: 'text-[#e11d48]',
  slate: 'text-[#64748b]',
  white: 'text-white',
};

/* Crisp icon from the shared icon set, centred on (x, y) in currentColor. */
const ic = (name: string, x: number, y: number, size = 44, tone = 'ink') =>
  `<g class="${IC_TONE[tone] || IC_TONE.ink}">${icon(name, x, y, size)}</g>`;

const VLAN = {
  10: { name: 'SALES', tone: 'sky' },
  20: { name: 'MARKETING', tone: 'violet' },
  30: { name: 'ACCOUNTING', tone: 'teal' },
};
const VLAN_IDS = [10, 20, 30] as const;

const MODE = {
  server: { badge: 'VTP SERVER', tone: 'accent', tint: 'accent' },
  client: { badge: 'CLIENT', tone: 'sky', tint: 'sky' },
  transparent: { badge: 'TRANSPARENT', tone: 'amber', tint: 'amber' },
  plain: { badge: '', tone: 'slate', tint: 'slate' },
};

/* ---------------- shared drawing helpers ---------------- */

/* Rounded shadowed panel. */
type VlanId = keyof typeof VLAN;
type Options = { rx?: number; tone?: string; fill?: string; sw?: number; dash?: string; fo?: number; shadow?: boolean; name?: string; role?: keyof typeof MODE; iconName?: string; w?: number; h?: number; iconSize?: number; nameSize?: number; roleText?: string; active?: boolean; ok?: boolean; size?: number; lh?: number; rowPrefix?: string; hideRow?: string };

function panel(x: number, y: number, w: number, h: number, o: Options = {}) {
  const { rx = 16, tone = 'border', fill = 'panel', sw = 1.5, dash, fo, shadow = true } = o;
  let s = '';
  if (shadow) s += `<rect x="${x + 2}" y="${y + 4}" width="${w}" height="${h}" rx="${rx}" class="fill-[#0f172a]" fill-opacity="0.07"/>`;
  s += rect(x, y, w, h, { rx, fill, stroke: tone, sw, dash, fo });
  return s;
}

/* Dashed domain zone with a soft tint. */
function zone(x: number, y: number, w: number, h: number, o: Options = {}) {
  const { tone = 'accent', dash = '8 7', fo = 0.045, rx = 22 } = o;
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${FILL[tone]}" fill-opacity="${fo}"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" class="${STROKE[tone]}" stroke-width="1.6" stroke-dasharray="${dash}"/>`
  );
}

/* Flow line: dashed wire animated with a.flow(). */
const flow = (d: string, tone = 'accent', id = '', dash = '3 14', w = 3) =>
  wire(d, { tone, w, dash, cls: 'dn-flow', data: id ? `data-flow="${id}"` : '' }).replace(
    'stroke-linecap="round"',
    'stroke-linecap="round" stroke-dashoffset="0"',
  );

/* Fit paced travel into each original time window without changing order. */
const fitTimes = (a: MotionApi, windows: [number, number, number][]) => {
  let need = a.baseDuration();
  for (const [travel, t0, t1] of windows) {
    if (travel > 0) need = Math.max(need, travel / Math.max(0.0001, t1 - t0));
  }
  a.setBaseDuration(need);
};

const travelAt = (a: MotionApi, p: number, start: number, travel: number) => {
  const t = a.baseElapsed(p) - start * a.baseDuration();
  return travel > 0 ? clamp01(t / travel) : 0;
};

/* Switch tile: crisp icon, name, and role badge riding the top edge. */
function dev(cx: number, cy: number, o: Options = {}) {
  const {
    name = 'S1',
    role = 'server',
    iconName = 'switch',
    w = 108,
    h = 84,
    iconSize = 44,
    nameSize = 16,
    roleText,
    tone,
    active = false,
  } = o;
  const m = MODE[role] || MODE.plain;
  const tint = tone || m.tint;
  const x = cx - w / 2;
  const y = cy - h / 2;
  let s = '';
  if (active) s += rect(x - 6, y - 6, w + 12, h + 12, { rx: 22, fill: 'none', stroke: tint, sw: 1.5, dash: '4 5' });
  s += `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="18" class="fill-[#0f172a]" fill-opacity="0.09"/>`;
  s += rect(x, y, w, h, { rx: 18, fill: 'panel', stroke: tint, sw: 2.1 });
  s += ic(iconName, cx, cy - 9, iconSize, tint);
  s += txt(cx, cy + 28, name, { size: nameSize, weight: 700, tone: 'ink' });
  const badge = roleText ?? m.badge;
  if (badge) s += pill(cx, y, badge, { tone: m.tone, size: 11, h: 24 });
  return s;
}

/* Small status marker used on the mode cards. */
function mark(kind: string, cx: number, cy: number, r = 8) {
  if (kind === 'yes') {
    return `<g>${circle(cx, cy, r, { fill: 'teal', stroke: 'none', sw: 0 })}<path d="M${cx - r * 0.45} ${cy + r * 0.02} L${cx - r * 0.1} ${cy + r * 0.36} L${cx + r * 0.48} ${cy - r * 0.32}" fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" class="stroke-white"/></g>`;
  }
  if (kind === 'no') {
    return `<g>${circle(cx, cy, r, { fill: 'rose', stroke: 'none', sw: 0 })}<path d="M${cx - r * 0.38} ${cy - r * 0.38} L${cx + r * 0.38} ${cy + r * 0.38} M${cx + r * 0.38} ${cy - r * 0.38} L${cx - r * 0.38} ${cy + r * 0.38}" fill="none" stroke-width="2.3" stroke-linecap="round" class="stroke-white"/></g>`;
  }
  return circle(cx, cy, r * 0.6, { fill: 'slate', stroke: 'none', sw: 0 });
}

/* Hairline list row: coloured dot + VLAN id + name. */
function dbLine(x: number, y: number, id: VlanId, idSize = 13, nameSize = 13) {
  const v = VLAN[id];
  let s = circle(x, y - 4, 4.4, { fill: v.tone, stroke: 'none', sw: 0 });
  s += txt(x + 13, y, String(id), { size: idSize, weight: 700, anchor: 'start', mono: true });
  s += txt(x + 44, y, v.name, { size: nameSize, weight: 600, anchor: 'start' });
  return s;
}

/* VLAN row chip drawn around the origin — travels between databases. */
function vlanRow(id: VlanId, o: Options = {}) {
  const { w = 242, h = 28, ok = false } = o;
  const v = VLAN[id];
  let s = `<rect x="${-w / 2 + 1}" y="${-h / 2 + 2}" width="${w}" height="${h}" rx="9" class="fill-[#0f172a]" fill-opacity="0.06"/>`;
  s += rect(-w / 2, -h / 2, w, h, { rx: 9, fill: 'panel', stroke: v.tone, sw: 1.4 });
  s += `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="9" class="${FILL[v.tone]}" fill-opacity="0.09"/>`;
  s += pill(-w / 2 + 33, 0, String(id), { tone: v.tone, size: 11, h: 20, minW: 40 });
  s += txt(-w / 2 + 62, 5, v.name, { size: 13, weight: 700, anchor: 'start' });
  if (ok) {
    s += `<g>${circle(w / 2 - 22, 0, 8, { fill: 'teal', stroke: 'none', sw: 0 })}<path d="M${w / 2 - 25.6} 0.2 L${w / 2 - 22.6} 3.4 L${w / 2 - 17.8} -2.4" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="stroke-white"/></g>`;
  }
  return `<g>${s}</g>`;
}

/* Struck-through removed VLAN row (drawn around the origin). */
function goneRow(w = 212, h = 26) {
  let s = rect(-w / 2, -h / 2, w, h, { rx: 9, fill: 'panel', stroke: 'rose', sw: 1.5, dash: '5 4' });
  s += `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="9" class="${FILL.rose}" fill-opacity="0.07"/>`;
  s += pill(-w / 2 + 31, 0, '30', { tone: 'rose', size: 11, h: 20, minW: 38 });
  s += txt(-w / 2 + 58, 4, 'ACCOUNTING', { size: 12, weight: 600, anchor: 'start', tone: 'muted' });
  s += `<line x1="${-w / 2 + 56}" y1="0" x2="${-w / 2 + 131}" y2="0" class="${STROKE.rose}" stroke-width="1.8" stroke-linecap="round"/>`;
  s += `<g>${circle(w / 2 - 21, 0, 8, { fill: 'rose', stroke: 'none', sw: 0 })}<path d="M${w / 2 - 23.6} -2.6 L${w / 2 - 18.4} 2.6 M${w / 2 - 18.4} -2.6 L${w / 2 - 23.6} 2.6" fill="none" stroke-width="2.1" stroke-linecap="round" class="stroke-white"/></g>`;
  return s;
}

/* Frame chip: [ FRAME | VLAN tag ] — drawn around the origin. */
function frameChip(id: VlanId) {
  const v = VLAN[id];
  const w = 142;
  const h = 42;
  let s = `<rect x="${-w / 2 + 2}" y="${-h / 2 + 3}" width="${w}" height="${h}" rx="11" class="fill-[#0f172a]" fill-opacity="0.08"/>`;
  s += rect(-w / 2, -h / 2, w, h, { rx: 11, fill: 'panel', stroke: v.tone, sw: 1.7 });
  s += `<line x1="${-w / 2 + 54}" y1="${-h / 2 + 5}" x2="${-w / 2 + 54}" y2="${h / 2 - 5}" class="${STROKE.border}" stroke-width="1.4"/>`;
  s += txt(-w / 2 + 27, 4, 'FRAME', { size: 10, weight: 700, tone: 'muted', cap: true });
  s += pill(-w / 2 + 98, 0, `VLAN ${id}`, { tone: v.tone, size: 12, h: 28 });
  return s;
}

/* Message chip: [ BADGE | text ] drawn around the origin, width computed. */
function chipDims(badge: string, text: string, size = 12) {
  const bw = Math.max(26, Math.round(badge.length * 10 * 0.6 + 22));
  const tw = Math.round(text.length * size * 0.6);
  return { bw, tw, w: 12 + bw + 11 + tw + 14 };
}

function msgChip(badge: string, text: string, tone = 'accent', o: Options = {}) {
  const { size = 12, h = 40 } = o;
  const { bw, w } = chipDims(badge, text, size);
  let s = `<rect x="${-w / 2 + 2}" y="${-h / 2 + 4}" width="${w}" height="${h}" rx="${h / 2 - 3}" class="fill-[#0f172a]" fill-opacity="0.09"/>`;
  s += rect(-w / 2, -h / 2, w, h, { rx: h / 2 - 3, fill: 'panel', stroke: tone, sw: 2 });
  s += pill(-w / 2 + 12 + bw / 2, 0, badge, { tone, size: 10, h: 25 });
  s += txt(-w / 2 + 12 + bw + 11, 4, text, { size, weight: 700, anchor: 'start' });
  return s;
}

/* Note card with a small caps header and wrapped body lines. */
function noteBox(x: number, y: number, w: number, h: number, title: string, body: string | string[], o: Options = {}) {
  const { tone = 'accent', size = 13, lh = 17 } = o;
  let s = panel(x, y, w, h, { rx: 16, sw: 1.4 });
  if (title) s += txt(x + 18, y + 23, title, { size: 11, tone, weight: 700, anchor: 'start', cap: true });
  const arr = Array.isArray(body) ? body : [body];
  const y0 = title ? y + 44 : y + (h - (arr.length - 1) * lh) / 2 + size * 0.34;
  arr.forEach((ln, i) => {
    s += txt(x + 18, y0 + i * lh, ln, { size, tone: 'ink', anchor: 'start', weight: 500 });
  });
  return s;
}

/* Mini VLAN database card (domain + extended-VLAN scenes). */
function miniDb(x: number, y: number, title: string, tone: string, ids: readonly VlanId[], o: Options = {}) {
  const { w = 200, h = 110, rowPrefix = '', hideRow = '' } = o;
  let s = panel(x, y, w, h, { rx: 14, sw: 1.4 });
  s += txt(x + 16, y + 23, title, { size: 11, tone, weight: 700, anchor: 'start', cap: true });
  ids.forEach((id, i) => {
    const row = dbLine(x + 20, y + 54 + i * 23, id);
    if (hideRow && String(id) === hideRow) s += `<g data-row="${rowPrefix}-${id}">${row}</g>`;
    else s += row;
  });
  return s;
}

/* ================================================================== */
/*  STEP 1 — VTP vs. VLAN tagging                                     */
/* ================================================================== */

function s1(): Scene {
  const frameGroups = VLAN_IDS.map(
    (id, i) =>
      `<g data-pkt="f${id}" transform="translate(${350 + i * 150} 233)">${frameChip(id)}</g>`,
  ).join('');

  const dbCard = (x: number, role: string, roleTone: string, storage: string, rowPrefix: string, animate30: boolean) => {
    let s = panel(x, 398, 286, 148, { rx: 16 });
    s += txt(x + 18, 423, role, { size: 12, tone: roleTone, weight: 700, anchor: 'start', cap: true });
    s += txt(x + 268, 423, storage, { size: 10, tone: 'muted', weight: 700, anchor: 'end', cap: true });
    VLAN_IDS.forEach((id, i) => {
      const row = dbLine(x + 22, 456 + i * 26, id);
      if (animate30 && id === 30) s += `<g data-row="${rowPrefix}-30">${row}</g>`;
      else s += row;
    });
    return s;
  };

  const svg = `
    ${at(txt(34, 52, 'VTP IS NOT VLAN TAGGING', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.1 })}
    ${txt(34, 84, 'A trunk carries tagged frames — and, separately, VTP advertisements that synchronize VLANs.', { size: 17, tone: 'ink', weight: 700, anchor: 'start' })}

    ${rect(156, 196, 688, 74, { rx: 18, fill: 'panel', stroke: 'border', sw: 1.5 })}
    ${rect(156, 282, 688, 74, { rx: 18, fill: 'panel', stroke: 'accent', sw: 1.5, so: 0.5 })}
    ${txt(158, 186, 'DATA PLANE · EVERY FRAME CARRIES A VLAN TAG', { size: 11, tone: 'ink', weight: 700, anchor: 'start', cap: true })}
    ${txt(158, 376, 'CONTROL PLANE · VTP SYNCHRONIZES THE VLAN DATABASE', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}

    ${dev(106, 276, { name: 'S1', role: 'server', active: true })}
    ${dev(894, 276, { name: 'S2', role: 'client' })}

    <g data-at="0.06" data-to="0.2" data-rise>${frameGroups}</g>
    ${at(
      `<g data-pkt="ad" transform="translate(676 319)">${msgChip('VTP', 'VLAN 30 · ACCOUNTING added', 'accent', { size: 12 })}</g>`,
      0.04,
      { to: 0.14 },
    )}

    <g data-at="0.04" data-to="0.2" data-rise>
      ${dbCard(34, 'S1 · VTP SERVER', 'accent', 'NVRAM', 's1', false)}
      ${dbCard(680, 'S2 · VTP CLIENT', 'sky', 'RAM', 's2', true)}
    </g>
    <g data-at="0.14" data-to="0.3" data-rise>
      ${noteBox(336, 398, 328, 72, 'VLAN TAGGING', ['Each frame carries a tag identifying', 'which VLAN it belongs to.'], { tone: 'ink' })}
    </g>
    <g data-at="0.26" data-to="0.42" data-rise>
      ${noteBox(336, 476, 328, 70, 'VTP · CISCO PROPRIETARY', ['The server distributes and synchronizes', 'VLAN information over trunk links.'], { tone: 'accent' })}
    </g>
    ${txt(500, 592, 'VTP advertisements are not exchanged if the trunk between switches is inactive or misconfigured.', { size: 12, tone: 'muted', weight: 600 })}
  `;

  return {
    title: 'VTP vs. VLAN tagging',
    svg,
    desc: 'VTP is not VLAN tagging. On the trunk between S1 and S2, a data lane carries frames, each with a tag that identifies its VLAN (VLAN 10, 20 and 30). A separate control lane carries a VTP advertisement that lets S2, the client, learn VLAN 30 ACCOUNTING from S1, the server. Both switches hold the same VLAN database; the server stores it in NVRAM and the client in RAM.',
    legend: [{ tone: 'accent', label: 'VTP advertisement' }],
    motion(a) {
      const frameTravel = a.distanceTime(500);
      const adTravel = a.distanceTime(676 - 300);
      fitTimes(a, [[adTravel, 0.14, 0.58]]);
      const frames = a.qa('[data-pkt^="f"]');
      const ad = a.q('[data-pkt="ad"]');
      const row = a.q('[data-row="s2-30"]');
      return (p) => {
        const elapsed = a.baseElapsed(p);
        frames.forEach((el, i) => {
          const pos =
            frameTravel > 0 ? (((elapsed / frameTravel + 0.2 + i * 0.3) % 1) + 1) % 1 : 0.2 + i * 0.3;
          const x = 250 + pos * 500;
          const fade = a.clamp01(Math.min(pos / 0.06, (1 - pos) / 0.06));
          a.place(el, x, 233, { opacity: fade });
        });
        const t = travelAt(a, p, 0.14, adTravel);
        const op = p < 0.08 ? 0 : span(p, 0.08, 0.14);
        a.place(ad, 300 + (676 - 300) * t, 319, { opacity: op });
        if (row) row.style.opacity = String(span(p, 0.52, 0.62));
      };
    },
  };
}

/* ================================================================== */
/*  STEP 2 — One domain, add once on the server                       */
/* ================================================================== */

function s2(): Scene {
  const adW = chipDims('VTP', '+ VLAN 30', 12).w;
  const ad1Start = 203 + adW / 2 + 4;
  const ad1Rest = 447 - adW / 2 - 4;
  const ad2Start = 553 + adW / 2 + 4;
  const ad2Rest = 797 - adW / 2 - 4;

  const svg = `
    ${at(txt(34, 52, 'VTP DOMAIN · ADD ONCE ON THE SERVER', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.1 })}
    ${txt(34, 82, 'One server distributes VLAN changes to every switch in its domain.', { size: 17, tone: 'ink', weight: 700, anchor: 'start' })}

    <g data-at="0.02" data-to="0.18" data-rise>${zone(34, 112, 932, 300)}</g>
    ${at(pill(176, 112, 'VTP DOMAIN · CCNA', { tone: 'accent', size: 11, h: 26 }), 0.06, { to: 0.2, rise: true })}

    ${wire('M 203 214 L 447 214', { tone: 'ink', w: 3 })}
    ${wire('M 553 214 L 797 214', { tone: 'ink', w: 3 })}
    ${flow('M 203 214 L 447 214', 'accent', 't12', '3 14', 3.2)}
    ${flow('M 553 214 L 797 214', 'accent', 't23', '3 14', 3.2)}

    ${dev(150, 214, { name: 'S1', role: 'server', active: true, w: 106, h: 82, iconSize: 42 })}
    ${dev(500, 214, { name: 'S2', role: 'client', w: 106, h: 82, iconSize: 42 })}
    ${dev(850, 214, { name: 'S3', role: 'client', w: 106, h: 82, iconSize: 42 })}

    ${at(`<g data-pkt="ad1" transform="translate(${ad1Rest} 214)">${msgChip('VTP', '+ VLAN 30', 'accent', { size: 12 })}</g>`, 0.08, { to: 0.16 })}
    ${at(`<g data-pkt="ad2" transform="translate(${ad2Rest} 214)">${msgChip('VTP', '+ VLAN 30', 'accent', { size: 12 })}</g>`, 0.42, { to: 0.5 })}

    <g data-at="0.08" data-to="0.24" data-rise>
      ${miniDb(50, 282, 'S1 · VTP SERVER', 'accent', VLAN_IDS)}
      ${miniDb(400, 282, 'S2 · CLIENT', 'sky', VLAN_IDS, { rowPrefix: 's2', hideRow: '30' })}
      ${miniDb(750, 282, 'S3 · CLIENT', 'sky', VLAN_IDS, { rowPrefix: 's3', hideRow: '30' })}
    </g>

    <g data-at="0.26" data-to="0.42" data-rise>
      ${panel(34, 428, 486, 162, { rx: 18 })}
      ${txt(54, 453, 'DOMAIN BOUNDARY', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
      ${ic('switch', 96, 496, 42, 'accent')}
      ${txt(96, 531, 'Domain A', { size: 13, weight: 700 })}
      ${wire('M 122 496 L 198 496', { tone: 'ink', w: 2.2 })}
      ${ic('router', 248, 496, 46, 'ink')}
      ${txt(248, 531, 'Router or L3 switch', { size: 13, weight: 700 })}
      ${txt(248, 547, 'defines each domain boundary', { size: 10, tone: 'muted', weight: 600 })}
      ${wire('M 292 496 L 366 496', { tone: 'muted', w: 2.2, dash: '4 4' })}
      ${circle(330, 496, 12, { fill: 'panel', stroke: 'rose', sw: 2.4 })}
      ${txt(330, 501, '×', { size: 17, tone: 'rose', weight: 700 })}
      ${ic('switch', 402, 496, 42, 'slate')}
      ${txt(402, 531, 'Domain B', { size: 13, weight: 700, tone: 'muted' })}
      ${pill(264, 567, 'No VTP messages across domains', { tone: 'rose', size: 11, h: 24 })}
    </g>

    <g data-at="0.4" data-to="0.54" data-rise>
      ${noteBox(534, 428, 432, 74, 'ADD ONCE, LEARNED EVERYWHERE', ['When a new VLAN is added on the server, the VLAN', 'information is distributed to all switches in the domain.'], { size: 12, lh: 17 })}
    </g>
    <g data-at="0.52" data-to="0.66" data-rise>
      ${noteBox(534, 512, 432, 78, 'TRUNK LINK REQUIREMENT', ['VTP advertisements are not exchanged if the trunk', 'between the switches is inactive or misconfigured.'], { tone: 'amber', size: 12, lh: 17 })}
    </g>
  `;

  return {
    title: 'One domain — add once on the VTP server',
    svg,
    desc: 'Within VTP domain CCNA, S1 is the VTP server and S2 and S3 are clients; each switch holds a VLAN database with VLANs 10, 20 and 30. VLAN 30 is added once on S1 and VTP advertisements relay it through S2 to S3. A router or Layer 3 switch marks the domain boundary; switches in different VTP domains do not exchange VTP messages. Advertisements are not exchanged if the trunk is inactive or misconfigured.',
    legend: [{ tone: 'accent', label: 'VTP advertisement' }],
    motion(a) {
      const d1 = a.distanceTime(Math.abs(ad1Rest - ad1Start));
      const d2 = a.distanceTime(Math.abs(ad2Rest - ad2Start));
      fitTimes(a, [[d1, 0.05, 0.34], [d2, 0.42, 0.68]]);
      const ad1 = a.q('[data-pkt="ad1"]');
      const ad2 = a.q('[data-pkt="ad2"]');
      const r2 = a.q('[data-row="s2-30"]');
      const r3 = a.q('[data-row="s3-30"]');
      return (p) => {
        a.flow('[data-flow="t12"]', p, 160);
        a.flow('[data-flow="t23"]', p, 160);
        const o1 = p < 0.05 ? 0 : span(p, 0.05, 0.11);
        a.place(ad1, ad1Start + (ad1Rest - ad1Start) * travelAt(a, p, 0.05, d1), 214, {
          opacity: o1,
        });
        const o2 = p < 0.42 ? 0 : span(p, 0.42, 0.48);
        a.place(ad2, ad2Start + (ad2Rest - ad2Start) * travelAt(a, p, 0.42, d2), 214, {
          opacity: o2,
        });
        if (r2) r2.style.opacity = String(span(p, 0.32, 0.4));
        if (r3) r3.style.opacity = String(span(p, 0.66, 0.74));
      };
    },
  };
}

/* ================================================================== */
/*  STEP 3 — VTP modes                                                */
/* ================================================================== */

const MODES = [
  {
    key: 'server',
    name: 'VTP SERVER',
    tone: 'accent',
    sub: "Manages the domain's VLANs",
    rows: [
      { q: 'Change VLANs?', mark: 'yes', v: ['Creates, deletes, renames', 'VLANs for the domain'] },
      { q: 'Update other switches?', mark: 'yes', v: ['Yes'] },
      { q: 'Advertisements?', mark: 'yes', v: ['Participates fully'] },
      { q: 'Config storage?', mark: 'yes', v: ['Domain VLAN info in NVRAM —', 'kept across a restart'] },
      { q: 'Notes', mark: 'info', v: ['Multiple VTP servers can be', 'configured'] },
    ],
  },
  {
    key: 'client',
    name: 'VTP CLIENT',
    tone: 'sky',
    sub: 'Syncs VLANs from adverts',
    rows: [
      { q: 'Change VLANs?', mark: 'no', v: ['Cannot create, change or', 'delete VLANs'] },
      { q: 'Update other switches?', mark: 'yes', v: ['Yes'] },
      { q: 'Advertisements?', mark: 'yes', v: ['Participates fully; updates', 'local VTP configuration'] },
      { q: 'Config storage?', mark: 'no', v: ['Stored in RAM only — a switch', 'reset deletes it'] },
      { q: 'Notes', mark: 'info', v: ['VTP client mode must be', 'configured on the switch'] },
    ],
  },
  {
    key: 'transparent',
    name: 'VTP TRANSPARENT',
    tone: 'amber',
    sub: 'Local VLANs stay local',
    rows: [
      { q: 'Change VLANs?', mark: 'info', v: ['Creates, renames, deletes —', 'local to this switch only'] },
      { q: 'Update other switches?', mark: 'no', v: ['No'] },
      { q: 'Advertisements?', mark: 'no', v: ['Only forwards advertisements;', 'does not participate'] },
      { q: 'Config storage?', mark: 'info', v: ['Local VLAN configuration is', 'stored in NVRAM'] },
      { q: 'Notes', mark: 'info', v: ['Required for extended VLANs', 'with VTP versions 1 or 2'] },
    ],
  },
];

function modeCard(m: (typeof MODES)[number], x: number, y: number, w: number, h: number) {
  let s = `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="20" class="fill-[#0f172a]" fill-opacity="0.08"/>`;
  s += rect(x, y, w, h, { rx: 20, fill: 'panel', stroke: m.tone, sw: 1.6 });
  const hh = 64;
  s += `<path d="M${x + 20} ${y} H${x + w - 20} A20 20 0 0 1 ${x + w} ${y + 20} V${y + hh} H${x} V${y + 20} A20 20 0 0 1 ${x + 20} ${y} Z" class="${FILL[m.tone]}"/>`;
  s += rect(x + 16, y + 12, 40, 40, { rx: 11, fill: 'panel', stroke: 'none', shadow: false });
  s += ic('switch', x + 36, y + 32, 32, m.tone);
  s += txt(x + 68, y + 30, m.name, { size: 15, tone: 'white', weight: 800, anchor: 'start' });
  s += txt(x + 68, y + 48, m.sub, { size: 11, tone: 'white', weight: 600, anchor: 'start', op: 0.92 });

  let cur = y + hh + 14;
  m.rows.forEach((row, i) => {
    const last = i === m.rows.length - 1;
    s += txt(x + 18, cur + 11, row.q.toUpperCase(), { size: 11, tone: 'muted', weight: 700, anchor: 'start', cap: true });
    const vb = cur + 33;
    s += mark(row.mark, x + 26, vb - 4.6, 8);
    row.v.forEach((ln, j) => {
      s += txt(x + 42, vb + j * 19, ln, { size: 14, weight: 600, anchor: 'start' });
    });
    cur = vb + (row.v.length - 1) * 19 + (last ? 0 : 21);
  });
  return s;
}

function s3(): Scene {
  const y = 108;
  const w = 296;
  const h = 452;
  const cols = [34, 352, 670];
  const svg = `
    ${at(txt(34, 52, 'VTP MODES · SERVER · CLIENT · TRANSPARENT', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.1 })}
    ${txt(34, 84, 'Only a server changes the domain VLAN database; clients sync and transparent switches stay local.', { size: 17, tone: 'ink', weight: 700, anchor: 'start' })}
    ${MODES.map((m, i) => at(modeCard(m, cols[i]!, y, w, h), 0.04 + i * 0.16, { to: 0.24 + i * 0.16, rise: true })).join('')}
    ${txt(500, 594, 'A transparent switch forwards VTP advertisements but does not participate — its own VLAN changes stay local.', { size: 12, tone: 'muted', weight: 600 })}
  `;
  return {
    title: 'VTP modes compared: server, client, transparent',
    svg,
    desc: 'Three-column comparison of VTP modes. VTP Server: creates, deletes and renames VLANs for the domain, participates fully in advertisements, updates other switches, stores domain VLAN information in NVRAM, and multiple servers can be configured. VTP Client: cannot create, change or delete VLANs, participates fully, stores VLAN information in RAM only so a switch reset deletes it, updates other switches, and must be configured as client. VTP Transparent: VLAN changes are local to the switch only, it does not update other switches and only forwards advertisements, stores local VLAN configuration in NVRAM, and is required for extended VLANs with VTP versions 1 or 2.',
  };
}

/* ================================================================== */
/*  STEP 4 — Extended VLANs and transparent mode                      */
/* ================================================================== */

function s4(): Scene {
  const adW = chipDims('VTP', 'advertisement', 11).w;
  const ad1Start = 188 + adW / 2 + 4;
  const ad1Rest = 446 - adW / 2 - 4;
  const ad2Start = 554 + adW / 2 + 4;
  const ad2Rest = 812 - adW / 2 - 4;

  const svg = `
    ${at(txt(34, 52, 'EXTENDED VLANs · VTP DOES NOT LEARN THEM', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.1 })}
    ${txt(34, 84, 'Extended VLANs (1006–4094) stay local. Transparent switches forward VTP adverts.', { size: 17, tone: 'ink', weight: 700, anchor: 'start' })}

    ${at(
      segBar(34, 102, 58, [
        { label: 'NORMAL RANGE · VLANs 1–1005', sub: 'Stored in vlan.dat', w: 450, tone: 'slate' },
        { label: 'EXTENDED RANGE · VLANs 1006–4094', sub: 'Not stored in vlan.dat · VTP does not learn them', w: 470, tone: 'amber' },
      ], { gap: 12, size: 13 }),
      0.04,
      { to: 0.2, rise: true },
    )}

    ${wire('M 188 252 L 446 252', { tone: 'ink', w: 3 })}
    ${wire('M 554 252 L 812 252', { tone: 'ink', w: 3 })}
    ${flow('M 188 252 L 446 252', 'accent', 'e12', '3 14', 3.2)}
    ${flow('M 554 252 L 812 252', 'accent', 'e23', '3 14', 3.2)}

    ${dev(134, 252, { name: 'S1', role: 'server' })}
    ${dev(500, 252, { name: 'S2', role: 'transparent' })}
    ${dev(866, 252, { name: 'S3', role: 'client' })}

    ${at(`<g data-pkt="ad1" transform="translate(${ad1Rest} 252)">${msgChip('VTP', 'advertisement', 'accent', { size: 11, h: 38 })}</g>`, 0.1, { to: 0.18 })}
    ${at(`<g data-pkt="ad2" transform="translate(${ad2Rest} 252)">${msgChip('VTP', 'advertisement', 'accent', { size: 11, h: 38 })}</g>`, 0.44, { to: 0.52 })}
    ${at(tag(500, 320, 'FORWARDS ADVERTS ONLY', { tone: 'amber', size: 10, h: 23 }), 0.22, { to: 0.34, rise: true })}

    <g data-at="0.06" data-to="0.2" data-rise>
      ${panel(40, 344, 232, 118, { rx: 14, sw: 1.4 })}
      ${txt(56, 367, 'S1 · VLAN DATABASE', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
      ${dbLine(60, 395, 10)}
      ${dbLine(60, 419, 20)}
      ${dbLine(60, 443, 30)}
    </g>
    <g data-at="0.46" data-to="0.62" data-rise>
      ${panel(352, 344, 296, 150, { rx: 14, sw: 1.6, tone: 'amber' })}
      ${txt(370, 367, 'S2 · LOCAL VLANs ONLY', { size: 11, tone: 'amber', weight: 700, anchor: 'start', cap: true })}
      ${pill(391, 397, '2000', { tone: 'amber', size: 11, h: 24, minW: 46 })}
      ${txt(423, 402, 'VLAN2000', { size: 13, weight: 700, anchor: 'start' })}
      ${tag(574, 397, 'EXTENDED', { tone: 'amber', size: 10, h: 22 })}
      ${lines(370, 434, ['Created in transparent mode — never', 'advertised, so it stays local to S2.', 'S1 and S3 never receive VLAN 2000.'], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 18 })}
    </g>
    <g data-at="0.1" data-to="0.24" data-rise>
      ${panel(728, 344, 232, 118, { rx: 14, sw: 1.4 })}
      ${txt(744, 367, 'S3 · VLAN DATABASE', { size: 11, tone: 'sky', weight: 700, anchor: 'start', cap: true })}
      ${dbLine(748, 395, 10)}
      ${dbLine(748, 419, 20)}
      ${dbLine(748, 443, 30)}
    </g>

    <g data-at="0.3" data-to="0.46" data-rise>
      ${term(40, 510, 320, ['S2(config)# vtp mode transparent', 'S2(config)# vlan 2000'], { title: 'S2 · TRANSPARENT CLI', size: 13, lh: 21, pad: 13 })}
    </g>
    <g data-at="0.4" data-to="0.56" data-rise>
      ${noteBox(376, 510, 584, 92, 'WHY TRANSPARENT MODE?', [
        'On a 2960 switch, an extended VLAN can only be configured in',
        'VTP transparent mode. Transparent switches forward VTP',
        'advertisements but do not participate in VTP.',
      ], { size: 12, lh: 17 })}
    </g>
  `;

  return {
    title: 'Extended VLANs stay local in transparent mode',
    svg,
    desc: 'VLAN ranges: normal-range VLANs 1 to 1005 are stored in vlan.dat; extended-range VLANs 1006 to 4094 are not stored in vlan.dat and VTP does not learn them. S1 is a VTP server, S2 is transparent and S3 is a client. S2 forwards VTP advertisements from S1 toward S3, but VLAN 2000 (VLAN2000), created locally on S2 with vtp mode transparent and vlan 2000, stays local to S2. S1 and S3 databases contain only VLANs 10, 20 and 30.',
    legend: [{ tone: 'accent', label: 'Forwarded VTP advert' }, { tone: 'amber', label: 'Local extended VLAN' }],
    motion(a) {
      const d1 = a.distanceTime(Math.abs(ad1Rest - ad1Start));
      const d2 = a.distanceTime(Math.abs(ad2Rest - ad2Start));
      fitTimes(a, [[d1, 0.08, 0.36], [d2, 0.42, 0.7]]);
      const ad1 = a.q('[data-pkt="ad1"]');
      const ad2 = a.q('[data-pkt="ad2"]');
      return (p) => {
        a.flow('[data-flow="e12"]', p, 160);
        a.flow('[data-flow="e23"]', p, 160);
        const o1 = p < 0.08 ? 0 : span(p, 0.08, 0.14);
        a.place(ad1, ad1Start + (ad1Rest - ad1Start) * travelAt(a, p, 0.08, d1), 252, {
          opacity: o1,
        });
        const o2 = p < 0.42 ? 0 : span(p, 0.42, 0.48);
        a.place(ad2, ad2Start + (ad2Rest - ad2Start) * travelAt(a, p, 0.42, d2), 252, {
          opacity: o2,
        });
      };
    },
  };
}

/* ================================================================== */
/*  STEP 5 — Three VTP advertisement types                            */
/* ================================================================== */

function s5(): Scene {
  const lanes = [
    {
      id: 'sum',
      y: 310,
      tone: 'accent',
      no: '1 · SUMMARY ADVERTISEMENT',
      dir: 'S1 → S2',
      badge: 'SUMMARY',
      text: 'Domain CCNA · configuration revision',
      desc: 'Contains the VTP domain name and the configuration revision number.',
      startX: 352,
      endX: 652,
      win: [0.05, 0.28] as [number, number],
    },
    {
      id: 'req',
      y: 412,
      tone: 'amber',
      no: '2 · ADVERTISEMENT REQUEST',
      dir: 'S2 → S1',
      badge: 'REQUEST',
      text: 'Higher revision — send VLAN details',
      desc: 'Sent when the summary shows a higher configuration revision than the current value.',
      startX: 652,
      endX: 348,
      win: [0.36, 0.56] as [number, number],
    },
    {
      id: 'sub',
      y: 514,
      tone: 'teal',
      no: '3 · SUBSET ADVERTISEMENT',
      dir: 'S1 → S2',
      badge: 'SUBSET',
      text: 'VLAN 10 · 20 · 30 and any changes',
      desc: 'Contains VLAN information, including any changes.',
      startX: 336,
      endX: 664,
      win: [0.64, 0.86] as [number, number],
    },
  ];

  const laneSVG = lanes
    .map((l) => {
      const leftToRight = l.dir === 'S1 → S2';
      const x1 = leftToRight ? 160 : 850;
      const x2 = leftToRight ? 850 : 160;
      return `
        ${wire(`M ${x1} ${l.y} L ${x2} ${l.y}`, { tone: l.tone, w: 2, dash: '5 6', op: 0.7, arrow: true })}
        ${tag(160, l.y - 34, l.no, { tone: l.tone, size: 11, h: 26, anchor: 'start' })}
        ${txt(850, l.y - 28, l.dir, { size: 12, tone: 'muted', weight: 700, anchor: 'end' })}
        ${at(
          `<g data-pkt="${l.id}" transform="translate(${l.endX} ${l.y})">${msgChip(l.badge, l.text, l.tone, { size: 12 })}</g>`,
          l.win[0],
          { to: l.win[0] + 0.1 },
        )}
        ${txt(160, l.y + 40, l.desc, { size: 13, tone: 'ink', weight: 500, anchor: 'start' })}
      `;
    })
    .join('');

  const svg = `
    ${at(txt(34, 52, 'VTP ADVERTISEMENTS · THREE MESSAGE TYPES', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.1 })}
    ${txt(34, 84, 'Adding a VLAN triggers a summary advertisement, a request, and then a subset advertisement.', { size: 17, tone: 'ink', weight: 700, anchor: 'start' })}

    ${wire('M 166 184 L 834 184', { tone: 'ink', w: 3 })}
    ${flow('M 166 184 L 834 184', 'accent', 's5t', '3 14', 3.2)}
    ${dev(112, 184, { name: 'S1', role: 'server', active: true })}
    ${dev(888, 184, { name: 'S2', role: 'client' })}
    ${pill(500, 184, 'NEW VLAN ADDED ON S1', { tone: 'accent', size: 11, h: 26 })}
    ${at(tag(828, 248, 'VLAN database updated', { tone: 'teal', size: 10, h: 23 }), 0.84, { to: 0.94, rise: true })}

    <g data-at="0.06" data-to="0.2" data-rise>${laneSVG}</g>
  `;

  return {
    title: 'Three VTP advertisement types',
    svg,
    desc: 'Three VTP advertisement types exchange over the trunk between S1 (server) and S2 (client) after a new VLAN is added on S1. 1. Summary advertisement, from S1 to S2: contains the VTP domain name and configuration revision number. 2. Advertisement request, from S2 to S1: sent when the summary advertisement contains a higher configuration revision number than the current value. 3. Subset advertisement, from S1 to S2: contains VLAN information including any changes.',
    legend: [
      { tone: 'accent', label: 'Summary' },
      { tone: 'amber', label: 'Request' },
      { tone: 'teal', label: 'Subset' },
    ],
    motion(a) {
      const travel = lanes.map((l) => a.distanceTime(Math.abs(l.endX - l.startX)));
      fitTimes(a, lanes.map((l, i) => [travel[i]!, l.win[0], l.win[1]]));
      return (p) => {
        a.flow('[data-flow="s5t"]', p, 150);
        lanes.forEach((l, i) => {
          const el = a.q(`[data-pkt="${l.id}"]`);
          if (!el) return;
          const [w0] = l.win;
          const op = p < w0 ? 0 : span(p, w0, w0 + 0.06);
          const t = travelAt(a, p, w0, travel[i]!);
          a.place(el, l.startX + (l.endX - l.startX) * t, l.y, { opacity: op });
        });
      };
    },
  };
}

/* ================================================================== */
/*  STEP 6 — Configure server, domain + password, clients             */
/* ================================================================== */

function s6(): Scene {
  const facts = (x: number, y: number, pairs: [string, string][]) => {
    let s = '';
    pairs.forEach(([label, value], i) => {
      const fx = x + (i % 2) * 212;
      const fy = y + Math.floor(i / 2) * 26;
      s += txt(fx, fy, label, { size: 12, tone: 'muted', weight: 600, anchor: 'start' });
      s += txt(fx + 104, fy, value, { size: 13, tone: 'ink', weight: 700, anchor: 'start' });
    });
    return s;
  };

  const svg = `
    ${at(txt(34, 52, 'VTP CONFIGURATION · STEPS 1–3', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.1 })}
    ${txt(34, 82, 'Set the server, name the domain and password, then configure the clients.', { size: 17, tone: 'ink', weight: 700, anchor: 'start' })}

    <g data-at="0.03" data-to="0.18" data-rise>
      ${zone(34, 104, 932, 126, { fo: 0.04 })}
      ${wire('M 204 172 L 448 172', { tone: 'ink', w: 3 })}
      ${wire('M 552 172 L 796 172', { tone: 'ink', w: 3 })}
      ${flow('M 204 172 L 448 172', 'accent', 'c12', '3 14', 3.2)}
      ${flow('M 552 172 L 796 172', 'accent', 'c23', '3 14', 3.2)}
    </g>
    ${at(pill(196, 104, 'STEP 2 · VTP DOMAIN · CCNA', { tone: 'accent', size: 11, h: 26 }), 0.06, { to: 0.18, rise: true })}
    ${dev(152, 172, { name: 'S1', role: 'server', active: true, w: 104, h: 80, iconSize: 40 })}
    ${dev(500, 172, { name: 'S2', role: 'client', w: 104, h: 80, iconSize: 40 })}
    ${dev(848, 172, { name: 'S3', role: 'client', w: 104, h: 80, iconSize: 40 })}
    ${at(tag(326, 203, 'same domain + password', { tone: 'accent', size: 10, h: 23 }), 0.16, { to: 0.28, rise: true })}

    <g data-at="0.1" data-to="0.26" data-rise>
      ${term(34, 244, 452, [
        'S1(config)# vtp mode server',
        'S1(config)# vtp domain CCNA',
        'S1(config)# vtp password cisco12345',
        'S1# show vtp password',
      ], { title: 'STEP 1 · S1 SERVER CLI', size: 13, lh: 22, pad: 13 })}
    </g>
    <g data-at="0.24" data-to="0.4" data-rise>
      ${term(514, 244, 452, [
        'S2(config)# vtp mode client',
        'S2(config)# vtp domain CCNA',
        'S2(config)# vtp password cisco12345',
        'S2# show vtp password',
      ], { title: 'STEP 3 · S2 CLIENT CLI', size: 13, lh: 22, pad: 13 })}
    </g>

    <g data-at="0.34" data-to="0.5" data-rise>
      ${panel(34, 398, 452, 132, { rx: 16 })}
      ${txt(52, 421, 'S1 · SHOW VTP STATUS', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
      ${facts(52, 450, [['Operating mode', 'Server'], ['Domain name', 'CCNA'], ['Revision', '0'], ['Existing VLANs', '5']])}
      ${txt(52, 511, 'Those 5 VLANs are default VLAN 1 and VLANs 1002–1005.', { size: 12, tone: 'muted', weight: 600, anchor: 'start' })}
    </g>
    <g data-at="0.44" data-to="0.6" data-rise>
      ${panel(514, 398, 452, 132, { rx: 16 })}
      ${txt(532, 421, 'S2 · CLIENT STATUS', { size: 11, tone: 'sky', weight: 700, anchor: 'start', cap: true })}
      ${facts(532, 450, [['Operating mode', 'Client'], ['Domain name', 'CCNA'], ['Password', 'cisco12345'], ['Client rule', 'match the domain']])}
      ${txt(532, 511, "Client must match the server's domain name first.", { size: 12, tone: 'muted', weight: 600, anchor: 'start' })}
    </g>

    ${txt(500, 590, 'Confirm all switches are in default configuration before configuring the server — it avoids problems with configuration revision numbers.', { size: 12, tone: 'muted', weight: 600 })}
  `;

  return {
    title: 'Configuring the VTP server, domain and clients',
    svg,
    desc: 'VTP configuration steps 1 to 3 inside domain CCNA. Step 1: on S1 use vtp mode server, then verify with show vtp status: operating mode Server, domain CCNA, configuration revision 0, 5 existing VLANs (default VLAN 1 and VLANs 1002–1005). Step 2: configure vtp domain CCNA and vtp password cisco12345; verify with show vtp password. Step 3: configure S2 with vtp mode client and the same domain name and password. The client must match the server domain name before it accepts advertisements.',
    motion(a) {
      return (p) => {
        a.flow('[data-flow="c12"]', p, 150);
        a.flow('[data-flow="c23"]', p, 150);
      };
    },
  };
}

/* ================================================================== */
/*  STEP 7 — Create VLANs on the server, verify the clients           */
/* ================================================================== */

function s7(): Scene {
  const rows = VLAN_IDS.map((id, i) => {
    const slotX = 811;
    const slotY = 290 + i * 32;
    return {
      id,
      slotX,
      slotY,
      path: `vp7-p${id}`,
      d: `M 189 ${slotY} Q 500 ${slotY - 54} ${slotX} ${slotY}`,
    };
  });

  const s1Rows = rows.map((r) => `<g transform="translate(189 ${r.slotY})">${vlanRow(r.id, { w: 238, h: 28 })}</g>`).join('');
  const s2Rows = rows
    .map((r) => `<g data-pkt="${r.id}" transform="translate(${r.slotX} ${r.slotY})">${vlanRow(r.id, { w: 238, h: 28, ok: true })}</g>`)
    .join('');
  const paths = rows.map((r) => `<path id="${r.path}" d="${r.d}" fill="none" stroke="none"/>`).join('');

  const svg = `
    ${at(txt(34, 52, 'VTP CONFIGURATION · STEPS 4–5', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.1 })}
    ${txt(34, 82, 'Create VLANs on the server — the clients learn them over VTP.', { size: 17, tone: 'ink', weight: 700, anchor: 'start' })}

    ${wire('M 204 158 L 796 158', { tone: 'ink', w: 3 })}
    ${flow('M 204 158 L 796 158', 'accent', 's7t', '3 14', 3.2)}
    ${dev(150, 158, { name: 'S1', role: 'server', active: true, w: 108, h: 80, iconSize: 40 })}
    ${dev(850, 158, { name: 'S2', role: 'client', w: 108, h: 80, iconSize: 40 })}
    ${pill(500, 158, 'VTP ADVERTISEMENTS OVER THE TRUNK', { tone: 'accent', size: 11, h: 26 })}

    <g data-at="0.04" data-to="0.18" data-rise>
      ${panel(54, 224, 270, 150, { rx: 16, sw: 1.5, tone: 'accent' })}
      ${txt(72, 249, 'S1 · VLAN DATABASE', { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true })}
      ${s1Rows}
    </g>
    <g data-at="0.08" data-to="0.22" data-rise>
      ${panel(676, 224, 270, 150, { rx: 16, sw: 1.5, tone: 'sky' })}
      ${txt(694, 249, 'S2 · VLAN DATABASE', { size: 11, tone: 'sky', weight: 700, anchor: 'start', cap: true })}
      ${s2Rows}
    </g>
    ${paths}

    ${at(tag(500, 302, 'VLAN 10, 20, 30 learned by S2', { tone: 'teal', size: 10, h: 23 }), 0.72, { to: 0.84, rise: true })}

    <g data-at="0.12" data-to="0.28" data-rise>
      ${term(34, 388, 450, [
        { t: 'S1(config)# vlan 10' },
        { t: 'S1(config-vlan)# name SALES', tone: 'sky' },
        { t: 'S1(config)# vlan 20' },
        { t: 'S1(config-vlan)# name MARKETING', tone: 'lilac' },
        { t: 'S1(config)# vlan 30' },
        { t: 'S1(config-vlan)# name ACCOUNTING', tone: 'mint' },
      ], { title: 'STEP 4 · CREATE VLANs ON THE SERVER', size: 13, lh: 21, pad: 13 })}
    </g>
    <g data-at="0.3" data-to="0.46" data-rise>
      ${term(516, 388, 450, [
        { t: 'S2# show vlan brief' },
        { t: '10   SALES       active', tone: 'sky' },
        { t: '20   MARKETING   active', tone: 'lilac' },
        { t: '30   ACCOUNTING  active', tone: 'mint' },
        { t: 'S2# show vtp status' },
        { t: 'CCNA · Client · Revision 6 · VLANs 8', tone: 'gold' },
      ], { title: 'STEP 5 · VERIFY ON THE CLIENT', size: 13, lh: 21, pad: 13 })}
    </g>

    ${txt(500, 594, 'S1 adds three VLANs; S2 verifies the new VLAN information with show vlan brief and show vtp status.', { size: 12, tone: 'muted', weight: 600 })}
  `;

  return {
    title: 'Creating VLANs on the server and verifying clients',
    svg,
    desc: 'VTP configuration steps 4 and 5. On S1 (server) the commands vlan 10 / name SALES, vlan 20 / name MARKETING and vlan 30 / name ACCOUNTING create three VLANs. Their database rows travel across the trunk into the S2 (client) VLAN database. S2 verifies with show vlan brief: VLAN 10 SALES active, VLAN 20 MARKETING active, VLAN 30 ACCOUNTING active; and show vtp status: domain CCNA, operating mode Client, configuration revision 6, 8 existing VLANs.',
    motion(a) {
      const windows: [string, number, number][] = rows.map((r, i) => {
        const w0 = 0.08 + i * 0.2;
        return [r.path, w0, w0 + 0.24];
      });
      let need = a.baseDuration();
      for (const [path, t0, t1] of windows) {
        const travel = a.travelTime(`#${path}`);
        if (travel > 0) need = Math.max(need, travel / (t1 - t0));
      }
      a.setBaseDuration(need);
      const els = VLAN_IDS.map((id) => a.q(`[data-pkt="${id}"]`));
      return (p) => {
        a.flow('[data-flow="s7t"]', p, 160);
        VLAN_IDS.forEach((id, i) => {
          const el = els[i];
          if (!el) return;
          const [path, w0] = windows[i]!;
          if (p < w0) {
            el.style.opacity = '0';
            a.along(`#${path}`, el, 0, { t0: 0, t1: 0 });
          } else {
            a.along(`#${path}`, el, a.paced(`#${path}`, p, { start: w0 }), { t0: 0, t1: 1 });
            el.style.opacity = '';
          }
        });
      };
    },
  };
}

/* ================================================================== */
/*  STEP 8 — Deleting a VLAN on the server                            */
/* ================================================================== */

function s8(): Scene {
  const adW = chipDims('VTP', '− VLAN 30', 12).w;
  const ad1Start = 214 + adW / 2 + 4;
  const ad1Rest = 446 - adW / 2 - 4;
  const ad2Start = 554 + adW / 2 + 4;
  const ad2Rest = 786 - adW / 2 - 4;

  const card = (cx: number, key: string, title: string) => {
    const x = cx - 120;
    const y = 356;
    let s = panel(x, y, 240, 140, { rx: 16, sw: 1.4 });
    s += txt(x + 16, y + 24, title, { size: 11, tone: 'accent', weight: 700, anchor: 'start', cap: true });
    s += txt(x + 224, y + 24, 'VLAN DB', { size: 10, tone: 'muted', weight: 700, anchor: 'end', cap: true });
    s += `<g transform="translate(${cx} ${y + 58})">${vlanRow(10, { w: 212, h: 26 })}</g>`;
    s += `<g transform="translate(${cx} ${y + 84})">${vlanRow(20, { w: 212, h: 26 })}</g>`;
    s += `<g data-row="gone-${key}" transform="translate(${cx} ${y + 110})">${goneRow(212, 26)}</g>`;
    s += `<g data-row="live-${key}" opacity="0" transform="translate(${cx} ${y + 110})">${vlanRow(30, { w: 212, h: 26 })}</g>`;
    return s;
  };

  /* Defaults that cannot be deleted: 1 and 1002–1005. */
  const defIds = [1, 1002, 1003, 1004, 1005];
  const defW = defIds.map((id) => Math.max(29, Math.round(String(id).length * 11 * 0.6 + 22)));
  let defPills = '';
  let dx = 558;
  defIds.forEach((id, i) => {
    defPills += pill(dx + defW[i]! / 2, 566, String(id), {
      tone: 'slate',
      size: 11,
      h: 25,
      minW: defW[i],
      solid: false,
    });
    dx += defW[i]! + 8;
  });

  const svg = `
    ${at(txt(34, 52, 'DELETING A VLAN · SERVER COMMAND, DOMAIN-WIDE EFFECT', { size: 12, tone: 'accent', weight: 700, anchor: 'start', cap: true }), 0.01, { to: 0.1 })}
    ${txt(34, 82, 'Delete a VLAN on the server — it disappears from every switch in the domain.', { size: 17, tone: 'ink', weight: 700, anchor: 'start' })}

    <g data-at="0.03" data-to="0.18" data-rise>
      ${term(34, 100, 446, [
        { t: 'S1(config)# no vlan 30' },
        { t: 'S1# show vlan id 30' },
        { t: 'VLAN id 30 not found in current VLAN database', tone: 'coral' },
      ], { title: 'S1 · SERVER CLI', size: 13, lh: 21, pad: 13 })}
    </g>
    <g data-at="0.12" data-to="0.28" data-rise>
      ${noteBox(496, 100, 470, 115, 'RULES OF DELETION', [
        '• Removing a VLAN on a VTP server removes it from all',
        '  switches in the domain; default VLANs 1 and 1002–1005',
        '  cannot be deleted. Ports in that VLAN become inactive',
        '  until they are assigned to a new VLAN.',
      ], { tone: 'rose', size: 12, lh: 17 })}
    </g>

    ${wire('M 214 300 L 446 300', { tone: 'ink', w: 3 })}
    ${wire('M 554 300 L 786 300', { tone: 'ink', w: 3 })}
    ${flow('M 214 300 L 446 300', 'rose', 'd12', '3 14', 3.2)}
    ${flow('M 554 300 L 786 300', 'rose', 'd23', '3 14', 3.2)}

    ${dev(160, 300, { name: 'S1', role: 'server', active: true })}
    ${dev(500, 300, { name: 'S2', role: 'client' })}
    ${dev(840, 300, { name: 'S3', role: 'client' })}

    ${at(`<g data-pkt="ad1" transform="translate(${ad1Rest} 300)">${msgChip('VTP', '− VLAN 30', 'rose', { size: 12, h: 36 })}</g>`, 0.1, { to: 0.18 })}
    ${at(`<g data-pkt="ad2" transform="translate(${ad2Rest} 300)">${msgChip('VTP', '− VLAN 30', 'rose', { size: 12, h: 36 })}</g>`, 0.44, { to: 0.52 })}

    <g data-at="0.06" data-to="0.2" data-rise>
      ${card(160, 's1', 'S1 · VTP SERVER')}
      ${card(500, 's2', 'S2 · CLIENT')}
      ${card(840, 's3', 'S3 · CLIENT')}
    </g>

    <g data-at="0.34" data-to="0.5" data-rise>
      ${panel(40, 514, 480, 84, { rx: 16 })}
      ${txt(58, 536, 'PORTS IN THE DELETED VLAN', { size: 11, tone: 'rose', weight: 700, anchor: 'start', cap: true })}
      ${lines(58, 556, ['Any ports assigned to VLAN 30 become inactive. They remain', 'inactive until they are assigned to a new VLAN.'], { size: 12, tone: 'ink', weight: 500, anchor: 'start', lh: 17 })}
    </g>
    <g data-at="0.46" data-to="0.62" data-rise>
      ${panel(540, 514, 424, 84, { rx: 16 })}
      ${txt(558, 536, 'PROTECTED DEFAULTS · CANNOT BE DELETED', { size: 11, tone: 'amber', weight: 700, anchor: 'start', cap: true })}
      ${defPills}
      ${txt(dx + 10, 570, 'stay', { size: 11, tone: 'muted', weight: 600, anchor: 'start' })}
    </g>
  `;

  return {
    title: 'Deleting a VLAN on the VTP server',
    svg,
    desc: 'On S1, the VTP server, no vlan 30 is entered and show vlan id 30 reports that VLAN id 30 is not found in the current VLAN database. The deletion is advertised across the trunk from S1 to S2 and relayed to S3; VLAN 30 ACCOUNTING is struck out in all three databases. Default VLANs 1 and 1002–1005 cannot be deleted, and any ports assigned to VLAN 30 become inactive until they are assigned to a new VLAN.',
    legend: [{ tone: 'rose', label: 'VLAN deletion advert' }],
    motion(a) {
      const d1 = a.distanceTime(Math.abs(ad1Rest - ad1Start));
      const d2 = a.distanceTime(Math.abs(ad2Rest - ad2Start));
      fitTimes(a, [[d1, 0.1, 0.36], [d2, 0.44, 0.7]]);
      const ad1 = a.q('[data-pkt="ad1"]');
      const ad2 = a.q('[data-pkt="ad2"]');
      const swap = (p: number, key: string, t: number) => {
        const live = a.q(`[data-row="live-${key}"]`);
        const gone = a.q(`[data-row="gone-${key}"]`);
        const q = span(p, t, t + 0.07);
        if (live) live.style.opacity = String(1 - q);
        if (gone) gone.style.opacity = String(q);
      };
      return (p) => {
        a.flow('[data-flow="d12"]', p, 160);
        a.flow('[data-flow="d23"]', p, 160);
        const o1 = p < 0.1 ? 0 : span(p, 0.1, 0.16);
        a.place(ad1, ad1Start + (ad1Rest - ad1Start) * travelAt(a, p, 0.1, d1), 300, {
          opacity: o1,
        });
        swap(p, 's1', 0.02);
        swap(p, 's2', 0.36);
        const o2 = p < 0.44 ? 0 : span(p, 0.44, 0.5);
        a.place(ad2, ad2Start + (ad2Rest - ad2Start) * travelAt(a, p, 0.44, d2), 300, {
          opacity: o2,
        });
        swap(p, 's3', 0.7);
      };
    },
  };
}

/* ================================================================== */
/*  Lesson export                                                     */
/* ================================================================== */

export const lesson = {
  id: 'vtp',
  title: 'VTP — VLAN Trunking Protocol',
  subtitle:
    'One server distributes VLAN changes across a domain — separate from the tags carried on every frame',
  category: 'DN',
  figure: 'DN-VTP',
  summary:
    'See how Cisco VTP simplifies VLAN administration and how it differs from per-frame VLAN tagging. Explore domains, server, client and transparent modes, advertisement types, configuration and verification, extended VLAN limits and domain-wide deletion.',
  sources: [
    'Lecture 2 — Scaling VLANs (IIN3502_02_Scaling_VLANs.pdf), slides 7, 11–22, 24, 28, 36, 50',
  ],
  facts: [
    { label: 'Protocol', value: 'VTP — Cisco proprietary' },
    { label: 'Runs over', value: 'Trunk links' },
    { label: 'Modes', value: 'Server · Client · Transparent' },
    { label: 'Advertisements', value: 'Summary · Request · Subset' },
    { label: 'Domain example', value: 'CCNA · password cisco12345' },
    { label: 'VLANs created', value: '10 SALES · 20 MARKETING · 30 ACCOUNTING' },
  ],
  gaps: [
    'VTP versions, VTP pruning operation, VTP traps and password/hash internals are not explained in Lecture 2; only the status fields shown on slide 16 are covered.',
    'Revision-number attacks and best-practice hardening are not covered in the supplied lecture notes.',
    'The sample show output on slide 36 uses VLAN 99; the lesson illustrates the same no vlan / show vlan id workflow with VLAN 30 so it stays continuous with the VLANs from slides 21–22.',
  ],
  baseDuration: 6200,
  steps: [
    {
      title: 'What travels over a trunk?',
      description:
        'A trunk link carries frames from one or more VLANs. A tag on each frame identifies its VLAN (slide 7). Cisco’s proprietary VLAN Trunking Protocol (VTP) uses the same link to keep VLAN lists in sync. A server sends messages called advertisements so you can configure a VLAN once for many switches (slides 11–12). An inactive or misconfigured trunk stops those messages (slide 12).',
      ref: 'Lecture 2 · slides 7, 11–12',
    },
    {
      title: 'Follow VLAN 30 through one domain',
      description:
        'Create VLAN 30 (ACCOUNTING) on server S1. S2 learns the change and relays it to S3. One entry reaches both clients because they share a VTP domain: one or more interconnected switches that share VLAN settings through advertisements (slides 11–12). A router or Layer 3 switch marks the boundary. Switches in different domains do not exchange VTP messages (slide 12).',
      ref: 'Lecture 2 · slides 11–12',
    },
    {
      title: 'Which switches can change the VLAN list?',
      description:
        'A domain can have several servers. Each can create, rename or delete domain VLANs and saves the list in NVRAM, which survives a reset. Servers and clients both exchange advertisements. You must enable client mode explicitly. Clients apply updates but cannot create, change or delete VLANs themselves. A reset clears their list from RAM. Transparent switches forward advertisements and save their own changes locally in NVRAM. They never advertise those changes. VTP versions 1 and 2 require transparent mode for extended VLANs (slides 13–14).',
      ref: 'Lecture 2 · slides 13–14',
    },
    {
      title: 'Why does VLAN 2000 stay on S2?',
      description:
        'The file vlan.dat stores normal-range VLANs (1–1005). Extended VLANs (1006–4094) fall outside that file and VTP does not learn them (slide 24). To create VLAN 2000 (VLAN2000) on a 2960 switch, first set S2 to transparent mode (slide 28). S2 still forwards advertisements to S3, but neither S1 nor S3 learns VLAN 2000 from S2 (slides 13, 24, 28).',
      ref: 'Lecture 2 · slides 13, 24, 28',
    },
    {
      title: 'Follow a summary, a request and a subset',
      description:
        'After you add a VLAN on S1, watch which switch sends each message (slide 15). S1 sends a summary advertisement with the domain name and configuration revision number. S2 compares that number with its own. If S1 has a higher revision, S2 sends an advertisement request. S1 replies with a subset advertisement containing the VLAN details, including the changes.',
      ref: 'Lecture 2 · slide 15',
    },
    {
      title: 'Steps 1–3: Set up S1 and S2 in domain CCNA',
      description:
        'The first three of five steps prepare the switches. Then you create VLANs on the server and verify them on the clients (slide 17). Start with default settings to avoid revision conflicts. On S1, enter vtp mode server. Run show vtp status: revision 0 and five VLANs (1 and 1002–1005) remain (slide 18). Set the domain to CCNA, enter vtp password cisco12345 and check it with show vtp password (slide 19). On S2, enter vtp mode client and match the domain and password. S2 needs the same domain to accept advertisements (slides 19–20).',
      ref: 'Lecture 2 · slides 17–20',
    },
    {
      title: 'Steps 4–5: Create three VLANs and check S2',
      description:
        'On S1, enter each pair of commands in turn: vlan 10 / name SALES, vlan 20 / name MARKETING and vlan 30 / name ACCOUNTING (slide 21). Run show vlan brief and show vtp status on S1, then on each client (slides 21–22). Look for all three names marked active on S2. Its status should match the example: domain CCNA, mode Client, eight VLANs in total and configuration revision 6 (slide 22).',
      ref: 'Lecture 2 · slides 21–22',
    },
    {
      title: 'What happens to ports when you delete VLAN 30?',
      description:
        'On server S1, enter no vlan 30 and check with show vlan id 30. The deletion spreads across the domain. Ports assigned to VLAN 30 become inactive until you assign them to another VLAN. You cannot delete the default VLANs 1 and 1002–1005 (slide 36). Extended VLANs stay outside VTP control (slides 24, 50).',
      ref: 'Lecture 2 · slides 24, 36, 50',
    },
  ],
  render: makeRenderer([s1, s2, s3, s4, s5, s6, s7, s8]),
};
