// Drives a multi-turn conversation against the running server, exactly like the
// browser would (resending text history each turn). Prints each reply.
// URL defaults to local dev; override to test a deployment:
//   SMOKE_URL=https://electric-booking-agent.vercel.app/api/chat node smoke-test.mjs
const URL = process.env.SMOKE_URL ?? "http://localhost:3000/api/chat";

async function turn(messages) {
  const res = await fetch(URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(data)}`);
  return data;
}

async function runScript(label, userTurns) {
  console.log(`\n================ ${label} ================`);
  const messages = [];
  for (const userText of userTurns) {
    messages.push({ role: "user", content: userText });
    console.log(`\n🧑 USER: ${userText}`);
    const data = await turn(messages);
    console.log(`🤖 BOT: ${data.message}`);
    console.log(`   [complete=${data.complete}]`);
    messages.push({ role: "assistant", content: data.message });
    if (data.complete) break;
  }
}

console.log(`Target: ${URL}`);

await runScript("BOOKING HAPPY PATH", [
  "Hi, I need a panel upgrade quote and I've also got an outlet in the kitchen that stopped working.",
  "Sure — I'm Jim Walker, phone 770-555-1234, and the address is 123 Oak St, Roswell GA.",
  "Whatever you've got earliest works for me.",
  "Yes, the first one is perfect.",
]);

await runScript("EMERGENCY PATH", [
  "Help — there are sparks and a burning smell coming from my breaker panel.",
  "My name is Dana, number is 770-555-9876.",
]);

await runScript("OUT OF AREA PATH", [
  "Do you service Macon GA? I need an EV charger installed.",
]);

console.log("\n✅ smoke test finished");
