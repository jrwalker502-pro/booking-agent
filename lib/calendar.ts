// ─────────────────────────────────────────────────────────────────────────────
// CALENDAR PROVIDER (async)
//
// Two implementations behind one interface:
//
//   DemoCalendar  — generates real open slots from the business hours in config
//                   and books them in-process. No external account. Default.
//                   Bookings reset on server restart (fine for demos).
//
//   CalComCalendar — talks to the real Cal.com API v2 (free Cal.com account).
//                    Bookings land on the client's actual calendar (and sync to
//                    their Google Calendar if connected).
//
// Select with env: CALENDAR_PROVIDER=calcom (see .env.example). Everything else
// in the app stays the same.
// ─────────────────────────────────────────────────────────────────────────────

import { business, type DayHours } from "./business-config";

export type Slot = {
  id: string; // ISO start, used as the booking key
  label: string; // human-friendly, e.g. "Tuesday, Jun 10 · 8:00–10:00 AM ET"
};

export type BookingDetails = {
  name: string;
  email?: string;
  phone?: string;
  serviceType?: string;
  address?: string;
  notes?: string;
};

export interface CalendarProvider {
  getAvailability(opts?: { afterDate?: string; limit?: number }): Promise<Slot[]>;
  book(slotId: string, details: BookingDetails): Promise<{ ok: boolean; reason?: string }>;
}

function parseHHMM(hhmm: string): { h: number; m: number } {
  const [h, m] = hhmm.split(":").map((x) => parseInt(x, 10));
  return { h, m };
}

