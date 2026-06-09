from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
import logging

from database import engine, Base
from routers import records, chart, nikkei, seed
from routers.nikkei import fetch_nikkei_today

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# テーブル作成
Base.metadata.create_all(bind=engine)

app = FastAPI(title="ware_chart API", version="2.0.0")

# CORS（フロントエンドからのアクセスを許可）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(records.router)
app.include_router(chart.router)
app.include_router(nikkei.router)
app.include_router(seed.router)


# =========================================================
# APScheduler: 毎日 17:00 JST（08:00 UTC）に日経平均を自動取得
# =========================================================
scheduler = AsyncIOScheduler()

@app.on_event("startup")
async def startup_event():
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


@app.on_event("shutdown")
async def shutdown_event():
    scheduler.shutdown()


@app.get("/api/health")
def health():
    return {"status": "ok"}
