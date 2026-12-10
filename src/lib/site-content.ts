// Fixed structure of the site: its pages and sections. All wording and lists are managed in the admin area.

// "resources" links sit together under the Resources menu; "pages" links are always shown on their own.
export const navLinks = [
  { to: "/downloads", label: "Downloads", group: "resources" },
  { to: "/tutorials", label: "Tutorials", group: "resources" },
  { to: "/tips", label: "Tips", group: "resources" },
  { to: "/motivation", label: "Motivation", group: "resources" },
  { to: "/mixing-mastering", label: "Mix & Master", group: "pages" },
  { to: "/bio", label: "Bio", group: "pages" },
  { to: "/fan-map", label: "Fan map", group: "pages" },
  { to: "/join", label: "Join", group: "pages" },
] as const;

// Download sections. Their descriptions, like all other wording, are edited in the admin area.
export const downloadCategories = [
  { id: "beats", to: "/downloads/beats", title: "Beats", audience: "For artists" },
  { id: "packs", to: "/downloads/packs", title: "Producer packs", audience: "For producers" },
  { id: "samples", to: "/downloads/samples", title: "Samples", audience: "For producers" },
  { id: "presets", to: "/downloads/presets", title: "Presets", audience: "For producers" },
] as const;

// Tip topics. The tips, tutorials and motivation quotes themselves are managed in the admin area.
export const tipGroups = [
  { id: "music", title: "Music tips" },
  { id: "recording", title: "Recording tips" },
  { id: "creating", title: "Creating tips" },
  { id: "networking", title: "Networking" },
] as const;
