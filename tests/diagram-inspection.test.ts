import { afterEach, describe, expect, it } from 'vite-plus/test';
import { inspectDiagram } from '../src/maps/components/diagram';
import { describeSignal, describeStation } from '../src/maps/descriptions';
import { maps } from '../src/maps/registry';

type Lesson = {
  id: string;
  steps: unknown[];
  render(
    container: HTMLElement,
    stepIndex: number,
    options: { playing: boolean; speed: number; reducedMotion: boolean; duration: number },
  ): (() => void) | void;
};

const modules = import.meta.glob<{ lesson: Lesson }>(
  [
    '../src/lessons/networking/amt/[2-5]g.{js,ts}',
    '../src/lessons/networking/dn/{stp,stp-variants,vtp,vtp-variants,wan}.{js,ts}',
  ],
  { eager: true },
);

const lessons = new Map(Object.values(modules).map((mod) => [mod.lesson.id, mod.lesson]));

const cleanups: Array<() => void> = [];
const hosts: HTMLElement[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  for (const host of hosts.splice(0)) host.remove();
  document.body.innerHTML = '';
});

function options() {
  return { playing: false, speed: 1, reducedMotion: true, duration: 8000 };
}

function renderLesson(id: string, step: number, width = 1400) {
  const lesson = lessons.get(id);
  expect(lesson, `lesson ${id}`).toBeDefined();
  const host = document.createElement('div');
  Object.defineProperty(host, 'clientWidth', { value: width, configurable: true });
  document.body.append(host);
  hosts.push(host);
  const renderCleanup = lesson!.render(host, step, options());
  if (typeof renderCleanup === 'function') cleanups.push(renderCleanup);
  return host;
}

function inspect(host: HTMLElement, id: string, step: number) {
  const scene = maps[id]?.[step];
  expect(scene, `scene ${id}/${step}`).toBeDefined();
  const cleanup = inspectDiagram(host, scene!);
  cleanups.push(cleanup);
  return { scene: scene!, cleanup };
}

