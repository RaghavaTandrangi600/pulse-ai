"""In-memory article store: loading, scoring, filtering, trending, refresh."""
import concurrent.futures as cf
import datetime as dt
import json
import math
import os
import re
import threading
from collections import Counter, defaultdict

import ai
import pipeline

DATA_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "seed_articles.json")

CUES = ("launch", "unveil", "breach", "hack", "lawsuit", "record", "first", "ban", "acquire", "shuts", "cuts",
        "warn", "leak", "sue", "recall", "outage", "deal", "raises", "opens", "kills")

_lock = threading.Lock()
_articles = []
_by_id = {}
_ai_cache = {}
_state = {"updated": None, "engine": ai.mode(), "model": ai.MODEL, "last_refresh": None, "refresh_note": None}


def now():
    return dt.datetime.now(dt.timezone.utc)


def _pub(a):
    return dt.datetime.fromisoformat(a["published"])


def hours_old(a):
    return (now() - _pub(a)).total_seconds() / 3600.0


def _score():
    heat = Counter()
    for a in _articles:
        if hours_old(a) <= 24:
            for t in a["topics"]:
                heat[t] += 1
    top_heat = max(heat.values()) if heat else 1
    for a in _articles:
        rec = math.exp(-max(hours_old(a), 0) / 30.0)
        tags = a["topics"] or [a["category"]]
        h = min(sum(heat.get(t, 0) for t in tags) / (top_heat * max(len(tags), 1)), 1.0)
        cue = 1.0 if any(c in a["title"].lower() for c in CUES) else 0.0
        score = 100 * (0.52 * rec + 0.30 * h + 0.18 * cue)
        # listicles, how-tos and lifestyle explainers are not breaking news
        low = a["title"].lower().strip()
        if re.match(r"^\d+\s", low) or low.startswith((
                "should you", "common reasons", "best ", "how to", "how you", "you can", "what is", "why your",
                "the best", "here's", "we tried", "a guide", "ask hn", "why the", "why a", "why is")):
            score *= 0.55
        a["importance"] = round(score, 1)


def init():
    global _articles
    with open(DATA_PATH) as f:
        raw = json.load(f)
    raw.sort(key=lambda a: a["published"], reverse=True)
    _articles = raw
    for a in _articles:
        _by_id[a["id"]] = a
    _score()
    _state["updated"] = now().isoformat()


def all_articles():
    return _articles


def get(aid):
    return _by_id.get(aid)


def enrich(aid):
    a = _by_id.get(aid)
    if a is None:
        return None
    if aid not in _ai_cache:
        _ai_cache[aid] = ai.enrich(a)
    return _ai_cache[aid]


def reading_minutes(a):
    words = len((a.get("body") or "").split())
    return max(1, round(words / 220))


def serialize(a, full=False):
    brief = enrich(a["id"])
    item = {
        "id": a["id"],
        "title": a["title"],
        "url": a["url"],
        "source": a["source"],
        "author": a.get("author", ""),
        "published": a["published"],
        "category": a["category"],
        "topics": a["topics"],
        "description": a.get("description", ""),
        "importance": a["importance"],
        "reading_minutes": reading_minutes(a),
        "summary": brief["summary"],
        "takeaways": brief["takeaways"],
        "why_it_matters": brief["why_it_matters"],
        "keywords": brief.get("keywords", []),
        "sentiment": brief.get("sentiment", {"label": "Neutral", "score": 0}),
        "engine": brief.get("engine", "local"),
    }
    if full:
        item["body"] = a.get("body", "")
        item["word_count"] = len((a.get("body") or "").split())
    return item


def _matches(a, q):
    q = q.lower().strip()
    if not q:
        return True
    hay = " ".join([a["title"], a.get("description", ""), a.get("body", "")[:2500], a["source"], a["category"],
                    " ".join(a["topics"])]).lower()
    return all(term in hay for term in q.split() if term)


def list_articles(category=None, source=None, topic=None, q=None, sort="latest", limit=60, interests=None):
    items = _articles
    if category and category != "All":
        items = [a for a in items if a["category"] == category]
    if source and source != "All":
        items = [a for a in items if a["source"] == source]
    if topic:
        items = [a for a in items if topic in a["topics"]]
    if q:
        items = [a for a in items if _matches(a, q)]
    if sort == "importance":
        items = sorted(items, key=lambda a: -a["importance"])
    elif sort == "personalized":
        prefs = set(interests or [])
        items = sorted(items, key=lambda a: -(a["importance"] * 0.55 + (45 if prefs & set(a["topics"]) else 0)
                                              + (20 if prefs & {a["category"]} else 0)))
    else:
        items = sorted(items, key=lambda a: a["published"], reverse=True)
    total = len(items)
    return [serialize(a) for a in items[:limit]], total


