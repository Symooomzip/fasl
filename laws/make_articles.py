"""Law PDFs -> site/data: one entry per article, in Arabic (the official language) and in French when there is a translation.   python laws/make_articles.py <folder of the PDFs>"""
import json, re, sys
from collections import Counter
from pathlib import Path
from read_pdf import lines
from sources import LAWS

PDFS = Path(sys.argv[1]); OUT = Path(__file__).resolve().parent / "articles.json"
FIRST = r"(?:الأولى|الأول|الاولى|الاول|الأ ولى|premier|1er|1ER|PREMIER|Premier)"
NUM = r"(\d+)((?:\s?[-–.]\s?\d+)*)(?:\s*(مكررة?(?:\s?\d+)?(?:\s?مرتين)?|bis|ter|quater))?"
PART_AR = re.compile(r"^(الكتاب|القسم|الباب|الفرع|الجزء|المبحث|الفصل|المطلب|ال?كتاب|قسم|باب|عنوان)\s+(ال[\u0621-\u064A]+|تمهيدي|\d+|[\u0621-\u064A]+ عشر)")
PART_FR = re.compile(r"^(LIVRE|TITRE|CHAPITRE|SECTION|SOUS[- ]SECTION|PARTIE|Livre|Titre|Chapitre|Section|Sous[- ]section|Partie)\s+(PREMIER|PREMIERE|PREMIÈRE|PRELIMINAIRE|PRÉLIMINAIRE|[Pp]r[eé]\w+|[IVXLivx]+\b|\d+|UNIQUE|[Uu]nique|[A-Z][A-Za-zÈÉèé]+)")


def tidy(s, ar):
    if ar:
        s = re.sub(r"(?<=[\u0621-\u064A]) (?=[ةى](?![\u0621-\u064A]))", "", s); s = re.sub(r"(?<![\u0621-\u064A])([بلك]) (?=[\u0621-\u064A])", r"\1", s)      # a letter alone is not a word
        s = re.sub(r"(?<=[\u0621-\u064A ])([.،؛:])(\d+(?:[-–]\d+)?)(?![\d.])", r" \2\1", s)           # the stop printed before a number belongs after it
        s = re.sub(r"(المادة|المواد) (\d|1[0-5])-(\d\d+)\b", lambda m: f"{m.group(1)} {m.group(3)}-{m.group(2)}" if int(m.group(3)) > 15 else m.group(), s)
        s = re.sub(r"^\.\s?(\d+)\s+", r"\1 - ", s)
        s = re.sub(r"(^|\s)([أ-ي]|\d+)\((?=\s)", r"\1\2)", s); s = re.sub(r"\)(\d[^()]*)\(", r"(\1)", s)
    return re.sub(r" +", " ", s).strip()


def paragraphs(rows, ar):
    """Lines -> paragraphs. A line that ends a sentence or an item closes one."""
    out, y, page = [], None, None
    for p, t, h, yy in rows:
        if out and p == page and y is not None and abs(y - yy) < 3:
            last = out[-1]
            if re.fullmatch(r"[.،؛:»\"]+", t): out[-1] = last + t; continue
            if len(t) < 25 and last.rsplit("\n", 1)[-1].find(t) >= 0: continue                  # the same word read twice
        new = not out or re.search(r"[.؛;:؟!»]$|\.\"$", out[-1]) or re.match(r"^(?:[-–•]|\d+\s?[-–.°)]\s|[أ-ي]\s?[-–)]\s|[a-z]\))", t)
        if new: out.append(t)
        else: out[-1] = (out[-1][:-1] + t) if not ar and out[-1].endswith("-") else out[-1] + " " + t
        y, page = yy, p
    return [q for q in (tidy(v, ar) for v in out) if q and not re.fullmatch(r"\W+", q)]


