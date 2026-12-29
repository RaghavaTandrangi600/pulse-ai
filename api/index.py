"""Vercel entrypoint.

Vercel serves the built Vite frontend as static files and rewrites every
/api/* request here. The rewrite keeps the original path, so FastAPI routes
the request exactly as it does when the app runs locally with uvicorn.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "backend"))

from main import app  # noqa: E402,F401
