// The backup search: by words (BM25), for the hours when the free allowance for vectors is used up. Needs no AI.
// The best matches by words then stand for the question: the average of their own vectors, already stored, finds their neighbours.
import { SIZE, compare } from "./search.js";
const K = 1.2, B = .75, SCALE = 12, LIKED = 1, NEAR = 2, LEADERS = 5;

/** The words of a text, French or Arabic, without accents, vowel signs and spelling variants. */
export function words(text) {
  const t = text.toLowerCase().replace(/[ً-ْٰـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").normalize("NFD").replace(/[̀-ͯ]/g, "");
  return t.match(/[a-z]{3,}|[ء-ي]{2,}/g) ?? [];
}
const arabic = (w) => w.charCodeAt(0) > 0x600;
function hash(w) { let h = 0x811c9dc5; for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w.charCodeAt(i), 0x01000193); return h >>> 0; }

/** texts: for each article, the list of its texts (Arabic, French). Gives the bytes of words.bin. */
export function build(texts) {
  const docs = texts.flatMap((l, a) => l.map((t) => { const c = new Map(), all = words(t); for (const w of all) c.set(w, (c.get(w) ?? 0) + 1); return { a, c, size: all.length, ar: arabic(all[0] ?? "a") }; }));
  const side = (ar) => docs.filter((d) => d.ar === ar), N = { true: side(true).length, false: side(false).length }, mean = { true: side(true).reduce((n, d) => n + d.size, 0) / N.true, false: side(false).reduce((n, d) => n + d.size, 0) / N.false };
  const lists = new Map(); for (const d of docs) for (const [w, f] of d.c) { if (arabic(w) !== d.ar) continue; const h = hash(w); if (!lists.has(h)) lists.set(h, []); lists.get(h).push([d, f]); }
  const keys = [...lists.keys()].sort((a, b) => a - b), total = keys.reduce((n, k) => n + lists.get(k).length, 0);
  const head = new Uint32Array(2 + keys.length * 2 + 1), who = new Uint16Array(total), weight = new Uint8Array(total); head[0] = keys.length; head[1] = total; let p = 0;
  keys.forEach((k, i) => {
    head[2 + i] = k; head[2 + keys.length + i] = p; const l = lists.get(k), n = N[l[0][0].ar], idf = Math.log(1 + (n - l.length + .5) / (l.length + .5));
    for (const [d, f] of l) { who[p] = d.a; weight[p++] = Math.max(1, Math.min(255, Math.round(SCALE * idf * f * (K + 1) / (f + K * (1 - B + B * d.size / mean[d.ar]))))); }
  });
  head[2 + keys.length * 2] = p; const out = new Uint8Array(head.byteLength + who.byteLength + total); out.set(new Uint8Array(head.buffer)); out.set(new Uint8Array(who.buffer), head.byteLength); out.set(weight, head.byteLength + who.byteLength); return out;
}

let store;
export function openWords(assets) {
  return store ??= (async () => {
    const r = await assets.fetch("https://assets/data/words.bin"); if (!r.ok) throw new Error(`words.bin: ${r.status}`); const b = await r.arrayBuffer(), [T, P] = new Uint32Array(b, 0, 2), h = (3 + T * 2) * 4;
    return { keys: new Uint32Array(b, 8, T), start: new Uint32Array(b, 8 + T * 4, T + 1), who: new Uint16Array(b, h, P), weight: new Uint8Array(b, h + P * 2, P) };
  })().catch((e) => { store = undefined; throw e; });
}

/** Same result as search(), from the question and its two legal rewordings as texts. */
export function searchWords(s, x, texts, laws, count) {
  const score = [new Float32Array(s.n.length), new Float32Array(s.n.length)];
  for (const t of texts) for (const w of new Set(words(t))) {
    const h = hash(w); let lo = 0, hi = x.keys.length; while (lo < hi) { const m = (lo + hi) >> 1; x.keys[m] < h ? lo = m + 1 : hi = m; } if (x.keys[lo] !== h) continue;
    const to = score[+arabic(w)]; for (let p = x.start[lo]; p < x.start[lo + 1]; p++) to[x.who[p]] += x.weight[p];
  }
  const top = score.map((v) => v.reduce((a, b) => Math.max(a, b), 1e-9)), liked = s.laws.map((l) => laws.includes(l));
  const all = Array.from(s.n, (_, i) => score[0][i] / top[0] + score[1][i] / top[1] + (liked[s.law[i]] ? LIKED : 0)), rank = (v) => [...v.keys()].sort((a, b) => v[b] - v[a]), lead = new Map(rank(all).slice(0, LEADERS).map((i) => [i, all[i] ** 2]));
  const q = new Float32Array(SIZE); s.row.forEach((a, r) => { const w = lead.get(a); if (w) for (let i = 0, p = r * SIZE; i < SIZE; i++) q[i] += w * s.bytes[p + i]; });
  const near = compare(s, q, laws, 0), least = Math.min(...near.values()); for (let i = 0; i < all.length; i++) all[i] += NEAR * (near.get(i) ?? least);
  return rank(all).slice(0, count);
}
