# Mixing & Mastering page, before/after tracks, and a light admin

## What visitors get

A new **Mixing & Mastering** page, reachable from the menu, the footer and an Explore tile on the home page.

1. **Opening** – page heading and a short intro, in the same style as the other inner pages.
2. **Techniques** – a list of MonStar's mixing and mastering techniques. Each one has a name, a short tag (for example "Mixing" or "Mastering"), a description and optional step-by-step points.
3. **Before & after** – one card per track with:
   - the track title and a short note on what was done,
   - a single play button and progress bar,
   - a **Before / After** switch that changes the version instantly at the same spot in the song, so the difference is easy to hear,
   - only one track plays at a time.
4. **Get in touch** – a closing line with a button to the contact email, for artists who want their own track mixed or mastered.

If no techniques or tracks have been added yet, each section shows a short "coming soon" line instead of an empty space.

## What you get in the admin

Two new tabs:

- **Techniques** – add, edit, reorder, hide or delete techniques (same controls as Tutorials and Tips).
- **Before & after** – add a track with a title and a note, upload the "before" file and the "after" file, reorder, and switch each track on or off. A track can only go live once both files are uploaded. Deleting a track removes its files too.

Also:

- **Site text** gets a "Mixing & Mastering page" group (heading lines, intro, section headings, empty-state lines, closing line and button).
- **SEO** gets a title and description for the new page.
- **Explore** gets "Mixing & Mastering" as a page a tile can open.

## Light admin

The admin area and its sign-in page switch to a light look: white/soft grey background, dark text, the same pink accent for buttons and highlights. Every public page stays black, unchanged.

## Order of work

1. Database and storage for techniques and before/after tracks.
2. Admin tabs and uploads.
3. The public page with the before/after player.
4. Menu, footer, Explore and SEO wiring.
5. Light look for admin and sign-in.
6. Tests and a browser check on wide screen and phone, using temporary tracks that are removed afterwards.

## Technical details

- **Techniques**: new `technique` kind in `content_entries` (extend the kind check constraint, `entryKinds`, `entrySchema`, and the `EntriesPanel` copy/summary). No new table.
- **Tracks**: new table `mix_comparisons` (`title`, `detail`, `before_path`, `after_path`, `published`, `position`, timestamps). Grants plus RLS in the same migration: public read where `published = true`, admin manage via `has_role`, service role full access. A check constraint requires both paths when `published` is true; the same rule lives as a pure function in `admin-schema.ts` with a test.
- **Audio storage**: new public bucket `monstar-mixes` (audio MIME types only, size cap around 50 MB), read-only public policy on `storage.objects`; uploads only through signed upload links issued by an admin-checked server function, under a path prefixed with the track id (same pattern as download files). Public because visitors stream these in the page; they are showcase clips, not gated downloads.
- **Server functions** in `admin.functions.ts`: save, publish toggle, prepare upload (before/after slot), attach file, move, delete (also removes storage objects); each re-checks admin. `getAdminData` returns the tracks. `content.functions.ts` gets a public list for the page.
- **Route**: `src/routes/mixing-mastering.tsx` wrapped in `PageShell`, loader + `pageHead`, error and not-found components. Player component `src/components/site/before-after-player.tsx`: two `<audio>` elements kept in sync, switch swaps which one is audible, `preload="metadata"`, keyboard-accessible switch.
- **Structure**: add to `navLinks`, `exploreDestinations`, `settingsGroups`, `seoPages`; seed the new `site_settings` keys and one Explore tile. No wording as literals in components.
- **Light admin**: a `.admin-light` scope in `src/styles.css` that overrides the colour tokens (background, foreground, card, muted, border, input, popover, secondary, accent); applied on the admin frame and the `/auth` page. Dialogs and menus render outside that frame, so the scope class is set on `<body>` while those routes are mounted and removed on leave. `SiteBrand` checked for contrast on light.
- Memory, `AGENTS.md` and `roadmap.md` updated during the build.

## Not included

- Sample techniques and tracks: the lists start empty for you to fill (I can seed a few starter techniques if you prefer).
- A booking or payment form for mixing/mastering services.
