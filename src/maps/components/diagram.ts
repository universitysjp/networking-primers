import { describeSignal, describeStation } from '../descriptions';
import type { Scene, Station } from '../scene';
import { mountInspection } from './element';

type Copy = { title: string; description: string };
type Assignment = { element: SVGElement; copy: Copy };

const INSPECT_KIND = 'network-diagram';
const NODE_GROUP_SELECTOR = 'g.g2-node, g.g3-node, g.g4-node';
const SHAPE_SELECTOR = 'rect, circle, ellipse, line, polyline, polygon, path';
const IGNORED_SELECTOR = 'defs, title, desc, style, clipPath, mask, marker, symbol';

const normalize = (value: string) => value.replace(/\s+/g, ' ').trim();
const tag = (element: Element) => element.tagName.toLowerCase();

function insideIgnored(element: Element) {
  return element.closest(IGNORED_SELECTOR) !== null;
}

function textCount(group: Element) {
  return group.querySelectorAll('text').length;
}

function isShortLabel(text: string) {
  return text.length > 0 && text.length <= 72 && !/[.!?]$/.test(text);
}

function isDimmed(element: Element) {
  if (element.classList.contains('is-dim')) return true;
  const opacity = element.getAttribute('opacity');
  if (opacity === null) return false;
  const value = Number.parseFloat(opacity);
  return Number.isFinite(value) && value < 0.75;
}

function stationCopy(station: Station): Copy {
  return {
    title: station.note ? `${station.name}: ${station.note}` : station.name,
    description: describeStation(station),
  };
}

type StationEntry = {
  copy: Copy;
  name: string;
  base: string;
};

