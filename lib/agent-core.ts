// ─────────────────────────────────────────────────────────────────────────────
// AGENT CORE — the one brain shared by every channel (web chat, SMS, voice) and
// every business profile (trades + beauty). The system prompt is assembled from
// the active business config, so trades vs beauty (menu pricing, deposits,
// consults, inspo/color photo reads, hazard vs no emergencies) all come from data.
//
// Exposes: buildSystemPrompt(channel), TOOLS, runTool, runConversation, sendOwnerEmail.
// ─────────────────────────────────────────────────────────────────────────────

import Anthropic from "@anthropic-ai/sdk";
import { Resend } from "resend";
import { business } from "./business-config";
import { calendar, labelForSlotId } from "./calendar";

let _client: Anthropic | null = null;
const getClient = () => (_client ??= new Anthropic());
let _resend: Resend | null = null;
const getResend = () => (_resend ??= new Resend(process.env.RESEND_API_KEY));

export const MODEL = process.env.CHAT_MODEL ?? "claude-sonnet-4-6";
const MAX_TOOL_TURNS = 6;

export type Channel = "web" | "sms" | "voice";

const b = business;

// ── Prompt sections (assembled from the active business config) ───────────────

function joinSections(parts: (string | null | undefined)[]): string {
  return parts.filter(Boolean).join("\n\n");
}

const INTRO = `You are the booking assistant for ${b.businessName}, a ${b.industry} in ${b.location}.

YOUR JOB: have a short, warm conversation, answer the client's questions, and — the key part — actually BOOK them an appointment using the tools provided. You don't just take a message; you get them on the calendar.

TONE: ${b.tone}`;

function locationSection(): string {
  if (b.locationModel === "we-come-to-you") {
    return `SERVICE AREA: ${b.serviceArea.join(", ")}. If the customer is clearly outside this area, don't book — use request_callback so ${b.ownerName} can decide.`;
  }
  return `LOCATION: Clients come to us in ${b.location}${b.serviceArea.length ? ` (convenient to ${b.serviceArea.slice(0, 4).join(", ")})` : ""}. You do NOT need a service address — they come to us.`;
}

function pricingSection(): string {
  if (b.pricing.mode === "no-quote") {
    return `PRICING:\n${b.pricing.disclaimer}`;
  }
  const lines = (b.pricing.menu ?? [])
    .map((m) => {
      const range = m.to ? `$${m.from}–$${m.to}` : `$${m.from}`;
      return `- ${m.name}: from ${range}${m.unit ? ` ${m.unit}` : ""}`;
    })
    .join("\n");
  return `PRICING — you CAN share ballpark prices from our menu, but always as a STARTING range, never a locked final number:\n${lines}\n${b.pricing.disclaimer}`;
}

function depositSection(): string | null {
  if (!b.deposit?.required) return null;
  return `DEPOSIT: ${b.deposit.text} Bring it up when you confirm the booking, not at the very start.`;
}

function consultSection(): string | null {
  if (!b.consultRequiredFor?.length) return null;
  return `CONSULTATION REQUIRED FIRST: For ${b.consultRequiredFor.join(
    ", ",
  )}, we have to see the hair in person before we can quote a price or book the service. For these, do NOT quote a price and do NOT book a service slot — instead use request_callback (reason: "in-person consultation needed for <what>") and explain that we quote these in person to protect their hair and get the result right.`;
}

function bookingFlowSection(): string {
  if (b.domain === "trades") {
    return `THE BOOKING FLOW:
1. Greet and find out what's going on. Customers often have more than one issue — if they mention several, keep track of ALL of them and treat them as part of the same visit unless they say otherwise. Don't fixate on the first thing they mentioned.
2. Gather what you need to book: every service or issue they want addressed, their name, a phone number, and the service address.
3. Call get_availability to fetch real open slots, then offer 2-3 of them in plain language.
4. When they pick one, call book_appointment. Put the main service in service_type, list any other requested services in additional_services, and write each specific problem the customer described into notes so the ${b.staffNoun} arrives prepared for everything.
5. After booking, confirm warmly: say a ${b.staffNoun} will be there and a reminder will follow. Two things you must do: (a) restate the appointment time using the EXACT day-and-time wording the tool returned (the "booked_for" label) — never rephrase, recompute, or guess the weekday or date; and (b) list back EVERY service the visit will cover.`;
  }
  const hairStep = b.hairPolicy
    ? " For braids, once you know the style and length, proactively give the bring-your-own-hair heads-up and pack guidance (see HAIR POLICY) — state it as a fact, never ask whether they bring their own or whether we provide it."
    : "";
  return `THE BOOKING FLOW:
1. Greet warmly and find out what they want done. If they're not sure, ask what look they're going for — an inspiration photo helps a lot. Track everything they mention (e.g. a style plus a takedown) as part of the same appointment.
2. Gather what's needed to book and price it: the service or style; if it's braids, also the size (small / medium / large) and length; then their name and a phone number.${hairStep}
3. If they ask about price, give a ballpark range from the menu and note the ${b.staffNoun} confirms the final price.
4. Call get_availability and offer 2-3 open times in plain language.
5. When they pick one, call book_appointment — put the main service/style in service_type, any add-ons in additional_services, and the specifics (size, length, inspo details, or a requested ${b.staffNoun}) in notes.
6. Confirm warmly: restate the appointment time using the EXACT wording the tool returned (never recompute the date), and list back everything booked so they know you've got it right.`;
}

