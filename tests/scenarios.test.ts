import { describe, expect, it } from 'vite-plus/test';
import { content } from '../dn/content/vlans.js';
import { scenarioControls } from '../src/scenarios';

describe('Scenario controls', () => {
  it('selects all port combinations and restores the pair on a step change', () => {
    const root = document.createElement('div');
    const lesson = { ...content, render() {} };
    const runs: number[] = [];
    const paint = scenarioControls(root, (index) => runs.push(index));
    paint(lesson, 0);
    const [a, b] = root.querySelectorAll('select');
    const dtp = root.querySelector<HTMLButtonElement>('[data-scenario="dtp"]')!;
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
  });
});
