// Pure maths behind the before/after player's waveform and spectrum, kept apart from the canvas so it can be tested.

/**
 * Loudness (RMS) of each of `count` equal slices of a track, taking the louder channel. Loudness shows a song's shape
 * where raw peaks of a finished master would draw a solid block. `stride` skips samples for speed.
 */
export function levelsFrom(channels: ArrayLike<number>[], count: number, stride = 1) {
  const levels = new Float32Array(count);
  const length = Math.max(0, ...channels.map((channel) => channel.length));
  if (length === 0) return levels;
  const size = length / count;
  for (const channel of channels) {
    for (let i = 0; i < count; i += 1) {
      const end = Math.min(channel.length, Math.max(Math.floor(i * size) + 1, Math.floor((i + 1) * size)));
      let sum = 0;
      let seen = 0;
      for (let j = Math.floor(i * size); j < end; j += stride) {
        const value = channel[j] ?? 0;
        sum += value * value;
        seen += 1;
      }
      const level = seen ? Math.sqrt(sum / seen) : 0;
      if (level > (levels[i] ?? 0)) levels[i] = level;
    }
  }
  return levels;
}

/** Loudest value in the part of `peaks` that falls in column `index` of `columns`. */
export function peakAt(peaks: Float32Array, index: number, columns: number) {
  const from = Math.floor((index / columns) * peaks.length);
  const to = Math.max(from + 1, Math.floor(((index + 1) / columns) * peaks.length));
  let max = 0;
  for (let i = from; i < to && i < peaks.length; i += 1) max = Math.max(max, peaks[i] ?? 0);
  return max;
}

export const SPECTRUM_LOW = 40;
export const SPECTRUM_HIGH = 16000;

/** Where a frequency sits across the spectrum, 0 to 1, on the logarithmic scale ears work on. */
export function frequencyPosition(hz: number) {
  return Math.log(hz / SPECTRUM_LOW) / Math.log(SPECTRUM_HIGH / SPECTRUM_LOW);
}

/** The analyser bins each of `bars` covers, spaced evenly on the logarithmic scale; every bar covers at least one bin. */
export function spectrumBands(bars: number, sampleRate: number, binCount: number) {
  const hzPerBin = sampleRate / 2 / binCount;
  const edge = (i: number) => SPECTRUM_LOW * (SPECTRUM_HIGH / SPECTRUM_LOW) ** (i / bars);
  return Array.from({ length: bars }, (_, i) => {
    const from = Math.min(binCount - 1, Math.floor(edge(i) / hzPerBin));
    const to = Math.min(binCount, Math.max(from + 1, Math.ceil(edge(i + 1) / hzPerBin)));
    return { from, to };
  });
}
