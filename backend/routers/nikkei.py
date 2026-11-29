"""
日経平均株価 取得・管理ルーター
- yfinance で ^N225 の日足終値を取得
- APScheduler で毎日17:00 JST（08:00 UTC）に自動取得
- GET /api/nikkei?period=week|month|year でチャートデータを返す
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timezone, timedelta, date
from typing import List, Optional
from pydantic import BaseModel
import logging

from auth import require_api_token
from database import get_db, SessionLocal
from models import NikkeiRecord

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/nikkei", tags=["nikkei"])


# =========================================================
# スキーマ
# =========================================================
class NikkeiPoint(BaseModel):
    label: str
    price: Optional[float]
    date: Optional[str]


class NikkeiData(BaseModel):
    points: List[NikkeiPoint]
    period: str
    latest_price: Optional[float]
    latest_date: Optional[str]


# =========================================================
# Yahoo Finance から日経平均を取得（yfinance）
# =========================================================
def fetch_nikkei_today() -> Optional[float]:
    """今日の日経平均終値を取得して DB に保存する"""
    try:
        import yfinance as yf
        ticker = yf.Ticker("^N225")
        # 直近5日分を取得（今日がなければ最新を使う）
        hist = ticker.history(period="5d", interval="1d")
        if hist.empty:
            logger.warning("Nikkei data is empty from yfinance")
            return None

        db = SessionLocal()
        try:
            for idx, row in hist.iterrows():
                record_date = idx.date() if hasattr(idx, 'date') else idx.to_pydatetime().date()
                close_price = float(row["Close"])

                # すでに存在する場合はスキップ
                existing = db.query(NikkeiRecord).filter(
                    NikkeiRecord.date == record_date
                ).first()
                if existing:
                    continue

                record = NikkeiRecord(
                    date=record_date,
                    close_price=close_price,
                    fetched_at=datetime.now(timezone.utc),
                )
                db.add(record)

            db.commit()
            latest = hist["Close"].iloc[-1]
            logger.info(f"Nikkei fetched: {latest:.2f}")
            return float(latest)
        finally:
            db.close()

    except Exception as e:
        logger.error(f"Failed to fetch Nikkei: {e}")
        return None


# =========================================================
# チャートデータ取得
# =========================================================
@router.get("/", response_model=NikkeiData)
def get_nikkei_chart(
    period: str = Query("week", pattern="^(week|month|year)$"),
    offset: int = Query(1, ge=0, le=24),
    db: Session = Depends(get_db),
):
    import calendar
    now = datetime.now(timezone.utc).date()

    if period == "week":
        days_since_monday = now.weekday()
        this_monday = now - timedelta(days=days_since_monday)
        end = this_monday - timedelta(weeks=offset)
        start = end - timedelta(weeks=1)
        labels = [str(i + 1) for i in range(7)]
        points = _build_week_points(db, start, end, labels)

    elif period == "month":
        target = now.replace(day=1)
        for _ in range(offset):
            target = (target - timedelta(days=1)).replace(day=1)
        days_in = calendar.monthrange(target.year, target.month)[1]
        start = target
        end = (target.replace(day=days_in) + timedelta(days=1))
        labels = [str(i + 1) for i in range(days_in)]
        points = _build_day_points(db, start, end, labels)

    else:  # year
        target_year = now.year - offset
        start = date(target_year, 1, 1)
        end = date(target_year, 12, 31)
        labels = [f"{i + 1}月" for i in range(12)]
        points = _build_month_points(db, start, end, labels, target_year)

    latest = db.query(NikkeiRecord).order_by(NikkeiRecord.date.desc()).first()
    latest_price = latest.close_price if latest else None
    latest_date = latest.date.strftime("%Y/%m/%d") if latest else None

    return NikkeiData(
        points=points,
        period=period,
        latest_price=latest_price,
        latest_date=latest_date,
    )


def _build_week_points(db, start: date, end: date, labels: List[str]) -> List[NikkeiPoint]:
    records = (
        db.query(NikkeiRecord)
        .filter(NikkeiRecord.date >= start, NikkeiRecord.date < end)
        .order_by(NikkeiRecord.date)
        .all()
    )
    day_map = {(r.date - start).days: r for r in records}
    return [
        NikkeiPoint(
            label=labels[i],
            price=day_map[i].close_price if i in day_map else None,
            date=day_map[i].date.strftime("%m/%d") if i in day_map else None,
        )
        for i in range(len(labels))
    ]


def _build_day_points(db, start: date, end: date, labels: List[str]) -> List[NikkeiPoint]:
    return _build_week_points(db, start, end, labels)


def _build_month_points(db, start: date, end: date, labels: List[str], year: int) -> List[NikkeiPoint]:
    records = (
        db.query(NikkeiRecord)
        .filter(NikkeiRecord.date >= start, NikkeiRecord.date <= end)
        .order_by(NikkeiRecord.date)
        .all()
    )
    month_map: dict = {}
    for r in records:
        m = r.date.month - 1
        if m not in month_map:
            month_map[m] = r

    return [
        NikkeiPoint(
            label=labels[i],
            price=month_map[i].close_price if i in month_map else None,
            date=f"{year}/{i+1}" if i in month_map else None,
        )
        for i in range(12)
    ]


# =========================================================
# 手動で日経データを今すぐ取得するエンドポイント
# =========================================================
@router.post("/fetch")
def manual_fetch(_: None = Depends(require_api_token)):
    """手動で日経平均を今すぐ取得"""
    price = fetch_nikkei_today()
    if price is None:
        return {"status": "error", "message": "取得に失敗しました"}
    return {"status": "ok", "price": price}
