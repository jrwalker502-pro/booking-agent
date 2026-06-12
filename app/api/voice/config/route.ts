import { NextResponse } from "next/server";
import { buildSystemPrompt, TOOLS } from "@/lib/agent-core";

// Returns the current voice system prompt + tool schemas, generated from the live
// business config. Copy these into the Retell/Vapi agent so its setup always
// matches the code. GET /api/voice/config
export async function GET() {
  return NextResponse.json({
    systemPrompt: buildSystemPrompt("voice"),
    tools: TOOLS.map((t) => ({
      name: t.name,
      description: t.description,
      parameters: t.input_schema,
    })),
    note: "Point each function's webhook at POST /api/voice/tool on this deployment.",
  });
}
