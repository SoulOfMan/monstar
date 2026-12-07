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

export type TipGroup = { id: string; title: string; intro: string; tips: { t: string; d: string }[] };

export const tipGroups: TipGroup[] = [
  {
    id: "music",
    title: "Music tips",
    intro: "Habits that make every record better.",
    tips: [
      { t: "Reference constantly", d: "Keep one finished song you love in the session and compare level, low end and brightness as you work." },
      { t: "Finish more than you start", d: "A finished average song teaches more than ten perfect eight-bar loops." },
      { t: "Leave space", d: "If every sound plays all the time, nothing stands out. Mute parts until the hook feels bigger." },
      { t: "Rest your ears", d: "Take ten minutes away every hour. Decisions made on tired ears rarely survive the next morning." },
    ],
  },
  {
    id: "recording",
    title: "Recording tips",
    intro: "Get it right at the microphone and the mix gets easy.",
    tips: [
      { t: "Leave headroom", d: "Aim for peaks around -12 to -6 dB. A clipped take cannot be repaired later." },
      { t: "Treat the room first", d: "Blankets, a duvet or a wardrobe of clothes behind the singer beats an expensive mic in an echoey room." },
      { t: "Use a pop filter and distance", d: "A hand's width from the filter keeps plosives and boominess under control." },
      { t: "Record more takes than you need", d: "Three full passes plus ad-libs and doubles gives you choices when comping." },
    ],
  },
  {
    id: "creating",
    title: "Creating tips",
    intro: "Ways to start, and ways to keep going.",
    tips: [
      { t: "Start with the groove", d: "Lock the drums and bass first. If the head nods with two elements, the rest is decoration." },
      { t: "Set a timer", d: "Give yourself twenty minutes for a first idea. Limits push you past overthinking." },
      { t: "Hum before you play", d: "A melody you can sing is one listeners can remember." },
      { t: "Save versions", d: "Save a new project file at each big change so you can always go back to the idea that worked." },
    ],
  },
  {
    id: "networking",
    title: "Networking",
    intro: "Music moves through people.",
    tips: [
      { t: "Lead with the work", d: "Send one strong song or beat with a short note, not a folder of twenty." },
      { t: "Give before you ask", d: "Share, credit and support other people's releases. It gets remembered." },
      { t: "Show up", d: "Studio sessions, open mics and listening parties build relationships that messages cannot." },
      { t: "Agree splits early", d: "Talk credits and percentages before the song is finished, and write them down." },
    ],
  },
];

export const tutorials = [
  {
    title: "Build an Afrobeats drum groove",
    level: "Beginner",
    steps: [
      "Set the tempo between 95 and 115 BPM.",
      "Place the kick on beat one and add a syncopated kick before beat three.",
      "Put a rim or snare on beat three, then add shakers on the off-beats.",
      "Layer a log drum or percussion fill at the end of every fourth bar.",
      "Nudge a few hits slightly off the grid so the groove swings.",
    ],
  },
  {
    title: "Record a clean lead vocal at home",
    level: "Beginner",
    steps: [
      "Pick the quietest, softest room you have and face away from bare walls.",
      "Set the mic level so the loudest line peaks around -10 dB.",
      "Record the full song three times without stopping.",
      "Comp the best lines into one take, then record doubles for the hook.",
      "Clean breaths and clicks before adding any effects.",
    ],
  },
  {
    title: "Get a mix ready for mastering",
    level: "Intermediate",
    steps: [
      "Balance levels with faders only before reaching for plug-ins.",
      "High-pass anything that does not need low end to clear space for kick and bass.",
      "Check the mix in mono and on a phone speaker.",
      "Leave the master peaking around -6 dB with no limiter.",
      "Export a WAV at the session's sample rate and bit depth.",
    ],
  },
];

export const motivation = [
  { t: "Nobody hears the songs you never finish.", d: "Release beats perfection. Put it out, learn, make the next one." },
  { t: "Your sound is the sum of your choices.", d: "Stop chasing the plug-in. Start trusting your taste." },
  { t: "Slow progress is still progress.", d: "One idea a day is three hundred and sixty-five ideas a year." },
  { t: "Every great producer has a folder of bad beats.", d: "The bad ones are the price of the good ones." },
  { t: "Stay a student.", d: "The moment you think you know it all is the moment your music stops growing." },
  { t: "Be easy to work with.", d: "Talent opens the door. Reliability keeps you in the room." },
];

export type Testimonial = { quote: string; name: string; role: string };

// SAMPLE entries with invented names: replace with real quotes when the owner supplies them.
export const testimonials: Testimonial[] = [
  { quote: "He heard the record before I finished humming it. The beat was done the same night.", name: "Tobi A.", role: "Artist, Lagos" },
  { quote: "My vocals finally sit where they should. The mix made the whole song feel expensive.", name: "Kemi O.", role: "Singer-songwriter" },
  { quote: "The drum pack changed my bounce overnight. Every kick is ready to use.", name: "Dre Sounds", role: "Producer" },
];
