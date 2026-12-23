import { bindLayer, definePrimitive, position } from '@ui-sdk/core';
import { applyRenderAttrs, attrs, bind, releaseAttrs } from '@ui-sdk/core/renderer';
import { esc } from '../../util';

type Copy = { title: string; description: string };
type Mode = 'hover' | 'focus' | 'pinned' | null;

function inspectable(name: string) {
  return definePrimitive({
    name,
    options: { title: 'string', description: 'string', tooltipId: 'string' },
    state: ({ title, description, tooltipId }: Copy & { tooltipId: string }) => ({
      title,
      description,
      tooltipId,
      mode: null as Mode,
    }),
    api: ({ store }) => ({
      describe: (copy: Copy) => store.set(copy),
      show(mode: Mode) {
        if (!mode || store.get().mode !== 'pinned') store.set({ mode });
      },
      leave(mode: Mode) {
        if (store.get().mode === mode) store.set({ mode: null });
      },
      toggle: () => store.set({ mode: store.get().mode === 'pinned' ? null : 'pinned' }),
    }),
    slots: (slot) => ({
      root: slot({
        role: 'button',
        focus: 'tab-stop',
        attrs: ({ title, mode, description, tooltipId }) => ({
          tabindex: '0',
          'aria-label': title,
          'aria-description': mode ? undefined : description,
          'aria-describedby': mode ? tooltipId : undefined,
          'data-open': mode ?? undefined,
          'aria-pressed': String(mode === 'pinned'),
        }),
        on: {
          pointerenter(event, { api }) {
            if (!event.buttons && event.pointerType !== 'touch') api.show('hover');
          },
          pointerleave: (_, { api }) => api.leave('hover'),
          focus(event, { api }) {
            if ((event.target as Element).matches(':focus-visible')) api.show('focus');
          },
          blur: (_, { api }) => api.show(null),
        },
        press: ({ api }) => api.toggle(),
      }),
    }),
  });
}

const diagramElement = inspectable('network-diagram');
const components = new Map<string, typeof diagramElement>();
type Instance = ReturnType<typeof diagramElement>;
const mounted = new WeakMap<SVGElement, Instance>();
let serial = 0;

// String renderers compose the SVG first. Instantiate only once the host has parsed it.
export function defineElement(name: string) {
  components.set(name, inspectable(name));
  return ({ id, title, description }: Copy & { id: string }) => ({
    wrap(svg: string, attrs: Record<string, string>) {
      const attributes = Object.entries(attrs)
        .map(([key, value]) => `${key}="${esc(value)}"`)
        .join(' ');
      return `<g ${attributes} data-inspect="${esc(name)}" data-key="${esc(id)}" data-title="${esc(title)}" data-description="${esc(description)}">${svg}</g>`;
    },
  });
}

export function updateElement(element: SVGElement, title: string, description: string) {
  mounted.get(element)?.api.describe({ title, description });
}

export function mountInspection(host: HTMLElement) {
  const tooltip = document.createElement('div');
  tooltip.id = `network-tip-${++serial}`;
  tooltip.className = 'network-tip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;
  const title = document.createElement('strong');
  const body = document.createElement('span');
  tooltip.append(title, body);
  (host.closest('.shell') ?? document.body).append(tooltip);

  let active: SVGElement | undefined;
  let detach: (() => void) | undefined;
  let suppressHover = false;
  function dismiss() {
    if (active) mounted.get(active)?.api.show(null);
  }
  function refresh() {
    if (!active) return;
    const copy = mounted.get(active)!.get();
    if (!copy.description || active.style.display === 'none') return dismiss();
    title.textContent = copy.title;
    body.textContent = copy.description;
  }
  function sync(el: SVGElement, instance: Instance) {
    const { mode } = instance.get();
    if (active === el) {
      if (mode) return refresh();
      detach?.();
      detach = undefined;
      active = undefined;
      tooltip.hidden = true;
    } else if (mode) {
      // A passing packet or a moving camera must not replace a pinned explanation.
      if (mode === 'hover' && (suppressHover || active?.dataset.open === 'pinned')) {
        instance.api.leave('hover');
        return;
      }
      dismiss();
      active = el;
      refresh();
      if (!active) return;
      tooltip.hidden = false;
      const close = bindLayer(tooltip, {
        topLayer: true,
        closeOnBlur: true,
        contains: (target) => el.contains(target),
        onDismiss: dismiss,
      });
      const stop = position(el, tooltip, { side: 'top', align: 'center', sideOffset: 9 }, dismiss);
      detach = () => {
        stop();
        close();
      };
    }
  }
  const cleanups = Array.from(host.querySelectorAll<SVGElement>('[data-inspect]'), (el) => {
    const factory = components.get(el.dataset.inspect!) ?? diagramElement;
    const instance = factory({
      id: `network-${++serial}`,
      tooltipId: tooltip.id,
      title: el.dataset.title ?? '',
      description: el.dataset.description ?? '',
    });
    mounted.set(el, instance);
    // The DOM adapter types the host as HTML; focusable SVG groups use the same
    // attribute and event bindings, without an HTML wrapper inside the SVG.
    const target = el as unknown as HTMLElement;
    const part = instance.part('root');
    const render = () => applyRenderAttrs(target, attrs(part), 'inspection');
    render();
    const unbind = bind(part, target);
    const unsubscribe = instance.subscribe(() => {
      render();
      sync(el, instance);
    });
    return () => {
      unsubscribe();
      unbind();
      releaseAttrs(target, 'inspection');
      mounted.delete(el);
      instance.destroy();
    };
  });
  return {
    dismiss,
    refresh,
    setPanning(value: boolean) {
      suppressHover = value;
      if (value) dismiss();
    },
    destroy() {
      dismiss();
      cleanups.forEach((cleanup) => cleanup());
      tooltip.remove();
    },
  };
}
