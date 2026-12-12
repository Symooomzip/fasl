// Fasl: a question -> the articles of Moroccan law that answer it, with quotes checked word by word. Runs on Cloudflare Workers.
import { DurableObject } from "cloudflare:workers";
import { open, read, find, search } from "./search.js";
import { locate } from "./quote.js";
import { unproved } from "./numbers.js";
import { ask, writers } from "./llm.js"; import { openWords, searchWords } from "./words.js";
import { REWRITE, ANSWER } from "./prompts.js";

const VECTOR = "@cf/baai/bge-m3", GIVEN = 8, LONGEST = 1800;
const TITLE = { constitution: "Constitution", family: "Family code", penal: "Penal code", procedure: "Criminal procedure", contracts: "Code of obligations and contracts, the general rule", labour: "Labour code", commerce: "Commercial code", companies: "Law on companies", shop_lease: "Law on leases of SHOPS and business premises, not homes", home_lease: "Law on leases of HOMES and offices" };
const language = (q) => /[؀-ۿ]/.test(q) ? "ar" : /[àâçéèêëîïôûùœ]|\b(le|la|les|un|une|des|du|est|je|mon|ma|mes|quel|quelle|quels|comment|peut|puis|dans|pour|que|qui|combien|sans)\b/i.test(q) ? "fr" : "en";

// "article 39 du code du travail", "الفصل 490 من القانون الجنائي"
const NAMES = { constitution: /constitution|دستور/i, family: /famille|moudawana|family|أسرة|الاسرة/i, procedure: /proc[ée]dure p[ée]nale|criminal procedure|مسطرة/i, penal: /p[ée]nal|penal|criminal code|جنائي/i, labour: /travail|labou?r|شغل/i, contracts: /obligations|\bdoc\b|contrats|التزامات/i, commerce: /code de commerce|commercial code|تجارة/i, companies: /5[-.]96|soci[ée]t[ée]s|companies/i, shop_lease: /49[-.]16/, home_lease: /67[-.]12/ };
function named(s, q) { const m = /(?:art(?:icle|\.)?|المادة|الفصل|فصل|مادة)\s*(\d+(?:-\d+)*)/i.exec(q), law = m && Object.keys(NAMES).find((l) => NAMES[l].test(q)); const i = law ? find(s, law, m[1]) : -1; return i < 0 ? [] : [i]; }

/** The folders an AI names. It does not always use our exact names: "labour law", "criminal_procedure", "Code des obligations et des contrats". */
const FOLDERS = [["procedure", /proc[eé]dur/i], ["shop_lease", /shop|commercial.?lease|49\.16/i], ["home_lease", /home|67\.12/i], ["constitution", /constit/i], ["family", /famil/i], ["penal", /penal|pénal|criminal/i], ["contracts", /contra|oblig/i], ["labour", /labou?r|travail/i], ["companies", /compan|soci[eé]t|5\.96/i], ["commerce", /commerc/i]];
export const lawsNamed = (list) => [...new Set((Array.isArray(list) ? list : []).map((l) => FOLDERS.find(([, like]) => like.test(String(l)))?.[0]).filter(Boolean))];

/** The article a point names: "family 171", "[family 171]", or only "171" when a single one of the given articles has that number. */
export function named_by(articles, name) { const t = String(name).replace(/[[\]]/g, "").trim(), same = articles.filter((v) => String(v.n) === t); return articles.find((v) => v.id === t) ?? (same.length === 1 ? same[0] : undefined); }

// the articles that an article sends to: "النسب المحددة في المادة 34"
const sent = (x) => [...x.ar.join(" ").matchAll(/(?:المادة|الفصل)\s+(\d+(?:-\d+)*)(?!\s*من (?:القانون|قانون|الظهير|ظهير|مدونة|مجموعة))/g)].map((m) => m[1]).filter((n) => n !== x.n);

