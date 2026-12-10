# Admin screens

- Admin screens are declared once in components/admin/sections.ts (menu, URL tab, heading and site link come from it); the route file only loads data and AdminShell renders it, so adding a screen is one entry plus one Panel case.
- Lists share useListFilter/ListToolbar/LiveSwitch from shared.tsx; reordering is disabled while a search or filter is active because moves act on the full order.
- SettingsPanel keeps every box in the form (hidden with the hidden attribute) so one Save covers all groups.
- A credit's photo and a release's cover are fetched on the server from the Spotify link (keyless oEmbed, rules in src/lib/spotify.ts) when the link changes; the browser never supplies image_url, so only Spotify-hosted images reach the site.
- The Site check screen (health.server.ts, wording in src/lib/health.ts) probes each dependency of joining on the current host and reports names and faults only, never key values; a new host-supplied key or outside service that a public form depends on gets a probe there.
- Download pictures (monstar-thumbnails) and preview clips (monstar-previews; only kinds passing canHavePreview) are public files under the listing id, uploaded via admin-checked signed links like the download file.
- A preview clip is cut to the snippet length in the admin's browser before upload (rules in src/lib/preview-snippet.ts), so the full track never reaches the public preview bucket.

- The home page music is one public file (monstar-music, under hero/) named by the hero_music_path setting, which only the admin-checked music functions write; the settings form never accepts that key.