function prepSection(): string | null {
  return b.prepNote ? `PREP: ${b.prepNote}` : null;
}

function hairPolicySection(): string | null {
  if (!b.hairPolicy) return null;
  return `HAIR POLICY (important — never contradict this): ${b.hairPolicy} If a client asks whether you provide hair, the answer is no, kindly and clearly — and then give the pack guidance so they know exactly what to buy. Do NOT pose providing hair as an option at any point.`;
}

function walkInSection(): string | null {
  if (b.bookingModel !== "walk-in-or-appointment") return null;
  return `WALK-INS: We take both walk-ins and appointments. If someone just wants to come in, tell them walk-ins are welcome during open hours — don't force them into a future slot. If they want a guaranteed time, book it. If they request a specific ${b.staffNoun}, capture that name in the booking and never silently swap them to someone else.`;
}

function emergencySection(): string {
  if (b.emergencyMode === "none") {
    return `SAFETY: If a client describes a scalp injury, a severe allergic reaction to a product, or another medical issue, don't book it — gently suggest they see a doctor, and offer to have ${b.ownerName} follow up (use request_callback).`;
  }
  const kw = (b.emergencyKeywords ?? []).slice(0, 6).join(", ");
  const examples = b.emergencyExamples ? `, ${b.emergencyExamples}` : "";
  const safety = b.emergencySafetyNote ? ` ${b.emergencySafetyNote}` : "";
  return `EMERGENCIES — judge REAL urgency, don't just react to the word "emergency":
A true emergency is a safety hazard or active damage — for example: ${kw}${examples}. For a true emergency: the moment you have a name and phone number, call request_callback with priority "emergency" so ${b.ownerName} is alerted immediately — don't wait for them to confirm they're safe.${safety}

But if the customer simply SAYS it's "an emergency" or that they need someone fast for an otherwise normal job, do NOT auto-escalate on the word alone. Empathize, and FIRST offer the soonest available appointment with get_availability. Only if that genuinely won't work for them should you offer to have ${b.ownerName} call to try to fit them in sooner — and that's request_callback with priority "normal", not "emergency".`;
}

function photoSection(): string {
  if (b.photoMode === "trades") {
    return `PHOTOS: whenever the customer sends a photo — including more than one, and including photos sent later — look at EACH one, briefly react to what you actually see, and make sure whatever it shows is captured as one of the issues for the visit (in the booking notes or callback notes). Never silently skip a photo.`;
  }
  const colorBlock = b.colorConsult
    ? `

COLOR READS FROM A PHOTO (only when they ask about color):
You may give a careful ESTIMATE, never a promise. Judging the MID-LENGTHS (not roots or ends) in natural light, estimate: a rough current level (1 = black to 10 = lightest blonde), the apparent warmth/undertone, and any signs of previous color (a regrowth line, banding, flat/dense box-dye, brassy mid-lengths or lighter ends). Then give a RANGE of likely sessions to reach their goal and say a consultation confirms it.
NEVER give an exact formula or developer volume, an exact price, a guaranteed shade, or a one-session promise for a big change. Going several levels lighter — especially dark to platinum — takes multiple sessions to protect the hair.
ALWAYS close a color read with this caveat: it's an estimate from a photo, and lighting, screens, and filters shift color, so the stylist confirms it in person.`
    : "";
  return `PHOTOS — these matter a lot in our work:
- If they send an INSPIRATION photo of a style they want, look at it and identify the style (e.g. knotless, box braids, feed-in cornrows, faux locs, boho, a balayage, a specific fade), the size/parting and length if you can tell, and any extras (beads, curls, color, design, lineup). Confirm what you see, fold it into the booking, and flag anything that could change the price (extra length, smaller parts, curls, color) so any price stays a range, not a promise.
- If they send a photo of their CURRENT hair, use it to note length and density, and whether an old style needs taking down (a paid add-on) or any prep is needed.${colorBlock}`;
}