function sceneStations(scene: Scene) {
  const entries: StationEntry[] = [];
  const seen = new Set<string>();
  for (const station of scene.nodes) {
    const copy = stationCopy(station);
    if (!copy.description.trim()) continue;
    const key = `${copy.title}\n${copy.description}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const name = normalize(station.name);
    const base = normalize(station.name.split(' · ')[0] ?? station.name);
    entries.push({ copy, name, base });
  }
  return entries;
}

function sceneStationNames(entries: StationEntry[]) {
  const names = new Set<string>();
  for (const entry of entries) {
    names.add(entry.name);
    names.add(entry.base);
  }
  return names;
}

function uniqueCopy(matches: StationEntry[]) {
  if (matches.length === 0) return undefined;
  const copies = new Map<string, Copy>();
  for (const match of matches) {
    copies.set(`${match.copy.title}\n${match.copy.description}`, match.copy);
  }
  if (copies.size !== 1) return undefined;
  return matches[0]!.copy;
}

function slashNormalize(value: string) {
  return value.replace(/\s*\/\s*/g, ' / ').trim();
}

function matchStationTitle(title: string, entries: StationEntry[], sceneNames: Set<string>) {
  const text = normalize(title);
  if (!text) return undefined;
  const normalizedSlash = slashNormalize(text);
  const matches = entries.filter((entry) => {
    if (text === entry.name || text === entry.base) return true;
    if (normalizedSlash === slashNormalize(entry.name)) return true;
    if (entry.name.includes(' / ')) {
      const first = entry.name.split(' / ')[0]!.trim();
      if (text === first && !sceneNames.has(first)) return true;
    }
    if (text.includes(' / ')) {
      const parts = text.split(' / ').map((part) => part.trim());
      if (
        parts.includes(entry.name) &&
        parts.every((part) => !/\s/.test(part) || part === entry.name) &&
        !parts.some((part) => part !== entry.name && sceneNames.has(part))
      ) {
        return true;
      }
    }
    return false;
  });
  return uniqueCopy(matches);
}

// Device cards sometimes expand an abbreviation with " · ", e.g.
// "HLR · Home Location Register". Only a single expansion segment is safe;
// combined nodes such as "HLR · AuC · EIR" are deliberately left alone.
function matchStationCardTitle(title: string, entries: StationEntry[], sceneNames: Set<string>) {
  const text = normalize(title);
  if (!text) return undefined;
  const parts = text.split(' · ');
  if (parts.length !== 2) return undefined;
  const head = parts[0]!.trim();
  const tail = parts[1]!.trim();
  if (!head || !tail || sceneNames.has(tail)) return undefined;
  return uniqueCopy(entries.filter((entry) => head === entry.name || head === entry.base));
}

function closestCompactIconGroup(element: Element) {
  let current = element.parentElement;
  while (current && tag(current) !== 'svg') {
    if (
      tag(current) === 'g' &&
      !current.matches(NODE_GROUP_SELECTOR) &&
      current.querySelector('.amt-icon') !== null &&
      textCount(current) <= 4
    ) {
      return current as unknown as SVGElement;
    }
    current = current.parentElement;
  }
  return undefined;
}

function isStationTextContext(element: Element) {
  const parent = element.parentElement;
  if (!parent) return false;
  if (tag(parent) === 'svg') {
    const y = Number.parseFloat(element.getAttribute('y') ?? '');
    return !(Number.isFinite(y) && y <= 60);
  }
  let current: Element | null = parent;
  while (current && tag(current) !== 'svg') {
    if (tag(current) === 'g' && current.querySelector('.amt-icon') !== null) return true;
    current = current.parentElement;
  }
  return false;
}

function closestSimpleLabelGroup(element: Element) {
  let current = element.parentElement;
  while (current && tag(current) !== 'svg') {
    if (
      tag(current) === 'g' &&
      current.querySelector('g') === null &&
      current.querySelector(SHAPE_SELECTOR) !== null &&
      textCount(current) === 1
    ) {
      return current as unknown as SVGElement;
    }
    current = current.parentElement;
  }
  return undefined;
}

function closestChipGroup(element: Element) {
  let current = element.parentElement;
  while (current && tag(current) !== 'svg') {
    if (
      tag(current) === 'g' &&
      (current.hasAttribute('data-pkt') || current.hasAttribute('data-move'))
    ) {
      const texts = Array.from(current.querySelectorAll('text'));
      if (
        texts.length > 0 &&
        texts.length <= 4 &&
        texts.every((text) => isShortLabel(normalize(text.textContent ?? '')))
      ) {
        return current as unknown as SVGElement;
      }
    }
    current = current.parentElement;
  }
  return undefined;
}

function plainLabelAllowed(text: Element, value: string) {
  if (!isShortLabel(value)) return false;
  const y = Number.parseFloat(text.getAttribute('y') ?? '');
  if (Number.isFinite(y) && y <= 60) return false;
  const size = Number.parseFloat(text.getAttribute('font-size') ?? '');
  if (Number.isFinite(size) && size < 10) return false;
  return true;
}

function signalMap(scene: Scene) {
  const map = new Map<string, Copy>();
  for (const beat of scene.beats) {
    for (const hop of beat) {
      const label = normalize(hop.label);
      if (!label || map.has(label)) continue;
      const description = describeSignal(hop.label);
      if (!description.trim()) continue;
      map.set(label, { title: hop.label, description });
    }
  }
  return map;
}

function matchSignalText(value: string, signals: Map<string, Copy>, compoundAllowed: boolean) {
  const text = normalize(value);
  if (!text) return undefined;
  const exact = signals.get(text);
  if (exact) return exact;
  if (text.startsWith('+ ')) {
    const added = signals.get(text.slice(2).trim());
    if (added) return added;
  }
  if (!compoundAllowed || !text.includes(' · ')) return undefined;
  if (text.length > 72 || /[.!?]$/.test(text)) return undefined;
  const segments = text.split(' · ').map((segment) => segment.trim());
  for (const segment of segments) {
    const copy = signals.get(segment);
    if (copy) return copy;
  }
  return undefined;
}

function collectAssignments(host: HTMLElement, scene: Scene) {
  const assignments: Assignment[] = [];
  const claimed = new Set<SVGElement>();

  const covers = (element: Element) => {
    for (const target of claimed) {
      if (target === element || target.contains(element)) return true;
    }
    return false;
  };

  const add = (element: SVGElement, copy: Copy) => {
    if (covers(element)) return;
    for (const target of claimed) {
      if (element.contains(target)) return;
    }
    claimed.add(element);
    assignments.push({ element, copy });
  };

  const stations = sceneStations(scene);
  const names = sceneStationNames(stations);
  const signals = signalMap(scene);

  // Explicit scene ids take precedence over matching the displayed captions.
  for (const group of host.querySelectorAll<SVGGElement>('g[data-station], g[data-signal]')) {
    const station = scene.nodes.find((node) => node.id === group.dataset.station);
    const copy = station ? stationCopy(station) : signals.get(group.dataset.signal ?? '');
    if (copy?.description) add(group, copy);
  }

  // AMT lessons wrap real stations in explicit node groups; use the whole
  // tile so the icon and label share one inspection target.
  for (const group of host.querySelectorAll<SVGGElement>(NODE_GROUP_SELECTOR)) {
    if (isDimmed(group)) continue;
    const label = group.querySelector('text');
    if (!label) continue;
    const copy = matchStationTitle(label.textContent ?? '', stations, names);
    if (copy) add(group, copy);
  }

  const texts = Array.from(host.querySelectorAll<SVGTextElement>('text'));
  for (const text of texts) {
    if (insideIgnored(text) || covers(text)) continue;
    if (text.closest(NODE_GROUP_SELECTOR)) continue;
    const value = normalize(text.textContent ?? '');
    if (!value) continue;

    const exact = matchStationTitle(value, stations, names);
    const card = exact ? undefined : matchStationCardTitle(value, stations, names);
    const copy = exact ?? card;
    if (!copy) continue;

    const compact = closestCompactIconGroup(text);
    if (compact) {
      add(compact, copy);
      continue;
    }
    if (card) continue;
    if (isStationTextContext(text)) add(text, copy);
  }

  if (signals.size > 0) {
    for (const text of texts) {
      if (insideIgnored(text) || covers(text)) continue;
      const value = normalize(text.textContent ?? '');
      if (!value) continue;

      const simple = closestSimpleLabelGroup(text);
      const chip = simple ? undefined : closestChipGroup(text);
      const parent = text.parentElement;
      const plain = !simple && !chip && parent && tag(parent) === 'svg';
      if (!simple && !chip && !plain) continue;

      if (plain && !plainLabelAllowed(text, value)) continue;

      const compound = Boolean(simple || chip);
      let copy = matchSignalText(value, signals, compound);
      if (!copy && plain && value.includes(' · ')) {
        // A plain label such as "UPLINK · 890–915 MHz · MS → BTS" may carry
        // the signal in a later segment; the first segment is usually the
        // heading/topic of a card and must not be treated as a signal label.
        const segments = value.split(' · ').map((segment) => segment.trim());
        if (segments.length > 1 && isShortLabel(value)) {
          for (let index = 1; index < segments.length; index += 1) {
            const match = signals.get(segments[index]!);
            if (match) {
              copy = match;
              break;
            }
          }
        }
      }
      if (!copy) continue;
      const target = simple ?? chip ?? text;
      add(target, copy);
    }
  }

  return assignments;
}

export function inspectDiagram(host: HTMLElement, scene: Scene): () => void {
  let inspection: ReturnType<typeof mountInspection> | undefined;
  let bound: SVGElement[] = [];
  let observer: MutationObserver | undefined;
  let disposed = false;

  const clear = () => {
    for (const element of bound) {
      if (element.getAttribute('data-inspect') !== INSPECT_KIND) continue;
      element.removeAttribute('data-inspect');
      element.removeAttribute('data-title');
      element.removeAttribute('data-description');
    }
    bound = [];
    inspection?.destroy();
    inspection = undefined;
  };

  const bind = () => {
    if (disposed) return;
    // Disconnect while writing attributes and mounting the tooltip so our
    // own DOM changes can never retrigger the observer.
    observer?.disconnect();
    clear();

    const assignments = collectAssignments(host, scene);
    for (const { element, copy } of assignments) {
      element.setAttribute('data-inspect', INSPECT_KIND);
      element.setAttribute('data-title', copy.title);
      element.setAttribute('data-description', copy.description);
      bound.push(element);
    }
    inspection = mountInspection(host);

    if (observer) observer.observe(host, { childList: true, subtree: true });
  };

  bind();

  if (typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver((records) => {
      if (disposed) return;
      const changed = records.some(
        (record) =>
          record.type === 'childList' &&
          (record.addedNodes.length > 0 || record.removedNodes.length > 0),
      );
      if (changed) bind();
    });
    observer.observe(host, { childList: true, subtree: true });
  }

  return () => {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    observer = undefined;
    clear();
  };
}
