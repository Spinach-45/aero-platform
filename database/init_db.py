"""本機開發用：在本機 PostgreSQL 建立 aero_platform 資料庫。

連線字串不寫在程式碼裡，請用環境變數 LOCAL_ADMIN_DATABASE_URL 提供，例如：
  $env:LOCAL_ADMIN_DATABASE_URL = "postgresql://postgres:<密碼>@127.0.0.1:5433/postgres"
"""
import os
import sys

import psycopg

CONN_STR = os.getenv("LOCAL_ADMIN_DATABASE_URL", "").strip()


def main():
    if not CONN_STR:
        sys.exit("請先設定環境變數 LOCAL_ADMIN_DATABASE_URL（本機 PostgreSQL 管理連線字串）。")

    conn = psycopg.connect(CONN_STR, autocommit=True, connect_timeout=5)
    with conn.cursor() as cur:
        cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", ("aero_platform",))
        if not cur.fetchone():
            cur.execute("CREATE DATABASE aero_platform")
            print("[OK] Created database aero_platform")
        else:
            print("[OK] Database aero_platform already exists")
    conn.close()


if __name__ == "__main__":
    main()
