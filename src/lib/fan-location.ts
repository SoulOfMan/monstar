// Rules for turning a visitor's approximate location into a public pin. Pure functions: no personal data in or out.

export type DetectedLocation = { city: string | null; countryCode: string | null; latitude: unknown; longitude: unknown };
export type Country = { code: string; name: string; latitude: number; longitude: number };
export type FanPin = { city: string | null; country: string; country_code: string; latitude: number; longitude: number };
export type PinGroup = FanPin & { count: number };

/** One decimal place is roughly 10 km: city level, never a street or a home. */
export function toCoordinate(value: unknown, limit: number): number | null {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof number !== "number" || !Number.isFinite(number) || Math.abs(number) > limit) return null;
  return Math.round(number * 10) / 10;
}

export function choosePin(input: { onMap: boolean; detected: DetectedLocation | null; typedCountry: string; countries: readonly Country[] }): FanPin | null {
  if (!input.onMap) return null;
  const detected = input.detected;
  const detectedCountry = input.countries.find((country) => country.code === detected?.countryCode?.toUpperCase());
  const latitude = toCoordinate(detected?.latitude, 90);
  const longitude = toCoordinate(detected?.longitude, 180);
  if (detected && detectedCountry && latitude !== null && longitude !== null) {
    const city = detected.city?.trim().slice(0, 120) || null;
    return { city, country: detectedCountry.name, country_code: detectedCountry.code, latitude, longitude };
  }
  // No city known: fall back to the middle of the detected country, then of the country the person typed.
  const typed = input.typedCountry.trim().toLowerCase();
  const country = detectedCountry ?? (typed ? input.countries.find((item) => item.name.toLowerCase() === typed || item.code.toLowerCase() === typed) : undefined);
  if (!country) return null;
  return { city: null, country: country.name, country_code: country.code, latitude: country.latitude, longitude: country.longitude };
}

/** Pins at the same rounded spot become one marker with a count. */
export function groupPins(pins: readonly FanPin[]): PinGroup[] {
  const groups = new Map<string, PinGroup>();
  for (const pin of pins) {
    const key = `${pin.latitude},${pin.longitude}`;
    const group = groups.get(key);
    if (group) {
      group.count += 1;
      if (!group.city && pin.city) group.city = pin.city;
    } else groups.set(key, { ...pin, count: 1 });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

export function placeName(pin: { city: string | null; country: string }) {
  return pin.city ? `${pin.city}, ${pin.country}` : pin.country;
}
