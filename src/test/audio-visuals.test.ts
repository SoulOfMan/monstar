import { describe, expect, it } from "vitest";
import { frequencyPosition, peakAt, levelsFrom, spectrumBands } from "@/lib/audio-visuals";

describe("before/after player visuals", () => {
  it("measures the loudness of each slice and keeps the louder channel", () => {
    const left = [0.5, -0.5, 0, 0, 0.1, 0.1, 0, 0];
    const right = [0, 0, 0, 0, -0.8, 0.8, 0, 0];
    expect(Array.from(levelsFrom([left, right], 4)).map((value) => Math.round(value * 10) / 10)).toEqual([0.5, 0, 0.8, 0]);
    expect(Array.from(levelsFrom([], 3))).toEqual([0, 0, 0]);
  });
  it("draws fewer columns than peaks without losing the loudest moment", () => {
    const peaks = Float32Array.from([0.1, 0.8, 0.2, 0.3]);
    expect(peakAt(peaks, 0, 2)).toBeCloseTo(0.8);
    expect(peakAt(peaks, 1, 2)).toBeCloseTo(0.3);
  });
  it("spreads spectrum bars over the audible range with no empty bar", () => {
    const bands = spectrumBands(48, 48000, 1024);
    expect(bands).toHaveLength(48);
    expect(bands.every((band) => band.to > band.from && band.to <= 1024)).toBe(true);
    expect(bands[47]?.to).toBeGreaterThan(bands[0]?.to ?? 0);
    expect(frequencyPosition(40)).toBeCloseTo(0);
    expect(frequencyPosition(16000)).toBeCloseTo(1);
  });
});
