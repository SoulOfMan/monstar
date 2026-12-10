<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Hero video is re-encoded with every frame a keyframe (ffmpeg -g 1) so scroll-scrubbing currentTime stays smooth; re-encode the same way if replaced.
- Public hero media is served from Supabase Storage's public monstar-media bucket so external hosts such as Vercel can load it; never use Lovable-only /__l5e paths.
- The hero logo is a transparent asset driven by the shared scroll progress, so emblem and title leave together with no separate animation loop.
- One menu (SiteNav) serves every page; each navLinks entry has a group and only "resources" ones sit under Resources.
- Reveal the hero once its video has a decoded frame (cached readiness as well as media events); the preloader also ends on errors or a bounded timeout so it never blocks navigation.
- Code holds only structure (pages, sections, setting keys, Explore destinations, platform icons); all wording and lists live in site_settings and content_entries so the owner edits them in the admin. New visible copy gets a key in settingsGroups (src/lib/admin-schema.ts) and a seeded row, never a literal in a component.
- Shared site text and short lists load once in the root route loader and are read with useSite(); the router dehydrates loader data, whereas this project has no query SSR integration, so shared content must not rely on the query cache.
- Each section a visitor opens (downloads, tutorials, tips, motivation, bio, join) is its own route wrapped in PageShell; the home page only links to them, so each is shareable and indexable. A page with a full-screen backdrop (the fan map) passes it as PageShell's stage prop, which overlays the header and a compact heading panel (data-stage-header / data-stage-panel) with click-through overlays, rather than building its own layout; the backdrop reads those two boxes to keep its content clear of them.
- On touch screens the fan map takes every gesture (no cooperative gestures, rotate or tilt), as sharing touches with page scroll makes pinch stutter; the page scrolls from the heading panel. Mouse keeps cooperative gestures.
- The home hero and About share one sticky stage and one scroll progress value, split by HERO_END/ABOUT_START in src/routes/index.tsx, so the two clips crossfade without a section boundary; any scroll-scrubbed clip is encoded with ffmpeg -g 1.
- Scroll-linked reveals set a 0–1 CSS variable from JS (default 1 in CSS) and CSS does the motion, so content shows without scripts or under reduced motion.
- Download category pages share one listing view to preserve OTP behavior.
- Each download has its own page at /downloads/item/$id (one route, looked up by id, hidden or missing ones 404); list rows link to it and both use the same DownloadGate. Download pictures live in the public monstar-thumbnails bucket under the listing id (DB check on the path), uploaded only through admin-checked signed links like the files.

- Community submissions are lead records, not login accounts; public insert-only access never exposes or overwrites existing profiles. Keep validation in community-schema.ts and writes in TanStack server functions. Country is picked from src/lib/countries.ts (generated from the server's country centre points so the names always match a pin) and the schema rejects anything else.
- Download listings are public; private files unlock for existing members after resource-bound OTP confirmation. Return no personal records; private download_codes RPCs atomically reserve/consume codes, separate from Join.
- Admin pages live under src/routes/_authenticated/ (client-only session gate) and every admin server function re-checks the admin role via has_role as the caller; the page gate alone protects nothing.
- Admin access comes only from user_roles, granted by a database trigger to confirmed emails in admin_allowlist; never grant it from app code or user-editable data.
- Download files upload from the browser straight to private storage through a signed upload link issued after the admin check, under a path prefixed by the listing id, so large files never pass through the server.
- No generated auth attacher exists for this user-managed backend: src/lib/auth-attacher.ts supplies the bearer token and is registered in src/start.ts functionMiddleware.
- Fan map pins live in fan_pins with no personal fields and no link to sign-ups; the server derives the location from the hosting's visitor data (falling back to the typed country), rounds it to one decimal and inserts it, so a browser can never choose or sharpen a pin. Rules are pure functions in src/lib/fan-location.ts.
- The map library is browser-only: it is imported only by src/components/site/fan-map-canvas.tsx, loaded with React.lazy behind ClientOnly, and the page keeps a text list of countries so it still works where the map cannot draw.
- Before/after tracks: mix_comparisons rows with both files in the public monstar-mixes bucket (streamed in the page); uploads only via admin-checked signed links under the track id, and publishing needs both files (DB constraint + canPublishMix).
- Admin and sign-in pages are light via the .admin-light token scope (page frame plus useAdminLight on the document so portalled dialogs match); public pages never use it.
- Server-rendered media can load before hydration, so players also read duration from the element on mount.
- reCAPTCHA v3: server functions verify the form token (captcha.server.ts) before any write; only the service client stores the score; off unless both RECAPTCHA_* keys are set, so keyless hosts keep working.
- Public Supabase settings come from ensurePublicEnv (src/lib/public-env.ts), run in a request middleware, so hosts without them (Vercel) still serve signed-in server functions; the service-role key only ever comes from host env.
- Site emails (welcome, download link, new-member notice) are built by pure functions in src/lib/email.ts from email_* settings and sent by email.server.ts after the form's own work; they never fail the form. emailRoute picks the Lovable gateway when LOVABLE_API_KEY exists and the email service directly otherwise, so other hosts work with their own RESEND_API_KEY; no key means no emails.
- Joining is two server steps (join.server.ts): requestCode parks the profile and server-chosen pin in signup_codes (service role only) and emails a hashed one-time code; confirmCode alone inserts the member, pin and join emails. Rules are pure functions in join-code.ts; replies never reveal whether an email is already a member.

