// server/public/data -> server/public/data/words.bin, the index of the backup search.   node laws/words.mjs   (after build.py)
import { readFile, writeFile } from "node:fs/promises"; import { open, read } from "../server/search.js"; import { build } from "../server/words.js";
const at = new URL("../server/public/data/", import.meta.url), s = await open({ fetch: async (u) => new Response(await readFile(new URL(u.split("/").pop(), at))) });
const text = (place, lines) => `${(place ?? []).join(" ").slice(-160)} ${lines.join(" ")}`;
const bytes = build(s.n.map((_, i) => { const x = read(s, i); return [text(x.place, x.ar), ...(x.fr ? [text(x.place_fr, x.fr)] : [])]; }));
await writeFile(new URL("words.bin", at), bytes); console.log("words.bin", (bytes.length / 1e6).toFixed(2), "MB");
