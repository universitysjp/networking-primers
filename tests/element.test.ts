import { afterEach, describe, expect, it } from 'vite-plus/test';
import { defineElement, mountInspection, updateElement } from '../src/maps/components/element';
import { describeSignal, describeStation } from '../src/maps/descriptions';

type Copy = { title: string; description: string };
type CopyItem = Copy & { id: string };

const stationCopies = {
  root: {
    title: 'S1 · Root',
    description: describeStation({
      id: 's1',
      x: 0,
      y: 0,
      kind: 'switch',
      name: 'S1',
      note: 'Root',
      above: false,
    }),
  },
  bts: {
    title: 'BTS',
    description: describeStation({
      id: 'bts',
      x: 0,
      y: 0,
      kind: 'antenna',
      name: 'BTS',
      note: '',
      above: false,
    }),
  },
  packet: {
    title: 'Gn / GTP',
    description: describeSignal('Gn / GTP'),
  },
} satisfies Record<string, Copy>;

type Inspection = ReturnType<typeof mountInspection>;
type Fixture = {
  host: HTMLDivElement;
  inspection: Inspection;
  roots: SVGGElement[];
  destroyed: boolean;
};

const fixtures: Fixture[] = [];

function mountFixture(
  items: CopyItem[] = [{ id: 's1', ...stationCopies.root }],
  name = 'network-diagram',
): Fixture {
  const element = defineElement(name);
  const markup = items
    .map((item) => element(item).wrap('<circle r="6"/>', { transform: 'translate(20 20)' }))
    .join('');
  const host = document.createElement('div');
  host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200">${markup}</svg>`;
  document.body.append(host);
  const fixture: Fixture = {
    host,
    inspection: mountInspection(host),
    roots: Array.from(host.querySelectorAll<SVGGElement>('g[data-inspect]')),
    destroyed: false,
  };
  fixtures.push(fixture);
  return fixture;
}

function tooltip() {
  return document.querySelector<HTMLElement>('.network-tip[role="tooltip"]');
}

function pointer(
  root: Element,
  type: 'pointerenter' | 'pointerleave',
  init: PointerEventInit = {},
) {
  root.dispatchEvent(
    new PointerEvent(type, { bubbles: false, cancelable: true, pointerType: 'mouse', ...init }),
  );
}

