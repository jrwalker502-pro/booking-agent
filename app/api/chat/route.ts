import { NextRequest, NextResponse } from "next/server";
import type Anthropic from "@anthropic-ai/sdk";
import { runConversation } from "@/lib/agent-core";

// Website chat channel — runs the shared agent brain (lib/agent-core) over the
// full message history (text + photos) the browser sends each turn.
export async function POST(req: NextRequest) {
  try {
    const { messages } = (await req.json()) as { messages: Anthropic.MessageParam[] };
    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "messages array required" }, { status: 400 });
    }
    const { message, complete } = await runConversation(messages, "web");
    return NextResponse.json({ message, complete });
  } catch (err) {
    const status = (err as { status?: number })?.status;
    if (typeof status === "number") {
      console.error(`Anthropic ${status}: ${(err as Error).message}`);
      return NextResponse.json({ error: "AI service error. Please try again." }, { status: 500 });
    }
    console.error("Unexpected error:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
