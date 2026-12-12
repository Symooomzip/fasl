"""Asks the questions of questions.txt to a server started with --var LAB:1 and writes tests/<name>.json.   python tests/run.py <sets> <name> [groq, openrouter or bazaarlink: ask only that one]"""
import json, re, sys, time, urllib.request
from pathlib import Path
HERE = Path(__file__).resolve().parent; sets, name = sys.argv[1].split(","), sys.argv[2]; writer = sys.argv[3] if len(sys.argv) > 3 else None
Q = [[v.strip() for v in l.split("|", 4)] for l in (HERE / "questions.txt").read_text("utf-8").splitlines() if l.strip() and l[0] != "#"]; rows = []
for s, lang, law, gold, q in Q:
    if s not in sets: continue
    t = time.time(); r = urllib.request.Request("http://127.0.0.1:8788/ask", json.dumps({"q": q, "only": writer}).encode(), {"content-type": "application/json", "origin": "http://localhost:5180"})
    try: out = [json.loads(l) for l in urllib.request.urlopen(r, timeout=120).read().decode().splitlines()]
    except OSError as e: out = [{"step": "error", "why": str(e)}]
    a = out[-1]; gold = [f"{law} {g.strip()}" for g in gold.split(",")] if law != "-" else []; used = [p["id"] for p in a.get("points", [])]
    rows.append(dict(set=s, lang=lang, q=q, gold=gold, laws=next((o["laws"] for o in out if o["step"] == "laws"), None), rank=next((i + 1 for i, x in enumerate(a.get("all", [])) if x in gold), None), used=used, cites=any(u in gold for u in used), first=used[:1] and used[0] in gold, answered=a.get("answered"), lang_ok=a.get("lang") == lang, refused=a.get("refused"), refusedPoints=a.get("refusedPoints"), neurons=round(a.get("neurons", 0)), seconds=round(time.time() - t, 1), error=a.get("why"), points=[p["text"] for p in a.get("points", [])], missing=a.get("missing")))
    x = rows[-1]; print(("ok  " if x["cites"] or not gold and not x["answered"] else "BAD ") + f"{x['seconds']:5}s {x['neurons']:4}n rank {x['rank']} used {used} gold {gold} refused {x['refused']} {x['error'] or ''} | {q}", flush=True)
a = [r for r in rows if r["gold"]]; n = [r for r in rows if not r["gold"]]; f = lambda v: f"{sum(map(bool, v))}/{len(v)}"
if a: print("right article among the 8:", f([r["rank"] for r in a]), "| quoted in the answer:", f([r["cites"] for r in a]), "| in the first point:", f([r["first"] for r in a]), "| sentences thrown away:", sum(r["refused"] or 0 for r in rows), "of", sum((r["refused"] or 0) + len(r["points"]) for r in rows))
if n: print("no answer when there is none:", f([not r["answered"] for r in n]))
print("median seconds", sorted(r["seconds"] for r in rows)[len(rows) // 2], "neurons a question", round(sum(r["neurons"] for r in rows) / len(rows)))
(HERE / f"{name}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