function inspectableTexts(host: HTMLElement) {
  return Array.from(
    host.querySelectorAll<SVGElement>('[data-inspect="network-diagram"]'),
    (element) => ({
      element,
      title: element.getAttribute('data-title'),
      description: element.getAttribute('data-description'),
      text: (element.textContent ?? '').replace(/\s+/g, ' ').trim(),
    }),
  );
}

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('Diagram inspection', () => {
  it.each([390, 1400])('binds the 5G overview cards and signals at %i px', (width) => {
    const host = renderLesson('5g', 0, width);
    const { scene } = inspect(host, '5g', 0);
    for (const node of scene.nodes.filter((node) => node.id !== 'ue')) {
      const group = host.querySelector(`[data-station="${node.id}"]`)!;
      expect(group.getAttribute('aria-description')).toBe(describeStation(node));
      expect(group.querySelector('[data-inspect]')).toBeNull();
    }
    for (const signal of ['Access', 'Fronthaul', 'Backhaul']) {
      expect(
        host.querySelector(`[data-signal="${signal}"]`)?.getAttribute('aria-description'),
      ).toBe(describeSignal(signal));
    }
  });

  it('reuses map station and signal descriptions on AMT node groups and pills', () => {
    const host = renderLesson('2g', 0);
    const { scene } = inspect(host, '2g', 0);

    const ms = scene.nodes.find((node) => node.name === 'MS')!;
    const msGroup = Array.from(host.querySelectorAll<SVGGElement>('g.g2-node')).find(
      (group) => group.querySelector('text')?.textContent?.trim() === 'MS',
    );
    expect(msGroup, 'MS node group').toBeDefined();
    expect(msGroup!.getAttribute('data-inspect')).toBe('network-diagram');
    expect(msGroup!.getAttribute('data-title')).toBe('MS: ME + SIM');
    expect(msGroup!.getAttribute('data-description')).toBe(describeStation(ms));

    const bts = scene.nodes.find((node) => node.name === 'BTS')!;
    const btsGroup = Array.from(host.querySelectorAll<SVGGElement>('g.g2-node')).find(
      (group) => group.querySelector('text')?.textContent?.trim() === 'BTS',
    )!;
    expect(btsGroup.getAttribute('data-title')).toBe('BTS: Transceiver');
    expect(btsGroup.getAttribute('data-description')).toBe(describeStation(bts));

    const um = Array.from(host.querySelectorAll<SVGGElement>('[data-inspect]')).find(
      (element) => element.textContent?.trim() === 'Um',
    );
    expect(um, 'Um signal pill').toBeDefined();
    expect(um!.tagName.toLowerCase()).toBe('g');
    expect(um!.getAttribute('data-title')).toBe('Um');
    expect(um!.getAttribute('data-description')).toBe(describeSignal('Um'));

    // Headers, zone captions and card prose stay untouched.
    for (const text of [
      'How a 2G network is wired',
      'BSS · RADIO ACCESS',
      'subscriber & security lookup',
      'air interface',
      'BTS ↔ BSC',
    ]) {
      const element = Array.from(host.querySelectorAll('text')).find(
        (candidate) => candidate.textContent?.trim() === text,
      );
      expect(element, text).toBeDefined();
      expect(element!.closest('[data-inspect]'), text).toBeNull();
    }
  });

  it('matches STP and VTP stations by name while ignoring prose, headers and cards', () => {
    const stpHost = renderLesson('dn-stp', 0);
    const { scene: stpScene } = inspect(stpHost, 'dn-stp', 0);

    for (const station of stpScene.nodes) {
      const label = Array.from(stpHost.querySelectorAll('text')).find(
        (text) => text.textContent?.trim() === station.name,
      );
      expect(label, station.name).toBeDefined();
      expect(label!.getAttribute('data-inspect')).toBe('network-diagram');
      expect(label!.getAttribute('data-title')).toBe(
        station.note ? `${station.name}: ${station.note}` : station.name,
      );
      expect(label!.getAttribute('data-description')).toBe(describeStation(station));
    }

    const trunk = Array.from(stpHost.querySelectorAll('text')).find(
      (text) => text.textContent?.trim() === 'Trunk 1',
    )!;
    expect(trunk.getAttribute('data-inspect')).toBe('network-diagram');
    expect(trunk.getAttribute('data-title')).toBe('Trunk 1');
    expect(trunk.getAttribute('data-description')).toBe(describeSignal('Trunk 1'));

    const header = Array.from(stpHost.querySelectorAll('text')).find(
      (text) => text.textContent?.trim() === 'REDUNDANT LINKS',
    )!;
    expect(header.closest('[data-inspect]')).toBeNull();
    const prose = Array.from(stpHost.querySelectorAll('text')).find((text) =>
      text.textContent?.includes('Any one trunk can fail'),
    )!;
    expect(prose.closest('[data-inspect]')).toBeNull();
    expect(inspectableTexts(stpHost).some((item) => item.title === 'Backup')).toBe(false);

    const vtpHost = renderLesson('vtp', 0);
    const { scene: vtpScene } = inspect(vtpHost, 'vtp', 0);
    for (const station of vtpScene.nodes) {
      const label = Array.from(vtpHost.querySelectorAll('text')).find(
        (text) => text.textContent?.trim() === station.name,
      )!;
      expect(label.getAttribute('data-title')).toBe(`${station.name}: ${station.note}`);
      expect(label.getAttribute('data-description')).toBe(describeStation(station));
    }

    const vtpSignal = Array.from(vtpHost.querySelectorAll<SVGGElement>('[data-inspect]')).find(
      (element) => element.getAttribute('data-title') === 'VTP',
    );
    expect(vtpSignal, 'VTP signal chip').toBeDefined();
    expect(vtpSignal!.getAttribute('data-description')).toBe(describeSignal('VTP'));

    const heading = Array.from(vtpHost.querySelectorAll('text')).find(
      (text) => text.textContent?.trim() === 'VTP IS NOT VLAN TAGGING',
    )!;
    expect(heading.closest('[data-inspect]')).toBeNull();
    const paragraph = Array.from(vtpHost.querySelectorAll('text')).find((text) =>
      text.textContent?.includes('A trunk carries tagged frames'),
    )!;
    expect(paragraph.closest('[data-inspect]')).toBeNull();
    const roleBadge = Array.from(vtpHost.querySelectorAll('text')).find(
      (text) => text.textContent?.trim() === 'VTP SERVER',
    )!;
    expect(roleBadge.closest('[data-inspect]')).toBeNull();
  });

  it('keeps role-specific STP descriptions and does not mark ambiguous formula labels', () => {
    const rootHost = renderLesson('dn-stp', 7);
    const { scene: rootScene } = inspect(rootHost, 'dn-stp', 7);
    const s1Station = rootScene.nodes.find((node) => node.name === 'S1 · Root')!;
    const s1Label = Array.from(rootHost.querySelectorAll('text')).find(
      (text) => text.textContent?.trim() === 'S1',
    )!;
    expect(s1Label.getAttribute('data-title')).toBe('S1 · Root: 24577');
    expect(s1Label.getAttribute('data-description')).toBe(describeStation(s1Station));
    expect(inspectableTexts(rootHost)).toHaveLength(3);

    const bidCard = Array.from(rootHost.querySelectorAll('text')).find(
      (text) => text.textContent?.trim() === 'S1 · BRIDGE ID',
    )!;
    expect(bidCard.closest('[data-inspect]')).toBeNull();

    const formulaHost = renderLesson('stp-variants', 2);
    inspect(formulaHost, 'stp-variants', 2);
    expect(inspectableTexts(formulaHost)).toHaveLength(0);
  });

  it('ignores header legends while keeping the real link signal label', () => {
    const host = renderLesson('4g', 6);
    inspect(host, '4g', 6);

    const x2Labels = Array.from(host.querySelectorAll('text')).filter(
      (text) => text.textContent?.trim() === 'X2',
    );
    expect(x2Labels.length).toBeGreaterThan(1);
    const legend = x2Labels.find((text) => text.parentElement?.tagName.toLowerCase() === 'svg')!;
    const link = x2Labels.find((text) => text.closest('[data-inspect]'))!;

    expect(legend.closest('[data-inspect]')).toBeNull();
    const target = link.closest<SVGElement>('[data-inspect]')!;
    expect(target.getAttribute('data-description')).toBe(describeSignal('X2'));
  });

  it('re-binds after a responsive diagram re-render without leaking tooltips', async () => {
    const host = renderLesson('2g', 0, 1400);
    const first = inspect(host, '2g', 0);
    const oldGroup = host.querySelector<SVGGElement>('g.g2-node')!;
    expect(oldGroup.getAttribute('data-inspect')).toBe('network-diagram');
    expect(document.querySelectorAll('.network-tip')).toHaveLength(1);

    const firstRenderCleanup = cleanups.shift();
    firstRenderCleanup?.();
    Object.defineProperty(host, 'clientWidth', { value: 600, configurable: true });
    const secondCleanup = lessons.get('2g')!.render(host, 0, options());
    if (typeof secondCleanup === 'function') cleanups.push(secondCleanup);
    await flush();

    expect(oldGroup.isConnected).toBe(false);
    const newGroups = Array.from(host.querySelectorAll<SVGGElement>('g.g2-node'));
    expect(newGroups.length).toBeGreaterThan(0);
    const marked = inspectableTexts(host);
    expect(marked.length).toBeGreaterThan(0);
    expect(marked.every((item) => item.element.isConnected)).toBe(true);
    expect(document.querySelectorAll('.network-tip')).toHaveLength(1);
    expect(
      newGroups.some(
        (group) =>
          group.getAttribute('data-inspect') === 'network-diagram' &&
          group.getAttribute('data-title') === 'MS: ME + SIM',
      ),
    ).toBe(true);

    // The freshly mounted inspection is live on the replacement figure.
    const ms = newGroups.find(
      (group) => group.querySelector('text')?.textContent?.trim() === 'MS',
    )!;
    ms.dispatchEvent(
      new PointerEvent('pointerenter', {
        bubbles: false,
        cancelable: true,
        pointerType: 'mouse',
      }),
    );
    const tip = document.querySelector<HTMLElement>('.network-tip')!;
    expect(tip.hidden).toBe(false);
    expect(tip.querySelector('strong')?.textContent).toBe('MS: ME + SIM');
    expect(tip.querySelector('span')?.textContent).toBe(
      describeStation(first.scene.nodes.find((node) => node.name === 'MS')!),
    );

    first.cleanup();
    const remaining = cleanups.pop();
    remaining?.();
    expect(document.querySelectorAll('.network-tip')).toHaveLength(0);
  });

  it('cleans up attributes, observers and tooltips on destroy', async () => {
    const host = renderLesson('dn-stp', 0);
    const { cleanup } = inspect(host, 'dn-stp', 0);
    expect(host.querySelectorAll('[data-inspect="network-diagram"]').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.network-tip')).toHaveLength(1);

    cleanup();
    expect(host.querySelectorAll('[data-inspect]')).toHaveLength(0);
    expect(document.querySelectorAll('.network-tip')).toHaveLength(0);

    lessons.get('dn-stp')!.render(host, 0, options());
    await flush();
    expect(host.querySelectorAll('[data-inspect]')).toHaveLength(0);
    expect(document.querySelectorAll('.network-tip')).toHaveLength(0);
  });
});
