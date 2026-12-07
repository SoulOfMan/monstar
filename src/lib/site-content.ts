// Fixed structure of the site: its pages and sections. All wording and lists are managed in the admin area.

export const navLinks = [
  { to: "/downloads", label: "Downloads" },
  { to: "/tutorials", label: "Tutorials" },
  { to: "/tips", label: "Tips" },
  { to: "/motivation", label: "Motivation" },
  { to: "/bio", label: "Bio" },
  { to: "/fan-map", label: "Fan map" },
  { to: "/join", label: "Join" },
] as const;

// Download sections. Their descriptions, like all other wording, are edited in the admin area.
export const downloadCategories = [
  { id: "beats", title: "Beats", audience: "For artists" },
  { id: "instrumentals", title: "Instrumentals", audience: "For artists & fans" },
  { id: "packs", title: "Producer packs", audience: "For producers" },
  { id: "samples", title: "Samples", audience: "For producers" },
  { id: "presets", title: "Presets", audience: "For producers" },
] as const;

// Tip topics. The tips, tutorials and motivation quotes themselves are managed in the admin area.
export const tipGroups = [
  { id: "music", title: "Music tips" },
  { id: "recording", title: "Recording tips" },
  { id: "creating", title: "Creating tips" },
  { id: "networking", title: "Networking" },
] as const;
