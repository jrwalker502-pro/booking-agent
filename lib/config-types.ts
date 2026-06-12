// Shared config types for all business profiles (trades + beauty).
// A profile = one { ui, business } pair under lib/profiles/. The active profile
// is selected in lib/active-profile.ts via NEXT_PUBLIC_BUSINESS_PROFILE.

export type Service = { name: string; durationMin: number; note?: string };

// "0"=Sunday ... "6"=Saturday. null = closed that day. "HH:MM" 24h.
export type DayHours = { open: string; close: string } | null;

export type Domain = "trades" | "beauty";

export type PriceItem = {
  name: string;
  from: number; // starting price
  to?: number; // optional top of a range
  unit?: string; // e.g. "and up", "per session"
};

export type UiConfig = {
  businessName: string;
  tagline: string;
  logoSrc: string; // "" = text-only header
  brandColor: string; // hex; tints send button, customer bubbles, background, watermark
  greeting: string;
  pageTitle: string;
  pageDescription: string;
};

export type BusinessConfig = {
  domain: Domain;
  businessName: string;
  industry: string;
  location: string;
  tagline: string;
  greeting: string;
  staffNoun: string; // "electrician" | "braider" | "stylist" | "barber"

  serviceArea: string[];
  services: Service[];

  // Scheduling
  timezoneLabel: string;
  hours: Record<string, DayHours>;
  slotMinutes: number;
  leadTimeHours: number;
  bookingHorizonDays: number;

  // Behavior
  scopeIn: string[];
  scopeOut: string[];
  tone: string;
  ownerName: string;
  ownerPhone: string;

  // Where the work happens
  locationModel: "we-come-to-you" | "you-come-to-us";

  // Pricing policy
  pricing: {
    mode: "no-quote" | "menu";
    disclaimer: string;
    menu?: PriceItem[];
  };

  // Urgent-issue handling
  emergencyMode: "hazard" | "none";
  emergencyKeywords?: string[]; // hazard mode only

  // Photos
  photoMode: "trades" | "beauty";
  colorConsult?: boolean; // beauty salons that do color → enable color-from-photo reads

  // Beauty extras (optional)
  bookingModel?: "appointment" | "walk-in-or-appointment";
  deposit?: { required: boolean; text: string };
  consultRequiredFor?: string[]; // services that need an in-person consult before booking
  prepNote?: string; // e.g. braiding wash/blow-out prep reminder
};
