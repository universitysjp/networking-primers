import { render, type JSX } from '@solidjs/web';

/** Owns Solid views mounted into legacy diagram and shell containers. */
export function createViewHost() {
  const mounted = new Map<HTMLElement, () => void>();

  function clear(element: HTMLElement): void {
    mounted.get(element)?.();
    mounted.delete(element);
    element.replaceChildren();
  }

  return {
    mount(element: HTMLElement, view: () => JSX.Element): void {
      clear(element);
      mounted.set(element, render(view, element));
    },
    clear,
    dispose(): void {
      for (const element of mounted.keys()) clear(element);
    },
  };
}
