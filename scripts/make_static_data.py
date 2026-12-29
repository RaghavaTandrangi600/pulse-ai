"""Freeze the API's default responses into JSON for the static build.

Run from the repo root:  python3 scripts/make_static_data.py
Writes frontend/public/data/*.json, which the static api.js reads when the
frontend is built with VITE_STATIC=1 (GitHub Pages fallback).
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "backend"))

import store  # noqa: E402

OUT = os.path.join(ROOT, "frontend", "public", "data")

store.init()

payloads = {
    "articles.json": [store.serialize(a, full=True) for a in store.all_articles()],
    "stats.json": store.stats(),
    "trending.json": store.trending(7),
    "breaking.json": {"articles": store.breaking(6)},
}

os.makedirs(OUT, exist_ok=True)
for name, data in payloads.items():
    with open(os.path.join(OUT, name), "w") as f:
        json.dump(data, f, separators=(",", ":"))
    print(name, os.path.getsize(os.path.join(OUT, name)), "bytes")