function formatLabel(start: Date, durationMin: number): string {
  const day = start.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  const startStr = start.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const end = new Date(start.getTime() + durationMin * 60_000);
  const endStr = end.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${day} · ${startStr}–${endStr} ${business.timezoneLabel}`;
}

export function labelForSlotId(slotId: string): string {
  const d = new Date(slotId);
  if (isNaN(d.getTime())) return slotId;
  return formatLabel(d, business.slotMinutes);
}

// ── Demo provider ────────────────────────────────────────────────────────────
class DemoCalendar implements CalendarProvider {
  private booked = new Set<string>();

  async getAvailability(opts?: { afterDate?: string; limit?: number }): Promise<Slot[]> {
    const limit = opts?.limit ?? 4;
    const now = new Date();
    const earliest = new Date(now.getTime() + business.leadTimeHours * 3_600_000);

    let floor = earliest;
    if (opts?.afterDate) {
      const d = new Date(`${opts.afterDate}T00:00:00`);
      if (!isNaN(d.getTime()) && d > floor) floor = d;
    }

    const slots: Slot[] = [];
    const cursor = new Date(now);
    cursor.setHours(0, 0, 0, 0);

    for (
      let dayOffset = 0;
      dayOffset <= business.bookingHorizonDays && slots.length < limit;
      dayOffset++
    ) {
      const day = new Date(cursor.getTime() + dayOffset * 86_400_000);
      const hours: DayHours = business.hours[String(day.getDay())] ?? null;
      if (!hours) continue;

      const { h: openH, m: openM } = parseHHMM(hours.open);
      const { h: closeH, m: closeM } = parseHHMM(hours.close);

      const slotStart = new Date(day);
      slotStart.setHours(openH, openM, 0, 0);
      const dayClose = new Date(day);
      dayClose.setHours(closeH, closeM, 0, 0);

      while (slotStart.getTime() + business.slotMinutes * 60_000 <= dayClose.getTime() + 1) {
        if (slots.length >= limit) break;
        const start = new Date(slotStart);
        if (start >= floor && !this.booked.has(start.toISOString())) {
          slots.push({ id: start.toISOString(), label: formatLabel(start, business.slotMinutes) });
        }
        slotStart.setTime(slotStart.getTime() + business.slotMinutes * 60_000);
      }
    }
    return slots;
  }

  async book(slotId: string): Promise<{ ok: boolean; reason?: string }> {
    const d = new Date(slotId);
    if (isNaN(d.getTime())) return { ok: false, reason: "invalid_slot" };
    if (this.booked.has(slotId)) return { ok: false, reason: "already_taken" };
    this.booked.add(slotId);
    return { ok: true };
  }
}

// ── Cal.com provider ─────────────────────────────────────────────────────────
// Docs: https://cal.com/docs/api-reference/v2  (slots api-version 2024-09-04,
// bookings api-version 2026-02-25). Cal.com REQUIRES an attendee email, so we
// fall back to the owner's email when the customer only gave a phone number.
class CalComCalendar implements CalendarProvider {
  constructor(
    private apiKey: string,
    private eventTypeId: number,
    private timeZone: string,
    private fallbackEmail: string,
  ) {}

  async getAvailability(opts?: { afterDate?: string; limit?: number }): Promise<Slot[]> {
    const limit = opts?.limit ?? 4;
    const now = new Date();
    const start = opts?.afterDate ? new Date(`${opts.afterDate}T00:00:00Z`) : now;
    const end = new Date(start.getTime() + business.bookingHorizonDays * 86_400_000);

    const url =
      `https://api.cal.com/v2/slots?eventTypeId=${this.eventTypeId}` +
      `&start=${encodeURIComponent(start.toISOString())}` +
      `&end=${encodeURIComponent(end.toISOString())}` +
      `&timeZone=${encodeURIComponent(this.timeZone)}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${this.apiKey}`, "cal-api-version": "2024-09-04" },
    });
    if (!res.ok) throw new Error(`Cal.com slots error ${res.status}`);
    const json = (await res.json()) as { data?: Record<string, { start: string }[]> };
    const data = json.data ?? {};

    const slots: Slot[] = [];
    for (const date of Object.keys(data).sort()) {
      for (const s of data[date]) {
        if (slots.length >= limit) break;
        slots.push({ id: s.start, label: labelForSlotId(s.start) });
      }
      if (slots.length >= limit) break;
    }
    return slots;
  }

  async book(slotId: string, details: BookingDetails): Promise<{ ok: boolean; reason?: string }> {
    const start = new Date(slotId);
    if (isNaN(start.getTime())) return { ok: false, reason: "invalid_slot" };

    const body = {
      start: start.toISOString(),
      eventTypeId: this.eventTypeId,
      attendee: {
        name: details.name,
        email: details.email && details.email.includes("@") ? details.email : this.fallbackEmail,
        timeZone: this.timeZone,
        language: "en",
        ...(details.phone ? { phoneNumber: details.phone } : {}),
      },
      ...(details.notes ? { bookingFieldsResponses: { notes: details.notes } } : {}),
    };

    const res = await fetch("https://api.cal.com/v2/bookings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "cal-api-version": "2026-02-25",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      if (process.env.NODE_ENV !== "production") {
        const txt = await res.text().catch(() => "");
        console.error(`Cal.com booking error ${res.status}: ${txt}`);
      }
      return { ok: false, reason: `calcom_${res.status}` };
    }
    return { ok: true };
  }
}

// ── Provider selection ───────────────────────────────────────────────────────
function makeCalendar(): CalendarProvider {
  if (process.env.CALENDAR_PROVIDER === "calcom") {
    const key = process.env.CALCOM_API_KEY;
    const evt = process.env.CALCOM_EVENT_TYPE_ID;
    if (!key || !evt) {
      throw new Error(
        "CALENDAR_PROVIDER=calcom requires CALCOM_API_KEY and CALCOM_EVENT_TYPE_ID env vars.",
      );
    }
    return new CalComCalendar(
      key,
      Number(evt),
      process.env.CALCOM_TIMEZONE ?? "America/New_York",
      process.env.CALCOM_FALLBACK_EMAIL ?? process.env.LEAD_EMAIL ?? "owner@example.com",
    );
  }
  return new DemoCalendar();
}

export const calendar: CalendarProvider = makeCalendar();
