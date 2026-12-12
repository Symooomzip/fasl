// Which AI answers when others fail. Every service here is a fake one.
import test from "node:test"; import assert from "node:assert"; import { ask, writers, json } from "../server/llm.js";

const good = { choices: [{ message: { content: 'Here: {"answered": true}' } }] }, keys = { GROQ_KEY: "a", OPENROUTER_KEY: "b", GEMINI_KEY: "c" };
const web = (answers) => { const seen = []; globalThis.fetch = async (u, o) => { const name = /groq/.test(u) ? "groq" : /openrouter/.test(u) ? "openrouter" : "gemini"; seen.push([name, o.headers.authorization]); const a = answers[name]; return new Response(JSON.stringify(a === 200 ? good : { error: "key a" }), { status: a }); }; return seen; };
const run = (env, cloud = true) => ask(env, writers(env, cloud), "write", "s", "u", 10);

test("the keys in order, then Cloudflare", async () => {
  const AI = { run: async () => ({ response: '{"answered": true}' }) }, seen = web({ groq: 429, openrouter: 200, gemini: 200 });
  assert.equal((await run({ ...keys, AI })).by, "openrouter"); assert.deepEqual(seen, [["groq", "Bearer a"], ["openrouter", "Bearer b"]]);
  web({ groq: 429, openrouter: 429, gemini: 503 }); assert.equal((await run({ ...keys, AI })).by, "cloudflare");
});
test("the day's share of Cloudflare is used up: only the keys, and Cloudflare when there is no key", () => {
  assert.deepEqual(writers(keys, false), ["groq", "openrouter", "gemini"]); assert.deepEqual(writers({ GROQ_KEY: "b" }, true), ["groq", "cloudflare"]); assert.deepEqual(writers({}, false), ["cloudflare"]);
});
test("everybody refuses: full when it is about limits, broken otherwise, and the key is never in the message", async () => {
  web({ groq: 429, openrouter: 429, gemini: 429 }); await assert.rejects(run(keys, false), (e) => e.full === true);
  web({ groq: 401, openrouter: 500, gemini: 429 }); await assert.rejects(run(keys, false), (e) => e.full === false && !/key a|Bearer/.test(e.message));
});
test("an answer that is not JSON is not an answer", () => { assert.equal(json("sorry"), null); assert.equal(json(undefined), null); assert.deepEqual(json('x {"a":1} y'), { a: 1 }); });
