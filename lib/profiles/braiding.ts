import type { BusinessConfig, UiConfig } from "../config-types";

// Demo braiding studio. "Crowned Roots" is a placeholder name — swap to the
// real studio's name/logo/colors when pitching a specific braider.
export const ui: UiConfig = {
  businessName: "Crowned Roots Braiding",
  tagline: "Knotless · box braids · feed-ins · locs · boho — Roswell / North Atlanta",
  logoSrc: "/logo-braiding.svg",
  brandColor: "#7B2D5E",
  greeting:
    "Hey, welcome to Crowned Roots! Tell me what style you're thinking — knotless, box braids, feed-ins, locs, boho — and if you have an inspo pic, send it over. I'll get you a price and find you a time.",
  pageTitle: "Crowned Roots Braiding — Book Your Braids · Roswell, GA",
  pageDescription:
    "Knotless braids, box braids, feed-in cornrows, locs and boho styles in Roswell / North Atlanta. Send your inspo pic, get a price, and book your appointment.",
};

export const business: BusinessConfig = {
  domain: "beauty",
  businessName: ui.businessName,
  industry: "hair braiding studio",
  location: "Roswell, GA",
  tagline: ui.tagline,
  greeting: ui.greeting,
  staffNoun: "braider",

  serviceArea: ["Roswell", "Alpharetta", "Sandy Springs", "Marietta", "Johns Creek", "Woodstock"],

  services: [
    { name: "Knotless braids", durationMin: 300, note: "size + length drive time/price" },
    { name: "Box braids", durationMin: 300 },
    { name: "Feed-in cornrows / stitch braids", durationMin: 150 },
    { name: "Boho / goddess braids", durationMin: 360, note: "added curls" },
    { name: "Faux locs install", durationMin: 360 },
    { name: "Locs retwist", durationMin: 90 },
    { name: "Kids braids", durationMin: 180 },
    { name: "Takedown of old hair (add-on)", durationMin: 90 },
  ],

  timezoneLabel: "ET",
  hours: {
    "0": null, // Sun closed
    "1": null, // Mon closed
    "2": { open: "08:00", close: "18:00" },
    "3": { open: "08:00", close: "18:00" },
    "4": { open: "08:00", close: "18:00" },
    "5": { open: "08:00", close: "18:00" },
    "6": { open: "08:00", close: "16:00" },
  },
  slotMinutes: 300, // braiding is a long single appointment -> ~1-2 slots/day
  leadTimeHours: 24,
  bookingHorizonDays: 28,

  scopeIn: [
    "knotless braids and box braids (all sizes and lengths)",
    "feed-in cornrows and stitch braids",
    "boho / goddess braids with curls",
    "faux locs and locs retwist",
    "kids' braids",
    "takedown of old braids/hair (add-on)",
  ],
  scopeOut: [
    "hair coloring or chemical treatments like relaxers (we braid only)",
    "haircuts / barbering",
    "wig construction or installs",
  ],
  tone:
    "Warm, friendly, and fluent in braiding — like a braider who's got you. Use the real style names (knotless, feed-ins, boho, retwist) naturally. Be confident and clear about the deposit and prep — that's normal and expected.",
  ownerName: "the owner",
  ownerPhone: process.env.OWNER_PHONE ?? "(770) 555-0142",

  locationModel: "you-come-to-us",
  pricing: {
    mode: "menu",
    disclaimer:
      "These are starting prices — your final price depends on the size (smaller = more), length, and any add-ons like curls, beads, or color. The braider confirms the final price.",
    menu: [
      { name: "Knotless braids (medium)", from: 180, unit: "and up — small more, length adds" },
      { name: "Box braids (medium)", from: 160, unit: "and up" },
      { name: "Feed-in cornrows / stitch", from: 90, unit: "and up by design" },
      { name: "Boho / goddess braids", from: 220, unit: "and up" },
      { name: "Faux locs install", from: 270, unit: "and up" },
      { name: "Locs retwist", from: 85, unit: "and up" },
      { name: "Kids braids", from: 145, unit: "and up" },
      { name: "Takedown of old hair", from: 50, unit: "and up" },
    ],
  },
  emergencyMode: "none",
  photoMode: "beauty",
  colorConsult: false,

  bookingModel: "appointment",
  deposit: {
    required: true,
    text: "A non-refundable $40 deposit holds your slot and goes toward your total. It's collected when you book.",
  },
  consultRequiredFor: ["starter locs", "any major length or scalp/damage concern"],
  prepNote:
    "Come with your hair freshly washed, blown out, and product-free. Braiding on unwashed or tangled hair may add a prep fee. If you have an old style in, you'll need a takedown (a paid add-on) — let me know and I'll include it.",
  hairPolicy:
    "Clients always bring their own braiding hair — we don't provide it. State this as a friendly heads-up, never as a question, and never offer to provide hair. Recommend pre-stretched braiding hair (Expression / X-Pression are great), product-free. Give a pack estimate based on their style and length: shoulder-length is usually ~5-6 packs, mid-back ~6-7, and waist/butt-length ~7-8 (smaller braids use more). Tell them to bring an extra pack to be safe.",
};
