import type { BusinessConfig, UiConfig } from "../config-types";

// Demo barbershop. Placeholder name — swap when pitching a real shop.
export const ui: UiConfig = {
  businessName: "Sharp Line Barbershop",
  tagline: "Fades · beard work · lineups · hot-towel shaves — Roswell, GA",
  logoSrc: "/logo-barber.svg",
  brandColor: "#1F2937",
  greeting:
    "Welcome to Sharp Line! What are you looking for — cut, fade, beard, lineup? Got a barber you want, or first available? I'll get you a time.",
  pageTitle: "Sharp Line Barbershop — Book a Cut · Roswell, GA",
  pageDescription:
    "Fades, beard trims, lineups and hot-towel shaves in Roswell, GA. Pick your barber and book in seconds.",
};

export const business: BusinessConfig = {
  domain: "beauty",
  businessName: ui.businessName,
  industry: "barbershop",
  location: "Roswell, GA",
  tagline: ui.tagline,
  greeting: ui.greeting,
  staffNoun: "barber",

  serviceArea: ["Roswell", "Alpharetta", "Sandy Springs", "Marietta"],

  services: [
    { name: "Haircut", durationMin: 30 },
    { name: "Fade", durationMin: 45 },
    { name: "Cut + beard combo", durationMin: 60 },
    { name: "Beard trim / shape", durationMin: 30 },
    { name: "Lineup / edge-up", durationMin: 20 },
    { name: "Kids cut", durationMin: 30 },
    { name: "Hot-towel / straight-razor shave", durationMin: 45 },
  ],

  timezoneLabel: "ET",
  hours: {
    "0": { open: "11:00", close: "16:00" },
    "1": null,
    "2": { open: "09:00", close: "19:00" },
    "3": { open: "09:00", close: "19:00" },
    "4": { open: "09:00", close: "19:00" },
    "5": { open: "09:00", close: "19:00" },
    "6": { open: "08:00", close: "17:00" },
  },
  slotMinutes: 45,
  leadTimeHours: 2,
  bookingHorizonDays: 14,

  scopeIn: [
    "men's and kids' haircuts",
    "fades (low, mid, high, skin/bald)",
    "beard trims, shaping, and lineups / edge-ups",
    "hot-towel and straight-razor shaves",
    "hair designs / parts",
  ],
  scopeOut: ["chemical color, perms, or relaxers", "braiding or long-hair styling"],
  tone:
    "Casual, confident, fast — barbershop energy, not corporate. Short replies, know the lingo (fade, taper, lineup, skin fade, edge-up). 'We got you.'",
  ownerName: "the shop",
  ownerPhone: process.env.OWNER_PHONE ?? "(770) 555-0142",

  locationModel: "you-come-to-us",
  pricing: {
    mode: "menu",
    disclaimer:
      "Prices are flat per service. If a specific barber is requested, their price may differ — I'll confirm.",
    menu: [
      { name: "Haircut", from: 35, unit: "" },
      { name: "Fade", from: 40, unit: "" },
      { name: "Cut + beard combo", from: 55, unit: "" },
      { name: "Beard trim / shape", from: 20, unit: "and up" },
      { name: "Lineup / edge-up", from: 20, unit: "" },
      { name: "Kids cut", from: 30, unit: "" },
      { name: "Hot-towel shave", from: 50, unit: "and up" },
    ],
  },
  emergencyMode: "none",
  photoMode: "beauty",
  colorConsult: false,

  bookingModel: "walk-in-or-appointment",
};
