"""Vercel Serverless 入口：把 backend/ 加進路徑後匯出 FastAPI app。"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.main import app  # noqa: E402,F401
