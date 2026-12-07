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
  let city = text(cf?.["city"]) ?? header("cf-ipcity");
  if (city) { try { city = decodeURIComponent(city); } catch { /* keep the raw value */ } }
  const countryCode = text(cf?.["country"]) ?? header("cf-ipcountry");
  const latitude = cf?.["latitude"] ?? header("cf-iplatitude");
  const longitude = cf?.["longitude"] ?? header("cf-iplongitude");
  if (!countryCode && latitude == null) return null;
  return { city, countryCode, latitude, longitude };
}

/** Drops a pin for a new member. Never throws: a missing pin must not fail a sign-up. */
export async function dropFanPin(onMap: boolean, typedCountry: string) {
  try {
    const countries = countryCentroids.map(([code, name, latitude, longitude]) => ({ code, name, latitude, longitude }));
    const pin = choosePin({ onMap, detected: onMap ? detectLocation() : null, typedCountry, countries });
    if (!pin) return;
    // Visitors have no write access to pins; the server adds exactly one, built only from validated values.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("fan_pins").insert(pin);
    if (error) console.error("Fan pin was not saved:", error.message);
  } catch (error) {
    console.error("Fan pin was not saved:", error);
  }
}
