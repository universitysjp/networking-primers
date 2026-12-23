import { definePrimitive } from '@ui-sdk/core';
import { applyRenderAttrs, attrs, bind, releaseAttrs } from '@ui-sdk/core/renderer';
import { icon } from '../../icons';

export type ZoomAction = 'in' | 'out' | 'fit';
export type ZoomMode = 'map' | 'diagram';

type ZoomOptions = {
  mode: ZoomMode;
  onZoom: (action: ZoomAction) => void;
};

const zoomControlsPrimitive = definePrimitive({
  name: 'zoom-controls',
  options: { mode: 'string', onZoom: 'callback' },
  state: ({ mode }: ZoomOptions) => ({
    groupLabel: mode === 'map' ? 'Map zoom' : 'Diagram zoom',
    fitLabel: mode === 'map' ? 'Fit network and resume tracking' : 'Fit diagram',
  }),
  api: (context) => ({
    zoom(action: ZoomAction) {
      context.options().onZoom(action);
    },
  }),
  slots: (slot) => ({
    root: slot({
      role: 'group',
      attrs: (state) => ({
        class: 'map-tools absolute right-2 top-2 flex',
        'aria-label': state.groupLabel,
      }),
    }),
    out: slot({
      role: 'button',
      focus: 'native',
      attrs: () => ({
        type: 'button',
        'data-zoom': 'out',
        title: 'Zoom out',
        'aria-label': 'Zoom out',
      }),
      press: ({ api }) => api.zoom('out'),
    }),
    fit: slot({
      role: 'button',
      focus: 'native',
      attrs: (state) => ({
        type: 'button',
        'data-zoom': 'fit',
        title: state.fitLabel,
        'aria-label': state.fitLabel,
      }),
      press: ({ api }) => api.zoom('fit'),
    }),
    in: slot({
      role: 'button',
      focus: 'native',
      attrs: () => ({
        type: 'button',
        'data-zoom': 'in',
        title: 'Zoom in',
        'aria-label': 'Zoom in',
      }),
      press: ({ api }) => api.zoom('in'),
    }),
  }),
});

export function zoomControls(mode: ZoomMode): string {
  const fit = mode === 'map' ? 'Fit network and resume tracking' : 'Fit diagram';
  return `<div class="map-tools absolute right-2 top-2 flex" role="group" aria-label="${mode === 'map' ? 'Map' : 'Diagram'} zoom">
    <button type="button" data-zoom="out" title="Zoom out" aria-label="Zoom out">−</button>
    <button type="button" data-zoom="fit" title="${fit}" aria-label="${fit}">${icon('maximize', 13)}</button>
    <button type="button" data-zoom="in" title="Zoom in" aria-label="Zoom in">+</button>
  </div>`;
}

let serial = 0;

export function mountZoomControls(
  host: HTMLElement,
  mode: ZoomMode,
  onZoom: (action: ZoomAction) => void,
) {
  const root = host.matches('.map-tools') ? host : host.querySelector<HTMLElement>('.map-tools');
  const instance = zoomControlsPrimitive({ id: `zoom-controls-${++serial}`, mode, onZoom });
  const renderers: Array<() => void> = [];
  const cleanups: Array<() => void> = [];
  const mountPart = (slot: 'root' | 'out' | 'fit' | 'in', element: HTMLElement | null) => {
    if (!element) return;
    const part = instance.part(slot);
    const render = () => applyRenderAttrs(element, attrs(part), 'zoom');
    render();
    renderers.push(render);
    const unbind = bind(part, element);
    cleanups.push(() => {
      unbind();
      releaseAttrs(element, 'zoom');
    });
  };
  mountPart('root', root);
  mountPart('out', root?.querySelector<HTMLButtonElement>('[data-zoom="out"]') ?? null);
  mountPart('fit', root?.querySelector<HTMLButtonElement>('[data-zoom="fit"]') ?? null);
  mountPart('in', root?.querySelector<HTMLButtonElement>('[data-zoom="in"]') ?? null);
  const unsubscribe = instance.subscribe(() => renderers.forEach((render) => render()));
  return {
    destroy() {
      unsubscribe();
      for (const cleanup of cleanups) cleanup();
      instance.destroy();
    },
  };
}
