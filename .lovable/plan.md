# Fan map page

## What you get

- A new **Fan map** page showing a dark world map with a pin for every city where someone has joined, plus a short count ("128 fans in 14 countries").
- When someone fills in the Join form, their approximate location (city level) is detected automatically from their internet connection, with no pop-up asking for permission, and a pin is dropped on the map.
- The Join form gets one ticked box, "Put my city on the fan map", so a person can opt out.
- A link to the Fan map in the site menu, the footer, and as a choice for Explore tiles.
- In your admin: a **Fan map** tab listing pins by city with the option to remove one, and the page's wording and search text editable like every other page.

## Privacy choices built in

- Pins show only a city and country, never a name, email or exact address.
- Locations are rounded to city level before they are saved, so a pin never points at someone's home.
- Clicking a pin shows the city name and how many fans are there.

## Map service

- Free, no key and no account: OpenFreeMap's dark map style (OpenStreetMap data), which suits the site's black look. The required map credit stays visible in the corner.
- Location detection uses the location information the site's hosting already attaches to each visit, so no paid lookup service is needed.

## Steps

1. Confirm, with a test visit, that the hosting supplies city, country and coordinates for a visitor. In the preview this information may be missing; if it is missing on the published site too, fall back to placing the pin on the country the person typed in the Join form.
2. Add a place to store pins and connect the Join form so a successful sign-up drops one (unless the box is unticked).
3. Build the Fan map page: map, pins grouped by city, fan and country counts, and an invitation to join.
4. Add the menu, footer and Explore links, the admin tab, and the editable wording and search text.
5. Check the page on a wide screen and on a phone, and check that joining adds a pin.

## Technical details

- New table `fan_pins`: `city`, `country`, `latitude`, `longitude` (rounded to 1 decimal, about 10 km), timestamps. No link to `community_signups` and no personal fields, so it can be read publicly. Grants: read for visitors; inserts only from the server; admin delete through `has_role`. RLS enabled with a public read policy and an admin delete policy.
- `joinCommunity` server function: after the sign-up insert succeeds for a new email, read `cf.city`, `cf.country`, `cf.latitude`, `cf.longitude` from the request, validate ranges, round, and insert a pin with the service client. The location never comes from the browser, so it cannot be spoofed by form input. Duplicate sign-ups (existing email) add no pin.
- `signupSchema` gains a boolean `onMap` (default true); test added: opting out adds no pin, coordinates outside valid ranges are rejected, rounding is to one decimal.
- New public server function `listFanPins` returning pins grouped by rounded coordinate with a count; new route `src/routes/fan-map.tsx` wrapped in `PageShell`, loader plus `useSuspenseQuery`.
- Map: `maplibre-gl` with style `https://tiles.openfreemap.org/styles/dark`, loaded with `React.lazy` inside `ClientOnly` (browser-only library), worker set via `setWorkerUrl` from `maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url`, attribution control kept on, explicit container height. Pins rendered as a GeoJSON circle layer sized by count; scroll-wheel zoom follows the wheel-zoom skill.
- Admin: `Fan map` tab in `src/routes/_authenticated/admin.tsx` with a delete server function that re-checks the admin role; new setting keys `fanmap_intro`, `seo_fanmap_title`, `seo_fanmap_description` in `admin-schema.ts`, seeded in the database; `/fan-map` added to `navLinks` and `exploreDestinations`.
- The sandbox browser has no WebGL, so the map picture itself cannot be checked there; the page, counts, pin data and join-to-pin flow will be checked, and the map rendering needs a look from you in the preview.

## Optional ideas

- Colour pins by role (artist, producer, fan).
- A "top cities" list beside the map.
