// Finds the articles that can answer: 9,000 vectors of bge-m3, first compared bit by bit, then the best 400 number by number.
export const SIZE = 1024, WORDS = SIZE / 32, FIRST = 400, BONUS = .033;
let store;

export function open(assets) {
  return store ??= (async () => {
    const get = async (f) => { const r = await assets.fetch(`https://assets/data/${f}`); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
    const [bits, bytes, texts, index] = await Promise.all([get("bits.bin").then((r) => r.arrayBuffer()), get("bytes.bin").then((r) => r.arrayBuffer()), get("texts.bin").then((r) => r.arrayBuffer()), get("index.json").then((r) => r.json())]);
    let at = 0; const start = index.size.map((n) => { at += n; return at - n; });
    return { bits: new Uint32Array(bits), bytes: new Int8Array(bytes), texts: new Uint8Array(texts), start, ...index };
  })().catch((e) => { store = undefined; throw e; });
}

export function read(s, i) { return { id: `${s.laws[s.law[i]]} ${s.n[i]}`, law: s.laws[s.law[i]], n: s.n[i], ...JSON.parse(new TextDecoder().decode(s.texts.subarray(s.start[i], s.start[i] + s.size[i]))) }; }
export function find(s, law, n) { const l = s.laws.indexOf(law); return s.law.findIndex((v, i) => v === l && s.n[i] === n); }

const ones = (v) => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24; };

/** vectors: the question, and its two legal rewordings. laws: the folders that can hold the answer. Gives the numbers of the best articles. */
export function search(s, vectors, laws, count) {
  const q = new Float32Array(SIZE);
  for (const v of vectors) { const n = Math.hypot(...v); for (let i = 0; i < SIZE; i++) q[i] += v[i] / n; }
  return [...compare(s, q, laws, BONUS)].sort((a, b) => b[1] - a[1]).slice(0, count).map(([a]) => a);
}

/** The articles closest to one vector, with how close each one is. */
export function compare(s, q, laws, bonus) {
  const n = Math.hypot(...q), sign = new Uint32Array(WORDS); for (let i = 0; i < SIZE; i++) { q[i] /= n; if (q[i] > 0) sign[i >> 5] |= 1 << (i & 31); }
  const liked = s.laws.map((l) => laws.includes(l)), rows = s.row.length, far = new Uint16Array(rows), tally = new Uint32Array(SIZE + 64);
  for (let r = 0, p = 0; r < rows; r++) { let d = liked[s.law[s.row[r]]] ? 0 : 34; for (let w = 0; w < WORDS; w++) d += ones(s.bits[p++] ^ sign[w]); far[r] = d; tally[d]++; }
  let limit = 0; for (let sum = 0; limit < tally.length && (sum += tally[limit]) < FIRST; limit++);
  const best = new Map();
  for (let r = 0; r < rows; r++) if (far[r] <= limit) {
    let d = 0; for (let i = 0, p = r * SIZE; i < SIZE; i++) d += q[i] * s.bytes[p + i];
    const a = s.row[r], v = d / 400 + (liked[s.law[a]] ? bonus : 0); if (!(best.get(a) >= v)) best.set(a, v);
  }
  return best;
}
