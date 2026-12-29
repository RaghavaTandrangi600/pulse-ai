"""Offline analysis engine.

PULSE AI is fully usable with no API key: this module produces the summary,
the three takeaways, the "why it matters" line, keywords and sentiment from the
article text itself using extractive scoring. When GEMINI_API_KEY is set,
ai.py asks Gemini instead and this module becomes the fallback.
"""
import math
import re

STOP = set("""a an the and or but if then than that this these those of in on at to for from with by as is are was were be been
being it its it's their there here they them we you your our his her he she not no nor so such can could will would may might must
should about into over under more most other some any all both each few many much very too also just only own same while what which
who whom whose when where why how i've we've they're you're he's she's isn't aren't wasn't weren't don't doesn't didn't hasn't
have has had having do does did doing said says say new now one two three get got go going make made like still even back way
according told told also us them out up down off again further once here's there's let lets us""".split())

POS = set("""surge gain grow boost win record strong improve success launch breakthrough rise expand profit fast better best breakthrough
milestone advance accelerate deliver ship arrive adopt adoption partner partnership open free save help solve secure protect""".split())
NEG = set("""breach hack risk fall drop cut layoff lawsuit ban fail outage warn attack leak lose loss decline weak worse threat
kill crash sue fine penalty vulnerability exploit scam fraud shut down delay cancel ban""".split())

CUE = ("will", "could", "means", "risk", "threat", "cost", "users", "market", "workers", "regulat", "change", "shift",
       "force", "allow", "enable", "expose", "raise", "matter", "affect", "become", "set to", "expect")

SENT_SPLIT = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9\"'(\u201c])")
WORD_RE = re.compile(r"[A-Za-z][A-Za-z'\-]+")


def clean(text):
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def split_sentences(text, min_len=45, max_sentences=90):
    out = []
    for chunk in SENT_SPLIT.split(text):
        s = chunk.strip()
        if len(s) >= min_len and s.count(" ") >= 6:
            out.append(s)
        if len(out) >= max_sentences:
            break
    return out


def words(text):
    return [w.lower() for w in WORD_RE.findall(text)]


def term_freq(text):
    freq = {}
    for w in words(text):
        if len(w) < 3 or w in STOP:
            continue
        freq[w] = freq.get(w, 0) + 1
    return freq


GENERIC = set("""story stories year years week weeks day days time times people person company companies said says say
also just like make made going thing things want need new first last next much many more most some such than then them they
this that with from have will would could been being about after before over under into only very well back down out off
again even still when where while what which who how why its can may might must should not now one two three get got use used
using report reports reported according told launch launches launched big small large better best good great top set sets
take takes taken give gives given come comes came look looks looking find finds found help helps keep keeps put puts run runs
ran start starts started show shows showed call calls called name named part parts make makes making work works worked""".split())


def keywords(article, n=6):
    title = words(article.get("title", ""))
    desc = words(article.get("description", ""))
    body = words(article.get("body", "")[:3000])
    freq = {}
    for w in body:
        if len(w) > 3 and w not in STOP and w not in GENERIC:
            freq[w] = freq.get(w, 0) + 1
    score = {}
    for w in set(list(freq) + title + desc):
        if len(w) < 4 or w in STOP or w in GENERIC:
            continue
        score[w] = freq.get(w, 0) * 0.35 + desc.count(w) * 2.0 + title.count(w) * 4.0
    ranked = sorted(score.items(), key=lambda kv: (-kv[1], kv[0]))
    out = [w for w, sc in ranked if sc >= 2][:n]
    return out or [w for w, _ in ranked[:3]]


def _score_sentences(sents, title):
    freq = term_freq(" ".join(sents))
    if not freq:
        return [(0.0, i, s) for i, s in enumerate(sents)]
    top = max(freq.values())
    title_terms = set(term_freq(title).keys())
    scored = []
    for i, s in enumerate(sents):
        ws = [w for w in words(s) if w not in STOP and len(w) > 2]
        if not ws:
            continue
        base = sum(freq.get(w, 0) / top for w in ws) / math.sqrt(len(ws))
        boost = 1.0 + 0.45 * sum(1 for w in ws if w in title_terms)
        pos = 1.0 + 0.35 * math.exp(-i / 4.0)
        length_pen = 1.0 if 60 <= len(s) <= 260 else 0.75
        scored.append((base * boost * pos * length_pen, i, s))
    scored.sort(reverse=True)
    return scored


