import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

const dnFixture = vi.hoisted(() => {
  const state = { cleanupCount: 0 };
  const lesson = {
    id: 'test-dn',
    title: 'Test DN lesson',
    subtitle: 'Navigation fixture',
    sources: ['navigation integration fixture'],
    steps: [
      { title: 'DN overview', description: 'Overview state.' },
      { title: 'DN detail', description: 'Detail state.' },
      { title: 'DN validation', description: 'Validation state.' },
    ],
    render(host: HTMLElement, stepIndex: number) {
      host.textContent = `DN step ${stepIndex}`;
      return () => {
        state.cleanupCount += 1;
      };
    },
  };
  return { lesson, state };
});

vi.mock('../src/app/load-dn', () => ({
  loadDnModule: async () => ({ lessons: [dnFixture.lesson] }),
}));

afterEach(async () => {
  await new Promise((resolve) => setTimeout(resolve, 20));
  window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }));
  localStorage.clear();
});

async function waitFor(predicate: () => boolean): Promise<void> {
  const deadline = Date.now() + 3000;
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error('Timed out waiting for navigation state');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe('browser hash navigation between tracks', () => {
  it('keeps each track position and cleans up the departing lesson renderer', async () => {
    document.body.innerHTML = '<div id="app"></div>';
    localStorage.clear();
    dnFixture.state.cleanupCount = 0;
    window.history.replaceState(null, '', '#/amt/2g/3');
    vi.resetModules();
    await import('../src/app/main');

    await waitFor(() => document.querySelector('#hud-category')?.textContent === '2G');
    expect(document.querySelector('#hud-step')?.textContent).toBe('04 / 15');

    window.location.hash = '#/dn/test-dn/2';
    await waitFor(() => document.querySelector('#hud-category')?.textContent === 'DN');
    await waitFor(() => document.querySelector('#hud-step')?.textContent === '03 / 03');
    expect(document.querySelector('#diagram-host')?.textContent).toContain(
      'No map for this lesson',
    );
    document.querySelector<HTMLButtonElement>('#view-tab-diagram')?.click();
    expect(document.querySelector('#diagram-host')?.textContent).toBe('DN step 2');
    document.querySelector<HTMLButtonElement>('#stage-focus-btn')?.click();
    expect(document.querySelector('#shell')?.classList.contains('is-focus')).toBe(true);

    window.location.hash = '#/amt/2g/5';
    await waitFor(() => document.querySelector('#hud-category')?.textContent === '2G');
    await waitFor(() => document.querySelector('#hud-step')?.textContent === '06 / 15');
    expect(dnFixture.state.cleanupCount).toBeGreaterThan(0);
    expect(document.querySelector('#shell')?.classList.contains('is-focus')).toBe(false);

    document.querySelector<HTMLButtonElement>('[data-track-tab="dn"]')?.click();
    await waitFor(() => document.querySelector('#hud-category')?.textContent === 'DN');
    await waitFor(() => document.querySelector('#hud-step')?.textContent === '03 / 03');
    expect(window.location.hash).toBe('#/dn/test-dn/2');

    const cachedPageHide = new Event('pagehide');
    Object.defineProperty(cachedPageHide, 'persisted', { value: true });
    window.dispatchEvent(cachedPageHide);
    window.location.hash = '#/amt/2g/4';
    await waitFor(() => document.querySelector('#hud-category')?.textContent === '2G');
    expect(document.querySelector('#hud-step')?.textContent).toBe('05 / 15');
  });
});
