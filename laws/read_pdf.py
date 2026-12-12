"""A law PDF -> clean lines. PDFs of Arabic laws come out with three problems, repaired here:
"لا" and other joined letters in the wrong order, letters stretched with "ـ", and brackets the wrong way round.
Footnotes and their small numbers are recognised by their size and left out.
"""
import ctypes, re, statistics, unicodedata
import pypdfium2 as pdfium, pypdfium2.raw as raw

ARABIC = re.compile(r"[\u0600-\u06FF]")


def repair(s):
    s = s.replace("\u200f", "").replace("\u200e", "").replace("\xa0", " ").replace("\x02", "").replace("\ufffe", "")
    if ARABIC.search(s):
        s = re.sub(r" ?ـ+ ?(?=[\u0621-\u064A])|ـ+", "", s)
        for a, b in ((")", "("), ("»", "«"), ("]", "[")): s = re.sub(rf"\{a}([^{re.escape(a + b)}]*)\{b}" if a != "»" else r"»([^«»]*)«", lambda m: b + m.group(1) + a, s)
        s = re.sub(r"\s+([،؛:.؟])", r"\1", s); s = re.sub(r"([،؛])(?=[^\s\d])", r"\1 ", s)
        s = re.sub(r"%\s?(\d+(?:[.,]\d+)?)", r"\1%", s)
        s = re.sub(r"^-\s?(\d+)\s+", r"\1 - ", s)
    return re.sub(r"[ \t]+", " ", s).strip()


def lines(path):
    """[(page, text, height, y)] without page numbers and footnotes."""
    doc = pdfium.PdfDocument(path); pages = []
    for n in range(len(doc)):
        t = doc[n].get_textpage(); count = t.count_chars(); rows, row = [], []
        box = [ctypes.c_double() for _ in range(4)]; rect = raw.FS_RECTF()
        for i in range(count):
            c = unicodedata.normalize("NFKC", chr(raw.FPDFText_GetUnicode(t, i)))
            if c in "\r\n":
                if row: rows.append(row); row = []
                continue
            ok = raw.FPDFText_GetLooseCharBox(t, i, rect); row.append((c, round(rect.left, 1), round(rect.right, 1), rect.bottom, rect.top - rect.bottom) if ok else (c, None, None, None, 0))
        if row: rows.append(row)
        pages.append(rows)
    body = statistics.mode(round(c[4]) for p in pages for r in p for c in r if c[0].strip() and c[4])
    digits = statistics.mode(round(c[4], 1) for p in pages for r in p for c in r if c[0].isdigit() and c[4] and statistics.median(v[4] for v in r) > .9 * body)
    pairs = [a[0] + b[0] for p in pages for r in p for a, b in zip(r, r[1:]) if a[1] is not None and a[1:3] == b[1:3] and {a[0], b[0]} == {"ا", "ل"}]
    turned = pairs.count("ال") > pairs.count("لا")                                                      # some files already have the right order
    out = []
    for n, rows in enumerate(pages):
        rows_out = []
        for r in rows:
            r = [c for c in r if c[0]]
            # joined letters share one box: they were read from left to right, turn them round
            i = 0
            while turned and i < len(r) - 1:
                j = i + 1
                while j < len(r) and r[j][1] is not None and r[j][1:3] == r[i][1:3] and ARABIC.match(r[j][0]) and ARABIC.match(r[i][0]): j += 1
                if j - i > 1: r[i:j] = r[i:j][::-1]
                i = j
            sizes = [c[4] for c in r if c[0].strip() and c[4]]
            if not sizes: continue
            size = statistics.median(sizes); y = statistics.median(c[3] for c in r if c[3] is not None)
            text = "".join(c[0] for c in r if not (c[0].isdigit() and c[4] and c[4] < .8 * digits))
            text = repair(text)
            if text and not re.fullmatch(r"[-–\s]*\d*[-–\s]*", text): rows_out.append([n + 1, text, size / body, y, max(c[2] for c in r if c[2] is not None), min(c[1] for c in r if c[1] is not None)])
        # pieces of one printed line: put back in reading order, and a piece printed twice counts once
        i = 0
        while i < len(rows_out):
            j = i + 1
            while j < len(rows_out) and abs(rows_out[j][3] - rows_out[i][3]) < 5: j += 1
            group = rows_out[i:j]
            if len(group) > 1:
                group = [g for g in group if not any(o is not g and len(g[1]) < len(o[1]) and g[1] in o[1] and g[5] >= o[5] - 2 and g[4] <= o[4] + 2 for o in group)]
                ar = any(ARABIC.search(g[1]) for g in group); group.sort(key=lambda g: -g[4] if ar else g[5])
                text = re.sub(r"\s+([.،؛:,])", r"\1", " ".join(g[1] for g in group)); out.append((n + 1, text, max(group, key=lambda g: len(g[1]))[2], group[0][3]))
            elif group: out.append(tuple(group[0][:4]))
            i = j
    return out
