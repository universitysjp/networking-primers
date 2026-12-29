// Distance is measured on the fitted stage, before any manual zoom.
// Apply the player's speed multiplier to the clock, never to the path.
export function travelMs(pixels: number): number {
  return (1000 * pixels) / 110;
}
