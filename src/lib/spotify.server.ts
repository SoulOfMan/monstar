import { isSpotifyImage, spotifyArtistUrl } from "./spotify";

/** Title and picture of a Spotify page from Spotify's public embed lookup (no key needed); null when Spotify has no answer. */
export async function fetchSpotifyCard(url: string) {
  try {
    const response = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) return null;
    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null) return null;
    const { title, thumbnail_url: image } = body as { title?: unknown; thumbnail_url?: unknown };
    if (typeof image !== "string" || image.length > 500 || !isSpotifyImage(image)) return null;
    return { name: typeof title === "string" ? title.slice(0, 160) : "", image };
  } catch {
    return null;
  }
}

export const fetchSpotifyArtist = (artistId: string) => fetchSpotifyCard(spotifyArtistUrl(artistId));