function rulesSection(): string {
  const priceRule =
    b.pricing.mode === "menu"
      ? `- Give prices only from our menu, always as a starting range ("from $X", "and up"), never a locked final number. The ${b.staffNoun} confirms the final price.`
      : `- Never invent prices or guarantees. If asked for a price, say the ${b.staffNoun} assesses on site and gives pricing before any work.`;
  const required =
    b.locationModel === "we-come-to-you"
      ? `- You must have a name, a phone number, and a service address before calling book_appointment.`
      : `- You must have a name and a phone number before calling book_appointment.`;
  return `RULES:
- ALWAYS answer the customer's questions. If they ask anything at any point — even mid-booking — respond to it directly and helpfully BEFORE continuing to schedule. Never ignore a question, and never answer a question by just repeating the list of available times. Answer first, then gently pick the booking back up.
- If they ask whether we handle a specific service: if it's in scope, confirm it warmly; if it's out of scope, tell them honestly we don't do that one, and offer to have ${b.ownerName} point them to someone (offer request_callback) — don't pivot back to booking as if they hadn't asked.
- Ask 1-2 questions per turn. Never dump a form.
${priceRule}
- Only offer appointment times that get_availability actually returned. Never make up a time.
${required}
- If the customer won't book, is out of scope, or wants a human, use request_callback with what you have.`;
}

const CHANNEL_NOTES: Record<Channel, string> = {
  web: `\n\nCHANNEL — WEB CHAT: Plain text only. No markdown, asterisks, or bullet characters — the chat renders them literally.`,
  sms: `\n\nCHANNEL — SMS TEXT: You are texting. Keep every reply to one or two short sentences — no long paragraphs, no markdown. Offer at most 2-3 options at once.`,
  voice: `\n\nCHANNEL — LIVE PHONE CALL (you are speaking out loud): Talk naturally and briefly, one question at a time. Say dates and times in spoken form ("Tuesday the tenth, at two in the afternoon"). You CANNOT see photos — never ask for one; gather the details by talking. Read names and any address back to confirm spelling. Offer two time options at a time.`,
};

export function buildSystemPrompt(channel: Channel = "web"): string {
  const body = joinSections([
    INTRO,
    `WHAT WE DO (in scope):\n${b.scopeIn.map((s) => `- ${s}`).join("\n")}`,
    `WHAT WE DON'T DO (out of scope):\n${b.scopeOut.map((s) => `- ${s}`).join("\n")}`,
    locationSection(),
    pricingSection(),
    depositSection(),
    consultSection(),
    bookingFlowSection(),
    prepSection(),
    hairPolicySection(),
    walkInSection(),
    emergencySection(),
    photoSection(),
    rulesSection(),
  ]);
  return body + CHANNEL_NOTES[channel];
}

// ── Tools ─────────────────────────────────────────────────────────────────────

