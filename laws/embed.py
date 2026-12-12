"""articles.json -> vectors (bge-m3, on Workers AI). Start laws/lab first.   python laws/embed.py <folder for the vectors>"""
import json, sys, time, urllib.request
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
NAME = {"constitution": ("الدستور", "Constitution"), "family": ("مدونة الأسرة", "Code de la famille"), "penal": ("القانون الجنائي", "Code pénal"), "procedure": ("المسطرة الجنائية", "Procédure pénale"), "contracts": ("قانون الالتزامات والعقود", "Code des obligations et des contrats"),
        "labour": ("مدونة الشغل", "Code du travail"), "commerce": ("مدونة التجارة", "Code de commerce"), "companies": ("قانون الشركات", "Loi sur les sociétés"), "shop_lease": ("الكراء التجاري", "Bail commercial"), "home_lease": ("كراء المحلات السكنية والمهنية", "Bail d'habitation")}


def vectors(texts):
    for k in range(5):
        try:
            body = json.dumps({"model": "@cf/baai/bge-m3", "input": {"text": texts, "truncate_inputs": True}}).encode()
            v = np.array(json.loads(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8790", body, {"content-type": "application/json"}), timeout=120).read())["data"], "float32")
            return v / np.linalg.norm(v, axis=1, keepdims=True)
        except OSError as e: print("again:", e, flush=True); time.sleep(3 * k + 2)
    sys.exit("Workers AI does not answer.")


def documents(data, lang):
    return [(law, e["n"], f"{NAME[law][lang == 'fr']} - {' - '.join(e['place' if lang == 'ar' else 'place_fr'][-2:])}\n" + "\n".join(e[lang])[:3500]) for law in data for e in data[law] if e.get(lang) and len("".join(e[lang])) > 12]


if __name__ == "__main__":
    out = Path(sys.argv[1]); data = json.loads((HERE / "articles.json").read_text("utf-8"))
    for lang in ("ar", "fr"):
        d = documents(data, lang); v = np.concatenate([vectors([x[2] for x in d[i:i + 50]]) for i in range(0, len(d), 50)])
        np.save(out / f"v_{lang}.npy", v); (out / f"v_{lang}.json").write_text(json.dumps([x[:2] for x in d])); print(lang, v.shape)
