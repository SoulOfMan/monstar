import { Music } from "lucide-react";
import { socialPlatforms } from "@/lib/social-platforms";
import { useSite } from "@/lib/site-query";

export function SocialLinks({ className = "" }: { className?: string }) {
  const { socials } = useSite();
  const links = socials.flatMap((social) => {
    const platform = socialPlatforms.find((item) => item.id === social.label);
    return platform && social.link ? [{ id: social.id, link: social.link, platform }] : [];
  });
  if (links.length === 0) return null;
  return (
    <ul aria-label="Streaming and social links" className={`flex flex-wrap items-center gap-2 ${className}`}>
      {links.map(({ id, link, platform }) => (
        <li key={id}>
          <a href={link} target="_blank" rel="noreferrer" aria-label={`MonStar on ${platform.name}`} title={platform.name} className="social-link">
            {platform.path ? (
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-5"><path d={platform.path} /></svg>
            ) : (
              <Music aria-hidden="true" className="size-5" />
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
