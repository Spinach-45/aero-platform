"""Vercel Serverless 入口：把 backend/ 加進路徑後匯出 FastAPI app。

vercel.json 會把 /api/* 改寫成 /api/index?_path=<原路徑>，這裡負責把原始路徑還原，
FastAPI 的路由才對得到。
"""
import sys
from pathlib import Path
from urllib.parse import parse_qsl, urlencode

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.main import app as fastapi_app  # noqa: E402


async def app(scope, receive, send):
    if scope["type"] == "http":
        pairs = parse_qsl(scope.get("query_string", b"").decode(), keep_blank_values=True)
        original = next((v for k, v in pairs if k == "_path"), None)
        if original is not None:
            path = "/api/" + original.lstrip("/")
            rest = [(k, v) for k, v in pairs if k != "_path"]
            scope = {
                **scope,
                "path": path,
                "raw_path": path.encode(),
                "query_string": urlencode(rest).encode(),
            }
    await fastapi_app(scope, receive, send)