function click(root: Element) {
  root.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

function escape() {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  document.dispatchEvent(event);
  return event;
}

afterEach(() => {
  for (const fixture of fixtures.splice(0)) {
    if (!fixture.destroyed) fixture.inspection.destroy();
    fixture.host.remove();
  }
  document.body.innerHTML = '';
});

describe('inspectable SVG elements', () => {
  it('renders SDK data-slot, role, aria-label and a hidden tooltip', () => {
    const { host, roots } = mountFixture([{ id: 's1', ...stationCopies.root }]);
    const root = roots[0]!;
    const tip = tooltip();

    expect(root.getAttribute('data-slot')).toBe('network-diagram');
    expect(root.getAttribute('role')).toBe('button');
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.getAttribute('aria-label')).toBe(stationCopies.root.title);
    expect(root.getAttribute('aria-description')).toBe(stationCopies.root.description);
    expect(root.hasAttribute('aria-describedby')).toBe(false);
    expect(root.getAttribute('aria-pressed')).toBe('false');
    expect(root.hasAttribute('data-open')).toBe(false);
    expect(root.querySelector('circle')).not.toBeNull();
    expect(root.dataset.key).toBe('s1');
    expect(host.querySelectorAll('[data-inspect]')).toHaveLength(1);

    expect(tip).not.toBeNull();
    expect(document.querySelectorAll('.network-tip')).toHaveLength(1);
    expect(tip!.hidden).toBe(true);
    expect(tip!.id).toMatch(/^network-tip-\d+$/);
    expect(root.hasAttribute('aria-describedby')).toBe(false);
  });

  it('uses the registered element name for data-slot', () => {
    const { roots } = mountFixture([{ id: 'p1', ...stationCopies.packet }], 'packet');
    const root = roots[0]!;

    expect(root.dataset.inspect).toBe('packet');
    expect(root.getAttribute('data-slot')).toBe('packet');
    expect(root.getAttribute('aria-label')).toBe(stationCopies.packet.title);
    expect(root.getAttribute('aria-description')).toBe(stationCopies.packet.description);
  });

  it('shows the tooltip on pointerenter and hides it on pointerleave', () => {
    const { roots } = mountFixture();
    const root = roots[0]!;
    const tip = tooltip()!;

    pointer(root, 'pointerenter');
    expect(root.getAttribute('data-open')).toBe('hover');
    expect(root.getAttribute('aria-describedby')).toBe(tip.id);
    expect(root.hasAttribute('aria-description')).toBe(false);
    expect(root.getAttribute('aria-pressed')).toBe('false');
    expect(tip.hidden).toBe(false);
    expect(tip.querySelector('strong')?.textContent).toBe(stationCopies.root.title);
    expect(tip.querySelector('span')?.textContent).toBe(stationCopies.root.description);

    pointer(root, 'pointerleave');
    expect(root.hasAttribute('data-open')).toBe(false);
    expect(root.hasAttribute('aria-describedby')).toBe(false);
    expect(root.getAttribute('aria-description')).toBe(stationCopies.root.description);
    expect(tip.hidden).toBe(true);
  });

  it('ignores touch and pressed pointerenter events', () => {
    const { roots } = mountFixture();
    const root = roots[0]!;
    const tip = tooltip()!;

    pointer(root, 'pointerenter', { pointerType: 'touch' });
    expect(root.hasAttribute('data-open')).toBe(false);
    expect(tip.hidden).toBe(true);

    pointer(root, 'pointerenter', { buttons: 1 });
    expect(root.hasAttribute('data-open')).toBe(false);
    expect(tip.hidden).toBe(true);
  });

  it('toggles a pinned tooltip with press and keeps it pinned across hover changes', () => {
    const { roots } = mountFixture();
    const root = roots[0]!;
    const tip = tooltip()!;

    click(root);
    expect(root.getAttribute('data-open')).toBe('pinned');
    expect(root.getAttribute('aria-pressed')).toBe('true');
    expect(root.getAttribute('aria-describedby')).toBe(tip.id);
    expect(tip.hidden).toBe(false);

    pointer(root, 'pointerleave');
    pointer(root, 'pointerenter');
    expect(root.getAttribute('data-open')).toBe('pinned');
    expect(root.getAttribute('aria-pressed')).toBe('true');
    expect(tip.hidden).toBe(false);

    click(root);
    expect(root.hasAttribute('data-open')).toBe(false);
    expect(root.getAttribute('aria-pressed')).toBe('false');
    expect(root.hasAttribute('aria-describedby')).toBe(false);
    expect(root.getAttribute('aria-description')).toBe(stationCopies.root.description);
    expect(tip.hidden).toBe(true);
  });

  it('dismisses on Escape and through the inspection dismiss handle', () => {
    const { roots, inspection } = mountFixture();
    const root = roots[0]!;
    const tip = tooltip()!;

    pointer(root, 'pointerenter');
    const event = escape();
    expect(event.defaultPrevented).toBe(true);
    expect(root.hasAttribute('data-open')).toBe(false);
    expect(tip.hidden).toBe(true);

    click(root);
    expect(root.getAttribute('data-open')).toBe('pinned');
    escape();
    expect(root.hasAttribute('data-open')).toBe(false);
    expect(root.getAttribute('aria-pressed')).toBe('false');
    expect(tip.hidden).toBe(true);

    click(root);
    inspection.dismiss();
    expect(root.hasAttribute('data-open')).toBe(false);
    expect(root.getAttribute('aria-pressed')).toBe('false');
    expect(tip.hidden).toBe(true);
  });

  it('updates live copy while open and refreshes when the element disappears', () => {
    const { roots, inspection } = mountFixture();
    const root = roots[0]!;
    const tip = tooltip()!;

    updateElement(root, stationCopies.packet.title, stationCopies.packet.description);
    expect(root.getAttribute('aria-label')).toBe(stationCopies.packet.title);
    expect(root.getAttribute('aria-description')).toBe(stationCopies.packet.description);

    click(root);
    updateElement(root, stationCopies.bts.title, stationCopies.bts.description);
    expect(root.getAttribute('aria-label')).toBe(stationCopies.bts.title);
    expect(tip.querySelector('strong')?.textContent).toBe(stationCopies.bts.title);
    expect(tip.querySelector('span')?.textContent).toBe(stationCopies.bts.description);

    root.style.display = 'none';
    inspection.refresh();
    expect(tip.hidden).toBe(true);
    expect(root.hasAttribute('data-open')).toBe(false);
  });

  it('keeps only one tooltip open when moving between elements', () => {
    const { roots } = mountFixture([
      { id: 's1', ...stationCopies.root },
      { id: 'bts', ...stationCopies.bts },
    ]);
    const [first, second] = roots as [SVGGElement, SVGGElement];
    const tip = tooltip()!;

    pointer(first, 'pointerenter');
    expect(first.getAttribute('data-open')).toBe('hover');

    pointer(second, 'pointerenter');
    expect(first.hasAttribute('data-open')).toBe(false);
    expect(first.hasAttribute('aria-describedby')).toBe(false);
    expect(first.getAttribute('aria-description')).toBe(stationCopies.root.description);
    expect(second.getAttribute('data-open')).toBe('hover');
    expect(tip.querySelector('strong')?.textContent).toBe(stationCopies.bts.title);
    expect(tip.querySelector('span')?.textContent).toBe(stationCopies.bts.description);
    expect(tip.hidden).toBe(false);
    expect(document.querySelectorAll('.network-tip')).toHaveLength(1);

    pointer(first, 'pointerleave');
    expect(second.getAttribute('data-open')).toBe('hover');
    expect(tip.hidden).toBe(false);

    click(first);
    expect(first.getAttribute('data-open')).toBe('pinned');
    expect(second.hasAttribute('data-open')).toBe(false);
    expect(tip.querySelector('span')?.textContent).toBe(stationCopies.root.description);

    pointer(second, 'pointerenter');
    expect(first.getAttribute('data-open')).toBe('pinned');
    expect(second.hasAttribute('data-open')).toBe(false);
    click(second);
    expect(first.hasAttribute('data-open')).toBe(false);
    expect(first.getAttribute('aria-pressed')).toBe('false');
    expect(second.getAttribute('data-open')).toBe('pinned');
  });

  it('suppresses pointer re-entry while panning', () => {
    const { roots, inspection } = mountFixture();
    const root = roots[0]!;
    click(root);
    inspection.setPanning(true);
    pointer(root, 'pointerenter');
    expect(tooltip()!.hidden).toBe(true);
    inspection.setPanning(false);
    pointer(root, 'pointerenter');
    expect(root.getAttribute('data-open')).toBe('hover');
  });

  it('cleans up on destroy and remounts cleanly', () => {
    const fixture = mountFixture();
    const root = fixture.roots[0]!;
    const oldTip = tooltip()!;

    click(root);
    expect(oldTip.hidden).toBe(false);

    fixture.inspection.destroy();
    fixture.destroyed = true;
    expect(document.querySelector('.network-tip')).toBeNull();
    expect(root.hasAttribute('data-slot')).toBe(false);
    expect(root.hasAttribute('role')).toBe(false);
    expect(root.hasAttribute('tabindex')).toBe(false);
    expect(root.hasAttribute('aria-label')).toBe(false);
    expect(root.hasAttribute('aria-description')).toBe(false);
    expect(root.hasAttribute('aria-pressed')).toBe(false);
    expect(root.getAttribute('data-inspect')).toBe('network-diagram');

    pointer(root, 'pointerenter');
    updateElement(root, stationCopies.bts.title, stationCopies.bts.description);
    expect(document.querySelector('.network-tip')).toBeNull();
    expect(root.hasAttribute('aria-label')).toBe(false);

    fixture.inspection = mountInspection(fixture.host);
    fixture.destroyed = false;
    const nextTip = tooltip()!;
    expect(nextTip.id).not.toBe(oldTip.id);
    expect(document.querySelectorAll('.network-tip')).toHaveLength(1);
    expect(root.getAttribute('data-slot')).toBe('network-diagram');
    expect(root.getAttribute('aria-label')).toBe(stationCopies.root.title);

    pointer(root, 'pointerenter');
    expect(root.getAttribute('data-open')).toBe('hover');
    expect(nextTip.hidden).toBe(false);
    expect(nextTip.querySelector('span')?.textContent).toBe(stationCopies.root.description);
  });
});
