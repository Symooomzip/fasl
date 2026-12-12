// The backup search finds the right article from everyday words, without any AI.
import test from "node:test"; import assert from "node:assert"; import { readFile } from "node:fs/promises"; import { open, read } from "../server/search.js"; import { openWords, searchWords, words } from "../server/words.js";
const assets = { fetch: async (u) => new Response(await readFile(new URL(`../server/public/data/${u.split("/").pop()}`, import.meta.url))) };

test("spelling variants are the same word", () => { assert.deepEqual(words("الأُجْرَة"), words("الاجره")); assert.deepEqual(words("Préavis"), ["preavis"]); });
test("search by words", async () => {
  const s = await open(assets), x = await openWords(assets), ids = (texts, laws) => searchWords(s, x, texts, laws, 8).map((i) => read(s, i).id);
  assert.ok(ids(["chèque sans provision", "إصدار شيك بدون توفير مؤونة عند تقديمه", "tireur d'un chèque qui omet de maintenir la provision"], ["commerce"]).includes("commerce 316"));
  assert.ok(ids(["garde des enfants", "تخول الحضانة للأم ثم للأب ثم لأم الأم", "la garde est confiée à la mère, puis au père"], ["family"]).includes("family 171"));
  const t = performance.now(); for (let i = 0; i < 10; i++) ids(["vol", "السرقة", "le vol"], ["penal"]); console.log(((performance.now() - t) / 10).toFixed(1), "ms a search");
});
test("an AI names the folders in its own way", async () => {
  const source = (await readFile(new URL("../server/index.js", import.meta.url), "utf8")), code = source.slice(source.indexOf("const FOLDERS"), source.indexOf("/** The article a point names")).replace("export ", ""), lawsNamed = new Function(`${code}; return lawsNamed;`)();   // index.js itself only loads inside Workers
  assert.deepEqual(lawsNamed(["criminal_procedure", "penal code", "Labour law", "Code des Obligations et des Contrats", "shop_lease", "penal"]), ["procedure", "penal", "labour", "contracts", "shop_lease"]);
  for (const l of ["constitution", "family", "penal", "procedure", "contracts", "labour", "commerce", "companies", "shop_lease", "home_lease"]) assert.deepEqual(lawsNamed([l]), [l]); assert.deepEqual(lawsNamed(null), []);
});