export async function answer(env, q, lang, tell, cloud = true) {
  const s = await open(env.ASSETS); const names = writers(env, cloud), by = [];
  const r = await ask(env, names, "find", REWRITE, q, 500), plan = r.out; let neurons = r.neurons; by.push(r.by);
  const laws = lawsNamed(plan.laws); await tell({ step: "laws", laws, ar: plan.ar ?? "", fr: plan.fr ?? "" });
  const texts = [q, plan.ar || q, plan.fr || q].map((t) => String(t).slice(0, 1200)); let close, backup = Boolean(env.LAB && env.WORDS);
  if (!backup) try { close = search(s, (await env.AI.run(VECTOR, { text: texts, truncate_inputs: true })).data, laws, GIVEN + 2); } catch (e) { backup = true; console.warn("search by words:", String(e).slice(0, 80)); }
  if (backup) close = searchWords(s, await openWords(env.ASSETS), texts, laws, GIVEN + 2);
  const first = [...new Set([...named(s, q), ...close])], more = [];
  for (const i of first.slice(0, 4)) for (const n of sent(read(s, i))) { const j = find(s, s.laws[s.law[i]], n); if (j >= 0 && !first.slice(0, GIVEN - 2).includes(j)) more.push(j); }
  const found = [...new Set([...first.slice(0, GIVEN - 2), ...more.slice(0, 3), ...first])].slice(0, GIVEN + 1), articles = found.map((i) => read(s, i)); await tell({ step: "articles", articles: articles.map(({ id, law, n }) => ({ id, law, n })) });
  const given = articles.map((x) => { const fr = lang !== "ar" && x.fr && !x.old; return `[${x.id}] ${TITLE[x.law]}. ${x[fr ? "place_fr" : "place"]?.at(-1) ?? ""}${fr || lang === "ar" ? "" : " (Arabic text: quote it in Arabic)"}\n${(fr ? x.fr : x.ar).join("\n").slice(0, LONGEST)}`; }).join("\n\n");
  const check = (out) => {
    const points = [], refused = [];
    (out?.answered === false ? [] : out?.points ?? []).slice(0, 6).forEach((p, i) => {
      const x = named_by(articles, p.article), marks = x && p.quote ? locate(String(p.quote), x) : null;
      const wrong = marks ? unproved(String(p.text), [...new Set(marks.map((m) => `${m.lang} ${m.p}`))].map((k) => { const [l, n] = k.split(" "); return x[l][n]; }), x.n) : [];
      // a quote that is not in the law, or a number that is not in the paragraph quoted, takes its sentence with it
      marks && !wrong.length ? points.push({ text: String(p.text), id: x.id, marks, first: i === 0 }) : refused.push({ ...p, wrong });
    });
    return { points, refused, missing: String(out?.missing ?? ""), whole: Boolean(points[0]?.first) };
  };
  let best, turn = names;
  for (const role of laws.length ? ["write", "second"] : ["write"]) {       // nothing found in a law that covers the subject, or the main sentence thrown away: another AI looks once more
    let w; try { w = await ask(env, turn, role, ANSWER(lang), `ARTICLES\n\n${given}\n\nQUESTION\n${q}`, 1600); } catch (e) { if (best) break; throw e; }
    const now = check(w.out); neurons += w.neurons; by.push(w.by); turn = w.by === "cloudflare" ? names : names.slice(names.indexOf(w.by) + 1);
    if (!best || now.whole || (!best.points.length && now.points.length)) best = { ...now, missing: now.missing || best?.missing || "", refused: [...(best?.refused ?? []), ...now.refused] };
    if (best.whole || !turn.length) break;
  }
  const { points, refused, missing } = best;
  const used = new Set(points.map((p) => p.id));
  return { step: "answer", answered: points.length > 0, points, refused: refused.length, missing, articles: articles.filter((x) => used.has(x.id)), near: articles.filter((x) => !used.has(x.id)).slice(0, 4).map(({ id, law, n }) => ({ id, law, n })), lang, ...(env.LAB ? { neurons, by, backup, refusedPoints: refused, all: articles.map((x) => x.id) } : {}) };
}

/** Counts the questions of the day, so that the free allowance is shared. Keeps no question and no address. */
export class Counter extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS n (day TEXT, who TEXT, count INTEGER, PRIMARY KEY (day, who))"); }
  take(day, who, all, each) {
    const sql = this.ctx.storage.sql; sql.exec("DELETE FROM n WHERE day <> ?", day); const of = (w) => sql.exec("SELECT count FROM n WHERE day = ? AND who = ?", day, w).toArray()[0]?.count ?? 0;
    const n = of("all"); if (n >= all) return { no: "full" }; if (of(who) >= each) return { no: "enough" };
    for (const w of ["all", who]) sql.exec("INSERT INTO n VALUES (?, ?, 1) ON CONFLICT (day, who) DO UPDATE SET count = count + 1", day, w); return { n };
  }
}
async function visitor(request, day) { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${day} fasl ${request.headers.get("cf-connecting-ip") ?? ""}`)); return [...new Uint8Array(h).slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join(""); }

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), origin = request.headers.get("origin") ?? "", known = env.SITES.split(",").includes(origin), head = { "access-control-allow-origin": known ? origin : "null", vary: "origin" };
    if (url.pathname === "/") return new Response("Fasl: the answer server. The site is at " + env.SITES.split(",")[0]);
    if (url.pathname !== "/ask") return new Response("Not found", { status: 404 });
    if (!known) return new Response("Only for the Fasl site", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { headers: { ...head, "access-control-allow-methods": "POST", "access-control-allow-headers": "content-type", "access-control-max-age": "86400" } });
    if (request.method !== "POST") return new Response("POST a question", { status: 405, headers: head });
    const body = await request.json().catch(() => ({})), q = String(body.q ?? "").trim(); if (q.length < 4 || q.length > 400) return Response.json({ error: "length" }, { status: 400, headers: head });
    let cloud = true;
    if (!env.LAB) {
      const day = new Date().toISOString().slice(0, 10), state = await env.COUNTER.get(env.COUNTER.idFromName("days")).take(day, await visitor(request, day), +env.A_DAY, +env.EACH);
      if (state.no) return Response.json({ error: state.no }, { status: 429, headers: head });
      cloud = state.n < +env.CLOUD_A_DAY;       // after that the free allowance is kept for the vectors, which only Cloudflare can make
    }
    const { readable, writable } = new TransformStream(), w = writable.getWriter(), text = new TextEncoder(), tell = (o) => w.write(text.encode(JSON.stringify(o) + "\n"));
    ctx.waitUntil((async () => {
      try { await tell(await answer(env.LAB && body.only ? { ...env, ONLY: body.only } : env, q, language(q), tell, cloud)); }
      catch (e) { console.error(e); await tell({ step: "error", error: e.full || /4006|allocation/i.test(String(e)) ? "full" : "broken", ...(env.LAB ? { why: String(e) } : {}) }).catch(() => {}); }
      await w.close().catch(() => {});
    })());
    return new Response(readable, { headers: { ...head, "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
  },
};
