# Aero 合併產品平台

依據講義第 19、20 頁建立的 Jack（產品展示）與 Merry（客戶詢價 + 共用後台）合併平台。
此版本已重構為 **SPA（共用 App Shell + History API Router）**，並修復登入欄位 Bug 與詢價相關問題。

## 技術架構
- **Frontend**: 原生 HTML / CSS / JavaScript（SPA：單一 `index.html`，路由 `/`、`/inquiry`、`/admin`，無 Build Step）
- **Backend**: Python / FastAPI（`Router -> Service -> Repository` 分層）
- **Database**: PostgreSQL（使用 `psycopg` 讀取 `.env` 中的 `DATABASE_URL`，可接本機 PostgreSQL 或雲端 Neon）

## 啟動方式
```powershell
pip install -r requirements.txt
cd backend
uvicorn app.main:app --reload --port 8000
```
啟動後開啟瀏覽器前往：`http://127.0.0.1:8000/`

## 部署到 Vercel
1. 確認 `.env` 沒有被 commit（`.gitignore` 已排除），推到 GitHub。
2. Vercel Import Repository，Environment Variables 新增 `DATABASE_URL`（Neon 連線字串）。
3. Deploy 後開啟 `/api/health`，應回傳 `"database_mode": "postgresql"`。

預設共用帳號：
- `jack` / `aero123`（admin）
- `merry` / `aero123`（admin）
- `guest` / `guest123`（customer）