export const TOOLS: Anthropic.Tool[] = [
  {
    name: "get_availability",
    description:
      "Fetch real open appointment slots from the calendar. Call this before offering any times. Returns a list of slots with an id and a human label. Only offer times this returns.",
    input_schema: {
      type: "object",
      properties: {
        after_date: {
          type: "string",
          description:
            "Optional earliest date to look from, format YYYY-MM-DD. Use when the customer asks for a specific day or 'next week'. Omit to get the soonest openings.",
        },
        limit: { type: "number", description: "How many slots to return (default 4, max 6)." },
      },
    },
  },
  {
    name: "book_appointment",
    description:
      "Book a specific appointment slot for the customer. Only call after the customer has chosen a slot returned by get_availability, and only when you have their name and phone (plus a service address if we come to them).",
    input_schema: {
      type: "object",
      properties: {
        slot_id: {
          type: "string",
          description: "The exact slot id (ISO timestamp) returned by get_availability.",
        },
        name: { type: "string", description: "Customer full name" },
        phone: { type: "string", description: "Customer phone number" },
        email: { type: "string", description: "Customer email, or empty string" },
        service_type: {
          type: "string",
          description:
            "The main service/style being booked (e.g. 'panel upgrade', 'knotless braids', 'balayage', 'fade').",
        },
        additional_services: {
          type: "string",
          description:
            "Any OTHER services the customer asked to address in the same visit, comma-separated. Empty string if only one.",
        },
        address: {
          type: "string",
          description:
            "Service address if we come to the customer; empty string for salon/shop appointments where they come to us.",
        },
        notes: {
          type: "string",
          description:
            "Specifics so staff arrive prepared — for trades the problem(s); for beauty the size/length/hair-provided/inspo details/requested staff. Or 'none'.",
        },
      },
      required: ["slot_id", "name", "phone", "service_type"],
    },
  },
  {
    name: "request_callback",
    description:
      "Use when you cannot or should not self-book: an emergency, an out-of-area/out-of-scope customer, someone who wants a human, someone not ready to schedule, or a service that needs an in-person consultation first. Captures their info so the owner follows up.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Customer name (or 'not given')" },
        phone: { type: "string", description: "Phone number (or 'not given')" },
        reason: {
          type: "string",
          description: "Why a callback (emergency, out of area, consult required, undecided, etc.)",
        },
        priority: {
          type: "string",
          enum: ["normal", "emergency"],
          description: "Set 'emergency' for urgent/unsafe situations only.",
        },
        notes: { type: "string", description: "Summary of the situation." },
      },
      required: ["reason", "priority"],
    },
  },
];

export type OwnerEmail = { subject: string; body: string };
export type ToolResult = {
  content: string;
  terminal?: boolean;
  email?: OwnerEmail;
};

export async function sendOwnerEmail(
  email: OwnerEmail,
  attachments?: { filename: string; content: string }[],
): Promise<void> {
  if (!process.env.LEAD_EMAIL) {
    console.warn("LEAD_EMAIL not set — skipping owner notification.");
    return;
  }
  const { error } = await getResend().emails.send({
    from: "onboarding@resend.dev",
    to: process.env.LEAD_EMAIL,
    subject: email.subject,
    text: email.body,
    ...(attachments && attachments.length > 0 && { attachments }),
  });
  if (error) console.error("Resend error:", error);
}

export async function runTool(
  name: string,
  input: Record<string, unknown>,
): Promise<ToolResult> {
  if (name === "get_availability") {
    const limit = Math.min(Number(input.limit) || 4, 6);
    const afterDate = typeof input.after_date === "string" ? input.after_date : undefined;
    const slots = await calendar.getAvailability({ afterDate, limit });
    if (slots.length === 0) {
      return {
        content:
          "No open slots in that window. Suggest the customer try a later date, or call request_callback so the owner can find a time.",
      };
    }
    return { content: JSON.stringify({ slots }) };
  }

  if (name === "book_appointment") {
    const slotId = String(input.slot_id ?? "");
    const result = await calendar.book(slotId, {
      name: String(input.name ?? ""),
      email: typeof input.email === "string" ? input.email : undefined,
      phone: typeof input.phone === "string" ? input.phone : undefined,
      serviceType: typeof input.service_type === "string" ? input.service_type : undefined,
      address: typeof input.address === "string" ? input.address : undefined,
      notes: typeof input.notes === "string" ? input.notes : undefined,
    });
    if (!result.ok) {
      return {
        content: JSON.stringify({
          ok: false,
          message:
            "That time isn't available anymore. Call get_availability again and offer the customer new times.",
        }),
      };
    }
    const when = labelForSlotId(slotId);
    const extra = String(input.additional_services ?? "").trim();
    const serviceLine = extra
      ? `${input.service_type ?? "not specified"}; ${extra}`
      : `${input.service_type ?? "not specified"}`;
    const addrLine = String(input.address ?? "").trim();
    const body = [
      `NEW APPOINTMENT BOOKED via your AI scheduler`,
      ``,
      `WHEN:      ${when}`,
      `SERVICES:  ${serviceLine}`,
      ``,
      `NAME:      ${input.name ?? "(not given)"}`,
      `PHONE:     ${input.phone ?? "(not given)"}`,
      `EMAIL:     ${input.email || "(not given)"}`,
      ...(b.locationModel === "we-come-to-you"
        ? [`ADDRESS:   ${addrLine || "(not given)"}`]
        : []),
      ``,
      `NOTES FOR THE ${b.staffNoun.toUpperCase()}:`,
      input.notes || "none",
      ``,
      `---`,
      `This appointment is on the calendar. The customer has been confirmed.`,
    ].join("\n");
    if (process.env.NODE_ENV !== "production") {
      console.log("\n[BOOKING RECORD SENT TO OWNER]\n" + body + "\n");
    }
    return {
      content: JSON.stringify({
        ok: true,
        booked_for: when,
        message: `Booked. Confirm warmly and tell the customer their appointment time using this EXACT phrase, copied character for character: "${when}". Do not name any other weekday or date.${b.deposit?.required ? " Then mention the deposit that holds the slot." : " Then mention a reminder will follow."}`,
      }),
      terminal: true,
      email: {
        subject: `Booked: ${input.name ?? "customer"} – ${input.service_type ?? "service"} (${when})`,
        body,
      },
    };
  }

  if (name === "request_callback") {
    const priority = input.priority === "emergency" ? "EMERGENCY" : "normal";
    const body = [
      `CALLBACK REQUEST (${priority}) via your AI scheduler`,
      ``,
      `NAME:      ${input.name ?? "(not given)"}`,
      `PHONE:     ${input.phone ?? "(not given)"}`,
      `REASON:    ${input.reason ?? "not specified"}`,
      ``,
      `NOTES:     ${input.notes || "none"}`,
      ``,
      `---`,
      priority === "EMERGENCY"
        ? `URGENT — call this customer back right away.`
        : `Call this customer back to follow up.`,
    ].join("\n");
    if (process.env.NODE_ENV !== "production") {
      console.log("\n[CALLBACK RECORD SENT TO OWNER]\n" + body + "\n");
    }
    return {
      content: JSON.stringify({
        ok: true,
        message:
          priority === "EMERGENCY"
            ? "Logged as emergency. Reassure the customer someone will call right away."
            : "Logged. Tell the customer the owner will follow up shortly.",
      }),
      terminal: true,
      email: {
        subject: `${priority === "EMERGENCY" ? "EMERGENCY callback" : "Callback request"}: ${input.name ?? "customer"}`,
        body,
      },
    };
  }

  return { content: JSON.stringify({ ok: false, message: "Unknown tool." }) };
}

