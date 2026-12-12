// Which AI answers when others fail. Every service here is a fake one.
import test from "node:test"; import assert from "node:assert"; import { ask, writers, json } from "../server/llm.js";

const good = { choices: [{ message: { content: 'Here: {"answered": true}' } }] }, keys = { GROQ_KEY: "a", OPENROUTER_KEY: "b", BAZAARLINK_KEY: "c" };
const web = (answers) => { const seen = []; globalThis.fetch = async (u, o) => { const name = /groq/.test(u) ? "groq" : /openrouter/.test(u) ? "openrouter" : "bazaarlink"; seen.push([name, o.headers.authorization]); const a = answers[name]; return new Response(JSON.stringify(a === 200 ? good : { error: "key a" }), { status: a }); }; return seen; };
const run = (env, cloud = true) => ask(env, writers(env, cloud), "write", "s", "u", 10);

test("Cloudflare first, then the keys in order", async () => {
  const seen = web({ groq: 429, openrouter: 200, bazaarlink: 200 }), full = { run: async () => { throw new Error("4006: you have used up your daily free allocation"); } };
  assert.equal((await run({ ...keys, AI: { run: async () => ({ response: '{"answered": true}' }) } })).by, "cloudflare"); assert.equal(seen.length, 0);
  assert.equal((await run({ ...keys, AI: full })).by, "openrouter"); assert.deepEqual(seen, [["groq", "Bearer a"], ["openrouter", "Bearer b"]]);
});
test("the day's share of Cloudflare is used up: straight to the keys, and to Cloudflare when there is no key", () => {
  assert.deepEqual(writers(keys, false), ["groq", "openrouter", "bazaarlink"]); assert.deepEqual(writers({ GROQ_KEY: "b" }, true), ["cloudflare", "groq"]); assert.deepEqual(writers({}, false), ["cloudflare"]);
});
test("everybody refuses: full when it is about limits, broken otherwise, and the key is never in the message", async () => {
  web({ groq: 429, openrouter: 429, bazaarlink: 429 }); await assert.rejects(run(keys, false), (e) => e.full === true);
  web({ groq: 401, openrouter: 500, bazaarlink: 429 }); await assert.rejects(run(keys, false), (e) => e.full === false && !/key a|Bearer/.test(e.message));
});
test("an answer that is not JSON is not an answer", () => { assert.equal(json("sorry"), null); assert.equal(json(undefined), null); assert.deepEqual(json('x {"a":1} y'), { a: 1 }); });
