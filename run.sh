#!/usr/bin/env bash
# One-command demo: builds the frontend if needed, then serves everything on :8000
set -e
cd "$(dirname "$0")"
if [ ! -d frontend/dist ]; then
  (cd frontend && npm install && npm run build)
fi
cd backend
python3 -m pip install -q -r requirements.txt
echo "PULSE AI -> http://localhost:8000"
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000
