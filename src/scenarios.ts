import type { Lesson } from './types';
import { esc } from './util';

// DTP pairings are individually addressable so a copied link restores both selectors.
const pairings = [
  ['Auto', 'Auto'],
  ['Desirable', 'Auto'],
  ['Auto', 'Desirable'],
  ['Desirable', 'Desirable'],
] as const;

export function scenarioControls(root: HTMLElement, run: (index: number) => void) {
  let current: Lesson | null = null;
  let ports: HTMLSelectElement[] = [];
  let start = 0;
  const pairing = () =>
    start + pairings.findIndex(([a, b]) => a === ports[0]?.value && b === ports[1]?.value) + 1;

  root.addEventListener('change', () => run(pairing()));
  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-scenario]');
    if (button)
      run(button.dataset.scenario === 'dtp' ? pairing() : Number(button.dataset.scenario));
  });

  return (lesson: Lesson | null, step: number) => {
    root.hidden = !lesson?.steps[step]?.action;
    if (root.hidden || !lesson) {
      if (current) root.replaceChildren();
      ports = [];
      current = null;
      return;
    }
    if (current !== lesson) {
      current = lesson;
      start = lesson.steps.findIndex(({ action }) => action);
      root.innerHTML = lesson.steps
        .map(({ action }, i) => {
          if (!action) return '';
          if (lesson.id === 'vlans' && i > start && i <= start + pairings.length) {
            if (i !== start + 1) return '';
            return `<div class="port-settings">
            <button type="button" data-scenario="dtp">DTP</button>
            ${['A', 'B']
              .map(
                (side) => `<label>${side}
              <select aria-label="Switch ${side} port mode"><option>Auto</option><option>Desirable</option></select>
            </label>`,
              )
              .join('')}
          </div>`;
          }
          return `<button type="button" data-scenario="${i}">${esc(action)}</button>`;
        })
        .join('');
      ports = Array.from(root.querySelectorAll('select'));
    }
    const modes = ports.length ? pairings[step - start - 1] : undefined;
    if (modes)
      ports.forEach((port, i) => {
        port.value = modes[i]!;
      });
    const active = modes ? 'dtp' : String(step);
    root.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.scenario === active));
    });
  };
}
