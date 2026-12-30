# PULSE AI — Instant AI Updates, Your Real-Time Intelligence Hub

**Discover Faster. Understand Smarter. Stay Ahead.**

A real-time technology news platform: it pulls stories from live RSS feeds, summarises each one with AI,
explains why it matters, ranks what's breaking, tracks topic momentum, and answers questions about the
feed in a chat assistant.

Built for a college AI hackathon demo — it runs with **no API key and no internet** (there is a bundled
snapshot of real articles), and upgrades to live Gemini summaries the moment you add a key.

---

## Run it

You need Python 3.10+ and Node 18+.

### 1. Backend (FastAPI)

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**.

### Or run the whole thing on one port (best for the demo)

```bash
cd frontend && npm install && npm run build     # builds into frontend/dist
cd ../backend && pip install -r requirements.txt && uvicorn main:app --port 8000
```

Then open **http://localhost:8000** — the backend serves the built React app and the API together.

---

## Optional: turn on live Gemini summaries

Everything works without this. Without a key, summaries, takeaways, "why it matters", sentiment and the
chat assistant are produced by the built-in offline NLP engine (`backend/localai.py`), and the top bar
shows a grey **Local engine** badge.

To use Gemini:

1. Get a free key at https://aistudio.google.com/apikey
2. `cp backend/.env.example backend/.env` and paste the key into `GEMINI_API_KEY`
3. Export it before starting the backend:

```bash
export GEMINI_API_KEY=your_key_here          # macOS / Linux
setx GEMINI_API_KEY "your_key_here"          # Windows, then reopen the terminal
uvicorn main:app --reload --port 8000
```

The badge turns green (**Gemini live**). Model defaults to `gemini-2.5-flash`; override with `GEMINI_MODEL`.

If a Gemini call fails or times out, that article silently falls back to the local engine, so the demo
never breaks mid-presentation.

---

## What works

| Feature | Status |
|---|---|
| Aggregation from 7 live RSS feeds (TechCrunch, The Verge, Ars Technica, Hacker News, MIT Tech Review, Wired, Engadget) | Works — 142 articles bundled, `Refresh` pulls live |
| AI summary, 3 takeaways, "why it matters" per article | Works — Gemini if a key is set, otherwise local NLP |
| Personalised feed (interest chips re-rank the feed, saved to localStorage) | Works |
| Breaking-news ticker + top-story brief | Works |
| Trending topics: 7-day momentum chart, 24h vs previous-day deltas | Works |
| Coverage mix, sentiment split | Works |
| Search + category/source/sort filters | Works |
| AI chat assistant grounded in the feed, with source citations | Works — Gemini if a key is set, otherwise retrieval + digest |
| Article detail view with full text, keywords, tone, original link | Works |
| Save/bookmark briefs | Works (localStorage) |
| Live refresh (`POST /api/refresh`) | Works with internet; needs no key |

### What is *not* real

- **No user accounts / no database.** Interests and saved articles live in `localStorage`; the article
  store is in memory, seeded from `backend/data/seed_articles.json` on every start. That's a deliberate
  hackathon-scale trade-off — a refresh does not survive a restart.
- **The bundled dataset is a real snapshot, not synthetic.** The 142 articles in
  `backend/data/seed_articles.json` were pulled from the seven feeds on 29 Dec 2026, including full article
  text, so the demo looks alive even on venue wifi with no internet. Hit **Refresh** on stage and it pulls
  whatever is live at that moment.
- **Personalisation is interest-based, not behavioural.** There is no click tracking; ranking uses your
  selected topics plus recency and story heat.
- **No authentication, no rate limiting.** Fine for a local demo, not for deployment.

---

## Architecture

```
pulse-ai/
├── backend/
│   ├── main.py            FastAPI app + routes, serves the built frontend
│   ├── store.py           in-memory article store: scoring, filters, trending, retrieval, refresh
│   ├── pipeline.py        RSS fetch + parse + article text extraction (BeautifulSoup)
│   ├── ai.py              Gemini client (JSON mode) with automatic fallback
│   ├── localai.py         offline engine: extractive summaries, takeaways, why-it-matters, sentiment
│   ├── taxonomy.py        category + topic rules
│   └── data/seed_articles.json
└── frontend/
    └── src/
        ├── App.jsx        views: dashboard / feed / trending / saved
        └── components/    charts (Recharts), cards, modal, chat dock, filters
```

### API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/stats` | counters for the dashboard |
| GET | `/api/articles` | `?category=&source=&q=&sort=latest\|importance\|personalized&interests=&limit=` |
| GET | `/api/articles/{id}` | one article + full text |
| GET | `/api/breaking` | front-page ranking |
| GET | `/api/trending` | topic series, category mix, sentiment |
| POST | `/api/chat` | `{"message": "..."}` → grounded answer + cited sources |
| POST | `/api/refresh` | re-pull the live feeds |
| GET | `/api/health` | which engine is active |

Interactive docs while the backend runs: **http://localhost:8000/docs**

---

## How the AI actually works

**With a Gemini key.** Each article is sent to `gemini-2.5-flash` in JSON mode with a fixed schema
(`summary`, `takeaways[3]`, `why_it_matters`, `sentiment`). The chat assistant gets the five most relevant
articles as numbered context and must cite them as `[1]`, `[2]`.

**Without a key.** `localai.py` does extractive summarisation: it splits the article into sentences, scores
each by term frequency (weighted by title overlap, position and length), then picks the top sentences for the
summary and three non-overlapping ones for the takeaways. "Why it matters" is the highest-scoring sentence
that talks about impact. Sentiment is a small positive/negative lexicon. Retrieval for chat uses IDF-weighted
keyword matching, and open-ended questions ("what should I watch this week?") get a cross-category digest of
the highest-signal stories.

Both paths produce the same JSON shape, so the UI never knows the difference.

---

## 3-minute demo script

1. **Dashboard** — 142 stories, 7 sources, reading time saved; momentum chart shows which topics are heating up.
2. **Top story** — the AI brief: 5-minute article → 30-second read, three takeaways, why it matters.
3. **Feed** — filter to *Security*, search `Gemini`, switch sort to *Most important*.
4. **Trending** — topic leaderboard with 24h deltas; click a row to filter the feed.
5. **Ask PULSE AI** — "What should a CS student watch this week?" → grounded answer with citations.
6. **Refresh** — pull live headlines on stage.

---

## Notes

- Ports: backend `8000`, dev frontend `5173` (Vite proxies `/api` → `8000`).
- `npm run build` writes `frontend/dist`; the backend serves it automatically if present.
- Deep links for demos: `#chat`, `#feed`, `#trending`, `#brief`.

## Chat assistant

The assistant answers with a real model - the question you type plus the last few turns go to the model, and a failure is shown as a failure, never as a canned reply.

**GitHub Pages build (no server).** Connect a free Gemini key once per browser: open
`https://<your-pages-url>/?gkey=YOUR_KEY`. The key stays in that browser's local storage,
is stripped from the address bar, and is never committed. Get a key at
https://aistudio.google.com/apikey (free tier is enough).

Without a key the assistant still answers, through a free anonymous model that allows one
answer every 45 seconds, and it says so when that limit is hit.

**Local or hosted API.** Set `GEMINI_API_KEY` (see `backend/.env.example`) and restart. With
no key set, `/api/chat` returns a clear 503 explaining what is missing instead of inventing
an answer.

Ten-question smoke test of the shipped chat path: `node scripts/test_chat.mjs`.
