// A download's preview is a short snippet, not the whole track: the admin picks where it starts and the browser cuts it before upload.
export const SNIPPET_SECONDS = 40;
/** The longest track the admin's browser is asked to open for cutting. */
export const SNIPPET_SOURCE_MAX_BYTES = 200 * 1024 * 1024;
const SNIPPET_RATE = 44100;
const FADE_SECONDS = 0.6;

/** The part of a track that becomes its preview: at most 40 seconds, kept inside the track. */
export function snippetRange(duration: number, start: number) {
  const length = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const latest = Math.max(0, length - SNIPPET_SECONDS);
  const from = Math.min(latest, Math.max(0, Number.isFinite(start) ? start : 0));
  return { start: from, end: Math.min(length, from + SNIPPET_SECONDS), whole: length <= SNIPPET_SECONDS };
}

/** Writes the chosen frames as a 16-bit WAV file, easing the last moments out so a cut snippet does not stop abruptly. */
export function encodeWav(channels: ArrayLike<number>[], sampleRate: number, from: number, to: number, fadeOut = true) {
  const count = Math.max(1, Math.min(2, channels.length));
  const frames = Math.max(0, to - from);
  const fade = fadeOut ? Math.min(frames, Math.round(FADE_SECONDS * sampleRate)) : 0;
  const view = new DataView(new ArrayBuffer(44 + frames * count * 2));
  const text = (offset: number, value: string) => { for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i)); };
  text(0, "RIFF"); view.setUint32(4, 36 + frames * count * 2, true); text(8, "WAVE");
  text(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, count, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * count * 2, true); view.setUint16(32, count * 2, true); view.setUint16(34, 16, true);
  text(36, "data"); view.setUint32(40, frames * count * 2, true);
  for (let frame = 0; frame < frames; frame += 1) {
    const left = frames - frame;
    const gain = left <= fade ? left / fade : 1;
    for (let channel = 0; channel < count; channel += 1) {
      const sample = Math.max(-1, Math.min(1, (channels[channel]?.[from + frame] ?? 0) * gain));
      view.setInt16(44 + (frame * count + channel) * 2, Math.round(sample * 32767), true);
    }
  }
  return view.buffer;
}

type AudioWindow = { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext };

/** Cuts the 40-second preview out of the chosen track in the browser. A track that is already short enough is kept as it is. Null when the browser cannot read the audio. */
export async function cutSnippet(file: File, start: number): Promise<File | null> {
  try {
    const view = window as unknown as AudioWindow;
    const Offline = view.OfflineAudioContext ?? view.webkitOfflineAudioContext;
    if (!Offline) return null;
    const buffer = await new Offline(2, 1, SNIPPET_RATE).decodeAudioData(await file.arrayBuffer());
    const range = snippetRange(buffer.duration, start);
    if (range.whole) return file;
    const channels = Array.from({ length: Math.min(2, buffer.numberOfChannels) }, (_, index) => buffer.getChannelData(index));
    const from = Math.round(range.start * buffer.sampleRate);
    const to = Math.min(buffer.length, from + Math.round(SNIPPET_SECONDS * buffer.sampleRate));
    const name = `${file.name.replace(/\.[^.]+$/, "").slice(0, 120) || "preview"}-snippet.wav`;
    return new File([encodeWav(channels, buffer.sampleRate, from, to, to < buffer.length)], name, { type: "audio/wav" });
  } catch {
    return null;
  }
}
