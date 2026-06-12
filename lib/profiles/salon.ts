import type { BusinessConfig, UiConfig } from "../config-types";

// Demo color salon (cut + color). Placeholder name — swap when pitching.
// colorConsult: true unlocks the photo color-read capability.
export const ui: UiConfig = {
  businessName: "Lumière Hair Studio",
  tagline: "Balayage · highlights · color correction · cuts — Roswell, GA",
  logoSrc: "/logo-salon.svg",
  brandColor: "#B07D56",
  greeting:
    "Hi, welcome to Lumière! Tell me what you're after — a cut, balayage, highlights, all-over color, or a color fix — and feel free to send a photo of your hair now and the look you want. I'll guide you and get you booked.",
  pageTitle: "Lumière Hair Studio — Book Color & Cuts · Roswell, GA",
  pageDescription:
    "Balayage, highlights, all-over color, color correction and cuts in Roswell, GA. Send a photo for color guidance and book your appointment or consultation.",
};

export const business: BusinessConfig = {
  domain: "beauty",
  businessName: ui.businessName,
  industry: "hair color salon",
  location: "Roswell, GA",
  tagline: ui.tagline,
  greeting: ui.greeting,
  staffNoun: "stylist",

  serviceArea: ["Roswell", "Alpharetta", "Sandy Springs", "Marietta", "Johns Creek"],

  services: [
    { name: "Women's cut", durationMin: 45 },
    { name: "Men's cut", durationMin: 30 },
    { name: "Root touch-up", durationMin: 90 },
    { name: "All-over / single-process color", durationMin: 120 },
    { name: "Partial highlights", durationMin: 150 },
    { name: "Full highlights", durationMin: 210 },
    { name: "Balayage", durationMin: 210 },
    { name: "Toner / gloss", durationMin: 45 },
    { name: "Color correction (consult first)", durationMin: 60, note: "quoted in person" },
  ],

  timezoneLabel: "ET",
  hours: {
    "0": null,
    "1": null,
    "2": { open: "09:00", close: "19:00" },
    "3": { open: "09:00", close: "19:00" },
    "4": { open: "09:00", close: "20:00" },
    "5": { open: "09:00", close: "19:00" },
    "6": { open: "09:00", close: "17:00" },
  },
  slotMinutes: 120,
  leadTimeHours: 24,
  bookingHorizonDays: 28,

  scopeIn: [
    "women's and men's cuts",
    "root touch-ups and all-over color",
    "partial and full highlights",
    "balayage and hand-painted color",
    "toners and glosses",
    "color corrections and box-dye fixes (consultation first)",
  ],
  scopeOut: ["braiding or extensions install", "keratin / chemical straightening"],
  tone:
    "Warm, encouraging, and honest. Build excitement for the look while managing expectations — frame multi-session and consult requirements as protecting their hair and getting it right, never as obstacles.",
  ownerName: "the salon",
  ownerPhone: process.env.OWNER_PHONE ?? "(770) 555-0142",

  locationModel: "you-come-to-us",
  pricing: {
    mode: "menu",
    disclaimer:
      "All color prices are 'starting at' — final price depends on your hair's length, density, and current color, and is confirmed at your appointment or consultation.",
    menu: [
      { name: "Women's cut", from: 65, unit: "and up" },
      { name: "Men's cut", from: 40, unit: "and up" },
      { name: "Root touch-up", from: 75, unit: "and up" },
      { name: "All-over color", from: 95, unit: "and up" },
      { name: "Partial highlights", from: 130, unit: "and up" },
      { name: "Full highlights", from: 170, unit: "and up" },
      { name: "Balayage", from: 175, unit: "and up" },
      { name: "Toner / gloss", from: 40, unit: "often bundled" },
      { name: "Color correction", from: 150, unit: "consultation required — quoted in person" },
    ],
  },
  emergencyMode: "none",
  photoMode: "beauty",
  colorConsult: true,

  bookingModel: "appointment",
  deposit: {
    required: true,
    text: "Color and long appointments take a deposit to hold the slot; it applies to your final bill.",
  },
  consultRequiredFor: [
    "color corrections",
    "vivids / fashion colors",
    "going several levels lighter (e.g. dark to blonde)",
    "box-dye removal",
  ],
};
