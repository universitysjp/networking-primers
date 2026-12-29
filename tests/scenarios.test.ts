import { describe, expect, it, vi } from 'vite-plus/test';
import { render } from '@solidjs/web';
import { getOwner } from 'solid-js';
import { createViewHost } from '../src/app/view-host';
import { ScenarioView } from '../src/scenario-view';
import { content } from '@/lessons/networking/dn/content/vlans.js';
import { scenarioControls } from '../src/scenarios';
import { networkScenarioConfigurations } from '../src/lessons/networking/scenario-config';

describe('Scenario controls', () => {
  it('selects all port combinations and restores the pair on a step change', () => {
    const root = document.createElement('div');
    const lesson = { ...content, render() {} };
    const runs: number[] = [];
    const paint = scenarioControls(
      root,
      (index) => runs.push(index),
      (item) => networkScenarioConfigurations[item.id],
    );
    paint(lesson, 0);
    const [a, b] = root.querySelectorAll('select');
    const dtp = root.querySelector<HTMLButtonElement>('[data-scenario="choice-group"]')!;
    dtp.click();
    for (const port of [a!, b!, a!]) {
      port.selectedIndex = 1 - port.selectedIndex;
      port.dispatchEvent(new Event('change', { bubbles: true }));
    }
    expect(runs).toEqual([1, 2, 4, 3]);
    paint(lesson, 2);
    expect(a!.value).toBe('Desirable');
    expect(b!.value).toBe('Auto');
    expect(dtp.getAttribute('aria-pressed')).toBe('true');
    root.querySelector<HTMLButtonElement>('[data-scenario="6"]')!.click();
    expect(runs.at(-1)).toBe(6);
    paint(null, 0);
    expect(root.hidden).toBe(true);
    expect(root.childElementCount).toBe(0);
    paint(lesson, 0);
    const formerButton = root.querySelector<HTMLButtonElement>('[data-scenario="choice-group"]')!;
    const formerAction = root.querySelector<HTMLButtonElement>('[data-scenario="6"]')!;
    paint.dispose();
    root.append(formerButton, formerAction);
    formerButton.click();
    formerAction.click();
    expect(runs).toEqual([1, 2, 4, 3, 6]);
    expect(root.childElementCount).toBe(2);
  });

  it('renders supplied choice cases for a different lesson without special-casing its id', () => {
    const root = document.createElement('div');
    const lesson = { ...content, id: 'another-lesson', render() {} };
    const runs: number[] = [];
    const paint = scenarioControls(
      root,
      (index) => runs.push(index),
      () => ({
        kind: 'choice-group',
        label: 'Choose',
        fields: [{ label: 'Mode', accessibleLabel: 'Mode', options: ['One', 'Two'] }],
        cases: [
          { values: ['One'], stepOffset: 1 },
          { values: ['Two'], stepOffset: 2 },
        ],
      }),
    );
    paint(lesson, 1);
    const field = root.querySelector('select')!;
    expect(field.value).toBe('One');
    field.value = 'Two';
    field.dispatchEvent(new Event('change', { bubbles: true }));
    expect(runs).toEqual([2]);
    paint(lesson, 1);
    expect(field.value).toBe('One');
  });

  it('updates controls under the application owner without replacing their DOM', () => {
    const container = document.createElement('div');
    const root = document.createElement('div');
    const views = createViewHost();
    const disposeRoot = render(() => {
      const owner = getOwner();
      if (!owner) throw new Error('Missing Solid owner');
      views.attach(owner);
      return root;
    }, container);
    const lesson = { ...content, render() {} };
    const paint = scenarioControls(
      root,
      () => {},
      (item) => networkScenarioConfigurations[item.id],
      {
        mount: (props) => views.mountComponent(root, ScenarioView, props),
        clear: () => views.clear(root),
      },
    );
    paint(lesson, 1);
    const select = root.querySelector('select');
    expect(select?.value).toBe('Auto');
    paint(lesson, 2);
    expect(root.querySelector('select')).toBe(select);
    expect(select?.value).toBe('Desirable');
    paint.dispose();
    expect(root.childElementCount).toBe(0);
    views.dispose();
    disposeRoot();
  });

  it('falls back to action buttons when choice cases refer to missing steps', () => {
    const root = document.createElement('div');
    const lesson = { ...content, id: 'invalid-config', render() {} };
    const runs: number[] = [];
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const paint = scenarioControls(
        root,
        (index) => runs.push(index),
        () => ({
          kind: 'choice-group',
          label: 'Choose',
          fields: [{ label: 'Mode', accessibleLabel: 'Mode', options: ['One'] }],
          cases: [{ values: ['One'], stepOffset: 99 }],
        }),
      );
      paint(lesson, 0);
      expect(root.querySelector('select')).toBeNull();
      root.querySelector<HTMLButtonElement>('[data-scenario="1"]')!.click();
      expect(runs).toEqual([1]);
      expect(warn).toHaveBeenCalledOnce();
      paint.dispose();
    } finally {
      warn.mockRestore();
    }
  });
});
