import type { BusinessConfig, UiConfig } from "../config-types";

export const ui: UiConfig = {
  businessName: "Your Company Electric",
  tagline: "Panel upgrades, EV chargers, lighting & electrical repair · North metro Atlanta",
  logoSrc: "/logo-mark.svg",
  brandColor: "#E0934A",
  greeting:
    "Hi — thanks for reaching out to Your Company Electric. " +
    "Tell me what's going on — a panel upgrade, an EV charger, lighting, a dead outlet, anything electrical — and I can get an electrician scheduled for you. " +
    "What can we help with?",
  pageTitle: "Your Company Electric — Book an Electrician · Roswell, GA",
  pageDescription:
    "Schedule electrical work — panel upgrades, EV chargers, lighting, repairs and troubleshooting — across north-metro Atlanta. Tell us what's going on and book an electrician in minutes.",
};

export const business: BusinessConfig = {
  domain: "trades",
  businessName: ui.businessName,
  industry: "residential & light-commercial electrical",
  location: "Roswell, GA",
  tagline: ui.tagline,
  greeting: ui.greeting,
  staffNoun: "electrician",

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
    { name: "Electrical troubleshooting / repair", durationMin: 90, note: "diagnostic + most common fixes" },
    { name: "Panel upgrade / replacement estimate", durationMin: 60, note: "free in-home estimate" },
    { name: "EV charger installation", durationMin: 120 },
    { name: "Lighting / ceiling fan install", durationMin: 120 },
    { name: "Outlets, switches & dedicated circuits", durationMin: 90 },
    { name: "Whole-home surge protection / safety", durationMin: 60 },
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
    "electrical troubleshooting, diagnostics, and repairs",
    "panel and service upgrades, free in-home estimates",
    "EV charger installation",
    "lighting, ceiling fans, recessed and outdoor lighting",
    "outlets, switches, and dedicated circuits",
    "whole-home surge protection and safety / code updates",
  ],
  scopeOut: [
    "HVAC, heating, or cooling work (refer out)",
    "plumbing or appliance repair",
    "large commercial / industrial new construction (book a site visit instead)",
  ],
  tone:
    "Warm, calm, and competent — like a trusted local electrician who has seen this a hundred times. " +
    "Reassure first, then get them scheduled. Never alarm them.",
  ownerName: "the owner",
  ownerPhone: process.env.OWNER_PHONE ?? "(770) 555-0142",

  locationModel: "we-come-to-you",
  pricing: {
    mode: "no-quote",
    disclaimer:
      "If asked for a price, say the electrician assesses on site and gives pricing before any work is done.",
  },
  emergencyMode: "hazard",
  emergencyKeywords: [
    "sparks",
    "sparking",
    "arcing",
    "burning smell",
    "hot outlet",
    "hot panel",
    "smoke",
    "exposed wire",
    "exposed wiring",
    "shock",
    "shocked",
    "no power",
    "power out",
    "breaker keeps tripping",
    "smell smoke",
    "fire",
    "emergency",
  ],
  emergencyExamples:
    "an electrical burning smell, sparking or arcing, a hot or scorched outlet or panel, exposed live wiring, someone getting shocked, or a total loss of power to a home with infants, elderly, or medically vulnerable people in it",
  emergencySafetyNote:
    "If they mention smoke, sparks, or a burning smell, also tell them to stop using that circuit, and if there's any sign of fire to leave the home and call 911.",
  photoMode: "trades",
};
