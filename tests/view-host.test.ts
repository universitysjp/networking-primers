import { getOwner, onCleanup } from 'solid-js';
import { render } from '@solidjs/web';
import { describe, expect, it, vi } from 'vite-plus/test';
import { createViewHost } from '@/app/view-host';
import { Sidebar } from '@/components/sidebar';
import { SpeedMenu } from '@/components/states';
import type { Lesson } from '@/types';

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

  it('updates and clears views synchronously inside the shell owner', () => {
    const views = createViewHost();
    const root = document.createElement('div');
    const host = document.createElement('div');
    const cleanup = vi.fn();
    const disposeRoot = render(() => {
      views.attach(getOwner()!);
      return host;
    }, root);
    const view = (label: string) => () => {
      onCleanup(() => cleanup(label));
      const node = document.createElement('span');
      node.textContent = label;
      return node;
    };

    views.mount(host, view('first'));
    expect(host.textContent).toBe('first');
    views.mount(host, view('second'));
    expect(host.textContent).toBe('second');
    expect(cleanup.mock.calls).toEqual([['first']]);

    views.clear(host);
    expect(host.childElementCount).toBe(0);
    expect(cleanup.mock.calls).toEqual([['first'], ['second']]);
    views.mount(host, view('third'));
    expect(host.textContent).toBe('third');
    views.mount(host, view('fourth'));
    expect(host.textContent).toBe('fourth');
    expect(cleanup.mock.calls).toEqual([['first'], ['second'], ['third']]);
    views.dispose();
    expect(cleanup.mock.calls).toEqual([['first'], ['second'], ['third'], ['fourth']]);
    disposeRoot();
  });

  it('updates stable component props synchronously and disposes the child owner', () => {
    const views = createViewHost();
    const root = document.createElement('div');
    const host = document.createElement('div');
    const disposeRoot = render(() => {
      views.attach(getOwner()!);
      return host;
    }, root);

    views.mountComponent(host, SpeedMenu, { currentSpeed: 1, baseMs: 5000 });
    expect(host.querySelector('[data-speed="1"]')?.getAttribute('aria-checked')).toBe('true');
    views.mountComponent(host, SpeedMenu, { currentSpeed: 2, baseMs: 7000 });
    expect(host.querySelector('[data-speed="2"]')?.getAttribute('aria-checked')).toBe('true');
    expect(host.textContent).toContain('14.0s this step');

    views.clear(host);
    expect(host.childElementCount).toBe(0);
    views.mountComponent(host, SpeedMenu, { currentSpeed: 0.5, baseMs: 4000 });
    expect(host.querySelector('[data-speed="0.5"]')?.getAttribute('aria-checked')).toBe('true');
    views.dispose();
    disposeRoot();
  });

  it('keeps sidebar selection and expansion reactive across navigation updates', () => {
    const views = createViewHost();
    const root = document.createElement('div');
    const host = document.createElement('aside');
    const lesson = (id: string): Lesson => ({
      id,
      title: `Lesson ${id}`,
      subtitle: 'Navigation fixture',
      sources: [],
      steps: [
        { title: 'First step', description: 'First.' },
        { title: 'Second step', description: 'Second.' },
      ],
      render() {
        return undefined;
      },
    });
    const lessons = [lesson('one'), lesson('two')];
    const disposeRoot = render(() => {
      views.attach(getOwner()!);
      return host;
    }, root);
    views.mountComponent(host, Sidebar, {
      track: 'amt',
      lessons,
      collapsed: false,
      activeLessonId: 'one',
      stepIndex: 0,
      dnStatus: 'idle',
      dnSkipped: 0,
    });
    expect(host.querySelector('[data-lesson-id="one"]')?.getAttribute('aria-expanded')).toBe(
      'true',
    );
    const firstNumber = host.querySelector<HTMLElement>(
      '.step-link[aria-current="step"] span',
    );
    expect(firstNumber?.textContent).toBe('1');
    expect(firstNumber?.classList.contains('bg-accent')).toBe(true);
    expect(firstNumber?.classList.contains('text-accentink')).toBe(true);
    expect(firstNumber?.classList.contains('bg-panel')).toBe(false);

    views.mountComponent(host, Sidebar, {
      track: 'amt',
      lessons,
      collapsed: true,
      activeLessonId: 'two',
      stepIndex: 1,
      dnStatus: 'idle',
      dnSkipped: 0,
    });
    expect(host.querySelector('[data-lesson-id="one"]')?.getAttribute('aria-current')).toBeNull();
    expect(host.querySelector('[data-lesson-id="two"]')?.getAttribute('aria-current')).toBe('true');
    expect(host.querySelector('[data-lesson-id="two"]')?.getAttribute('aria-expanded')).toBe(
      'false',
    );
    expect(host.querySelector('.step-list')).toBeNull();
    views.dispose();
    disposeRoot();
  });

  it('aborts owned listeners and cancels deferred callbacks on disposal', () => {
    vi.useFakeTimers();
    try {
      const views = createViewHost();
      const listener = vi.fn();
      const timeout = vi.fn();
      views.listen(document, 'click', listener);
      views.timeout(timeout, 50);
      document.dispatchEvent(new MouseEvent('click'));
      expect(listener).toHaveBeenCalledTimes(1);

      views.dispose();
      document.dispatchEvent(new MouseEvent('click'));
      vi.advanceTimersByTime(100);
      expect(listener).toHaveBeenCalledTimes(1);
      expect(timeout).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
