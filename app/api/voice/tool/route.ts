import { NextRequest, NextResponse } from "next/server";
import { runTool, sendOwnerEmail } from "@/lib/agent-core";

// ─────────────────────────────────────────────────────────────────────────────
// VOICE TOOL WEBHOOK
//
// A voice platform (Retell / Vapi) runs the phone conversation and STT/TTS. When
// its LLM decides to check availability or book, it calls THIS endpoint as a
// "custom function". We execute the SAME shared tool (lib/agent-core) the website
// chat uses, so phone bookings land on the same calendar and notify the owner the
// same way. Stateless — safe on Vercel serverless.
//
// Wire the platform's custom functions (get_availability, book_appointment,
// request_callback) to POST here. Request shapes differ per platform, so we read
// the tool name + args leniently. See VOICE-SETUP.md.
// ─────────────────────────────────────────────────────────────────────────────

type Loose = Record<string, unknown>;

function pick(obj: Loose, ...keys: string[]): unknown {
  for (const k of keys) if (obj && obj[k] !== undefined) return obj[k];
  return undefined;
}

// Extract { name, args } from the common platform payload shapes.
function parseCall(body: Loose): { name: string; args: Loose } | null {
  // Retell custom function: { name, args, call }
  let name = pick(body, "name", "function_name", "tool", "tool_name");
  let args = pick(body, "args", "arguments", "parameters", "input");

  // Vapi: { message: { toolCalls: [{ function: { name, arguments } }] } }
  if (!name) {
    const msg = body.message as Loose | undefined;
    const calls = (msg?.toolCalls ?? msg?.tool_calls) as Loose[] | undefined;
    const fn = calls?.[0]?.function as Loose | undefined;
    if (fn) {
      name = fn.name;
      args = fn.arguments ?? fn.args;
    }
  }

  if (typeof args === "string") {
    try {
      args = JSON.parse(args);
    } catch {
      args = {};
    }
  }
  if (!name || typeof name !== "string") return null;
  return { name, args: (args as Loose) ?? {} };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Loose;
    if (process.env.NODE_ENV !== "production") {
      console.log("\n[VOICE TOOL CALL]\n" + JSON.stringify(body).slice(0, 800) + "\n");
    }

    const call = parseCall(body);
    if (!call) {
      return NextResponse.json(
        { error: "Could not find a tool name in the request body." },
        { status: 400 },
      );
    }

    const result = await runTool(call.name, call.args);

    // Phone calls have no photos; notify the owner immediately on a terminal tool.
    if (result.terminal && result.email) {
      await sendOwnerEmail(result.email);
    }

    // Return the tool's content as the function result for the voice LLM. Most
    // platforms accept a JSON body and stringify it back to the model.
    let parsed: unknown = result.content;
    try {
      parsed = JSON.parse(result.content);
    } catch {
      /* content was a plain string */
    }
    return NextResponse.json({ result: parsed });
  } catch (err) {
    console.error("Voice tool error:", err);
    return NextResponse.json({ error: "tool execution failed" }, { status: 500 });
  }
}

// Lets you sanity-check the endpoint is deployed.
export async function GET() {
  return NextResponse.json({
    ok: true,
    info: "POST a voice-platform function call here. Functions: get_availability, book_appointment, request_callback.",
  });
}