def _overlap(a, b):
    A, B = set(words(a)), set(words(b))
    if not A or not B:
        return 0.0
    return len(A & B) / min(len(A), len(B))


def _trim(s, limit):
    if len(s) <= limit:
        return s
    cut = s[:limit]
    if " " in cut:
        cut = cut[: cut.rfind(" ")]
    return cut.rstrip(",;:") + " \u2026"


def _norm_sentence(s):
    s = re.sub(r"\s+([.,;:!?])", r"\1", s.strip())
    if s and s[0].islower():
        s = s[0].upper() + s[1:]
    if not s.endswith((".", "!", "?", "\u2026")):
        s += "."
    return s


def summarize(article, max_chars=340):
    body = clean(article.get("body") or article.get("description") or "")
    sents = split_sentences(body)
    if not sents:
        desc = clean(article.get("description") or article.get("title") or "")
        return {
            "summary": _trim(desc, max_chars) or "No article text available.",
            "takeaways": ["Headline only \u2014 open the source for detail."],
            "why_it_matters": "",
            "keywords": keywords(article),
        }
    scored = _score_sentences(sents, article.get("title", ""))
    picked = []
    for _, idx, s in scored:
        if any(_overlap(s, p) > 0.55 for p in picked):
            continue
        picked.append(s)
        if sum(len(p) for p in picked) >= max_chars * 0.8 or len(picked) >= 3:
            break
    order = sorted(range(len(sents)), key=lambda i: [p for p in picked].index(sents[i]) if sents[i] in picked else 99)
    summary = " ".join(_norm_sentence(sents[i]) for i in order if sents[i] in picked)
    summary = _trim(summary, max_chars + 40)

    used = set(picked)
    takes = []
    fallback = []
    for _, _, s in scored:
        if s in used or any(_overlap(s, t) > 0.5 for t in takes):
            continue
        if len(s) <= 175:
            takes.append(_norm_sentence(s))
        else:
            fallback.append(s)
        if len(takes) == 3:
            break
    if len(takes) < 3:
        for s in fallback:
            if any(_overlap(s, t) > 0.5 for t in takes):
                continue
            takes.append(_trim(_norm_sentence(s), 165))
            if len(takes) == 3:
                break
    if len(takes) < 3:
        for kw in keywords(article, 4):
            if len(takes) >= 3:
                break
            takes.append(f"Recurring theme: {kw.replace('-', ' ')}.")
    used |= set(takes)

    why = ""
    cue_best = None
    for sc, idx, s in scored:
        if s in used:
            continue
        low = s.lower()
        if any(c in low for c in CUE) and 70 <= len(s) <= 240:
            cue_best = s
            break
    if cue_best:
        why = _trim(_norm_sentence(cue_best), 230)
    else:
        topic = (article.get("topics") or [article.get("category", "Tech")])[0]
        cat = article.get("category", "Tech")
        why = f"{topic} is one of the threads this {cat.lower()} story sits on, so it is worth tracking as the picture develops."
    return {"summary": summary, "takeaways": takes[:3], "why_it_matters": why, "keywords": keywords(article)}


def sentiment(article):
    toks = words(clean(article.get("title", "") + " " + article.get("description", "") + " " + article.get("body", "")[:2500]))
    p = sum(1 for w in toks if w in POS)
    n = sum(1 for w in toks if w in NEG)
    total = p + n
    if total == 0:
        return {"label": "Neutral", "score": 0.0}
    score = (p - n) / total
    label = "Positive" if score > 0.25 else "Negative" if score < -0.25 else "Mixed"
    return {"label": label, "score": round(score, 2)}
