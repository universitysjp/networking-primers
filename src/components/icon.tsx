import { icon, type IconName } from '../icons';

/** Phosphor icon markup is bundled at build time and never contains user input. */
export function Icon(props: { name: IconName; size?: number; class?: string; hidden?: boolean }) {
  return (
    <span
      class={`inline-flex shrink-0 ${props.class ?? ''}`}
      aria-hidden={props.hidden ? 'true' : undefined}
      innerHTML={icon(props.name, props.size)}
    />
  );
}
