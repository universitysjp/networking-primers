import { insert, render, type JSX } from '@solidjs/web';
import {
  createComponent,
  createRoot,
  createSignal,
  createStore,
  flush,
  runWithOwner,
  type Component,
  type Owner,
} from 'solid-js';

type EventMap<T> = T extends Window
  ? WindowEventMap
  : T extends Document
    ? DocumentEventMap
    : T extends MediaQueryList
      ? MediaQueryListEventMap
      : T extends HTMLElement
        ? HTMLElementEventMap
        : GlobalEventHandlersEventMap;

/** Owns application listeners, deferred work, and live views inside the shell's Solid root. */
export function createViewHost() {
  const mounted = new Map<
    HTMLElement,
    {
      component?: Component<object>;
      update?: (view: () => JSX.Element) => void;
      updateProps?: (props: object) => void;
      dispose: () => void;
    }
  >();
  const controller = new AbortController();
  const timeouts = new Set<number>();
  const cleanups = new Set<() => void>();
  let disposed = false;
  let owner: Owner | null = null;

  function attach(rootOwner: Owner): void {
    if (disposed) return;
    owner = rootOwner;
  }

  function own(cleanup: () => void): () => void {
    if (disposed) {
      cleanup();
      return () => {};
    }
    cleanups.add(cleanup);
    return () => cleanups.delete(cleanup);
  }

  function listen<
    T extends Window | Document | HTMLElement | MediaQueryList,
    K extends keyof EventMap<T>,
  >(
    target: T,
    type: K,
    listener: (this: T, event: EventMap<T>[K]) => unknown,
    options?: Omit<AddEventListenerOptions, 'signal'>,
  ): void {
    if (disposed) return;
    target.addEventListener(type as string, listener as EventListener, {
      ...options,
      signal: controller.signal,
    });
  }

  function timeout(callback: () => void, delay: number): number {
    if (disposed) return 0;
    const id = window.setTimeout(() => {
      timeouts.delete(id);
      if (!disposed) callback();
    }, delay);
    timeouts.add(id);
    return id;
  }

  function clear(element: HTMLElement): void {
    const view = mounted.get(element);
    view?.dispose();
    mounted.delete(element);
    if (!owner) element.replaceChildren();
  }

  return {
    get disposed(): boolean {
      return disposed;
    },
    attach,
    mount(element: HTMLElement, view: () => JSX.Element): void {
      if (disposed) return;
      const current = mounted.get(element);
      if (current?.update) {
        current.update(view);
        return;
      }
      clear(element);
      if (owner) {
        const [getView, setView] = createSignal({ render: view });
        let disposeRoot = () => {};
        runWithOwner(owner, () => {
          createRoot((dispose) => {
            disposeRoot = dispose;
            insert(element, () => getView().render());
          });
        });
        mounted.set(element, {
          update(next) {
            setView({ render: next });
            flush();
          },
          dispose() {
            setView({ render: () => null });
            flush();
            disposeRoot();
          },
        });
      } else {
        mounted.set(element, { dispose: render(view, element) });
      }
    },
    mountComponent<P extends object>(element: HTMLElement, component: Component<P>, props: P): void {
      if (disposed) return;
      const current = mounted.get(element);
      if (current?.component === component && current.updateProps) {
        current.updateProps(props);
        flush();
        return;
      }
      clear(element);
      if (owner) {
        runWithOwner(owner, () => {
          createRoot((dispose) => {
            const [state, setState] = createStore<Record<string, unknown>>(
              props as Record<string, unknown>,
            );
            insert(element, createComponent(component, state as P));
            mounted.set(element, {
              component: component as Component<object>,
              updateProps: (next) =>
                setState((draft) => Object.assign(draft, next)),
              dispose: () => {
                dispose();
                element.replaceChildren();
              },
            });
          });
        });
      } else {
        mounted.set(element, {
          component: component as Component<object>,
          dispose: render(() => createComponent(component, props), element),
        });
      }
    },
    listen,
    own,
    timeout,
    clear,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      controller.abort();
      for (const id of timeouts) window.clearTimeout(id);
      timeouts.clear();
      for (const element of Array.from(mounted.keys())) clear(element);
      for (const cleanup of Array.from(cleanups).reverse()) cleanup();
      cleanups.clear();
    },
  };
}
