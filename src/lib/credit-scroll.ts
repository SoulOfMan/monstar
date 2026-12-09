export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** How strongly a card is lit: the artist at the current scroll position is fully visible. */
export function creditFocus(index: number, progress: number, count: number) {
  if (count <= 1) return 1;
  const position = clamp01(progress) * (count - 1);
  return 1 - clamp01(Math.abs(index - position));
}

/** One vertical pixel per horizontal pixel, with a short settle before the next section. */
export function creditTrackHeight(stageHeight: number, travel: number, viewportHeight: number) {
  return stageHeight + Math.max(0, travel) + viewportHeight * 0.25;
}
