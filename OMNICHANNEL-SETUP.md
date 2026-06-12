# Omnichannel Setup — Website + SMS + Phone (Voice)

One brain (`lib/agent-core.ts`), three channels. All book into the same calendar and send the owner the same notification.

| Channel | Endpoint | Who runs the conversation |
|---|---|---|
| Website chat | `/api/chat` | us (built-in) |
| SMS | `/api/sms` | us (built-in) |
| Phone / voice | `/api/voice/tool` | a voice platform (Retell), calling our tools |

## Step 0 — Deploy first (required)
SMS and voice webhooks must be reachable on the public internet — localhost won't work. Deploy to Vercel so you have a real base URL, e.g. `https://electric-booking-agent.vercel.app`. The endpoints above hang off that.

Quick check after deploy:
- `https://<your-app>/api/voice/config` → returns the voice prompt + tools (used in Step 2)
- `https://<your-app>/api/voice/tool` (GET) → returns an `ok: true` info blob

---

## Step 1 — Phone number
Easiest path: one **Twilio** number for SMS, and a **Retell** number for voice (Retell can also import a Twilio number if you want a single number for both — do that later if you want).

---

## Step 2 — Voice (Retell AI) — ~15 min, ~$0.07/min
1. Create an account at retellai.com and add a phone number (or import your Twilio one).
2. Create an **agent**. For the prompt, open `https://<your-app>/api/voice/config` and paste the `systemPrompt` value.
3. Add three **custom functions** — `get_availability`, `book_appointment`, `request_callback`. Copy each one's name/description/parameters from the `tools` array in `/api/voice/config`. Point **every** function's webhook URL at:
   ```
   POST https://<your-app>/api/voice/tool
   ```
4. Pick a natural voice, set the first message to something like the greeting in `lib/ui.ts`.
5. Assign the agent to your phone number. **Call it and book a test appointment** — you should get the owner email.

> The voice platform handles the call audio, speech-to-text, and text-to-speech. It calls our `/api/voice/tool` whenever it needs to check times or book — so phone bookings hit the same calendar and owner inbox as the website.

---

## Step 3 — SMS (Twilio) — ~10 min
1. In Twilio, buy a number (or use an existing one).
2. Console → the number → **Messaging → "A message comes in"** → Webhook →
   ```
   POST https://<your-app>/api/sms
   ```
3. Text the number — it should reply and walk you through booking.

**Production SMS (do both before relying on it):**
- **Durable state:** create an Upstash Redis DB (or Vercel KV) and set `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (Vercel KV's `KV_REST_API_URL`/`KV_REST_API_TOKEN` also work). Without these, SMS state is in-memory — fine locally, lost between Vercel serverless invocations. Code auto-detects and uses Redis when the vars are present (`lib/conversation-store.ts`).
- **Signature check:** set `TWILIO_AUTH_TOKEN` so `/api/sms` validates `X-Twilio-Signature` and rejects anything not from Twilio. If you use a custom domain, also set `SMS_WEBHOOK_URL` to the exact webhook URL Twilio calls.

---

## Env vars
Already used: `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, `LEAD_EMAIL`, optional `CHAT_MODEL`, calendar vars (see `.env.example`).
No new secret is strictly required for voice/SMS, but for production you should add Twilio signature validation to `/api/sms` (verify `X-Twilio-Signature` with your `TWILIO_AUTH_TOKEN`) so randoms can't hit the webhook.

## How to re-skin per client
Unchanged — edit `lib/ui.ts` + `lib/business-config.ts`. The voice prompt and tools regenerate automatically from config, so `/api/voice/config` always reflects the current client.
