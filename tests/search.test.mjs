// The search of the server on its real data, without any AI: an article must be the closest one to itself.
import test from "node:test"; import assert from "node:assert"; import fs from "node:fs";
import { open, read, find, search } from "../server/search.js";

const root = new URL("../", import.meta.url), assets = { fetch: async (u) => new Response(fs.readFileSync(new URL(`server/public${new URL(u).pathname}`, root))) };
test("search", async () => {
  const s = await open(assets); assert.equal(s.laws.length, 10); assert.equal(s.n.length, s.size.length);
  const vector = (r) => Float32Array.from(s.bytes.subarray(r * 1024, r * 1024 + 1024));
  for (const [law, n] of [["labour", "39"], ["commerce", "316"], ["penal", "503-1-1"], ["home_lease", "34"]]) {
    const i = find(s, law, n); assert.equal(read(s, i).id, `${law} ${n}`); assert.equal(search(s, [vector(s.row.indexOf(i))], [law], 5)[0], i);
  }
  const v = vector(0), t = performance.now(); for (let i = 0; i < 20; i++) search(s, [v, v, v], ["labour"], 10);
  console.log(`${((performance.now() - t) / 20).toFixed(1)} ms a search`);
});
