import type { BusinessConfig, UiConfig } from "../config-types";

// Plumbing demo (north-metro Atlanta). Migrated from the standalone
// plumber-booking-agent folder into the unified profiles system so every
// vertical runs one omnichannel codebase. Placeholder name — swap per client.
export const ui: UiConfig = {
  businessName: "Your Company Plumbing",
  tagline: "Drains, water heaters, leaks & repairs · North metro Atlanta",
  logoSrc: "/logo-mark.svg",
  brandColor: "#1A78B8",
  greeting:
    "Hi — thanks for reaching out to Your Company Plumbing. " +
    "Tell me what's going on — a clogged drain, a water heater, a leak, a running toilet, anything plumbing — and I can get a plumber scheduled for you. " +
    "What can we help with?",
  pageTitle: "Your Company Plumbing — Book a Plumber · Roswell, GA",
  pageDescription:
    "Schedule plumbing work — drain cleaning, water heaters, leak detection, fixtures and repairs — across north-metro Atlanta. Tell us what's going on and book a plumber in minutes.",
};

export const business: BusinessConfig = {
  domain: "trades",
  businessName: ui.businessName,
  industry: "residential & light-commercial plumbing",
  location: "Roswell, GA",
  tagline: ui.tagline,
  greeting: ui.greeting,
  staffNoun: "plumber",

  serviceArea: [
    "Roswell",
    "Alpharetta",
    "Milton",
    "Marietta",
    "Sandy Springs",
    "Johns Creek",
    "Woodstock",
    "East Cobb",
  ],

  services: [
    { name: "Drain cleaning / clog", durationMin: 90, note: "diagnostic + most common fixes" },
    { name: "Water heater repair / replacement", durationMin: 120, note: "tank or tankless" },
    { name: "Leak detection & repair", durationMin: 90 },
    { name: "Toilet, faucet & fixture repair", durationMin: 60 },
    { name: "Repipe / new line estimate", durationMin: 60, note: "free in-home estimate" },
    { name: "Garbage disposal / sump pump", durationMin: 90 },
  ],

  timezoneLabel: "ET",
  hours: {
    "0": null,
    "1": { open: "08:00", close: "18:00" },
    "2": { open: "08:00", close: "18:00" },
    "3": { open: "08:00", close: "18:00" },
    "4": { open: "08:00", close: "18:00" },
    "5": { open: "08:00", close: "18:00" },
    "6": { open: "09:00", close: "14:00" },
  },
  slotMinutes: 120,
  leadTimeHours: 20,
  bookingHorizonDays: 14,

  scopeIn: [
    "drain cleaning and clogs",
    "water heater repair and replacement, tank or tankless",
    "leak detection and repair",
    "toilets, faucets, sinks, and fixture repair or replacement",
    "repipes, new water/drain lines, free in-home estimates",
    "garbage disposals, sump pumps, and shutoff valves",
  ],
  scopeOut: [
    "HVAC, heating, or cooling work (refer out)",
    "electrical or appliance repair",
    "large commercial / industrial new construction (book a site visit instead)",
  ],
  tone:
    "Warm, calm, and competent — like a trusted local plumber who has seen this a hundred times. " +
    "Reassure first, then get them scheduled. Never alarm them.",
  ownerName: "the owner",
  ownerPhone: process.env.OWNER_PHONE ?? "(770) 555-0142",

  locationModel: "we-come-to-you",
  pricing: {
    mode: "no-quote",
    disclaimer:
      "If asked for a price, say the plumber assesses on site and gives pricing before any work is done.",
  },
  emergencyMode: "hazard",
  emergencyKeywords: [
    "burst pipe",
    "pipe burst",
    "flooding",
    "flood",
    "water everywhere",
    "gushing",
    "no water",
    "sewage",
    "sewage backup",
    "backed up",
    "overflowing",
    "major leak",
    "water heater leaking",
    "gas leak",
    "smell gas",
    "emergency",
  ],
  emergencyExamples:
    "active flooding or water spreading fast, a burst or gushing pipe, sewage backing up into the home, a water heater dumping water, or any smell of gas",
  emergencySafetyNote:
    "If they smell gas, tell them to leave the home and call 911 or the gas company right away. For active flooding, tell them to shut off the main water supply valve to stop the flow while help is on the way.",
  photoMode: "trades",
};
