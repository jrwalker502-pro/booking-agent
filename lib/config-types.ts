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

  // Urgent-issue handling (hazard mode only)
  emergencyMode: "hazard" | "none";
  emergencyKeywords?: string[];
  // Domain-specific emergency examples appended after the keywords, e.g. electrician
  // "sparking or arcing, exposed live wiring" vs plumber "a burst pipe, sewage backup".
  emergencyExamples?: string;
  // The immediate safety instruction for this trade, e.g. plumber "shut off the main
  // water valve" / electrician "stop using that circuit; if there's fire, call 911".
  emergencySafetyNote?: string;

  // Photos
  photoMode: "trades" | "beauty";
  colorConsult?: boolean; // beauty salons that do color → enable color-from-photo reads

  // Beauty extras (optional)
  bookingModel?: "appointment" | "walk-in-or-appointment";
  deposit?: { required: boolean; text: string };
  consultRequiredFor?: string[]; // services that need an in-person consult before booking
  prepNote?: string; // e.g. braiding wash/blow-out prep reminder

  // Braiding studios: clients ALWAYS bring their own braiding hair — it is a fixed
  // policy, never a choice. When set, the agent STATES this as a fact (with pack
  // guidance) and must never ask "do you bring your own or do we provide it?" or
  // offer to provide hair. Leave undefined for profiles where this doesn't apply.
  hairPolicy?: string;
};
