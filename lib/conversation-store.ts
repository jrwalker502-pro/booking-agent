// ─────────────────────────────────────────────────────────────────────────────
// CONVERSATION STORE — per-phone-number SMS thread state.
//
// Pluggable so SMS works both locally and on Vercel serverless:
//   • In-memory (default)         — single process; fine for local dev.
//   • Upstash Redis (when configured) — survives serverless cold starts;
//     auto-selected when KV/Upstash env vars are present.
//
// Threads expire after TTL_SECONDS so abandoned conversations don't linger.
// ─────────────────────────────────────────────────────────────────────────────

import type Anthropic from "@anthropic-ai/sdk";

export type Msg = Anthropic.MessageParam;

const TTL_SECONDS = 60 * 60; // 1 hour

export interface ConversationStore {
  get(key: string): Promise<Msg[] | null>;
  set(key: string, msgs: Msg[]): Promise<void>;
  del(key: string): Promise<void>;
}

class MemoryStore implements ConversationStore {
  private m = new Map<string, { msgs: Msg[]; exp: number }>();
  async get(key: string): Promise<Msg[] | null> {
    const e = this.m.get(key);
    if (!e) return null;
    if (e.exp < nowSeconds()) {
      this.m.delete(key);
      return null;
    }
    return e.msgs;
  }
  async set(key: string, msgs: Msg[]): Promise<void> {
    this.m.set(key, { msgs, exp: nowSeconds() + TTL_SECONDS });
  }
  async del(key: string): Promise<void> {
    this.m.delete(key);
  }
}

class RedisStore implements ConversationStore {
  // Typed loosely to avoid a hard compile-time dependency when the package
  // isn't installed in some environment; constructed only when env is present.
  constructor(private redis: { get: Function; set: Function; del: Function }) {}
  private k(key: string) {
    return `sms:convo:${key}`;
  }
  async get(key: string): Promise<Msg[] | null> {
    const v = await this.redis.get(this.k(key));
    if (!v) return null;
    // @upstash/redis returns the parsed object directly.
    return (typeof v === "string" ? JSON.parse(v) : v) as Msg[];
  }
  async set(key: string, msgs: Msg[]): Promise<void> {
    await this.redis.set(this.k(key), JSON.stringify(msgs), { ex: TTL_SECONDS });
  }
  async del(key: string): Promise<void> {
    await this.redis.del(this.k(key));
  }
}

// Returns process-relative seconds. Date.now via a helper so it's easy to find.
function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function makeStore(): ConversationStore {
  const url =
    process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL ?? null;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN ?? null;

  if (url && token) {
    try {
      // Lazy require so local/dev without the env vars never touches the client.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { Redis } = require("@upstash/redis");
      return new RedisStore(new Redis({ url, token }));
    } catch (err) {
      console.error("Upstash Redis init failed, falling back to memory store:", err);
    }
  }
  return new MemoryStore();
}

export const conversationStore: ConversationStore = makeStore();
