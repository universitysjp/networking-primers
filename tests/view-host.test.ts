import { onCleanup } from 'solid-js';
import { describe, expect, it, vi } from 'vite-plus/test';
import { createViewHost } from '@/app/view-host';

describe('view host', () => {
  it('disposes the old view on replacement and all remaining views on shutdown', () => {
    const views = createViewHost();
    const first = document.createElement('div');
    const second = document.createElement('div');
    const cleanup = vi.fn();
    const view = (label: string) => () => {
      onCleanup(() => cleanup(label));
      const element = document.createElement('span');
      element.textContent = label;
      return element;
    };

    views.mount(first, view('first'));
    views.mount(first, view('replacement'));
    views.mount(second, view('other'));
    expect(first.textContent).toBe('replacement');
    expect(cleanup.mock.calls).toEqual([['first']]);

    views.dispose();
    expect(cleanup.mock.calls).toEqual([['first'], ['replacement'], ['other']]);
    expect(first.childElementCount).toBe(0);
    expect(second.childElementCount).toBe(0);
    views.dispose();
    expect(cleanup).toHaveBeenCalledTimes(3);
  });
});
