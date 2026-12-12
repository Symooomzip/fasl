// The numbers of a text, in figures or in words, in Arabic, French and English: "ثمان وأربعين ساعة", "quarante-huit heures" and "48 hours" all give 48.
// One is left out: "un", "a" and "سنة" are everywhere and prove nothing.
const W = {}, add = (v, words) => words.split(" ").forEach((w) => W[w] = v);
"deux two اثنان اثنين اثنتين اثنتان اثني اثنا الاثنين يومين شهرين سنتين مرتين اسبوعين ساعتين عامين ضعفين|trois three ثلاث ثلاثا ثلاثه|quatre four اربع اربعا اربعه|cinq five خمس خمسا خمسه|six ست ستا سته|sept seven سبع سبعا سبعه|huit eight ثمان ثماني ثمانيا ثمانيه|neuf nine تسع تسعا تسعه|dix ten عشر عشرا عشره|onze eleven احدعشر|douze twelve|treize thirteen|quatorze fourteen|quinze fifteen|seize sixteen".split("|").forEach((w, i) => add(i + 2, w));
"vingt vingts twenty عشرون عشرين|trente thirty ثلاثون ثلاثين|quarante forty اربعون اربعين|cinquante fifty خمسون خمسين|soixante sixty ستون ستين|seventy سبعون سبعين|eighty ثمانون ثمانين|ninety تسعون تسعين".split("|").forEach((w, i) => add(20 + 10 * i, w));
add(17, "seventeen"); add(18, "eighteen"); add(19, "nineteen"); add(100, "cent cents hundred مائه مئه مايه"); add(200, "مائتان مائتين مئتان مئتين مائتي مئتي"); add(1000, "mille thousand الف الفا الاف"); add(2000, "الفان الفين الفي"); add(1e6, "million millions مليون ملايين");
[["ثلاث", 300], ["اربع", 400], ["خمس", 500], ["ست", 600], ["سبع", 700], ["ثمان", 800], ["تسع", 900]].forEach(([w, v]) => add(v, `${w}مائه ${w}مئه ${w}مايه`));

const letters = (t) => t.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660);
const value = (w) => W[w] ?? (/[ا-ي]/.test(w) ? W[w.replace(/^[وبلف]/, "")] ?? W[w.replace(/^[وبف]?(ال|لل)/, "")] : undefined);

export function numbers(text) {
  const out = new Set(); let t = letters(text);
  t = t.replace(/\d{1,3}(?:[.,\s\u00a0\u202f]\d{3})+(?!\d)|\d+(?:[.,]\d+)?/g, (m) => { const v = /^\d{1,3}(?:[.,\s\u00a0\u202f]\d{3})+$/.test(m) ? +m.replace(/\D/g, "") : +m.replace(",", "."); if (v !== 1) out.add(v); return " ; "; });
  let sum = 0, part = 0, last = null; const close = () => { if (last !== null && sum + part !== 1) out.add(sum + part); sum = part = 0; last = null; };
  for (const w of t.split(/[\s-]+|(?=[;:،؛.,()])|(?<=[;:،؛.,()])/).filter(Boolean)) {
    const v = value(w); if (v === undefined) { if (!(last !== null && /^(et|and|و)$/.test(w))) close(); continue; }
    const tied = last === null || /^و/.test(w) || !/[ا-ي]/.test(w) || v === 10 || v >= 100 || last >= 100; if (!tied) close();
    if (v === 1e6 || v === 1000) { sum += (part || 1) * v; part = 0; }
    else if (v === 100) part = (part || 1) * 100;
    else if (v === 20 && part === 4 && /^vingt/.test(w)) part = 80;
    else if (last !== null && part % 100 && v < 100 && !(part % 10 === 0 && v < 20) && !(v === 10) && !(/^و/.test(w))) { close(); part = v; }
    else part += v;
    last = v;
  }
  close(); return out;
}

/** The numbers that the sentence says and that the paragraphs it quotes do not. */
export function unproved(sentence, paragraphs, article) {
  const text = sentence.replace(/(?:articles?|المادة|المواد|المادتين|الفصل|الفصول)\s*[\d\-، ,etو]+/gi, " ").replace(/\b(?:ces|des|les|the|these|of) (?:deux|two)\b/gi, " "), has = numbers(paragraphs.join("\n"));
  return [...numbers(text)].filter((n) => !has.has(n) && String(n) !== article);
}
