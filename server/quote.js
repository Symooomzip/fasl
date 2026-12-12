// Is this quote really in the article? Spaces, punctuation, vowel marks and the ways to write the same letter are forgiven, and a word lost while copying.
// What the site shows is never the quote of the AI: it is the place found here, in the text of the law.
const same = { "أ": "ا", "إ": "ا", "آ": "ا", "ى": "ي", "ة": "ه", "œ": "oe", "’": "'" };
function plain(text) {
  let out = ""; const at = [];
  for (let i = 0; i < text.length; i++) for (const c of (same[text[i]] ?? text[i]).toLowerCase().normalize("NFD")) if (/[\p{L}\p{Nd}]/u.test(c) && !/[ً-ْـ]/.test(c)) { out += c; at.push(i); }
  return { out, at };
}

/** The place of the quote in the article: {lang, p: paragraph, from, to}, or null when the article does not say that. */
export function locate(quote, article) {
  const parts = quote.split(/\s*(?:\.\.\.|…|\[\.\.\.\])\s*/).map((q) => plain(q).out).filter((q) => q.length > 5); if (!parts.length) return null;
  for (const lang of ["ar", "fr"]) {
    const found = []; let p = 0, start = 0; const texts = (article[lang] ?? []).map(plain);
    for (const q of parts) { let hit = -1; for (let k = p; k < texts.length; k++) { hit = texts[k].out.indexOf(q, k === p ? start : 0); if (hit >= 0) { found.push({ lang, p: k, from: texts[k].at[hit], to: texts[k].at[hit + q.length - 1] + 1 }); p = k; start = hit + q.length; break; } } if (hit < 0) break; }
    if (found.length === parts.length) return found;
    // a quote that runs over several paragraphs
    const all = texts.map((t) => t.out).join(""); let at = parts.length === 1 ? all.indexOf(parts[0]) : -1;
    if (at >= 0) { let end = at + parts[0].length, sum = 0; const out = []; texts.forEach((t, k) => { const a = Math.max(at - sum, 0), b = Math.min(end - sum, t.out.length); if (b > a) out.push({ lang, p: k, from: t.at[a], to: t.at[b - 1] + 1 }); sum += t.out.length; }); return out; }
  }
  return nearly(quote, article);
}

/** A quote with a word lost or added: the runs of four words and more that are in one paragraph must make up 85% of it. */
function nearly(quote, article) {
  const words = quote.split(/\s+/).map((w) => plain(w).out).filter(Boolean); if (words.length < 8) return null;
  for (const lang of ["ar", "fr"]) for (const [p, text] of (article[lang] ?? []).entries()) {
    const t = plain(text), runs = []; let i = 0, from = 0, letters = 0;
    while (i < words.length) {
      let n = words.length - i, hit = -1; for (; n >= 4; n--) if ((hit = t.out.indexOf(words.slice(i, i + n).join(""), from)) >= 0) break;
      if (n < 4) { i++; continue; }
      const size = words.slice(i, i + n).join("").length; runs.push({ lang, p, from: t.at[hit], to: t.at[hit + size - 1] + 1 }); letters += size; from = hit + size; i += n;
    }
    if (letters >= .85 * words.join("").length) return runs;
  }
  return null;
}
