"""PULSE AI backend.

    uvicorn main:app --reload --port 8000

Endpoints
  GET  /api/health          liveness + which AI engine is active
  GET  /api/stats           dashboard counters
  GET  /api/articles        filtered / sorted feed
  GET  /api/articles/{id}   one article with full text
  GET  /api/breaking        highest-importance recent stories
  GET  /api/trending        topic momentum, category mix, sentiment
  POST /api/chat            grounded tech-news assistant
  POST /api/refresh         re-pull the live RSS feeds
"""
import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

import ai
import store

app = FastAPI(title="PULSE AI API", description="Real-time technology intelligence", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

store.init()


class ChatIn(BaseModel):
    message: str
    history: list[dict] | None = None


@app.get("/api/health")
def health():
    return {"status": "ok", "engine": ai.mode(), "model": ai.MODEL if ai.mode() == "gemini" else "local-nlp"}


@app.get("/api/stats")
def stats():
    return store.stats()


@app.get("/api/articles")
def articles(
    category: str | None = None,
    source: str | None = None,
    topic: str | None = None,
    q: str | None = None,
    sort: str = "latest",
    limit: int = 60,
    interests: str | None = None,
):
    prefs = [i for i in (interests or "").split(",") if i]
    items, total = store.list_articles(category, source, topic, q, sort, min(limit, 200), prefs)
    return {"count": len(items), "total": total, "articles": items}


@app.get("/api/articles/{aid}")
def article(aid: str):
    a = store.get(aid)
    if not a:
        raise HTTPException(status_code=404, detail="article not found")
    return store.serialize(a, full=True)


@app.get("/api/breaking")
def breaking(limit: int = 6):
    return {"articles": store.breaking(min(limit, 20))}


@app.get("/api/trending")
def trending(days: int = 7):
    return store.trending(max(3, min(days, 14)))


@app.post("/api/chat")
def chat(body: ChatIn):
    question = (body.message or "").strip()
    if not question:
        raise HTTPException(status_code=400, detail="message is required")
    # Every question is answered on its own. The feed only supplies context;
    # a question it does not cover is still answered by the model.
    context = store.retrieve(question, 5)
    try:
        return ai.chat(question, context, history=body.history)
    except ai.AIError as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@app.post("/api/refresh")
def refresh():
    return store.refresh()


# ---- serve the built React app (npm run build) so the whole demo runs on one port ----
DIST = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend", "dist")
if os.path.isdir(os.path.join(DIST, "assets")):
    app.mount("/assets", StaticFiles(directory=os.path.join(DIST, "assets")), name="assets")

    @app.get("/")
    def index():
        return FileResponse(os.path.join(DIST, "index.html"))

    @app.get("/{path:path}")
    def spa(path: str):
        candidate = os.path.join(DIST, path)
        if os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(DIST, "index.html"))
