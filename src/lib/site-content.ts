// Editorial content for the site. Keep entries short: text in code files ships with the server bundle.

export const navLinks = [
  { to: "/downloads", label: "Downloads" },
  { to: "/tutorials", label: "Tutorials" },
  { to: "/tips", label: "Tips" },
  { to: "/motivation", label: "Motivation" },
  { to: "/bio", label: "Bio" },
  { to: "/join", label: "Join" },
] as const;

export const credits = [
  "Fireboy DML",
  "Davido",
  "Reminisce",
  "Wande Coal",
  "Peruzzi",
  "9ice",
  "Terry Apala",
  "Zinoleesky",
  "Portable",
];

export type DownloadItem = { title: string; detail: string; url: string };
export type DownloadCategory = {
  id: string;
  title: string;
  audience: string;
  description: string;
  items: DownloadItem[];
};

// Add real files to `items` as they are supplied; an empty list shows "coming soon".
export const downloadCategories: DownloadCategory[] = [
  { id: "beats", title: "Beats", audience: "For artists", description: "Finished beats ready to write and record to.", items: [] },
  { id: "instrumentals", title: "Instrumentals", audience: "For artists & fans", description: "Instrumental versions to perform, freestyle or just listen to.", items: [] },
  { id: "packs", title: "Producer packs", audience: "For producers", description: "Drum kits and loop packs to build your own records.", items: [] },
  { id: "samples", title: "Samples", audience: "For producers", description: "One-shots, melodies and textures to chop and flip.", items: [] },
  { id: "presets", title: "Presets", audience: "For producers", description: "Synth and vocal-chain presets to get a sound fast.", items: [] },
];

// Tip topics. The tips, tutorials and motivation quotes themselves are managed in the admin area.
export const tipGroups = [
  { id: "music", title: "Music tips", intro: "Habits that make every record better." },
  { id: "recording", title: "Recording tips", intro: "Get it right at the microphone and the mix gets easy." },
  { id: "creating", title: "Creating tips", intro: "Ways to start, and ways to keep going." },
  { id: "networking", title: "Networking", intro: "Music moves through people." },
] as const;

export type Testimonial = { quote: string; name: string; role: string };

// SAMPLE entries with invented names: replace with real quotes when the owner supplies them.
export const testimonials: Testimonial[] = [
  { quote: "He heard the record before I finished humming it. The beat was done the same night.", name: "Tobi A.", role: "Artist, Lagos" },
  { quote: "My vocals finally sit where they should. The mix made the whole song feel expensive.", name: "Kemi O.", role: "Singer-songwriter" },
  { quote: "The drum pack changed my bounce overnight. Every kick is ready to use.", name: "Dre Sounds", role: "Producer" },
];
