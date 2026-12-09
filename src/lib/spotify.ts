// Rules for the Spotify link on a credit. Only artist pages are accepted, and only Spotify's own image hosts for the photo.
const artistLink = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?artist\/([A-Za-z0-9]{22})(?:[/?#].*)?$/i;

/** The artist id from a Spotify artist page address, or null when the address is anything else. */
export function spotifyArtistId(link: string) {
  return artistLink.exec(link.trim())?.[1] ?? null;
}

/** The short, tracking-free address stored for an artist. */
export const spotifyArtistUrl = (artistId: string) => `https://open.spotify.com/artist/${artistId}`;

export function isSpotifyImage(url: string) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && (hostname.endsWith(".spotifycdn.com") || hostname.endsWith(".scdn.co"));
  } catch {
    return false;
  }
}

const releaseLink = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(album|track)\/([A-Za-z0-9]{22})(?:[/?#].*)?$/i;

/** The short, tracking-free address of a song, EP or album on Spotify, or null when the address is anything else. */
export function spotifyReleaseUrl(link: string) {
  const match = releaseLink.exec(link.trim());
  return match?.[1] && match[2] ? `https://open.spotify.com/${match[1].toLowerCase()}/${match[2]}` : null;
}
