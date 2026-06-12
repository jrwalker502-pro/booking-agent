import { NextRequest } from "next/server";
import { runConversation } from "@/lib/agent-core";
import { conversationStore, type Msg } from "@/lib/conversation-store";
import { isValidTwilioSignature } from "@/lib/twilio-verify";

// ─────────────────────────────────────────────────────────────────────────────
// SMS CHANNEL — Twilio inbound-message webhook.
//
// A customer texts the business's Twilio number; Twilio POSTs here; we run the
// shared agent brain (lib/agent-core) and reply with TwiML. The thread is kept
// per phone number in `conversationStore` (in-memory locally, Upstash Redis in
// production — see lib/conversation-store.ts).
//
// Security: if TWILIO_AUTH_TOKEN is set, every request's X-Twilio-Signature is
// validated, so only real Twilio calls are honored. Set SMS_WEBHOOK_URL if the
// public URL differs from the reconstructed host (e.g. a custom domain).
// ─────────────────────────────────────────────────────────────────────────────

const MAX_TURNS_KEPT = 40;

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function twiml(message: string, status = 200): Response {
  const body = `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${xmlEscape(message)}</Message></Response>`;
  return new Response(body, {
    status,
    headers: { "content-type": "text/xml; charset=utf-8" },
  });
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const params: Record<string, string> = {};
    for (const [k, v] of form.entries()) params[k] = String(v);

    // Verify the request really came from Twilio (when configured).
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    if (authToken) {
      const proto = req.headers.get("x-forwarded-proto") ?? "https";
      const host = req.headers.get("host") ?? "";
      const url = process.env.SMS_WEBHOOK_URL ?? `${proto}://${host}${req.nextUrl.pathname}`;
      const sig = req.headers.get("x-twilio-signature");
      if (!isValidTwilioSignature(authToken, sig, url, params)) {
        console.warn("Rejected SMS webhook: invalid Twilio signature.");
        return new Response("Forbidden", { status: 403 });
      }
    }

    const from = (params.From ?? "").trim();
    const text = (params.Body ?? "").trim();
    if (!from || !text) return twiml("Sorry, I didn't catch that — could you resend your message?");

    const prior = (await conversationStore.get(from)) ?? [];
    const messages: Msg[] = [...prior, { role: "user", content: text }];

    const { message, complete } = await runConversation(messages, "sms");

    if (complete) {
      await conversationStore.del(from); // booking done — next text starts fresh
    } else {
      const updated: Msg[] = [...messages, { role: "assistant", content: message }];
      await conversationStore.set(from, updated.slice(-MAX_TURNS_KEPT));
    }

    return twiml(message || "Thanks — give me one moment.");
  } catch (err) {
    console.error("SMS webhook error:", err);
    return twiml("Sorry — something went wrong on our end. Please try again in a minute.");
  }
}
