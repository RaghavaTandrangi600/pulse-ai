"""RSS ingestion. Used to build the bundled dataset and by POST /api/refresh."""
import datetime as dt
import html
import re
import xml.etree.ElementTree as ET

import requests
from bs4 import BeautifulSoup

from taxonomy import classify, topics_for

ATOM = "{http://www.w3.org/2005/Atom}"

FEEDS = [
    ("TechCrunch", "https://techcrunch.com/feed/"),
    ("The Verge", "https://www.theverge.com/rss/index.xml"),
    ("Ars Technica", "https://feeds.arstechnica.com/arstechnica/technology-lab"),
    ("Hacker News", "https://news.ycombinator.com/rss"),
    ("MIT Technology Review", "https://www.technologyreview.com/feed/"),
    ("Wired", "https://www.wired.com/feed/rss"),
    ("Engadget", "https://www.engadget.com/rss.xml"),
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml",
}
BOILER = re.compile(r"(subscribe|sign up for|newsletter|cookie policy|advertisement|all rights reserved|follow us on|share this|photo by|getty images|affiliate)", re.I)


def clean(text):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", text or ""))).strip()


def parse_date(s):
    s = (s or "").strip()
    if not s:
        return None
    for fmt in ("%a, %d %b %Y %H:%M:%S %z", "%a, %d %b %Y %H:%M:%S %Z", "%Y-%m-%dT%H:%M:%S%z", "%Y-%m-%dT%H:%M:%SZ"):
        try:
            d = dt.datetime.strptime(s, fmt)
            return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)
        except ValueError:
            pass
    try:
        d = dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
        return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)
    except ValueError:
        return None


def parse_feed(xml_text, source):
    root = ET.fromstring(xml_text)
    items = []
    for it in root.findall(".//item"):
        link = (it.findtext("link") or "").strip()
        items.append({
            "title": clean(it.findtext("title")),
            "url": link,
            "description": clean(it.findtext("description"))[:600],
            "date": it.findtext("pubDate") or it.findtext("{http://purl.org/dc/elements/1.1/}date"),
            "author": clean(it.findtext("{http://purl.org/dc/elements/1.1/}creator") or "")[:80],
            "source": source,
        })
    for e in root.findall(ATOM + "entry"):
        link = ""
        for l in e.findall(ATOM + "link"):
            if l.get("rel") in (None, "alternate"):
                link = l.get("href") or ""
                break
        desc = clean(e.findtext(ATOM + "summary") or "")
        if not desc:
            desc = clean(e.findtext(ATOM + "content") or "")[:400]
        author = ""
        for a in e.findall(ATOM + "author"):
            author = clean(a.findtext(ATOM + "name") or "") or author
        items.append({
            "title": clean(e.findtext(ATOM + "title")),
            "url": link.strip(),
            "description": desc[:600],
            "date": e.findtext(ATOM + "published") or e.findtext(ATOM + "updated"),
            "author": author[:80],
            "source": source,
        })
    return items


def article_body(url, timeout=14):
    try:
        r = requests.get(url, headers=HEADERS, timeout=timeout)
        if r.status_code != 200 or "html" not in r.headers.get("content-type", ""):
            return ""
        soup = BeautifulSoup(r.text, "html.parser")
        for bad in soup(["script", "style", "nav", "footer", "header", "aside", "form", "figure", "noscript"]):
            bad.decompose()
        node = None
        for sel in ["article", "main", "[itemprop=articleBody]", "div.post-content", "div.entry-content"]:
            cands = soup.select(sel)
            if cands:
                node = max(cands, key=lambda c: len(c.get_text(" ", strip=True)))
                break
        node = node or soup.body or soup
        paras = []
        for p in node.find_all(["p", "h2", "h3"]):
            txt = clean(p.get_text(" ", strip=True))
            if len(txt) < 55 or BOILER.search(txt):
                continue
            paras.append(txt)
        return "\n\n".join(paras)[:7000]
    except Exception:
        return ""


def build_record(item, idx, fetch_body=True):
    pub = parse_date(item.get("date"))
    if pub is None or not item.get("url") or not item.get("title"):
        return None
    body = article_body(item["url"]) if fetch_body else ""
    blob = " ".join([item["title"], item.get("description", ""), body[:2500]])
    return {
        "id": f"live-{idx}",
        "title": item["title"],
        "url": item["url"],
        "source": item["source"],
        "author": item.get("author", ""),
        "published": pub.astimezone(dt.timezone.utc).isoformat(),
        "description": item.get("description", ""),
        "body": body or item.get("description", ""),
        "category": classify(blob),
        "topics": topics_for(item["title"], item.get("description", ""), body),
    }


def fetch_all(timeout=15):
    """Return normalized items from every feed. Network errors are skipped, not fatal."""
    out = []
    for source, url in FEEDS:
        try:
            r = requests.get(url, headers=HEADERS, timeout=timeout)
            if r.status_code != 200:
                continue
            out.extend(parse_feed(r.text, source))
        except Exception:
            continue
    return out
