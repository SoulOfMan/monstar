import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { PageShell } from "@/components/site/page-shell";

export const Route = createFileRoute("/join")({
  head: () => ({
    meta: [
      { title: "Join the MonStar Community" },
      { name: "description", content: "Tell MonStar who you are — artist, producer or fan — to hear first about new beats, packs and tutorials." },
      { property: "og:title", content: "Join the MonStar Community" },
      { property: "og:description", content: "Tell MonStar who you are — artist, producer or fan — to hear first about new beats, packs and tutorials." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Join,
});

const field =
  "mt-2 w-full rounded-md border border-input bg-card px-4 py-3 text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring";

function Join() {
  const [sent, setSent] = useState(false);
  // Front end only for now: nothing is stored until the owner sets up a database.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <PageShell
      eyebrow="Community"
      title="Join"
      intro="Tell us who you are and be first to hear about new beats, packs and tutorials."
    >
      <div className="mx-auto max-w-3xl px-6 pb-24 md:px-12">
        <form onSubmit={onSubmit} className="grid gap-6 border-t border-border pt-12 sm:grid-cols-2">
          <label className="text-sm text-muted-foreground">
            Full name
            <input name="name" required autoComplete="name" className={field} />
          </label>
          <label className="text-sm text-muted-foreground">
            Email
            <input name="email" type="email" required autoComplete="email" className={field} />
          </label>
          <label className="text-sm text-muted-foreground">
            I am a
            <select name="role" required defaultValue="" className={field}>
              <option value="" disabled>
                Choose one
              </option>
              <option>Artist</option>
              <option>Producer</option>
              <option>Fan</option>
            </select>
          </label>
          <label className="text-sm text-muted-foreground">
            Phone
            <input name="phone" type="tel" autoComplete="tel" className={field} />
          </label>
          <label className="text-sm text-muted-foreground">
            Country
            <input name="country" autoComplete="country-name" className={field} />
          </label>
          <label className="text-sm text-muted-foreground">
            Instagram or other social link
            <input name="social" placeholder="@yourname" className={field} />
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-full bg-primary px-10 py-4 text-lg font-medium text-primary-foreground transition-transform hover:scale-105"
            >
              Join the list
            </button>
            {sent && (
              <p role="status" className="mt-6 rounded-md border border-border bg-card p-4 text-muted-foreground">
                Sign-ups are not open yet, so your details were not saved. Please check back soon.
              </p>
            )}
          </div>
        </form>
      </div>
    </PageShell>
  );
}
