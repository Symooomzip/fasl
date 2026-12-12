"""articles.json + vectors -> what the server searches (server/public/data) and what the site shows (site/public/laws).   python laws/build.py <folder of the vectors>"""
import json, re, sys
from pathlib import Path
import numpy as np
from make_articles import numbers
from sources import LAWS

HERE = Path(__file__).resolve().parent; ROOT = HERE.parent; V = Path(sys.argv[1]); SERVER = ROOT / "server" / "public" / "data"; SITE = ROOT / "site" / "public" / "laws"; SITE.mkdir(parents=True, exist_ok=True); SERVER.mkdir(parents=True, exist_ok=True)
data = json.loads((HERE / "articles.json").read_text("utf-8")); old = {}
for law, s in LAWS.items():
    for e in data[law]:
        # the French translation is often older than the Arabic law: when the figures differ, the Arabic is right
        if "fr" in e:
            a, f = set(numbers(e["ar"])), set(numbers(e["fr"])); big = lambda v: {x for x in v if len(x) >= 3 and not re.fullmatch(r"(19|20)\d\d", x)}
            if big(a) != big(f) or abs(len(" ".join(e["ar"])) * 1.22 - len(" ".join(e["fr"]))) > .5 * len(" ".join(e["fr"])) + 120: e["old"] = 1; old[law] = old.get(law, 0) + 1
    (SITE / f"{law}.json").write_text(json.dumps(data[law], ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
(SITE / "index.json").write_text(json.dumps({law: {"count": len(data[law]), **{l: dict(date=s[l][1], url=s[l][2]) for l in ("ar", "fr") if l in s}} for law, s in LAWS.items()}, ensure_ascii=False), encoding="utf-8")
print("French that may be out of date:", old)
order = [(law, e) for law in data for e in data[law]]; at = {(law, e["n"]): i for i, (law, e) in enumerate(order)}
blob, spans = bytearray(), []
for law, e in order:
    b = json.dumps({"ar": e["ar"], **({"fr": e["fr"]} if "fr" in e else {}), "place": e["place"], "page": e["page"], **({"page_fr": e["page_fr"]} if "page_fr" in e else {}), **({"place_fr": e["place_fr"]} if e.get("place_fr") else {}), **({"old": 1} if e.get("old") else {})}, ensure_ascii=False).encode(); spans.append(len(b)); blob += b
X = np.concatenate([np.load(V / "v_ar.npy"), np.load(V / "v_fr.npy")]); rows = [at[tuple(a)] for k in ("ar", "fr") for a in json.loads((V / f"v_{k}.json").read_text())]
assert len(rows) == len(X), "the vectors are older than the articles: run embed.py"
(SERVER / "texts.bin").write_bytes(blob); (SERVER / "bytes.bin").write_bytes(np.round(X * 400).clip(-127, 127).astype("int8").tobytes()); (SERVER / "bits.bin").write_bytes(np.packbits(X > 0, axis=1, bitorder="little").tobytes())
(SERVER / "index.json").write_text(json.dumps({"laws": list(data), "law": [list(data).index(l) for l, _ in order], "n": [e["n"] for _, e in order], "size": spans, "row": rows}, separators=(",", ":")))
for f in sorted([*SERVER.iterdir(), *SITE.iterdir()]): print(f.name, round(f.stat().st_size / 1e6, 2), "MB")
