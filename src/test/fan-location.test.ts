import { describe, expect, it } from "vitest";
import { choosePin, groupPins, toCoordinate } from "@/lib/fan-location";

const countries = [
  { code: "NG", name: "Nigeria", latitude: 9.6, longitude: 8.1 },
  { code: "GB", name: "United Kingdom", latitude: 54.2, longitude: -2.9 },
];
const lagos = { city: "Lagos", countryCode: "NG", latitude: "6.45407", longitude: "3.39467" };

describe("Fan map pins", () => {
  it("rounds a detected location to city level", () => {
    expect(choosePin({ onMap: true, detected: lagos, typedCountry: "", countries }))
      .toEqual({ city: "Lagos", country: "Nigeria", country_code: "NG", latitude: 6.5, longitude: 3.4 });
  });

  it("adds no pin when the person opts out", () => {
    expect(choosePin({ onMap: false, detected: lagos, typedCountry: "Nigeria", countries })).toBeNull();
  });

  it("rejects coordinates outside the valid range", () => {
    expect(toCoordinate(91, 90)).toBeNull();
    expect(toCoordinate("-181", 180)).toBeNull();
    expect(toCoordinate("not a number", 90)).toBeNull();
    expect(choosePin({ onMap: true, detected: { ...lagos, countryCode: null, latitude: 123 }, typedCountry: "", countries })).toBeNull();
  });

  it("falls back to the typed country when no location is detected", () => {
    expect(choosePin({ onMap: true, detected: null, typedCountry: " united kingdom ", countries }))
      .toEqual({ city: null, country: "United Kingdom", country_code: "GB", latitude: 54.2, longitude: -2.9 });
    expect(choosePin({ onMap: true, detected: null, typedCountry: "Atlantis", countries })).toBeNull();
  });

  it("shows fans in the same city as one pin with a count", () => {
    const pin = { city: "Lagos", country: "Nigeria", country_code: "NG", latitude: 6.5, longitude: 3.4 };
    const groups = groupPins([pin, { ...pin }, { ...pin, city: null, latitude: 9.6, longitude: 8.1 }]);
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ city: "Lagos", count: 2 });
  });
});