def trending(days=7):
    today = now().date()
    dates = [(today - dt.timedelta(days=days - 1 - i)).isoformat() for i in range(days)]
    by_day = defaultdict(Counter)
    for a in _articles:
        d = _pub(a).date().isoformat()
        if d in dates:
            for t in a["topics"]:
                by_day[d][t] += 1
    last24 = Counter()
    prev24 = Counter()
    for a in _articles:
        h = hours_old(a)
        for t in a["topics"]:
            if h <= 24:
                last24[t] += 1
            elif h <= 48:
                prev24[t] += 1
    totals = Counter(t for a in _articles for t in a["topics"])
    names = [t for t, _ in last24.most_common(12)] or [t for t, _ in totals.most_common(8)]
    topics = []
    for t in names[:8]:
        series = [by_day[d][t] for d in dates]
        prev = prev24.get(t, 0)
        delta = None if prev == 0 else round(100 * (last24.get(t, 0) - prev) / prev)
        topics.append({
            "topic": t,
            "count": totals.get(t, 0),
            "last24h": last24.get(t, 0),
            "prev24h": prev,
            "delta": delta,
            "series": series,
        })
    cats = Counter(a["category"] for a in _articles)
    categories = [{"category": c, "count": n, "share": round(100 * n / max(len(_articles), 1), 1)}
                  for c, n in cats.most_common()]
    sent = Counter()
    for a in _articles[:80]:
        sent[enrich(a["id"])["sentiment"]["label"]] += 1
    return {
        "dates": dates,
        "topics": topics,
        "categories": categories,
        "sentiment": [{"label": k, "count": v} for k, v in sent.most_common()],
    }


def breaking(n=6):
    """Front-page ranking: importance, with a nudge away from reviews and explainers."""
    items = [a for a in _articles if hours_old(a) <= 36]
    items.sort(key=lambda a: -(a["importance"] * (0.72 if a["category"] == "Gadgets" else 1.0)))
    return [serialize(a) for a in items[:n]]


def stats():
    sources = Counter(a["source"] for a in _articles)
    cats = Counter(a["category"] for a in _articles)
    saved = sum(max(reading_minutes(a) - 1, 0) for a in _articles)
    last = max((_pub(a) for a in _articles), default=now())
    return {
        "articles": len(_articles),
        "sources": len(sources),
        "source_list": [{"source": s, "count": n} for s, n in sources.most_common()],
        "topics_tracked": len(set(t for a in _articles for t in a["topics"])),
        "categories": [{"category": c, "count": n} for c, n in cats.most_common()],
        "summaries": len(_articles),
        "articles_24h": sum(1 for a in _articles if hours_old(a) <= 24),
        "minutes_saved": saved,
        "latest_article": last.isoformat(),
        "updated": _state["updated"],
        "engine": ai.mode(),
        "model": ai.MODEL if ai.mode() == "gemini" else "local-nlp",
        "window_days": 7,
        "last_refresh": _state["last_refresh"],
        "refresh_note": _state["refresh_note"],
    }


STOPWORDS = set("""what which who whom whose when where why how should could would will does did doing done have has had the and for
with from about into over under than then that this these those they them their there here you your our its it's is are was
were be been being not now just also very much many more most some any all can may might must tell give show me my i'm
week today latest news update updates happening happened going on in at to of a an or but if so such as by""".split())


def retrieve(query, k=5):
    """IDF-weighted keyword retrieval over title/description/body."""
    q = re.sub(r"[^a-z0-9\s]", " ", (query or "").lower())
    terms = [t for t in q.split() if len(t) > 2 and t not in STOPWORDS]
    if not terms:
        return []
    n_docs = max(len(_articles), 1)
    df = Counter()
    docs = []
    for a in _articles:
        title = a["title"].lower()
        desc = a.get("description", "").lower()
        body = a.get("body", "")[:4000].lower()
        docs.append((a, title, desc, body))
        hay = title + " " + desc + " " + body
        for t in set(terms):
            if t in hay:
                df[t] += 1
    scored = []
    for a, title, desc, body in docs:
        s = 0.0
        for t in terms:
            c = title.count(t) * 6 + desc.count(t) * 3 + body.count(t) * 0.4
            if c:
                s += c * math.log(1 + n_docs / (1 + df[t]))
        if s > 0:
            scored.append((s + a["importance"] / 25.0, a))
    scored.sort(key=lambda x: -x[0])
    return [a for _, a in scored[:k]]


def digest(n=3):
    """Top stories across different categories, for open-ended 'what's new' questions."""
    picked = []
    seen = set()
    for a in sorted(_articles, key=lambda x: -x["importance"]):
        if a["category"] in seen or a["category"] == "Gadgets":
            continue
        if a["title"].lower().startswith("ask hn"):
            continue
        if len((a.get("body") or "").split()) < 300:
            continue
        picked.append(a)
        seen.add(a["category"])
        if len(picked) == n:
            break
    return picked


def refresh():
    """Pull the live RSS feeds and merge anything new. Best effort: network errors are reported, not raised."""
    with _lock:
        try:
            items = pipeline.fetch_all()
        except Exception as e:  # pragma: no cover
            _state["refresh_note"] = f"refresh failed: {e}"
            return {"added": 0, "note": _state["refresh_note"]}
        known = {a["url"] for a in _articles}
        fresh = [i for i in items if i.get("url") and i["url"] not in known and i.get("title")]
        fresh = fresh[:24]
        added = []
        if fresh:
            with cf.ThreadPoolExecutor(max_workers=8) as ex:
                built = list(ex.map(lambda p: pipeline.build_record(p[1], p[0]), enumerate(fresh)))
            for b in built:
                if b and b["url"] not in known:
                    known.add(b["url"])
                    added.append(b)
            if added:
                for i, b in enumerate(added):
                    b["id"] = f"live-{now().strftime('%H%M%S')}-{i}"
                _articles.extend(added)
                _articles.sort(key=lambda a: a["published"], reverse=True)
                for b in added:
                    _by_id[b["id"]] = b
                _score()
        _state["last_refresh"] = now().isoformat()
        _state["refresh_note"] = f"{len(items)} feed items checked, {len(added)} new articles added"
        _state["updated"] = now().isoformat()
        return {"added": len(added), "checked": len(items), "note": _state["refresh_note"]}
