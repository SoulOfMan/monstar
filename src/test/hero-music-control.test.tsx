import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HeroMusic, HOME_MUSIC_CONTROL_DELAY_MS } from "@/components/site/hero-music";

vi.mock("@/lib/site-query", () => ({
  useSite: () => ({
    heroMusicUrl: "https://example.com/monstar-music/hero/track.mp3",
    text: (key: string) => key === "hero_music_mute" ? "Mute music" : "Play music",
  }),
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("starts the home track on scroll without a separate click", async () => {
  render(<HeroMusic delayControl />);
  await act(async () => { await Promise.resolve(); });
  const play = vi.mocked(HTMLMediaElement.prototype.play);
  play.mockClear();
  fireEvent.scroll(window);
  expect(play).toHaveBeenCalled();
});

it("shows the home sound button only after eight seconds of playback", () => {
  render(<HeroMusic delayControl />);
  const audio = screen.getByTestId("hero-music-audio");
  expect(screen.queryByTestId("hero-music-toggle")).not.toBeInTheDocument();
  fireEvent(audio, new Event("playing"));
  act(() => { vi.advanceTimersByTime(HOME_MUSIC_CONTROL_DELAY_MS - 1); });
  expect(screen.queryByTestId("hero-music-toggle")).not.toBeInTheDocument();
  act(() => { vi.advanceTimersByTime(1); });
  expect(screen.getByTestId("hero-music-toggle")).toBeInTheDocument();
});

it("does not count paused time toward the sound button delay", () => {
  render(<HeroMusic delayControl />);
  const audio = screen.getByTestId("hero-music-audio");
  fireEvent(audio, new Event("playing"));
  act(() => { vi.advanceTimersByTime(2000); });
  fireEvent(audio, new Event("pause"));
  act(() => { vi.advanceTimersByTime(10000); });
  expect(screen.queryByTestId("hero-music-toggle")).not.toBeInTheDocument();
  fireEvent(audio, new Event("playing"));
  act(() => { vi.advanceTimersByTime(HOME_MUSIC_CONTROL_DELAY_MS - 2000); });
  expect(screen.getByTestId("hero-music-toggle")).toBeInTheDocument();
});