def articles(path, word, ar, count):
    rows = [r for r in lines(path) if r[2] > .87 or r[2] > .81 and re.fullmatch(r'المادة \d+', r[1])]; word = word if ar else r"(?:Article|ARTICLE|Art\.?)"
    title = re.compile(rf"^(?:\d{{1,3}}\s+)?{word}\s*(?:{NUM}|({FIRST}))\s*[:.\-–]*\s*(.*)$"); found = []
    for i, (p, t, h, y) in enumerate(rows):
        m = title.match(t)
        if not m: continue
        rest = m.group(5) or ""
        if m.group(4): key = "1"
        else: key = m.group(1) + re.sub(r"\s", "", m.group(2) or "").replace("–", "-").replace(".", "-") + (" " + m.group(3) if m.group(3) else "")
        key = re.sub(r"^(\d|1[0-5])-(\d\d+)$", lambda m: f"{m.group(2)}-{m.group(1)}" if int(m.group(2)) > 15 else m.group(), key)
        key = re.sub(r" مكرر.*مرتين", " ter", key); key = re.sub(r" مكررة?", " bis", key)                     # one name for both languages
        if key.endswith("-"): key = key[:-1]
        if len(rest) > 60 and ar: continue                                                          # a sentence that begins with "المادة 5 ..."
        found.append((int(re.match(r"\d+", key).group()), key, i, rest))
    # the longest rising series: quotes of other laws fall out
    best, back = [1] * len(found), [-1] * len(found); order = lambda f: (f[0], [int(v) for v in re.findall(r"-(\d+)", f[1])], len(f[1]))
    for i in range(len(found)):
        for j in range(i - 1, max(-1, i - 121), -1):
            if found[j][0] <= found[i][0] <= found[j][0] + 40 and order(found[j]) < order(found[i]) and best[j] + 1 > best[i]: best[i], back[i] = best[j] + 1, j
    if not found: sys.exit(f"{path}: no article found, for example {[r[1][:60] for r in rows[200:215]]}")
    i = max(range(len(found)), key=best.__getitem__); chain = []
    while i >= 0: chain.append(found[i]); i = back[i]
    chain.reverse(); part = PART_AR if ar else PART_FR; out = {}; where = {}
    levels = ["الجزء", "الكتاب", "القسم", "الباب", "الفصل", "الفرع", "المبحث", "المطلب"] if ar else ["partie", "livre", "titre", "chapitre", "section", "sous"]
    def see(heads):
        """Headings met on the way -> the place in the law."""
        groups = []
        for r in heads:
            m = part.match(r[1])
            if m: groups.append([m.group(1), r[1]])
            elif groups and len(groups[-1][1]) < 160: groups[-1][1] += " " + r[1]
        for k, t in groups:
            lv = next((n for n, v in enumerate(levels) if k.lower().startswith(v) or v.endswith(k)), 3)
            for o in [o for o in where if o >= lv]: del where[o]
            where[lv] = tidy(t, ar)
    def cut(block):
        n = next((n for n, r in enumerate(block) if n and part.match(r[1]) and not (ar and word == "الفصل" and r[1].startswith("الفصل")) and (r[2] > 1.08 or len(r[1]) < 70) and not re.search(r"[.،؛]$", r[1])), len(block))
        big = next((n for n, r in enumerate(block) if n and r[2] > 1.1 and len(r[1]) < 90 and not re.search(r"[.؛]$", r[1]) and re.search(r"[.؛:]$", block[n - 1][1])), len(block)); n = min(n, big)
        return block[:n], block[n:]
    see(rows[max(0, chain[0][2] - 12):chain[0][2]])
    for c, (n, key, i, rest) in enumerate(chain):
        end = chain[c + 1][2] if c + 1 < len(chain) else min(len(rows), i + 25); body, heads = cut(rows[i + 1:end])
        if rest: body = [(rows[i][0], rest, 1, None)] + body
        out[key] = {"text": paragraphs(body, ar), "page": rows[i][0], "place": [where[k] for k in sorted(where)]}; see(heads)
    missing = sorted(set(range(1, count + 1)) - {int(re.match(r"\d+", k).group()) for k in out})
    return out, missing


def mend(data):
    """Words cut in two by the PDF ("العمومي ة"): joined again when the whole word is known and one of the halves is not."""
    count = Counter(w for law in data.values() for e in law for t in e["ar"] + e["place"] for w in re.findall(r"[\u0621-\u064A]+", t)); fixed = 0
    def join(m):
        nonlocal fixed
        a, b = m.group(1), m.group(2)
        if count[a + b] >= 3 and min(count[a], count[b]) <= count[a + b] / 2 and (count[a] < 4 or count[b] < 4 or len(b) == 1 and b != "و" or a in ("ال", "الأ", "لأ", "الإ", "لإ", "الم")): fixed += 1; return a + b
        return m.group()
    for law in data.values():
        for e in law:
            for k in ("ar", "place"): e[k] = [re.sub(r"(?<![\u0621-\u064A])([\u0621-\u064A]+) (?=([\u0621-\u064A]+))\2", join, re.sub(r"(?<![\u0621-\u064A])([\u0621-\u064A]+) (?=([\u0621-\u064A]+))\2", join, t)) for t in e[k]]
    print("words mended", fixed)


def numbers(paragraphs):
    """The figures of an article: sums, years, article numbers."""
    return sorted(re.sub(r"[.,\s]", "", v).lstrip("0") for v in re.findall(r"\d{1,3}(?:[. ]\d{3})+|\d+(?:,\d+)?", re.sub(r"^\W*\d+\s?[-.)°]+", "", "\n".join(paragraphs), flags=re.M)))


if __name__ == "__main__":
    data = {}
    for law, s in LAWS.items():
        ar, gone = articles(PDFS / s["ar"][0], s["word"], True, s["count"]); fr, gone_fr = articles(PDFS / s["fr"][0], "", False, s["count"]) if "fr" in s else ({}, [])
        data[law] = [{"n": k, "ar": v["text"], "place": v["place"], "page": v["page"], **({"fr": fr[k]["text"], "place_fr": fr[k]["place"], "page_fr": fr[k]["page"]} if k in fr else {})} for k, v in ar.items()]
        size = sorted(sum(map(len, v["text"])) for v in ar.values())
        print(f"{law:13}{len(ar):5} articles, last {list(ar)[-1]}, {len(set(ar) & set(fr)):4} in French | missing {gone[:25]} | French missing {gone_fr[:15]} | only French {[k for k in fr if k not in ar][:8]} | empty {[k for k, v in ar.items() if not v['text']][:12]} | length {size[len(size) // 2]}, longest {size[-3:]}", flush=True)
    mend(data)
    for law in data.values():
        for e in law: e["place"] = [re.sub(r"\s*\d{1,3}\s+(?=(?:الباب|القسم|الفرع|الفصل)\b)", " ", t) for t in e["place"]]
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=0), encoding="utf-8"); print(round(OUT.stat().st_size / 1e6, 1), "MB")
