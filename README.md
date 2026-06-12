# Booking Agent — Lead-to-Booked-Job (Product #1)

A config-driven AI scheduling agent for local service businesses. It doesn't just
capture a lead — it **books the appointment on the calendar** and fires an owner
notification. Currently configured for an **HVAC** pilot (north-metro Atlanta).

Built on the proven Quiet Works stack: Next.js 16 + Anthropic SDK + Resend.
See the product spec in `../agentic-products/01-booking-agent-spec.md`.

## Run it locally
```bash
npm install
cp .env.example .env.local   # fill in ANTHROPIC_API_KEY, RESEND_API_KEY, LEAD_EMAIL
npm run dev                  # http://localhost:3000
```

## How it works
- `app/page.tsx` — chat UI (with photo upload), same pattern as the lead-intake app.
- `app/api/chat/route.ts` — the agent. Runs a tool loop with three tools:
  - `get_availability` — pulls real open slots from the calendar
  - `book_appointment` — books a slot, emails the owner the booking
  - `request_callback` — for emergencies / out-of-area / "talk to a human" (the human-in-the-loop gate)
- `lib/business-config.ts` — **the only file you edit to re-skin for a new client** (name, services, hours, service area, scope, emergency keywords).
- `lib/ui.ts` — client-safe display strings (business name, greeting, page title).
- `lib/calendar.ts` — `DemoCalendar` generates real slots from the configured hours and books them in-process (no external account). **Swap in a Cal.com / Google Calendar provider for production** — same interface, no other code changes.

## Re-skinning for a different client
1. Edit `lib/ui.ts` (business name, greeting, page title, **logoSrc + brandColor**).
2. Drop the client's logo file in `/public` and point `ui.logoSrc` at it (e.g. `/acme-logo.png`). It shows in the header and as a faint watermark behind the chat. Set `logoSrc: ""` for a text-only header. `brandColor` tints the send button, customer chat bubbles, and the background.
3. Edit `lib/business-config.ts` (industry, services, hours, service area, scope, emergency keywords).
4. Set `OWNER_PHONE` env if you want an override. Done.

## Using a real calendar (Cal.com)
By default the agent uses the in-process demo calendar. To put bookings on a client's real calendar:
1. Create a free Cal.com account + an event type for service visits.
2. Get an API key (Cal.com → Settings → Security → API Keys) and the event type's numeric id.
3. In `.env.local` set `CALENDAR_PROVIDER=calcom`, `CALCOM_API_KEY`, `CALCOM_EVENT_TYPE_ID`, `CALCOM_TIMEZONE`, `CALCOM_FALLBACK_EMAIL`.
The provider is implemented in `lib/calendar.ts` (`CalComCalendar`) against Cal.com API v2 — verify the `cal-api-version` headers against current docs when you activate it.

## What's tested (smoke-test.mjs)
- Booking happy path: collect details → offer real slots → book → confirm → owner email.
- Emergency path: gas-smell → safety instructions + immediate owner alert, no auto-book.
- Out-of-area path: declines to book, routes to callback.

Run with the dev server up: `node smoke-test.mjs`

## Not yet built (phase 2 — see the spec)
- SMS channel + appointment reminders + no-show re-nudge (Twilio).
- Post-appointment review request + rebooking (the `+#3` bundle).
- Customer-facing SMS/email confirmation (currently the in-chat message confirms; owner gets the email).
- Cal.com provider is wired but not yet verified against a live account (no client signed yet).
