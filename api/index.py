"""Vercel entrypoint: exposes the PULSE AI FastAPI app as one ASGI function.

Vercel serves the built Vite frontend as static files and rewrites every
/api/* request here. A rewrite replaces the path, so vercel.json carries the
caller's real path in the __pulse_path query parameter and this wrapper puts it
back before FastAPI routes the request.
"""
import os
import sys
from urllib.parse import parse_qsl, urlencode

BACKEND = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "backend")
sys.path.insert(0, BACKEND)

from main import app as fastapi_app  # noqa: E402


class RestorePath:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope.get("type") == "http":
            pairs = parse_qsl(scope.get("query_string", b"").decode("latin-1"), keep_blank_values=True)
            real = [v for k, v in pairs if k == "__pulse_path"]
            if real:
                scope = dict(scope)
                scope["path"] = "/api/" + real[0].lstrip("/")
                scope["raw_path"] = scope["path"].encode()
                scope["query_string"] = urlencode([(k, v) for k, v in pairs if k != "__pulse_path"]).encode()
        await self.app(scope, receive, send)


app = RestorePath(fastapi_app)
