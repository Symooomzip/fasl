// Who writes: three free plans first, each with its own key, then the AI of Cloudflare, whose free allowance is kept for the search. A key that is missing is simply skipped.
// The keys are secrets of the Worker (npx wrangler secret put GROQ_KEY), never in a file and never sent to the page.
const CLOUD = { find: "@cf/google/gemma-4-26b-a4b-it", write: "@cf/google/gemma-4-26b-a4b-it", second: "@cf/openai/gpt-oss-120b" };
const KEYS = [
  { name: "groq", key: "GROQ_KEY", url: "https://api.groq.com/openai/v1/chat/completions", model: "openai/gpt-oss-120b", more: { reasoning_effort: "low" } },
  { name: "openrouter", key: "OPENROUTER_KEY", url: "https://openrouter.ai/api/v1/chat/completions", model: "google/gemma-4-31b-it:free", more: { models: ["google/gemma-4-31b-it:free", "nvidia/nemotron-3.5-super-vl:free"], reasoning: { enabled: false } } },   // the first one is often crowded: OpenRouter then takes the second by itself
  { name: "gemini", key: "GEMINI_KEY", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model: "gemini-3.5-flash-lite" },
];
const PATIENCE = 20000;

export function json(text) { if (text && typeof text === "object") return text; const m = /\{[\s\S]*\}/.exec(text ?? ""); if (!m) return null; try { return JSON.parse(m[0]); } catch { return null; } }

/** The AIs that can be asked now, in order. cloud: is there still room in the day's share of Cloudflare? */
export function writers(env, cloud) {
  const keyed = KEYS.filter((k) => env[k.key]); if (env.ONLY) return keyed.filter((k) => k.name === env.ONLY).map((k) => k.name);
  return [...keyed.map((k) => k.name), ...(cloud || !keyed.length ? ["cloudflare"] : [])];
}

async function one(env, name, role, messages, limit) {
  if (name === "cloudflare") {
    const model = CLOUD[role], r = await env.AI.run(model, { messages, max_completion_tokens: limit, temperature: 0, ...(model.includes("gpt-oss") ? { reasoning_effort: "low" } : { chat_template_kwargs: { enable_thinking: false } }) });
    return { out: json(r.response ?? r.choices?.[0]?.message?.content), neurons: r.usage?.neurons ?? 0 };
  }
  const k = KEYS.find((v) => v.name === name), r = await fetch(k.url, { method: "POST", signal: AbortSignal.timeout(PATIENCE), headers: { "content-type": "application/json", authorization: `Bearer ${env[k.key]}` }, body: JSON.stringify({ model: k.model, messages, max_tokens: limit, temperature: 0, response_format: { type: "json_object" }, ...k.more }) });
  if (!r.ok) { await r.body?.cancel(); throw new Error(`${name} ${r.status}`); }               // the status only: an error page can repeat the key
  return { out: json((await r.json()).choices?.[0]?.message?.content), neurons: 0 };
}

/** Asks the first AI that answers with something readable. Gives {out, by, neurons}, or throws when none of them does. */
export async function ask(env, names, role, system, user, limit) {
  const messages = [{ role: "system", content: system }, { role: "user", content: user }], failed = []; let neurons = 0;
  for (const name of names) {
    try { const r = await one(env, name, role, messages, limit); neurons += r.neurons; if (r.out) return { out: r.out, by: name, neurons }; failed.push(`${name} unreadable`); }
    catch (e) { failed.push(/4006|allocation/i.test(String(e)) ? "cloudflare full" : e.name === "TimeoutError" ? `${name} slow` : String(e.message).slice(0, 80)); console.warn(failed.at(-1)); }
  }
  throw Object.assign(new Error(failed.join(", ")), { full: failed.length > 0 && failed.every((f) => /full|429/.test(f)) });
}
