import { getRequest } from "@tanstack/react-start/server";
import { countryCentroids } from "./country-centroids.server";
import { choosePin, type DetectedLocation } from "./fan-location";

const text = (value: unknown) => (typeof value === "string" && value.trim() !== "" ? value : null);

// The hosting attaches an approximate location to each visit, either on the request object or as headers.
// It is read here on the server, so a visitor cannot choose where their pin lands.
function detectLocation(): DetectedLocation | null {
  const request = getRequest();
  const cf = (request as unknown as { cf?: Record<string, unknown> }).cf;
  const header = (name: string) => request.headers.get(name);
  // Cloudflare and Vercel name these headers differently; whichever the host sends is used.
  const either = (name: string) => header(`cf-ip${name}`) ?? header(`x-vercel-ip-${name}`);
  let city = text(cf?.["city"]) ?? either("city");
  if (city) { try { city = decodeURIComponent(city); } catch { /* keep the raw value */ } }
  const countryCode = text(cf?.["country"]) ?? either("country");
  const latitude = cf?.["latitude"] ?? either("latitude");
  const longitude = cf?.["longitude"] ?? either("longitude");
  if (!countryCode && latitude == null) return null;
  return { city, countryCode, latitude, longitude };
}

/** Chooses a new member's map spot from the visit's approximate location. Never throws: no spot must not fail a sign-up. */
export function pickFanPin(onMap: boolean, typedCountry: string) {
  try {
    const countries = countryCentroids.map(([code, name, latitude, longitude]) => ({ code, name, latitude, longitude }));
    return choosePin({ onMap, detected: onMap ? detectLocation() : null, typedCountry, countries });
  } catch (error) {
    console.error("Fan pin was not chosen:", error);
    return null;
  }
}
