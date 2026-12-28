import search from '@phosphor-icons/core/regular/magnifying-glass.svg?raw';
import panelLeft from '@phosphor-icons/core/regular/sidebar-simple.svg?raw';
import maximize from '@phosphor-icons/core/regular/corners-out.svg?raw';
import fullscreen from '@phosphor-icons/core/regular/arrows-out.svg?raw';
import keyboard from '@phosphor-icons/core/regular/keyboard.svg?raw';
import sun from '@phosphor-icons/core/regular/sun.svg?raw';
import moon from '@phosphor-icons/core/regular/moon.svg?raw';
import play from '@phosphor-icons/core/regular/play.svg?raw';
import pause from '@phosphor-icons/core/regular/pause.svg?raw';
import prev from '@phosphor-icons/core/regular/skip-back.svg?raw';
import next from '@phosphor-icons/core/regular/skip-forward.svg?raw';
import reset from '@phosphor-icons/core/regular/arrows-counter-clockwise.svg?raw';
import chevronDown from '@phosphor-icons/core/regular/caret-down.svg?raw';
import chevronRight from '@phosphor-icons/core/regular/caret-right.svg?raw';
import arrowRight from '@phosphor-icons/core/regular/arrow-right.svg?raw';
import x from '@phosphor-icons/core/regular/x.svg?raw';
import check from '@phosphor-icons/core/regular/check.svg?raw';
import file from '@phosphor-icons/core/regular/file-text.svg?raw';
import lock from '@phosphor-icons/core/regular/lock.svg?raw';
import network from '@phosphor-icons/core/regular/tree-structure.svg?raw';
import list from '@phosphor-icons/core/regular/list-bullets.svg?raw';
import motion from '@phosphor-icons/core/regular/waveform.svg?raw';
import info from '@phosphor-icons/core/regular/info.svg?raw';
import layers from '@phosphor-icons/core/regular/stack.svg?raw';
import clock from '@phosphor-icons/core/regular/clock.svg?raw';
import arrowUpRight from '@phosphor-icons/core/regular/arrow-up-right.svg?raw';
import steps from '@phosphor-icons/core/regular/steps.svg?raw';
import circle from '@phosphor-icons/core/regular/circle.svg?raw';
import spark from '@phosphor-icons/core/regular/sparkle.svg?raw';

// These are the interface icons used by the lesson shell. Diagrams retain
// their own domain-specific illustration primitives.
const ICONS: Record<string, string> = {
  search,
  panelLeft,
  maximize,
  fullscreen,
  keyboard,
  sun,
  moon,
  play,
  pause,
  prev,
  next,
  reset,
  chevronDown,
  chevronRight,
  arrowRight,
  x,
  check,
  file,
  lock,
  network,
  list,
  motion,
  info,
  layers,
  clock,
  arrowUpRight,
  steps,
  circle,
  spark,
};

export type IconName = keyof typeof ICONS;

export function icon(name: IconName, size = 16, className = ''): string {
  const svg = ICONS[name] ?? circle;
  return svg.replace(
    '<svg ',
    `<svg class="icon ${className}" width="${size}" height="${size}" aria-hidden="true" focusable="false" `,
  );
}
