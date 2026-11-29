import logging
import os
from contextlib import asynccontextmanager

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base
from routers import records, chart, nikkei, seed
from routers.nikkei import fetch_nikkei_today

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ブラウザから直接 API を呼ぶときの許可オリジン。'*' は使わない。
_DEFAULT_CORS_ORIGINS = "http://localhost:3000,http://127.0.0.1:3000"


def configured_cors_origins() -> list[str]:
    raw = os.environ.get("CORS_ORIGINS", _DEFAULT_CORS_ORIGINS)
    origins: list[str] = []
    for part in raw.split(","):
        origin = part.strip().rstrip("/")
        if not origin:
            continue
        if origin == "*":
            logger.warning("Ignoring CORS origin '*'; set explicit origins in CORS_ORIGINS")
            continue
        origins.append(origin)
    return origins


# テーブル作成
Base.metadata.create_all(bind=engine)

# =========================================================
# APScheduler: 毎日 17:00 JST（08:00 UTC）に日経平均を自動取得
# =========================================================
scheduler = AsyncIOScheduler()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # 毎日 08:00 UTC = 17:00 JST（東京市場の引け後）
    scheduler.add_job(
        fetch_nikkei_today,
        CronTrigger(hour=8, minute=5, timezone="UTC"),
        id="nikkei_daily_fetch",
        replace_existing=True,
    )
    scheduler.start()
    logger.info("Scheduler started: Nikkei fetch at 17:05 JST daily")

    # 起動時にも1回取得（DBにデータがなければ）
    try:
        from database import SessionLocal
        from models import NikkeiRecord, ConditionRecord
        from routers.seed import insert_seed_data
        db = SessionLocal()
        cond_count = db.query(ConditionRecord).count()
        nikkei_count = db.query(NikkeiRecord).count()
        db.close()

        if cond_count == 0:
            logger.info("No condition data found, inserting seed data...")
            db2 = SessionLocal()
            try:
                insert_seed_data(db2)
            finally:
                db2.close()

        if nikkei_count == 0:
            logger.info("No Nikkei data found, fetching initial data...")
            fetch_nikkei_today()
    except Exception as e:
        logger.error(f"Initial setup failed: {e}")

    yield
    scheduler.shutdown()


app = FastAPI(title="ware_chart API", version="2.0.0", lifespan=lifespan)

# 許可するオリジンだけを通す。認証はクッキーではなくトークンなので credentials は使わない。
_cors_origins = configured_cors_origins()
logger.info("CORS origins: %s", _cors_origins or "(none)")
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS", "HEAD"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(records.router)
app.include_router(chart.router)
app.include_router(nikkei.router)
app.include_router(seed.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