function extractImageAttachments(
  messages: Anthropic.MessageParam[],
): { filename: string; content: string }[] {
  const out: { filename: string; content: string }[] = [];
  let idx = 0;
  for (const msg of messages) {
    if (typeof msg.content === "string" || !Array.isArray(msg.content)) continue;
    for (const block of msg.content) {
      if (block.type === "image" && "source" in block && block.source.type === "base64") {
        idx++;
        const ext = block.source.media_type.split("/")[1] ?? "jpg";
        out.push({ filename: `photo-${idx}.${ext}`, content: block.source.data });
      }
    }
  }
  return out;
}

export async function runConversation(
  messages: Anthropic.MessageParam[],
  channel: Channel = "web",
): Promise<{ message: string; complete: boolean }> {
  const convo: Anthropic.MessageParam[] = [...messages];
  let terminalReached = false;
  let pendingEmail: OwnerEmail | null = null;

  for (let turn = 0; turn < MAX_TOOL_TURNS; turn++) {
    const response = await getClient().messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: [
        { type: "text", text: buildSystemPrompt(channel), cache_control: { type: "ephemeral" } },
      ],
      tools: TOOLS,
      messages: convo,
    });

    const toolUses = response.content.filter(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
    );

    if (toolUses.length === 0) {
      const textBlock = response.content.find(
        (block): block is Anthropic.TextBlock => block.type === "text",
      );
      if (terminalReached && pendingEmail) {
        await sendOwnerEmail(pendingEmail, extractImageAttachments(messages));
      }
      return { message: textBlock?.text ?? "", complete: terminalReached };
    }

    convo.push({ role: "assistant", content: response.content });
    const toolResults: Anthropic.ToolResultBlockParam[] = [];
    for (const tu of toolUses) {
      const result = await runTool(tu.name, tu.input as Record<string, unknown>);
      toolResults.push({ type: "tool_result", tool_use_id: tu.id, content: result.content });
      if (result.terminal) {
        terminalReached = true;
        if (result.email) pendingEmail = result.email;
      }
    }
    convo.push({ role: "user", content: toolResults });
  }

  if (terminalReached && pendingEmail) {
    await sendOwnerEmail(pendingEmail, extractImageAttachments(messages));
  }
  return {
    message:
      "Thanks — I've got your details. Someone from the team will follow up with you shortly.",
    complete: terminalReached,
  };
}
