import {
  Activity, Award, Disc3, Download, Flame, GraduationCap, LayoutDashboard, LayoutGrid, Lightbulb, MapPin, Music2, Quote, Rocket, Search, Share2, SlidersHorizontal, Type, Users, Volume2,
  type LucideIcon,
} from "lucide-react";

type SitePath = "/" | "/downloads" | "/tutorials" | "/tips" | "/motivation" | "/mixing-mastering" | "/bio" | "/fan-map" | "/join";
type Section = { id: string; label: string; group: string; icon: LucideIcon; site?: { to: SitePath; hash?: string } };

// Every screen of the admin area, in menu order. The group is the heading it sits under in the menu.
export const adminSections = [
  { id: "overview", label: "Overview", group: "", icon: LayoutDashboard },
  { id: "launch", label: "Coming soon", group: "", icon: Rocket },
  { id: "downloads", label: "Downloads", group: "Library", icon: Download, site: { to: "/downloads" } },
  { id: "tutorials", label: "Tutorials", group: "Library", icon: GraduationCap, site: { to: "/tutorials" } },
  { id: "tips", label: "Tips", group: "Library", icon: Lightbulb, site: { to: "/tips" } },
  { id: "motivation", label: "Motivation", group: "Library", icon: Flame, site: { to: "/motivation" } },
  { id: "techniques", label: "Techniques", group: "Mixing & Mastering", icon: SlidersHorizontal, site: { to: "/mixing-mastering" } },
  { id: "mixes", label: "Before & after", group: "Mixing & Mastering", icon: Music2, site: { to: "/mixing-mastering" } },
  { id: "music", label: "Hero music", group: "Home page", icon: Volume2, site: { to: "/" } },
  { id: "explore", label: "Explore tiles", group: "Home page", icon: LayoutGrid, site: { to: "/", hash: "explore" } },
  { id: "testimonials", label: "Testimonials", group: "Home page", icon: Quote, site: { to: "/", hash: "testimonials" } },
  { id: "credits", label: "Credits", group: "Home page", icon: Award, site: { to: "/bio" } },
  { id: "releases", label: "Releases", group: "Home page", icon: Disc3, site: { to: "/", hash: "releases" } },
  { id: "links", label: "Streaming & social", group: "Home page", icon: Share2, site: { to: "/", hash: "contact" } },
  { id: "text", label: "Site text", group: "Wording", icon: Type, site: { to: "/" } },
  { id: "seo", label: "SEO", group: "Wording", icon: Search },
  { id: "community", label: "Community", group: "Audience", icon: Users, site: { to: "/join" } },
  { id: "fans", label: "Fan map", group: "Audience", icon: MapPin, site: { to: "/fan-map" } },
  { id: "check", label: "Site check", group: "Audience", icon: Activity },
] as const satisfies readonly Section[];

export type SectionId = (typeof adminSections)[number]["id"];
export type SectionCounts = Partial<Record<SectionId, number>>;
export const sectionIds = adminSections.map((section) => section.id);
export const sectionGroups = [...new Set(adminSections.map((section) => section.group))].map((group) => ({
  group,
  sections: adminSections.filter((section) => section.group === group),
}));
export const sectionSearch = (id: SectionId): { tab?: Exclude<SectionId, "overview"> } => (id === "overview" ? {} : { tab: id });
